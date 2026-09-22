import React from 'react';

export default function CropBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
      {/* 1. DUAL-MODE FOUNDATION GRADIENT */}
      {/* Light Mode: Vibrant morning agricultural field with fresh green, sky cyan, and golden dawn */}
      {/* Dark Mode: Deep nocturnal cyber-agricultural field with emerald & cyan glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/60 via-slate-50 to-teal-50/50 dark:from-[#060D18] dark:via-[#091224] dark:to-[#050A14] transition-colors duration-300" />

      {/* 2. RICH COLORFUL AMBIENT ORBS FOR VISUAL DELIGHT */}
      {/* Top Left: Emerald Lush Glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-400/15 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      {/* Top Right: Sky Blue / Cyan Sunrise Glow */}
      <div className="absolute -top-20 right-0 w-[480px] h-[480px] bg-cyan-400/15 dark:bg-cyan-500/12 rounded-full blur-3xl pointer-events-none" />
      {/* Center Field: Warm Sunlit Amber Accents */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-amber-300/10 dark:bg-amber-500/8 rounded-full blur-3xl pointer-events-none" />
      {/* Bottom Left: Teal & Mint Field */}
      <div className="absolute bottom-10 left-10 w-[500px] h-[400px] bg-teal-400/15 dark:bg-teal-500/12 rounded-full blur-3xl pointer-events-none" />
      {/* Bottom Right: Purple / Indigo Bio-Sensor Accent */}
      <div className="absolute -bottom-20 right-10 w-96 h-96 bg-indigo-400/10 dark:bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* 3. SIGNATURE SLEEK AI PEST LASER SCANNER BEAM */}
      <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500/60 dark:via-emerald-400/80 to-transparent shadow-[0_0_14px_#10b981] animate-scan-beam" />

      {/* 4. AGRICULTURAL CROP SENSING MESH / PRECISION AGRI GRID */}
      <div className="absolute inset-0 bg-[radial-gradient(#10b981_1.2px,transparent_1.2px)] [background-size:36px_36px] opacity-[0.045] dark:opacity-[0.08]" />

      {/* 5. CORNER SENSOR RADARS (Precision Farm Edge Nodes) */}
      <div className="absolute top-24 left-6 w-36 h-36 rounded-full border border-emerald-500/20 dark:border-emerald-400/25 pointer-events-none hidden lg:block" />
      <div className="absolute top-36 left-18 w-12 h-12 rounded-full border border-emerald-500/25 dark:border-emerald-400/30 pointer-events-none hidden lg:block animate-ping" />
      
      <div className="absolute bottom-20 right-8 w-48 h-48 rounded-full border border-teal-500/20 dark:border-teal-400/25 pointer-events-none hidden lg:block" />
      <div className="absolute bottom-32 right-20 w-16 h-16 rounded-full border border-teal-500/25 dark:border-teal-400/30 pointer-events-none hidden lg:block" />
    </div>
  );
}

