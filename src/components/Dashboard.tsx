import { Goal, DailyPlan, Task } from '../types';
import { TaskCard } from './TaskCard';
import { motion } from 'motion/react';
import { AlertTriangle, Sparkles, Activity, ShieldAlert, Target, Info } from 'lucide-react';

interface DashboardProps {
  goal: Goal;
  dailyPlan: DailyPlan | null;
  onToggleTask: (id: string) => void;
  onToggleMissed: (id: string) => void;
  isRescueMode: boolean;
  onToggleRescueMode: () => void;
  isReplanning?: boolean;
}

export function Dashboard({ goal, dailyPlan, onToggleTask, onToggleMissed, isRescueMode, onToggleRescueMode, isReplanning }: DashboardProps) {
  const completedTasks = goal.tasks.filter(t => t.completed);
  const pendingTasks = goal.tasks.filter(t => !t.completed);
  const progressPercent = goal.tasks.length === 0 ? 0 : Math.round((completedTasks.length / goal.tasks.length) * 100);

  // Future Self Advisor logic
  const isHighRisk = goal.riskScore > 60;
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-20">
      
      {/* Success Probability & Risk Score Widget (lg:col-span-3) */}
      <div className={`lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between`}>
         <div>
            <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Outcome Prediction</h3>
            <p className="text-xl font-bold text-white mt-1">{goal.successProbability > 60 ? 'High Probability' : goal.successProbability > 30 ? 'At Risk' : 'Critical Danger'}</p>
         </div>
         <div className="flex flex-col items-center justify-center py-6">
           <div className="relative w-32 h-32 flex items-center justify-center">
             <div className="absolute inset-0 flex items-center justify-center flex-col">
               <span className={`text-4xl font-black tracking-tighter ${goal.successProbability > 50 ? 'text-emerald-500' : 'text-rose-500'}`}>{goal.successProbability ?? 0}%</span>
               <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${goal.successProbability > 50 ? 'text-emerald-400' : 'text-rose-400'}`}>Success</span>
             </div>
           </div>
         </div>
         <div className="flex justify-between items-center pt-4 border-t border-slate-800">
           <span className="text-xs text-slate-400 font-medium">Current Risk Score</span>
           <span className={`text-sm font-mono font-bold ${isHighRisk ? 'text-rose-400' : 'text-emerald-400'}`}>{goal.riskScore ?? 0}/100</span>
         </div>
         
         {isRescueMode && goal.previousSuccessProbability !== undefined && goal.previousRiskScore !== undefined && (
            <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">Success Shift</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-mono text-slate-500 line-through">{goal.previousSuccessProbability}%</span>
                  <span className="text-slate-600">→</span>
                  <span className="text-sm font-mono font-bold text-emerald-400">{goal.successProbability}%</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">Risk Shift</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-mono text-slate-500 line-through">{goal.previousRiskScore}/100</span>
                  <span className="text-slate-600">→</span>
                  <span className="text-sm font-mono font-bold text-emerald-400">{goal.riskScore}/100</span>
                </div>
              </div>
            </div>
         )}
      </div>

      {/* Daily Mission (lg:col-span-6) */}
      <div className="lg:col-span-6 bg-indigo-600 rounded-3xl p-8 relative overflow-hidden flex flex-col justify-between shadow-2xl shadow-indigo-500/20">
        <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
          <Sparkles className="w-48 h-48 text-indigo-200" />
        </div>
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div>
            <span className="bg-indigo-400/30 text-indigo-100 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-tighter">Priority #1 Mission</span>
            <h2 className="text-3xl font-display font-bold text-white mt-4 max-w-md leading-tight">
              {dailyPlan?.dailyMessage || "Complete tasks to get your daily mission"}
            </h2>
          </div>
          <div className="text-indigo-100/80 mt-4 text-sm font-medium space-y-2">
            {dailyPlan?.actionPlan.map((step, i) => (
              <div key={i} className="flex gap-2">
                <span className="text-indigo-300 font-bold">{i + 1}.</span> {step}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MVP Rescue Protocol (lg:col-span-3) */}
      <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
         <div>
           <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Emergency</h3>
           <p className="text-2xl font-display font-bold text-white mt-1">MVP Rescue</p>
         </div>
         <div className={`rounded-2xl p-4 my-4 flex-1 ${isRescueMode ? 'bg-amber-500/20 border border-amber-500/30' : 'bg-slate-800/50 border border-slate-700/50'}`}>
           <p className={`text-xs leading-relaxed ${isRescueMode ? 'text-amber-200' : 'text-slate-400'}`}>
             Initiate <strong>Minimum Viable Success</strong> protocol? This drops non-essential scope to guarantee project completion.
           </p>
           {isRescueMode && (
             <div className="mt-4 grid grid-cols-2 gap-2 border-t border-amber-500/20 pt-4">
               <div>
                 <p className="text-[10px] uppercase font-bold text-amber-500/70">Tasks Dropped</p>
                 <p className="text-xl font-bold text-amber-400">{goal.tasks.filter(t => t.dropped).length}</p>
               </div>
               <div>
                 <p className="text-[10px] uppercase font-bold text-emerald-500/70">Tasks Kept</p>
                 <p className="text-xl font-bold text-emerald-400">{goal.tasks.filter(t => !t.dropped && !t.completed).length}</p>
               </div>
               <div className="col-span-2 mt-2">
                 <p className="text-[10px] uppercase font-bold text-amber-500/70">Hours Saved</p>
                 <p className="text-2xl font-black text-amber-400">{goal.hoursSaved || 0}h</p>
               </div>
               {goal.rescueActions && goal.rescueActions.length > 0 && (
                 <div className="col-span-2 mt-3 pt-3 border-t border-amber-500/20">
                   <p className="text-[10px] uppercase font-bold text-amber-500/70 mb-2">CTO Emergency Mandates</p>
                   <ul className="text-xs text-amber-200/80 space-y-1 list-disc pl-3">
                     {goal.rescueActions.map((action, i) => (
                       <li key={i}>{action}</li>
                     ))}
                   </ul>
                 </div>
               )}
             </div>
           )}
         </div>
         <button
           onClick={onToggleRescueMode}
           disabled={isReplanning}
           className={`w-full py-4 rounded-2xl text-white font-black uppercase tracking-widest transition-all ${
             isRescueMode 
               ? 'bg-amber-600 hover:bg-amber-500 shadow-lg shadow-amber-900/40 border border-amber-500' 
               : 'bg-slate-800 hover:bg-slate-700 shadow-md shadow-slate-950 border border-slate-700'
           } ${isReplanning ? 'opacity-50 cursor-not-allowed' : ''}`}
         >
           {isRescueMode ? 'Deactivate' : 'Execute Rescue'}
         </button>
      </div>

      {/* Future Self Advisor (lg:col-span-4) */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col">
         <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
           <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full"></span> Future Self Advisor
         </h3>
         <div className="mt-6 flex-1 space-y-4">
           {goal.replanReason && (
             <div className="bg-indigo-500/10 p-4 rounded-2xl border-l-4 border-indigo-500">
               <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1">Mission Recovery Explanation</p>
               <p className="text-xs text-indigo-200/80">{goal.replanReason}</p>
             </div>
           )}

           <div className="bg-slate-800/50 p-4 rounded-2xl border-l-4 border-slate-600">
             <p className="text-sm italic text-slate-300">"{goal.advice}"</p>
           </div>
           
           {isRescueMode && goal.rescueActions && goal.rescueActions.length > 0 && (
              <div className="bg-amber-500/10 p-4 rounded-2xl border border-amber-500/20 mt-4">
                 <h4 className="text-xs font-bold text-amber-500 uppercase tracking-wider mb-3">MVP Rescue Protocol</h4>
                 <ul className="space-y-2 text-sm text-amber-200/80">
                   {goal.rescueActions.map((action, i) => (
                     <li key={i} className="flex gap-2 items-start">
                       <span className="text-amber-500 font-bold mt-0.5">•</span>
                       <span className="leading-tight">{action}</span>
                     </li>
                   ))}
                 </ul>
              </div>
           )}

           {goal.timelineProjections && (
             <div className="pt-4 border-t border-slate-800 mt-6">
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-4">Future Timeline</h4>
                <div className="space-y-4">
                  {goal.timelineProjections.map((proj, i) => (
                    <div key={i} className="flex flex-col gap-1 text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-slate-300">{proj.scenario}</span>
                        <span className={`font-mono font-bold ${proj.probability > 70 ? 'text-emerald-400' : proj.probability > 40 ? 'text-yellow-400' : 'text-rose-400'}`}>{proj.probability}% success</span>
                      </div>
                      <p className="text-slate-500 leading-relaxed">{proj.description}</p>
                    </div>
                  ))}
                </div>
             </div>
           )}
         </div>
      </div>

      {/* Action Decomposition / Tasks (lg:col-span-8) */}
      <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col relative">
         {isReplanning && (
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm z-10 rounded-3xl flex flex-col items-center justify-center">
             <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full mb-3" />
             <p className="text-xs font-bold uppercase tracking-widest text-indigo-400 animate-pulse">Recalculating Plan...</p>
           </div>
         )}
         <div className="flex items-center justify-between mb-6">
           <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">AI Goal Decomposition</h3>
           <span className="text-[10px] bg-slate-800 px-2 py-1 rounded text-slate-500 uppercase font-mono">{pendingTasks.length} Remaining</span>
         </div>

         {pendingTasks.length === 0 && completedTasks.length > 0 && (
           <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-8 flex flex-col items-center justify-center text-center mb-8">
             <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4">
               <Target className="w-8 h-8 text-emerald-400" />
             </div>
             <h3 className="text-2xl font-bold text-emerald-400 mb-2">Mission Accomplished</h3>
             <p className="text-slate-300 text-sm max-w-md mb-6">
               You've successfully completed all tasks for this objective. The AI agent has marked this mission as closed.
             </p>
           </div>
         )}
         
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           {pendingTasks.map((task) => (
              <TaskCard 
                key={task.id} 
                task={task} 
                onToggle={onToggleTask}
                onToggleMissed={onToggleMissed}
                isHighestPriority={dailyPlan?.highestPriorityTaskId === task.id}
                decisionReason={goal.taskDecisions?.find(d => d.taskId === task.id)?.reason}
              />
           ))}
           {completedTasks.length > 0 && (
             <div className="col-span-full mt-4 mb-2">
               <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">Completed</h4>
             </div>
           )}
           {completedTasks.map((task) => (
              <TaskCard 
                key={task.id} 
                task={task} 
                onToggle={onToggleTask}
                onToggleMissed={onToggleMissed}
                decisionReason={goal.taskDecisions?.find(d => d.taskId === task.id)?.reason}
              />
           ))}
         </div>
      </div>

    </div>
  );
}
