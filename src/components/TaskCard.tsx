import React from 'react';
import { Task } from '../types';
import { motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  onToggle: (id: string) => void;
  onToggleMissed?: (id: string) => void;
  isHighestPriority?: boolean;
  decisionReason?: string;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onToggle, onToggleMissed, isHighestPriority, decisionReason }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`flex items-start gap-3 p-4 rounded-2xl transition-all border ${
        task.dropped
          ? 'bg-slate-900/50 border-slate-800/30 opacity-40 hover:opacity-80'
          : task.completed 
          ? 'bg-slate-800/20 border-slate-800/50 opacity-60 hover:opacity-100' 
          : isHighestPriority 
            ? 'bg-indigo-500/10 border-indigo-500/30 shadow-lg shadow-indigo-500/5' 
            : task.isCriticalPath
              ? 'bg-fuchsia-500/5 border-fuchsia-500/30 hover:bg-fuchsia-500/10 shadow-lg shadow-fuchsia-500/5'
              : 'bg-slate-800/30 border-slate-700/50 hover:bg-slate-800/50'
      }`}
    >
      <button
        onClick={() => !task.dropped && onToggle(task.id)}
        disabled={task.dropped}
        className={`w-5 h-5 mt-0.5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${
          task.dropped
            ? 'border-2 border-slate-700 bg-slate-800/50 cursor-not-allowed'
            : task.completed 
            ? 'bg-indigo-500 border border-indigo-500' 
            : isHighestPriority
              ? 'border-2 border-indigo-400 hover:bg-indigo-400/20'
              : 'border-2 border-slate-600 hover:border-indigo-400'
        }`}
      >
        {task.completed && <CheckCircle2 className="w-4 h-4 text-white stroke-[3]" />}
      </button>

      <div className="flex-1 min-w-0 pr-2">
        <div className="flex items-center gap-2 mb-1">
          <p className={`text-sm font-semibold truncate ${task.dropped || task.completed ? 'line-through text-slate-400' : task.missed ? 'text-rose-400' : 'text-slate-200'}`}>
            {task.title}
          </p>
          {task.dropped && (
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 bg-slate-800/50 px-1.5 py-0.5 rounded border border-slate-700">
              Dropped
            </span>
          )}
          {task.isEssential && !task.completed && !task.missed && !task.dropped && (
            <span className="text-[9px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
              Essential
            </span>
          )}
          {task.isCriticalPath && !task.completed && !task.dropped && (
            <span className="text-[9px] font-bold uppercase tracking-widest text-fuchsia-500 bg-fuchsia-500/10 px-1.5 py-0.5 rounded border border-fuchsia-500/20">
              Critical Path
            </span>
          )}
          {task.missed && !task.completed && !task.dropped && (
            <span className="text-[9px] font-bold uppercase tracking-widest text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
              Missed
            </span>
          )}
        </div>
        <p className={`text-[10px] tracking-wider uppercase font-mono ${task.dropped || task.completed ? 'text-slate-500' : task.missed ? 'text-rose-500/70' : 'text-slate-400'}`}>
          {task.dropped ? 'Removed from Scope' : task.completed ? 'Completed' : `Est: ${task.effortHours}h • Priority: ${task.priority}`}
        </p>
        {decisionReason && (
          <p className="mt-2 text-xs italic text-slate-400 bg-slate-900/50 p-2 rounded-lg border border-slate-800">
            <span className="font-semibold text-amber-500/80 mr-1">AI CTO:</span>
            {decisionReason}
          </p>
        )}
      </div>
      
      {!task.completed && !task.dropped && (
        <button
          onClick={() => onToggleMissed?.(task.id)}
          title="Mark as Missed/Delayed"
          className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded border transition-colors flex-shrink-0 ${
            task.missed 
              ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' 
              : 'text-slate-500 border-slate-700 hover:text-rose-400 hover:border-rose-500/50 hover:bg-rose-500/10'
          }`}
        >
          {task.missed ? 'Missed' : 'Delay'}
        </button>
      )}
    </motion.div>
  );
}
