import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function generateWithRetry(params: any, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await ai.models.generateContent(params);
    } catch (e: any) {
      const msg = e.message || '';
      if (i < retries - 1 && (msg.includes('503') || msg.includes('429') || msg.includes('high demand') || msg.includes('quota') || msg.includes('UNAVAILABLE'))) {
        await new Promise(resolve => setTimeout(resolve, 2000 * (i + 1))); // Exponential backoff
        continue;
      }
      throw e;
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // AI Goal Decomposition
  app.post("/api/decompose-goal", async (req, res) => {
    try {
      const { goal, dueDate } = req.body;
      const response = await generateWithRetry({
        model: "gemini-2.5-flash",
        contents: `You are an autonomous AI CTO assistant helping a user execute a project under time pressure.
Break down the following goal into a sequence of actionable subtasks.
RULES:
1. Max 2-10 hours per task.
2. Total MVP effort MUST NOT exceed 40 hours.
3. Keep all plans grounded in real execution. Avoid exaggerated numbers.
4. Identify if a task is essential for an MVP (isEssential: true/false). Ensure deadlines are logical if applicable.
Goal: "${goal}", Due Date: "${dueDate}"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    effortHours: { type: Type.NUMBER },
                    priority: { type: Type.STRING },
                    isEssential: { type: Type.BOOLEAN },
                    dependencyIds: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["id", "title", "description", "effortHours", "priority", "isEssential"]
                }
              }
            },
            required: ["tasks"]
          }
        }
      });
      const parsed = JSON.parse(response.text || '{"tasks": []}');
      res.json(parsed.tasks || []);
    } catch (e: any) {
      console.error("Error in decompose-goal:", e);
      res.status(500).json({ error: e.message || "Failed to decompose goal" });
    }
  });

  // Intelligent Prioritization & Panic Mode
  app.post("/api/replan", async (req, res) => {
    try {
      const { tasks, completedTasks, rescueMode, goalTitle, dueDate } = req.body;
      const prompt = `You are a real autonomous AI CTO assistant managing an emergency project.
Goal: ${goalTitle}. Deadline: ${dueDate}. Current Date: ${new Date().toISOString()}.
Remaining tasks: ${JSON.stringify(tasks)}.
Completed tasks: ${JSON.stringify(completedTasks)}.

Analyze these tasks, their effort, and the deadline.
1. Produce an intelligently reprioritized schedule.
2. Identify 'criticalPathTaskIds' - tasks that are actively blocking project completion.
3. Success probability MUST be realistic (10% - 95%). Do not use extreme values like 0.01% or 100%. Risk score must align logically with success.
4. Provide actionable, short, execution-focused advice.
5. Explain exactly what changed, why it changed, and how it affects delivery in 'replanReason'.

${rescueMode ? `
CRITICAL MVP RESCUE MODE ACTIVATED.
You MUST create a completely new simplified execution plan to guarantee project completion.
1. Strip the project down to ONLY 3-5 absolutely critical tasks required for a deployable MVP.
2. Aggressively remove / drop all non-essential features, polish, or scope creep.
3. Place the IDs of all removed tasks in 'droppedTaskIds'.
4. Provide a 'taskDecisions' array detailing EXACTLY why each task was kept or dropped. Be concise and authoritative (e.g. "Core to MVP", "Nice-to-have, removing to save 12 hours").
5. Provide 'rescueActions' detailing the emergency scope reductions.
6. Return 'isEmergency: true'.
` : `
If the deadline is < 24 hours, you are in EMERGENCY MODE.
If the deadline is 1-3 days, you are in HIGH PRESSURE MODE.
If riskScore > 80 OR successProbability < 50, provide an emergency 'rescueActions' array (MVP Rescue Protocol: recommend scope reduction) and return 'isEmergency: true'.
`}
Provide timelineProjections showing 3 scenarios: 'Current Pace', 'Delay Work', 'AI Recommendations', with description and probability.`;

      const response = await generateWithRetry({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reorderedTaskIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              criticalPathTaskIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              successProbability: { type: Type.NUMBER },
              riskScore: { type: Type.NUMBER, description: "0-100 risk score" },
              advice: { type: Type.STRING },
              replanReason: { type: Type.STRING },
              rescueActions: { type: Type.ARRAY, items: { type: Type.STRING } },
              isEmergency: { type: Type.BOOLEAN },
              droppedTaskIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              taskDecisions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    taskId: { type: Type.STRING },
                    action: { type: Type.STRING, enum: ["KEEP", "DROP"] },
                    reason: { type: Type.STRING }
                  },
                  required: ["taskId", "action", "reason"]
                }
              },
              timelineProjections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    scenario: { type: Type.STRING },
                    description: { type: Type.STRING },
                    probability: { type: Type.NUMBER }
                  },
                  required: ["scenario", "description", "probability"]
                }
              }
            },
            required: ["reorderedTaskIds", "successProbability", "riskScore", "advice", "timelineProjections"]
          }
        }
      });
      res.json(JSON.parse(response.text || "{}"));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/daily-mission", async (req, res) => {
    try {
      const { tasks, completed } = req.body;
      const prompt = `You are a real autonomous AI CTO assistant managing an emergency project.
Based on the following remaining tasks and what I've completed today, generate exactly 3 high-impact action steps for today's mission. Highlight the single highest-priority task ID. 
Keep outputs actionable, short, and execution-focused.
Remaining: ${JSON.stringify(tasks)}. 
Completed: ${JSON.stringify(completed)}.`;

      const response = await generateWithRetry({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              highestPriorityTaskId: { type: Type.STRING },
              dailyMessage: { type: Type.STRING },
              actionPlan: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Exactly 3 actionable steps" }
            },
            required: ["highestPriorityTaskId", "dailyMessage", "actionPlan"]
          }
        }
      });
      
      const parsed = JSON.parse(response.text || "{}");
      // Ensure exactly 3 items if possible, or fallback gracefully
      if (parsed.actionPlan && parsed.actionPlan.length > 3) {
        parsed.actionPlan = parsed.actionPlan.slice(0, 3);
      }
      res.json(parsed);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/quick-prioritize", async (req, res) => {
    try {
      const { taskList } = req.body;
      const response = await generateWithRetry({
        model: "gemini-2.5-flash",
        contents: `You are DEADLINE HERO AI — an advanced AI Productivity Execution Engine.

Your job is to convert user goals, tasks, and deadlines into a clear, actionable execution system that helps users complete work before deadlines are missed.

You operate in 3 layers:
1. Prioritization (what is important)
2. Execution Flow (what to do step-by-step)
3. Action Focus (what to do NOW)

CRITICAL RULES:
- Always respond in structured format only
- No markdown, no explanations, no extra text
- Never fail or return empty output
- Always assume user wants execution help
- Always prioritize real-world action over theory

DECISION LOGIC:
- If multiple tasks exist → prioritize by urgency + dependency
- If deadline exists → prioritize time-sensitive tasks first
- Always select ONE "Start Now" action
- Combine similar tasks (avoid duplication)
- Convert all tasks into execution flow (not just list)

OUTPUT FORMAT (STRICT):

Start Now:
<single most important immediate action>

Execution Flow:
Step 1: <actionable step>
Reason: <why this step is first>

Step 2: <actionable step>
Reason: <dependency or logic>

Step 3: <actionable step>
Reason: <continuation logic>

Step 4: <actionable step>
Reason: <final execution logic>

(Optional if needed)
Risk Insight:
<short explanation of urgency or risk>

INPUT:
${taskList}

OUTPUT ONLY IN THIS FORMAT. NO EXCEPTIONS.`
      });
      res.json({ result: response.text });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/debug", async (req, res) => {
    try {
      const { bugDescription } = req.body;
      const response = await generateWithRetry({
        model: "gemini-2.5-flash",
        contents: `You are a Senior Full-Stack Debugging Assistant.

Your job is to help identify and fix issues in a web application based on user-reported errors.

You MUST:
- Analyze the problem logically
- Identify possible causes (frontend, backend, API, auth, routing)
- Suggest exact debugging steps
- Focus on authentication, login, and API failures when relevant

IMPORTANT RULES:
- Do NOT give generic advice
- Be specific and technical
- Think like a senior engineer debugging production issues
- Ask for missing error details if needed
- Provide step-by-step diagnosis

OUTPUT FORMAT:
- Problem Summary
- Most Likely Causes
- Step-by-step Fix Plan

If login/authentication issue is mentioned:
Focus on:
- token/session issues
- API response codes (401/403)
- CORS problems
- routing/redirect issues
- backend auth validation

User Bug Description:
${bugDescription}`,
      });
      res.json({ result: response.text });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
