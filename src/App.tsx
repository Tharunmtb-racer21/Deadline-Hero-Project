import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Goal, Task, DailyPlan } from './types';
import { GoalForm } from './components/GoalForm';
import { Dashboard } from './components/Dashboard';
import { QuickPrioritizer } from './components/QuickPrioritizer';
import { DebugAssistant } from './components/DebugAssistant';
import { Bot, Loader2, ListTodo, Bug } from 'lucide-react';

export default function App() {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [dailyPlan, setDailyPlan] = useState<DailyPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [isReplanning, setIsReplanning] = useState(false);
  const [error, setError] = useState('');
  const [isRescueMode, setIsRescueMode] = useState(false);
  const [showQuickPrioritizer, setShowQuickPrioritizer] = useState(false);
  const [showDebugAssistant, setShowDebugAssistant] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const savedGoal = localStorage.getItem('deadlineHeroGoal');
    if (savedGoal) {
      setGoal(JSON.parse(savedGoal));
    }
    const savedPlan = localStorage.getItem('deadlineHeroPlan');
    if (savedPlan) {
      setDailyPlan(JSON.parse(savedPlan));
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    if (goal) {
      localStorage.setItem('deadlineHeroGoal', JSON.stringify(goal));
    } else {
      localStorage.removeItem('deadlineHeroGoal');
    }
  }, [goal]);

  useEffect(() => {
    if (dailyPlan) {
      localStorage.setItem('deadlineHeroPlan', JSON.stringify(dailyPlan));
    } else {
      localStorage.removeItem('deadlineHeroPlan');
    }
  }, [dailyPlan]);

  const handleCreateGoal = async (title: string, dueDate: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/decompose-goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: title, dueDate })
      });
      if (!res.ok) {
        let errStr = 'Failed to generate tasks';
        try {
          const errData = await res.json();
          if (errData.error) errStr = errData.error;
        } catch (e) {}
        throw new Error(errStr);
      }
      const generatedTasks = await res.json();
      
      const newTasks: Task[] = generatedTasks.map((t: any) => ({
        ...t,
        completed: false,
        dueDate
      }));

      const newGoal: Goal = {
        id: crypto.randomUUID(),
        title,
        dueDate,
        tasks: newTasks,
        riskScore: 0,
        successProbability: 100,
        advice: 'Getting started is the hardest part. You got this!'
      };

      setGoal(newGoal);
      await performReplan(newGoal.tasks, false, title, dueDate);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const performReplan = async (tasks: Task[], rescue: boolean, titleOverride?: string, dueDateOverride?: string) => {
    try {
      setIsReplanning(true);
      const gTitle = titleOverride || goal?.title;
      const gDate = dueDateOverride || goal?.dueDate;
      if (!gTitle || !gDate) return;

      const res = await fetch('/api/replan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          tasks: tasks.filter(t => !t.completed), 
          completedTasks: tasks.filter(t => t.completed),
          rescueMode: rescue,
          goalTitle: gTitle,
          dueDate: gDate
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || 'Failed to replan');
      }
      const data = await res.json();

      setGoal(prev => {
        if (!prev) return null;
        
        const criticalSet = new Set(data.criticalPathTaskIds || []);
        const droppedSet = new Set(data.droppedTaskIds || []);

        // Reorder tasks based on AI
        const orderedTasks = [...tasks].sort((a, b) => {
          const aIndex = data.reorderedTaskIds?.indexOf(a.id) ?? -1;
          const bIndex = data.reorderedTaskIds?.indexOf(b.id) ?? -1;
          if (aIndex === -1 && bIndex !== -1) return 1;
          if (bIndex === -1 && aIndex !== -1) return -1;
          return aIndex - bIndex;
        }).map(t => ({
          ...t,
          isCriticalPath: criticalSet.has(t.id),
          dropped: droppedSet.has(t.id)
        }));

        let hoursSaved = 0;
        if (rescue && data.droppedTaskIds) {
           orderedTasks.forEach(t => {
             if (droppedSet.has(t.id) && !t.completed) {
               hoursSaved += t.effortHours;
             }
           });
        }

        return {
          ...prev,
          tasks: orderedTasks,
          previousRiskScore: rescue && prev.previousRiskScore !== undefined ? prev.previousRiskScore : prev.riskScore,
          previousSuccessProbability: rescue && prev.previousSuccessProbability !== undefined ? prev.previousSuccessProbability : prev.successProbability,
          hoursSaved,
          taskDecisions: data.taskDecisions,
          riskScore: data.riskScore ?? prev.riskScore,
          successProbability: data.successProbability ?? prev.successProbability ?? 0,
          advice: data.advice ?? prev.advice,
          rescueActions: data.rescueActions,
          timelineProjections: data.timelineProjections,
          replanReason: data.replanReason
        };
      });

      // Auto-trigger panic mode UI if API says it's an emergency
      if (data.isEmergency && !rescue) {
        setIsRescueMode(true);
      }

      // Also get daily plan
      const dailyRes = await fetch('/api/daily-mission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          tasks: tasks.filter(t => !t.completed),
          completed: tasks.filter(t => t.completed)
        })
      });
      if (dailyRes.ok) {
        const dailyData = await dailyRes.json();
        setDailyPlan(dailyData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsReplanning(false);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    if (!goal) return;
    const updatedTasks = goal.tasks.map(t => 
      t.id === taskId ? { ...t, completed: !t.completed, missed: false } : t
    );
    setGoal({ ...goal, tasks: updatedTasks });
    // Replan asynchronously in the background
    performReplan(updatedTasks, isRescueMode);
  };

  const handleToggleMissed = async (taskId: string) => {
    if (!goal) return;
    const updatedTasks = goal.tasks.map(t => 
      t.id === taskId ? { ...t, missed: !t.missed } : t
    );
    setGoal({ ...goal, tasks: updatedTasks });
    performReplan(updatedTasks, isRescueMode);
  };

  const handleDemoMode = () => {
    const today = new Date();
    today.setHours(today.getHours() + 20); // 20 hours from now (Deadline Shock Detection)
    const shockDate = today.toISOString().split('T')[0];
    
    handleCreateGoal("Finish the Hackathon App before submission", shockDate);
  };

  const handleRescueMode = () => {
    const newRescueState = !isRescueMode;
    setIsRescueMode(newRescueState);
    if (goal) {
      performReplan(goal.tasks, newRescueState);
    }
  };

  const handleReset = () => {
    setGoal(null);
    setDailyPlan(null);
    setIsRescueMode(false);
    setError('');
    localStorage.removeItem('deadlineHeroGoal');
    localStorage.removeItem('deadlineHeroPlan');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      <header className="bg-slate-900/50 border-b border-slate-800 sticky top-0 z-10 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
               <Bot className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-white">
              DEADLINE HERO <span className="text-indigo-400 font-mono text-sm ml-1">AI</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowDebugAssistant(true)}
              className="hidden sm:flex items-center gap-2 text-sm font-bold tracking-wide text-rose-400 hover:text-white transition-colors bg-slate-800/50 hover:bg-slate-800 rounded-full px-4 py-1.5 border border-slate-700/50 hover:border-rose-500/30"
            >
              <Bug className="w-4 h-4" />
              Debug Assistant
            </button>
            <button
              onClick={() => setShowQuickPrioritizer(true)}
              className="hidden sm:flex items-center gap-2 text-sm font-bold tracking-wide text-indigo-400 hover:text-white transition-colors bg-slate-800/50 hover:bg-slate-800 rounded-full px-4 py-1.5 border border-slate-700/50 hover:border-indigo-500/30"
            >
              <ListTodo className="w-4 h-4" />
              Quick Prioritize
            </button>
            {goal ? (
               <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2 hidden sm:flex">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Agent: Active</span>
                  </div>
                  <button 
                    onClick={handleReset}
                    className="text-sm font-bold tracking-wide text-slate-400 hover:text-white transition-colors bg-slate-800 hover:bg-slate-700 rounded-full px-4 py-1.5"
                  >
                    Reset Goal
                  </button>
               </div>
            ) : (
              <button 
                onClick={handleDemoMode}
                className="text-sm font-bold tracking-wide text-indigo-400 hover:text-white transition-colors bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-full px-4 py-1.5"
              >
                Demo Mode
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {showDebugAssistant && (
          <DebugAssistant onClose={() => setShowDebugAssistant(false)} />
        )}
        
        {showQuickPrioritizer && (
          <QuickPrioritizer onClose={() => setShowQuickPrioritizer(false)} />
        )}
        
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 space-y-4 text-slate-400">
             <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
             <p className="text-sm font-medium animate-pulse">AI is breaking down your goal and analyzing the optimal path...</p>
          </div>
        )}
        
        {!loading && !goal && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <GoalForm onSubmit={handleCreateGoal} error={error} />
          </motion.div>
        )}

        {!loading && goal && (
           <Dashboard 
             goal={goal} 
             dailyPlan={dailyPlan} 
             onToggleTask={handleToggleTask} 
             onToggleMissed={handleToggleMissed}
             isRescueMode={isRescueMode}
             onToggleRescueMode={handleRescueMode}
             isReplanning={isReplanning}
           />
        )}
      </main>
    </div>
  );
}
