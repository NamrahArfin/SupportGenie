import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, Shield, Database, Sparkles, Brain, 
  Trash2, RefreshCw, Eye, Check, Cpu, Moon, Sun, Monitor
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import api from '../services/api';

export const Settings = () => {
  const { user, updatePreferences, conversations, documents, memories, loadConversations, loadDocuments, loadMemories } = useApp();
  
  // Local Settings States
  const [responseStyle, setResponseStyle] = useState(user?.preferences?.response_style || 'balanced');
  const [theme, setTheme] = useState(user?.preferences?.theme || 'dark');
  const [memoryEnabled, setMemoryEnabled] = useState(user?.preferences?.memory_enabled !== false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [wipingChats, setWipingChats] = useState(false);
  const [wipingDocs, setWipingDocs] = useState(false);

  // Save Preferences handler
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    try {
      await updatePreferences({
        theme,
        response_style: responseStyle,
        memory_enabled: memoryEnabled,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  // Bulk Wipes
  const handleClearChats = async () => {
    if (window.confirm('WIPE DATA: Are you sure you want to delete ALL conversation histories? This action is permanent.')) {
      setWipingChats(true);
      try {
        for (const c of conversations) {
          await api.deleteConversation(c.conversation_id);
        }
        await loadConversations();
        alert('All conversations cleared.');
      } catch (err) {
        alert('Failed to clear conversations.');
      } finally {
        setWipingChats(false);
      }
    }
  };

  const handleClearDocs = async () => {
    if (window.confirm('WIPE DATA: Are you sure you want to delete ALL uploaded files from the vector index? This action is permanent.')) {
      setWipingDocs(true);
      try {
        for (const d of documents) {
          await api.deleteDocument(d.document_id);
        }
        await loadDocuments();
        alert('All files removed.');
      } catch (err) {
        alert('Failed to wipe documents.');
      } finally {
        setWipingDocs(false);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto space-y-6 bg-dark-bg text-gray-100 font-sans pb-20 md:pb-6">
      
      {/* Header */}
      <div className="border-b border-dark-border pb-4">
        <h1 className="font-heading font-extrabold text-2xl text-white flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-indigo-400" />
          Settings Dashboard
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Adjust response detail scales, themes, and monitor data vault properties.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* LEFT COLUMN: Main Configurations Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="p-6 rounded-xl border border-dark-border bg-dark-panel space-y-6">
            
            {/* Theme Selector */}
            <div className="space-y-3">
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Sun className="w-4.5 h-4.5 text-indigo-400" /> Theme Mode
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { value: 'dark', label: 'Dark Mode', icon: Moon },
                  { value: 'light', label: 'Light Mode', icon: Sun },
                  { value: 'system', label: 'System Default', icon: Monitor },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = theme === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setTheme(t.value)}
                      className={`flex flex-col items-center justify-center p-4 rounded-lg border text-xs gap-2 transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400'
                          : 'bg-dark-bg border-dark-border text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AI Explanation Detail */}
            <div className="space-y-3 border-t border-dark-border/40 pt-6">
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-indigo-400" /> Response Detail Style
              </h3>
              <p className="text-xs text-gray-400 leading-normal">
                Determine the level of detail SupportGenie will output by default.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { value: 'simple', label: 'Simple', desc: 'Beginner friendly' },
                  { value: 'balanced', label: 'Balanced', desc: 'Standard conversational' },
                  { value: 'detailed', label: 'Detailed', desc: 'Comprehensive depth' },
                ].map((s) => {
                  const active = responseStyle === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setResponseStyle(s.value)}
                      className={`flex flex-col p-4 rounded-lg border text-left text-xs gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400'
                          : 'bg-dark-bg border-dark-border text-gray-400 hover:bg-gray-800/40 hover:text-gray-200'
                      }`}
                    >
                      <span className="font-bold text-white block">{s.label}</span>
                      <span className="text-[10px] text-gray-400">{s.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Memory settings toggling */}
            <div className="space-y-3 border-t border-dark-border/40 pt-6">
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Brain className="w-4.5 h-4.5 text-indigo-400" /> Persistent Memory
              </h3>
              <div className="flex items-center justify-between bg-dark-bg p-4 rounded-lg border border-dark-border">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-gray-200 block">Enable Background Memory Harvesting</span>
                  <p className="text-[10px] text-gray-400 leading-normal">
                    Let the agent parse chats and remember facts about your preferences.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memoryEnabled}
                    onChange={(e) => setMemoryEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
                </label>
              </div>
            </div>

            {/* Submit Action */}
            <div className="border-t border-dark-border/40 pt-6 flex items-center justify-between">
              {saveSuccess && (
                <div className="flex items-center gap-1 text-xs text-emerald-400">
                  <Check className="w-4 h-4" /> Preference settings saved successfully.
                </div>
              )}
              <button
                type="submit"
                disabled={saving}
                className="ml-auto px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold text-xs shadow cursor-pointer transition-all active:scale-95 flex items-center gap-1.5"
              >
                {saving ? <RefreshCw className="w-4.5 h-4.5 animate-spin" /> : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: AI Engine properties and resets */}
        <div className="space-y-6">
          
          {/* AI Engine specifications */}
          <div className="p-5 rounded-xl border border-dark-border bg-dark-panel space-y-4">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <Cpu className="w-4.5 h-4.5 text-indigo-400" /> AI System Specs
            </h3>
            <div className="space-y-3.5 text-xs">
              <div className="space-y-1 bg-gray-950/20 p-2.5 rounded border border-dark-border/60">
                <span className="text-[10px] uppercase font-bold text-indigo-400">Core Agent Engine</span>
                <p className="font-semibold text-gray-200 font-mono">pixtral-12b-2409</p>
              </div>
              <div className="space-y-1 bg-gray-950/20 p-2.5 rounded border border-dark-border/60">
                <span className="text-[10px] uppercase font-bold text-indigo-400">Embedding Engine</span>
                <p className="font-semibold text-gray-200 font-mono">mistral-embed</p>
              </div>
              <div className="space-y-1 bg-gray-950/20 p-2.5 rounded border border-dark-border/60">
                <span className="text-[10px] uppercase font-bold text-indigo-400">Local Vector Index Schema</span>
                <p className="font-semibold text-gray-200 font-mono">MongoDB + Python Cosine Matcher</p>
              </div>
            </div>
          </div>

          {/* Bulk Wipes Panel */}
          <div className="p-5 rounded-xl border border-red-500/20 bg-dark-panel space-y-4">
            <h3 className="font-heading font-bold text-sm text-red-400 flex items-center gap-2">
              <Shield className="w-4.5 h-4.5" /> Danger Zone
            </h3>
            <p className="text-[10px] text-gray-400 leading-normal">
              Permanently wipe data fields from your local device session and remote database.
            </p>
            <div className="space-y-2 text-xs">
              <button
                onClick={handleClearChats}
                disabled={wipingChats || conversations.length === 0}
                className="w-full py-2 px-4 text-left rounded-lg bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-red-400 font-semibold transition-colors flex items-center justify-between disabled:opacity-40 cursor-pointer"
              >
                <span>Clear Chats History</span>
                {wipingChats ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={handleClearDocs}
                disabled={wipingDocs || documents.length === 0}
                className="w-full py-2 px-4 text-left rounded-lg bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-red-400 font-semibold transition-colors flex items-center justify-between disabled:opacity-40 cursor-pointer"
              >
                <span>Wipe Document Indexes</span>
                {wipingDocs ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
export default Settings;
