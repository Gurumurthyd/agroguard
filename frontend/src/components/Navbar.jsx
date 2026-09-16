import React, { useState } from 'react';
import { 
  Sprout, Home, LayoutDashboard, Search, BarChart3, 
  User, ShieldCheck, LogIn, LogOut, Menu, X, Sun, Moon 
} from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, farmerUser, onLogout, theme, toggleTheme }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'intro', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'detection', label: 'AI Pest Detection', icon: Search },
    { id: 'profile', label: 'Farmer Profile', icon: User },
    { id: 'analytics', label: 'Model Reports', icon: BarChart3 },
  ];

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 dark:bg-[#0A0F1D]/90 backdrop-blur-xl border-b border-slate-200 dark:border-[rgba(255,255,255,0.08)] px-4 sm:px-6 py-2.5 transition-all shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6">
        
        {/* BRAND IDENTITY (LEFT) */}
        <div
          className="flex items-center gap-3 cursor-pointer group select-none shrink-0"
          onClick={() => handleTabClick('intro')}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 flex items-center justify-center shadow-md shadow-emerald-950/40 border border-white/20 group-hover:scale-105 transition-all">
            <Sprout className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg sm:text-xl font-black tracking-tight">
                <span className="text-emerald-500">Agro</span>
                <span className="text-slate-800 dark:text-white">Guard</span>
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight">
              Pest Detection & Smart Advisory
            </p>
          </div>
        </div>

        {/* DESKTOP NAVIGATION TABS (CENTER ALIGNED FOR XL SCREENS) */}
        <nav className="hidden xl:flex items-center gap-1 bg-slate-100/90 dark:bg-[#111A2E]/90 p-1.5 rounded-xl border border-slate-200 dark:border-[rgba(255,255,255,0.08)] shadow-inner">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 !text-white shadow-md shadow-emerald-950/40 border border-emerald-400/30 font-bold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? '!text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* LAPTOP NAVIGATION TABS (COMPACT FOR LG SCREENS) */}
        <nav className="hidden lg:flex xl:hidden items-center gap-1 bg-slate-100/90 dark:bg-[#111A2E]/90 p-1 rounded-xl border border-slate-200 dark:border-[rgba(255,255,255,0.08)] shadow-inner">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                title={item.label}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 !text-white shadow-md shadow-emerald-950/40 border border-emerald-400/30 font-bold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? '!text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* RIGHT SECTION: USER, THEME TOGGLE & ICAR BADGE */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* ICAR Verification Badge */}
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>ICAR Verified</span>
          </div>

          {/* Light / Dark Mode Toggle Button */}
          {toggleTheme && (
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-slate-300 transition-all flex items-center gap-1.5 text-xs font-semibold select-none shadow-sm cursor-pointer"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline text-amber-300">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-cyan-600" />
                  <span className="hidden sm:inline text-slate-700 font-bold">Dark</span>
                </>
              )}
            </button>
          )}

          {/* Farmer User Profile State */}
          {farmerUser ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTabClick('profile')}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  activeTab === 'profile'
                    ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-700 dark:text-emerald-300 shadow-md'
                    : 'bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-slate-200'
                }`}
                title="Farmer Profile Details"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 !text-white flex items-center justify-center font-bold text-[11px] shadow-sm">
                  {farmerUser.name ? farmerUser.name.charAt(0).toUpperCase() : 'F'}
                </div>
                <span className="truncate max-w-[100px] hidden sm:inline font-bold text-slate-800 dark:text-slate-200">{farmerUser.name}</span>
              </button>

              {onLogout && (
                <button
                  onClick={onLogout}
                  title="Log out farmer profile"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-rose-500/15 border border-slate-200 dark:border-[var(--border-hairline)] hover:border-rose-500/40 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => handleTabClick('login')}
              className="btn-primary py-2 px-3.5 text-xs font-bold shadow-lg flex items-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-200" />
              <span>Farmer Login</span>
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white lg:hidden transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-rose-500" /> : <Menu className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* MOBILE OVERLAY NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-3 pt-3 border-t border-slate-200 dark:border-[var(--border-hairline)] space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200 pb-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 !text-white font-bold shadow-md border border-emerald-400/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? '!text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && <span className="w-2 h-2 rounded-full bg-white shadow-sm" />}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
