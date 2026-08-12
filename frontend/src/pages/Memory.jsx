import React, { useState } from 'react';
import { 
  Brain, Trash2, Plus, Sparkles, Filter, Database, 
  HelpCircle, Trash, RefreshCw, CheckCircle, AlertTriangle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ParticleField3D from '../components/ParticleField3D';

export const Memory = () => {
  const { memories, addMemory, deleteMemory, clearMemories } = useApp();
  
  // Local Form states
  const [inputText, setInputText] = useState('');
  const [category, setCategory] = useState('preferences');
  const [filterCategory, setFilterCategory] = useState('all');
  const [submitting, setSubmitting] = useState(false);

  const categories = [
    { value: 'personal', label: 'Personal (Name, background)' },
    { value: 'preferences', label: 'Preferences (Style, formatting)' },
    { value: 'learning', label: 'Learning (Topics studying, syllabus)' },
    { value: 'career', label: 'Career (Target jobs, resume context)' },
    { value: 'goals', label: 'Goals (Deadlines, exam schedules)' },
  ];

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    setSubmitting(true);
    try {
      await addMemory(inputText, category);
      setInputText('');
    } catch (err) {
      alert('Failed to save memory.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('WARNING: Are you sure you want to delete all long-term memories? This will reset the AI agent context and cannot be undone.')) {
      try {
        await clearMemories();
      } catch (err) {
        alert('Failed to clear memories.');
      }
    }
  };

  const filteredMemories = filterCategory === 'all' 
    ? memories 
    : memories.filter((m) => m.category === filterCategory);

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-dark-bg font-sans">
      <ParticleField3D />
      <div className="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto space-y-6 text-gray-100 pb-20 md:pb-6 relative z-10">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-dark-border pb-4 gap-4">
        <div>
          <h1 className="font-heading font-extrabold text-2xl text-white flex items-center gap-2">
            <Brain className="w-7 h-7 text-indigo-400" />
            Agent Memory Controls
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Review and adjust what SupportGenie remembers about you. Long-term details are injected into prompts automatically.
          </p>
        </div>
        {memories.length > 0 && (
          <div>
            <button
              onClick={handleClearAll}
              className="px-4 py-2 border border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-lg shadow transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash className="w-3.5 h-3.5" />
              Clear All Memory
            </button>
          </div>
        )}
      </div>

      {/* Info Card Explaining Memory Extraction */}
      <div className="p-4 rounded-xl bg-indigo-600/5 border border-indigo-500/15 flex gap-3 text-xs leading-relaxed text-indigo-300">
        <Sparkles className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5 animate-pulse" />
        <div>
          <strong className="text-white block mb-0.5">How Memory Harvesting Works</strong>
          SupportGenie analyzes conversation turns in the background. If you state things like <span className="italic text-indigo-200">"Remember that I prefer Java"</span>, the agent isolates that statement, categorizes it, and saves it here. You can also add or remove items manually.
        </div>
      </div>

      {/* Grid: Form and Filter list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Manually Add Memory Panel */}
        <div className="p-5 rounded-xl border border-dark-border bg-dark-panel space-y-4">
          <h3 className="font-heading font-bold text-sm text-white">
            Add Memory Manually
          </h3>
          <form onSubmit={handleAdd} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-gray-400 font-medium">Memory Text</label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="e.g. 'I am preparing for an AWS Developer interview next month.'"
                className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg focus:outline-none focus:border-indigo-500/50 resize-none h-[90px] text-gray-200"
                required
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-gray-400 font-medium">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg focus:outline-none focus:border-indigo-500/50 text-gray-300"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || !inputText.trim()}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Save Memory
            </button>
          </form>
        </div>

        {/* Memories Explorer Panel */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Category Filter Toolbar */}
          <div className="flex flex-wrap gap-1.5 items-center border-b border-dark-border/40 pb-3">
            <span className="text-xs text-gray-500 mr-2 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Filter by:
            </span>
            <button
              onClick={() => setFilterCategory('all')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                filterCategory === 'all'
                  ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400'
                  : 'bg-dark-panel/40 border-dark-border text-gray-400 hover:text-gray-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setFilterCategory(cat.value)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  filterCategory === cat.value
                    ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400'
                    : 'bg-dark-panel/40 border-dark-border text-gray-400 hover:text-gray-200'
                }`}
              >
                {cat.value.charAt(0).toUpperCase() + cat.value.slice(1)}
              </button>
            ))}
          </div>

          {/* Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMemories.length === 0 ? (
              <div className="col-span-full text-center py-16 text-gray-500 space-y-2 border border-dashed border-dark-border rounded-xl">
                <Database className="w-8 h-8 text-gray-700 mx-auto" />
                <div className="text-xs">No memories matching this filter.</div>
              </div>
            ) : (
              filteredMemories.map((mem) => (
                <div
                  key={mem.memory_id}
                  className="p-4 rounded-xl border border-dark-border bg-dark-panel/60 hover:bg-gray-950/20 transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[9px] font-bold uppercase tracking-wider text-indigo-400">
                        {mem.category}
                      </span>
                      <button
                        onClick={() => deleteMemory(mem.memory_id)}
                        className="p-1 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Memory"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-200 italic leading-relaxed">
                      "{mem.text}"
                    </p>
                  </div>
                  
                  <div className="text-[9px] text-gray-500 mt-4 text-right">
                    Saved {new Date(mem.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      </div>
    </div>
  );
};
export default Memory;
