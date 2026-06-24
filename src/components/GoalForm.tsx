import React, { useState } from 'react';
import { Target, Calendar } from 'lucide-react';

interface GoalFormProps {
  onSubmit: (title: string, dueDate: string) => void;
  error?: string;
}

export function GoalForm({ onSubmit, error }: GoalFormProps) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    
    if (!title.trim()) {
      setValidationError("Please enter your objective.");
      return;
    }
    if (!dueDate) {
      setValidationError("Please select a deadline.");
      return;
    }
    
    const selectedDate = new Date(dueDate);
    if (isNaN(selectedDate.getTime())) {
      setValidationError("Please enter a valid date.");
      return;
    }
    const now = new Date();
    
    // Reset time for both to compare just the dates for "past" check
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const pickedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
    
    if (pickedDate < today) {
      setValidationError("Deadline cannot be in the past.");
      return;
    }
    
    onSubmit(title.trim(), dueDate);
  };

  return (
    <div className="max-w-xl mx-auto mt-12 bg-slate-900 rounded-3xl shadow-2xl border border-slate-800 overflow-hidden">
      <div className="p-8">
        <div className="w-12 h-12 bg-indigo-500/20 rounded-xl flex items-center justify-center mb-6 border border-indigo-500/30">
          <Target className="w-6 h-6 text-indigo-400" />
        </div>
        
        <h2 className="text-2xl font-display font-semibold text-white mb-2 tracking-tight">What's your objective?</h2>
        <p className="text-slate-400 mb-8 text-sm">
          Describe what you're trying to achieve. Our AI will decompose it into actionable, prioritized steps.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="goal-title" className="block text-sm font-bold uppercase tracking-widest text-slate-500">
              High-level Goal
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build a SaaS MVP..."
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder:text-slate-600 text-white"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="due-date" className="block text-sm font-bold uppercase tracking-widest text-slate-500">
              Deadline
            </label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-white [color-scheme:dark]"
                required
              />
            </div>
          </div>

          {(error || validationError) && (
            <div className="p-4 bg-rose-500/10 text-rose-400 rounded-xl text-sm font-medium border border-rose-500/20">
              {error || validationError}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-4 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-colors shadow-lg shadow-indigo-500/20"
          >
            Generate Execution Plan
          </button>
        </form>
      </div>
    </div>
  );
}
