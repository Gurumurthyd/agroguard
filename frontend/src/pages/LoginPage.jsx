import React from 'react';
import AuthForm from '../components/AuthForm';

export default function LoginPage({ onLoginSuccess, setActiveTab, currentFarmer }) {
  return (
    <div className="min-h-screen bg-slate-950 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-slate-950 to-slate-950 pointer-events-none" />
      <div className="w-full relative z-10">
        <AuthForm
          onLoginSuccess={onLoginSuccess}
          setActiveTab={setActiveTab}
          currentFarmer={currentFarmer}
          initialMode="login"
        />
      </div>
    </div>
  );
}
