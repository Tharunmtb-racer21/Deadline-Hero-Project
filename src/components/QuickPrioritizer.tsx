import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, ListTodo, Loader2, Target, AlertCircle, Clock, ChevronRight } from 'lucide-react';

interface PrioritizedTask {
  task: string;
  priority: 'High' | 'Medium' | 'Low';
  reason: string;
}

interface PrioritizationResult {
  status: string;
  tasks: PrioritizedTask[];
  startNow: string;
}

interface QuickPrioritizerProps {
  onClose: () => void;
}

export function QuickPrioritizer({ onClose }: QuickPrioritizerProps) {
  const [taskList, setTaskList] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePrioritize = async () => {
    if (!taskList.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/quick-prioritize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskList })
      });
      
      if (!res.ok) throw new Error('Failed to prioritize tasks');
      const data = await res.json();
      setResult(data.result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex justify-between items-center p-6 pb-4 border-b border-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
              <ListTodo className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Quick Prioritizer</h2>
              <p className="text-xs text-slate-400 font-medium">Paste any list of tasks to get an instant execution plan.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 p-6 space-y-4">
          {!result ? (
            <>
              <textarea
                value={taskList}
                onChange={(e) => setTaskList(e.target.value)}
                placeholder="Paste your raw task list here... (e.g. 'Finish essay by Friday, buy groceries, reply to boss email')"
                className="w-full h-48 bg-slate-950/50 border border-slate-800 rounded-xl p-4 text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none font-mono text-sm"
              />
              {error && (
                <div className="p-3 bg-rose-500/10 text-rose-400 text-sm rounded-lg border border-rose-500/20 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </>
          ) : (
            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 whitespace-pre-wrap font-mono text-sm text-slate-300">
              {result}
            </div>
          )}
        </div>

        <div className="p-6 pt-4 border-t border-slate-800/50 bg-slate-900 flex justify-end gap-3">
          {!result ? (
            <button
              onClick={handlePrioritize}
              disabled={loading || !taskList.trim()}
              className="px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold tracking-wide rounded-xl flex items-center gap-2 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Prioritize Tasks'
              )}
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  setResult(null);
                  setTaskList('');
                }}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold tracking-wide rounded-xl transition-colors"
              >
                Start Over
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-bold tracking-wide rounded-xl transition-colors"
              >
                Done
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
