import React, { useState } from 'react';
import { 
  Home, LayoutDashboard, Search, BarChart3, 
  User, ShieldCheck, LogIn, LogOut, Menu, X, Sun, Moon 
} from 'lucide-react';
import AgroLeafLogo from './AgroLeafLogo.jsx';

export default function Navbar({ activeTab, setActiveTab, farmerUser, onLogout, theme, toggleTheme, onOpenIcarModal }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loggedInNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'detection', label: 'AI Pest Detection', icon: Search },
    { id: 'profile', label: 'Farmer Profile', icon: User },
    { id: 'analytics', label: 'Model Analytics', icon: BarChart3 },
  ];

  const publicNavItems = [
    { id: 'home', label: 'Home', targetId: 'top' },
    { id: 'about', label: 'About', targetId: 'about-section' },
    { id: 'how-it-works', label: 'How It Works', targetId: 'how-it-works' },
    { id: 'features', label: 'Features', targetId: 'features-section' },
    { id: 'contact', label: 'Contact', targetId: 'contact-section' },
  ];

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const handlePublicNavClick = (targetId) => {
    setMobileMenuOpen(false);
    if (activeTab !== 'intro') {
      setActiveTab('intro');
      setTimeout(() => {
        if (targetId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 120);
    } else {
      if (targetId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0A0F1D]/95 backdrop-blur-xl border-b-2 border-emerald-500/40 dark:border-emerald-500/40 px-4 sm:px-8 py-3 transition-all shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* BRAND IDENTITY (LEFT - EXACTLY MATCHING MOCKUP) */}
        <div
          className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
          onClick={() => handlePublicNavClick('top')}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-all">
            <AgroLeafLogo className="w-6 h-6" leafColor="#15803d" stemColor="#166534" />
          </div>
          <div className="shrink-0">
            <div className="flex items-center">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white leading-none">Agro</span>
              <span className="text-lg sm:text-xl font-black tracking-tight text-[#15803d] dark:text-emerald-400 leading-none">Guard</span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-[#15803d] dark:text-emerald-400 font-extrabold leading-tight mt-0.5 whitespace-nowrap">
              Pest Detection & Smart Advisor
            </p>
          </div>
        </div>

        {/* NAVIGATION LINKS (CENTER) */}
        {farmerUser ? (
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 bg-slate-100/90 dark:bg-[#111A2E]/90 p-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-inner no-scrollbar">
            {loggedInNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs xl:text-sm font-extrabold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 !text-white shadow-md shadow-emerald-900/30 border border-emerald-400/40'
                      : 'text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/15'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0 ${isActive ? '!text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden md:flex items-center gap-6 lg:gap-8">
            {publicNavItems.map((item) => {
              const isHomeActive = item.id === 'home' && activeTab === 'intro';
              return (
                <button
                  key={item.id}
                  onClick={() => handlePublicNavClick(item.targetId)}
                  className={`text-sm font-bold transition-colors cursor-pointer ${
                    isHomeActive 
                      ? 'text-[#15803d] dark:text-emerald-400 font-extrabold' 
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#15803d] dark:hover:text-emerald-400'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* RIGHT SECTION: ICAR BADGE, THEME TOGGLE & USER PROFILE */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          
          {/* ICAR Verification Badge */}
          <button 
            onClick={onOpenIcarModal}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold shadow-sm transition-all hover:scale-105 cursor-pointer whitespace-nowrap"
            title="Click to view ICAR Verification Protocol & Guidelines"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5] shrink-0" />
            <span className="whitespace-nowrap">ICAR Verified</span>
          </button>

          {/* Light / Dark Mode Toggle Button */}
          {toggleTheme && (
            <button
              onClick={toggleTheme}
              className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 transition-all flex items-center gap-1.5 text-xs font-bold select-none shadow-sm cursor-pointer whitespace-nowrap"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline text-amber-300 whitespace-nowrap">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                  <span className="hidden sm:inline text-slate-800 font-extrabold whitespace-nowrap">Dark</span>
                </>
              )}
            </button>
          )}

          {/* Farmer User Profile State */}
          {farmerUser ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => handleTabClick('profile')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap ${
                  activeTab === 'profile'
                    ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200'
                }`}
                title="View Farmer Profile"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 !text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0 overflow-hidden">
                  {farmerUser.avatarUrl ? (
                    <img src={farmerUser.avatarUrl} alt={farmerUser.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{farmerUser.avatarEmoji || (farmerUser.name ? farmerUser.name.charAt(0).toUpperCase() : 'F')}</span>
                  )}
                </div>
                <span className="truncate max-w-[100px] hidden sm:inline font-extrabold whitespace-nowrap">{farmerUser.name}</span>
              </button>

              {onLogout && (
                <button
                  onClick={onLogout}
                  title="Log out farmer profile"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-rose-500/15 border border-slate-200/80 dark:border-white/10 hover:border-rose-500/40 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-all cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => handleTabClick('login')}
              className="py-2 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-950/20 border border-emerald-400/40 flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer hover:scale-105 active:scale-95"
            >
              <User className="w-4 h-4 text-white shrink-0" />
              <span className="whitespace-nowrap">Login</span>
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white md:hidden transition-colors cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-rose-500" /> : <Menu className="w-5 h-5 text-[#15803d] dark:text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* MOBILE OVERLAY NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200 pb-2">
          {farmerUser ? (
            loggedInNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 !text-white font-bold shadow-md border border-emerald-400/30'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? '!text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </div>
                  {isActive && <span className="w-2 h-2 rounded-full bg-white shadow-sm" />}
                </button>
              );
            })
          ) : (
            publicNavItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handlePublicNavClick(item.targetId)}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                {item.label}
              </button>
            ))
          )}
        </div>
      )}
    </header>
  );
}
