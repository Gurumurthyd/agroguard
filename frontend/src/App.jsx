import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import ChatbotWidget from './components/ChatbotWidget.jsx';
import IntroPage from './pages/IntroPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Detection from './pages/Detection.jsx';
import FarmerProfile from './pages/FarmerProfile.jsx';
import LoginPage from './pages/LoginPage.jsx';
import Analytics from './pages/Analytics.jsx';
import { ShieldCheck, Cpu, Database, Sprout } from 'lucide-react';

const VALID_TABS = ['intro', 'dashboard', 'detection', 'profile', 'analytics', 'login'];

export default function App() {
  const [farmerUser, setFarmerUser] = useState(() => {
    const saved = localStorage.getItem('agroguard_farmer');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('agroguard_theme') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('agroguard_theme', theme);
    const root = document.documentElement;
    const body = document.body;
    if (theme === 'light') {
      root.classList.add('light');
      body.classList.add('light');
      root.classList.remove('dark');
      body.classList.remove('dark');
    } else {
      root.classList.add('dark');
      body.classList.add('dark');
      root.classList.remove('light');
      body.classList.remove('light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const [activeTab, setActiveTabState] = useState(() => {
    // 1. Check URL hash first (e.g. #detection)
    const hash = window.location.hash.replace('#', '');
    if (hash && VALID_TABS.includes(hash)) {
      return hash;
    }
    // 2. Check saved tab in localStorage
    const savedTab = localStorage.getItem('agroguard_active_tab');
    if (savedTab && VALID_TABS.includes(savedTab)) {
      return savedTab;
    }
    // 3. Fallback based on logged in status
    const savedFarmer = localStorage.getItem('agroguard_farmer');
    return savedFarmer ? 'dashboard' : 'intro';
  });

  const setActiveTab = (newTab) => {
    if (!VALID_TABS.includes(newTab)) return;
    setActiveTabState(newTab);
    localStorage.setItem('agroguard_active_tab', newTab);
    window.location.hash = newTab;
  };

  // Sync tab with browser back/forward buttons & URL hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && VALID_TABS.includes(hash) && hash !== activeTab) {
        setActiveTabState(hash);
        localStorage.setItem('agroguard_active_tab', hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeTab]);

  // Keep URL hash & localStorage in sync on activeTab update
  useEffect(() => {
    if (activeTab) {
      localStorage.setItem('agroguard_active_tab', activeTab);
      if (window.location.hash !== `#${activeTab}`) {
        window.location.hash = activeTab;
      }
    }
  }, [activeTab]);

  const [recentDetection, setRecentDetection] = useState(null);

  const handleLogout = () => {
    localStorage.removeItem('agroguard_farmer');
    localStorage.removeItem('agroguard_active_tab');
    window.location.hash = 'intro';
    setFarmerUser(null);
    setActiveTabState('intro');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col font-sans transition-colors duration-300">
      {/* Fixed Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        farmerUser={farmerUser}
        onLogout={handleLogout}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {/* Main Page Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-24 pb-20">
        {activeTab === 'intro' && (
          <IntroPage
            setActiveTab={setActiveTab}
            farmerUser={farmerUser}
          />
        )}
        {activeTab === 'login' && (
          <LoginPage
            onLoginSuccess={(user) => setFarmerUser(user)}
            setActiveTab={setActiveTab}
            currentFarmer={farmerUser}
          />
        )}
        {activeTab === 'dashboard' && (
          <Dashboard
            setActiveTab={setActiveTab}
            farmerUser={farmerUser}
            onOpenAuthModal={() => setActiveTab('login')}
          />
        )}
        {activeTab === 'detection' && (
          <Detection
            onDetectionComplete={setRecentDetection}
            farmerUser={farmerUser}
          />
        )}
        {activeTab === 'profile' && (
          <FarmerProfile
            farmerUser={farmerUser}
            onUpdateFarmerUser={(updatedUser) => {
              setFarmerUser(updatedUser);
              localStorage.setItem('agroguard_farmer', JSON.stringify(updatedUser));
            }}
            onOpenAuthModal={() => setActiveTab('login')}
            setActiveTab={setActiveTab}
            onLogout={handleLogout}
          />
        )}
        {activeTab === 'analytics' && <Analytics />}
      </main>

      {/* Minimal Clean Footer */}
      <footer className="bg-[#070B14] border-t border-[rgba(255,255,255,0.08)] py-6 px-4 sm:px-6 text-xs text-slate-400 select-none">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm">
              <Sprout className="w-4 h-4" />
            </div>
            <span className="font-bold text-white text-sm tracking-tight">AgroGuard</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400 text-xs">Pest Detection & Smart Advisory</span>
          </div>

          <div className="text-slate-500 text-xs text-center md:text-right">
            © 2026 AgroGuard Platform. Verified ICAR Advisory & YOLOv8 Edge.
          </div>
        </div>
      </footer>

      {/* Floating AI Agronomic Chatbot Assistant */}
      <ChatbotWidget recentDetection={recentDetection} />
    </div>
  );
}
