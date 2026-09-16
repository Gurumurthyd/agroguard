import React from 'react';
import { X } from 'lucide-react';
import AuthForm from './AuthForm';

export default function FarmerAuthModal({ isOpen, onClose, onLoginSuccess, currentFarmer }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <AuthForm
          onLoginSuccess={onLoginSuccess}
          currentFarmer={currentFarmer}
          onClose={onClose}
          initialMode={currentFarmer ? 'login' : 'register'}
        />
      </div>
    </div>
  );
}
