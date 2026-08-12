import React, { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutDashboard, FileText, Brain, Settings, Database, Activity, HelpCircle, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import api from '../services/api';

export const DashboardLayout = ({ children }) => {
  const { memories, documents, logoutUser } = useApp();
  const location = useLocation();
  const [health, setHealth] = useState({ database: 'checking', mistral_api: 'checking' });
  const [isNavOpen, setIsNavOpen] = useState(true);

  // Periodically check api connection health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await api.getHealth();
        setHealth(res);
      } catch (err) {
        setHealth({ database: 'offline', mistral_api: 'error' });
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { to: '/workspace', label: 'Workspace', icon: LayoutDashboard },
    { to: '/documents', label: 'Documents', icon: FileText, badge: documents?.length },
    { to: '/memory', label: 'Memory', icon: Brain, badge: memories?.length },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] w-screen bg-dark-bg text-gray-100 overflow-hidden font-sans">
      {/* LEFT COLUMN: Sidebar Navigation */}
      <motion.aside 
        initial={false}
        animate={{ width: isNavOpen ? 256 : 80 }}
        className="hidden md:flex bg-dark-panel border-r border-dark-border flex-col justify-between shrink-0 z-10"
      >
        <div className="overflow-hidden">
          {/* Brand/Logo Area */}
          <div className="p-4 border-b border-dark-border flex items-center justify-between h-20">
            {isNavOpen ? (
              <Link to="/" className="flex items-center group min-w-[150px]">
                <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center bg-black">
                  <img src="/logo.png" alt="SupportGenie" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                </div>
              </Link>
            ) : (
              <Link to="/" className="w-10 h-10 mx-auto rounded-full flex items-center justify-center hover:scale-105 transition-transform duration-200 shrink-0 overflow-hidden bg-black">
                <img src="/logo.png" alt="SupportGenie" className="h-full w-full object-cover" />
              </Link>
            )}
            
            {/* Toggle Button */}
            <button 
              onClick={() => setIsNavOpen(!isNavOpen)}
              className={`p-1.5 rounded-lg hover:bg-gray-800 text-gray-500 hover:text-gray-300 transition-colors ${!isNavOpen && 'hidden'}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={!isNavOpen ? item.label : undefined}
                  className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                      : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200 border border-transparent'
                  } ${isNavOpen ? 'justify-between' : 'justify-center px-0'}`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-indigo-400' : 'text-gray-400'}`} />
                    {isNavOpen && <span className="whitespace-nowrap">{item.label}</span>}
                  </div>
                  {isNavOpen && item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-800 text-gray-400 border border-dark-border shrink-0">
                      {item.badge}
                    </span>
                  )}
                  {/* Floating Badge in collapsed mode */}
                  {!isNavOpen && item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute right-4 w-2 h-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500"></span>
                  )}
                </NavLink>
              );
            })}
            
            {/* Logout Button */}
            <button
              onClick={logoutUser}
              title={!isNavOpen ? 'Logout' : undefined}
              className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 text-red-400 hover:bg-red-500/10 border border-transparent cursor-pointer ${isNavOpen ? 'justify-start' : 'justify-center px-0'}`}
            >
              <div className="flex items-center gap-3">
                <LogOut className="w-5 h-5 shrink-0 text-red-400" />
                {isNavOpen && <span className="whitespace-nowrap">Logout</span>}
              </div>
            </button>
          </nav>
        </div>

        {/* Backend health & Status Monitor */}
        <div className="p-4 border-t border-dark-border bg-gray-950/20 text-xs flex flex-col justify-center min-h-[100px] overflow-hidden">
          {isNavOpen ? (
            <div className="space-y-3 w-full">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                  System Monitor
                </span>
                <button 
                  onClick={() => setIsNavOpen(false)}
                  className="p-1 hover:bg-gray-800 rounded text-gray-500 hover:text-gray-300 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Database</span>
                  <span className="flex items-center gap-1.5 font-medium text-gray-300">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        health.database === 'healthy' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
                      }`}
                    />
                    {health.database === 'healthy' ? 'MongoDB Connected' : 'Offline'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Mistral Engine</span>
                  <span className="flex items-center gap-1.5 font-medium text-gray-300">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        health.mistral_api === 'configured' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
                      }`}
                    />
                    {health.mistral_api === 'configured' ? 'Active' : 'Unconfigured'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 w-full">
               <button 
                onClick={() => setIsNavOpen(true)}
                className="p-1.5 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="flex flex-col gap-3">
                <div title={health.database === 'healthy' ? 'Database Connected' : 'Database Offline'} className={`w-2.5 h-2.5 rounded-full ${health.database === 'healthy' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                <div title={health.mistral_api === 'configured' ? 'Mistral Active' : 'Mistral Offline'} className={`w-2.5 h-2.5 rounded-full ${health.mistral_api === 'configured' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              </div>
            </div>
          )}
        </div>
      </motion.aside>

      {/* RIGHT COLUMN: Content Panel */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-dark-bg">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden bg-dark-panel border-t border-dark-border flex justify-around items-center px-2 py-3 z-50 shrink-0 shadow-lg shadow-black">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-1.5 p-1 rounded-lg transition-colors ${
                isActive ? 'text-indigo-400' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 w-3.5 h-3.5 bg-indigo-600 text-[9px] font-bold text-white rounded-full flex items-center justify-center border border-dark-panel">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
            </NavLink>
          );
        })}
        
        {/* Mobile Logout Button */}
        <button
          onClick={logoutUser}
          className="flex flex-col items-center gap-1.5 p-1 rounded-lg transition-colors text-red-500 hover:text-red-400"
        >
          <div className="relative">
            <LogOut className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-medium tracking-wide">Logout</span>
        </button>
      </nav>
    </div>
  );
};
export default DashboardLayout;
