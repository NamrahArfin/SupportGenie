import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/LandingPage';
import Workspace from './pages/Workspace';
import Documents from './pages/Documents';
import Memory from './pages/Memory';
import Settings from './pages/Settings';
import AuthPage from './pages/AuthPage';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useApp();
  
  React.useEffect(() => {
    // Theme sync has been moved to AppRoutes to apply globally
  }, []);
  
  if (loading.user) {
    return <div className="min-h-screen bg-dark-bg flex items-center justify-center text-gray-400">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  return children;
};

const AppRoutes = () => {
  const { user } = useApp();

  React.useEffect(() => {
    // Fallback to localStorage if user is not logged in (so public pages match)
    const savedTheme = localStorage.getItem('supportgenie_theme') || 'dark';
    const activeTheme = user?.preferences?.theme || savedTheme;
    
    if (activeTheme === 'light') {
      document.documentElement.classList.add('light');
      localStorage.setItem('supportgenie_theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      localStorage.setItem('supportgenie_theme', 'dark');
    }
  }, [user?.preferences?.theme]);

  return (
    <Routes>
      {/* Public views */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      
      {/* Protected Dashboard views */}
      <Route 
        path="/workspace" 
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <Workspace />
            </DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/documents" 
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <Documents />
            </DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/memory" 
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <Memory />
            </DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/settings" 
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <Settings />
            </DashboardLayout>
          </ProtectedRoute>
        } 
      />
      
      {/* Catch-all redirection to landing */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
