import React, { useState } from 'react';
import { 
  Sprout, Search, BarChart3, ShieldCheck, Cpu, Database, 
  ArrowRight, CheckCircle2, Zap, Sparkles, Layers, BookOpen, 
  UserPlus, LogIn, FileDown, AlertTriangle, Bug, Eye, Droplets,
  Award, ShieldAlert, CheckCircle, ExternalLink, HelpCircle, Server, Activity,
  Phone, Mail, MapPin, Clock
} from 'lucide-react';

export default function IntroPage({ setActiveTab, farmerUser }) {
  const sampleCrops = [
    {
      crop: 'Cotton',
      icon: '☁️',
      speciesCount: '20 ICAR Pest Classes',
      keyPests: 'Pink Bollworm, Cotton Aphid, Whitefly, Thrips, Spotted Bollworm, Jassid, Leaf Roller',
      filter: 'Cotton'
    },
    {
      crop: 'Rice (Paddy)',
      icon: '🌾',
      speciesCount: '20 ICAR Pest Classes',
      keyPests: 'Brown Planthopper, Leaf Folder, Stem Borer, Hispa, Gall Midge, Green Leafhopper',
      filter: 'Rice'
    },
    {
      crop: 'Tomato',
      icon: '🍅',
      speciesCount: '20 ICAR Pest Classes',
      keyPests: 'Serpentine Leafminer, Fruit Borer, Early Blight, Pinworm, Spider Mite, Hornworm',
      filter: 'Tomato'
    },
    {
      crop: 'Maize (Corn)',
      icon: '🌽',
      speciesCount: '20 ICAR Pest Classes',
      keyPests: 'Fall Armyworm, Stem Borer, Corn Earworm, Cutworm, Flea Beetle, Webworm',
      filter: 'Maize'
    }
  ];

  const scrollToFeatures = () => {
    const el = document.getElementById('features-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToContact = () => {
    const el = document.getElementById('contact-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="space-y-16 animate-in fade-in duration-300">
      
      {/* ========================================================================= */}
      {/* 1. HERO SECTION WITH FULL AGRICULTURAL FIELD BACKGROUND (FULL PAGE STRETCH) */}
      {/* ========================================================================= */}
      <section className="relative w-full overflow-hidden min-h-[640px] sm:min-h-[700px] lg:min-h-[740px] flex items-center bg-slate-950 transition-all border-b border-emerald-900/40 shadow-2xl">
        
        {/* Full-width Background Image: Young Indian agronomist in lush green crop field */}
        <div 
          className="absolute inset-0 bg-no-repeat bg-cover bg-center lg:bg-[center_right] select-none"
          style={{ backgroundImage: `url('/assets/farmer_young_hero.jpg?v=5')` }}
        />

        {/* Cinematic dark tint overlay across the left for razor-sharp text legibility directly over the green field */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 via-60% to-black/10 pointer-events-none" />

        {/* Content Container: Positioned directly on top of the image */}
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 relative z-10 py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl lg:max-w-3xl space-y-6 text-left">
          
          {/* Subtitle Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/60 border border-emerald-400/50 text-emerald-300 text-xs sm:text-sm font-extrabold shadow-xl backdrop-blur-md">
            <Sprout className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>AI for Healthy Crops • ICAR Verified Diagnostic Engine</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
            Healthy Crops. <br />
            <span className="text-emerald-400 drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
              Better Tomorrow.
            </span>
          </h1>

          {/* Simple, Clear, Project-Specific Information directly on the image */}
          <p className="text-base sm:text-lg text-slate-100 font-semibold leading-relaxed max-w-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            <strong className="text-white font-black">AgroGuard</strong> is a lightweight, edge-optimized AI crop diagnostic system built for Indian agriculture. Simply upload a field leaf photo to detect economic pests across <strong className="text-emerald-300 font-black">Cotton, Rice, Tomato, and Maize</strong> in 18.5 milliseconds, with verified ICAR chemical dosages and eco-friendly biological remedies.
          </p>

          {/* 3 Circular Feature Badges */}
          <div className="flex flex-wrap items-center gap-6 sm:gap-8 pt-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full border-2 border-emerald-400 text-emerald-300 flex items-center justify-center bg-black/65 shadow-xl shrink-0 backdrop-blur-md">
                <Zap className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                Instant<br />Detection
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full border-2 border-emerald-400 text-emerald-300 flex items-center justify-center bg-black/65 shadow-xl shrink-0 backdrop-blur-md">
                <Sprout className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                ICAR Approved<br />Treatment
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full border-2 border-emerald-400 text-emerald-300 flex items-center justify-center bg-black/65 shadow-xl shrink-0 backdrop-blur-md">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                Accurate &<br />Reliable
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-4 pt-3">
            <button
              onClick={() => setActiveTab('login')}
              className="py-3.5 px-8 text-sm sm:text-base font-extrabold text-white bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 shadow-2xl shadow-black/60 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2 rounded-xl border border-emerald-400/40"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={scrollToFeatures}
              className="py-3.5 px-8 text-sm sm:text-base font-extrabold text-white bg-black/60 hover:bg-emerald-500/20 border-2 border-emerald-400 rounded-xl shadow-2xl backdrop-blur-md hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span>Learn More</span>
            </button>
          </div>
        </div>
        </div>
      </section>

      {/* Main Content Sections wrapped in centered container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 pt-6">

      {/* ========================================================================= */}
      {/* 2. DIAGNOSTIC KNOWLEDGE BASE */}
      {/* ========================================================================= */}
      <section id="features-section" className="glass-card p-6 sm:p-8 bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-emerald-500/20 shadow-xl rounded-3xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <span className="badge-success text-[11px] font-black uppercase tracking-wider">
              Diagnostic Knowledge Base
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              80 Pest Species Across 4 Primary Indian Staples
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
              Comprehensive ICAR-standard pest identification database covering Rice, Cotton, Tomato, and Maize crops.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              onClick={() => setActiveTab('detection')}
              className="btn-primary py-2.5 px-4 text-xs font-bold cursor-pointer flex items-center gap-2"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Launch Live Scanner</span>
            </button>
          </div>
        </div>

        {/* 4 Crop Knowledge Base Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sampleCrops.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl border bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 flex flex-col justify-between space-y-4 hover:border-emerald-500/50 transition-all hover:shadow-lg group"
            >
              <div className="space-y-2">
                <div className="text-3xl mb-1">{item.icon}</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white">{item.crop}</div>
                <span className="inline-block text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                  {item.speciesCount}
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                  <strong className="text-slate-800 dark:text-slate-200 font-semibold">Key Pests:</strong> {item.keyPests}
                </p>
              </div>

              <button
                onClick={() => setActiveTab('detection')}
                className="w-full py-2 px-3 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600"
              >
                <span>Scan {item.crop.split(' ')[0]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. CONTACT & ICAR HELPLINE (ACCESSED VIA NAVBAR 'CONTACT') */}
      {/* ========================================================================= */}
      <section id="contact-section" className="glass-card p-8 bg-white/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-lg rounded-3xl space-y-6">
        <div className="text-center space-y-2">
          <span className="badge-success text-xs font-black uppercase tracking-wider">Farmer Assistance</span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">ICAR Krishi Vigyan & Support</h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
            Direct agronomist channels, toll-free advisory, and regional extension support for all registered Indian farmers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-[#15803d] dark:text-emerald-400 flex items-center justify-center font-bold">
              <Phone className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Kisan Toll-Free Helpline</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              1800-180-1551 (All Indian Regional Languages • Mon-Sat 6 AM to 10 PM)
            </p>
            <span className="inline-block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Free Government Service</span>
          </div>

          <div className="p-5 rounded-2xl bg-teal-500/10 border border-teal-500/20 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold">
              <Mail className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">AgroGuard Agronomist Desk</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              support@agroguard.icar.gov.in (Official technical & model verification desk)
            </p>
            <span className="inline-block text-[11px] font-bold text-teal-700 dark:text-teal-300">Responds in &lt; 2 hours</span>
          </div>

          <div className="p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 flex items-center justify-center font-bold">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">ICAR KVK Extension Hubs</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              Connected to 731 Krishi Vigyan Kendras across all 28 Indian states.
            </p>
            <span className="inline-block text-[11px] font-bold text-cyan-700 dark:text-cyan-300">Verified Field Stations</span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. BOTTOM CALL TO ACTION BANNER */}
      {/* ========================================================================= */}
      <section className="glass-elevated p-8 sm:p-10 text-center space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-emerald-500/40 relative overflow-hidden shadow-xl rounded-3xl">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 shadow-xl">
          <Sprout className="w-7 h-7" />
        </div>

        <div className="space-y-2 max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Ready to Protect Your Harvest?
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium">
            Join thousands of smart farmers using AgroGuard for instant diagnosis, ICAR advisory, and cloud scan tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setActiveTab('login')}
            className="btn-primary py-3.5 px-8 text-xs font-black shadow-lg cursor-pointer rounded-xl flex items-center gap-2"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => setActiveTab('detection')}
            className="py-3.5 px-7 text-xs font-bold text-slate-900 dark:text-emerald-300 bg-slate-100/80 dark:bg-emerald-500/10 hover:bg-emerald-500/20 border-2 border-emerald-500/60 dark:border-emerald-400/60 rounded-xl shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
          >
            <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Try Instant Leaf Scan</span>
          </button>
        </div>
      </section>

      </div>
    </div>
  );
}
