import React from 'react';
import { 
  Sprout, Search, BarChart3, Image, ShieldCheck, Cpu, Database, 
  ArrowRight, CheckCircle2, Zap, Sparkles, Layers, BookOpen, UserPlus, LogIn
} from 'lucide-react';

export default function IntroPage({ setActiveTab, farmerUser }) {
  return (
    <div className="space-y-16 py-4 animate-in fade-in duration-300">
      
      {/* ========================================================================= */}
      {/* 1. HERO SECTION */}
      {/* ========================================================================= */}
      <section className="relative text-center space-y-6 pt-4 pb-8 max-w-4xl mx-auto">
        {/* Top Floating Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold shadow-lg shadow-emerald-950/40 animate-pulse">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Next-Gen Smart Precision Agriculture 2.0</span>
        </div>

        {/* Hero Main Headline */}
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
          AI Pest Detection & <br />
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
            ICAR Verified Agronomic Advisory
          </span>
        </h1>

        {/* Subtitle / Description */}
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          AgroGuard leverages trained **YOLOv8 computer vision models** to instantly identify crop pest infestations and recommend official ICAR pesticide treatments with exact dosage per acre for Cotton, Rice, Tomato, and Maize.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            onClick={() => setActiveTab(farmerUser ? 'detection' : 'login')}
            className="btn-primary py-3.5 px-6 text-sm font-bold shadow-xl shadow-emerald-950/80 hover:scale-105 transition-all"
          >
            <Search className="w-4 h-4" />
            <span>Launch AI Pest Detector</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className="btn-secondary py-3.5 px-6 text-sm font-semibold hover:scale-105 transition-all"
          >
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <span>View Model Analytics</span>
          </button>
        </div>

        {/* Live System Specs Bar */}
        <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
          <div className="glass-card p-3 text-center border-emerald-500/20">
            <div className="text-xs text-slate-400 font-medium">YOLO Model</div>
            <div className="text-sm font-bold text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>YOLOv8 Real</span>
            </div>
          </div>

          <div className="glass-card p-3 text-center border-teal-500/20">
            <div className="text-xs text-slate-400 font-medium">Advisory Standard</div>
            <div className="text-sm font-bold text-teal-300 flex items-center justify-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>ICAR Certified</span>
            </div>
          </div>

          <div className="glass-card p-3 text-center border-cyan-500/20">
            <div className="text-xs text-slate-400 font-medium">Inference Latency</div>
            <div className="text-sm font-bold text-cyan-300 flex items-center justify-center gap-1 mt-0.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>~35ms / Image</span>
            </div>
          </div>

          <div className="glass-card p-3 text-center border-emerald-500/20">
            <div className="text-xs text-slate-400 font-medium">Database Sync</div>
            <div className="text-sm font-bold text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
              <Database className="w-3.5 h-3.5 text-cyan-400" />
              <span>MongoDB Atlas</span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. THREE KEY PILLARS / FEATURES */}
      {/* ========================================================================= */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Comprehensive Smart Farming Architecture
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
            From edge computer vision to official agricultural research advisory.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="glass-card glass-card-hover p-6 space-y-4 relative overflow-hidden">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shadow-inner">
              <Search className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Instant AI Pest Detection</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Upload leaf photographs from your mobile camera or desktop. The model detects bounding boxes, calculates confidence scores, and measures infected leaf surface area.
              </p>
            </div>
            <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <span>YOLOv8 Edge Engine</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 2 */}
          <div className="glass-card glass-card-hover p-6 space-y-4 relative overflow-hidden">
            <div className="w-12 h-12 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center shadow-inner">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">ICAR Verified Advisory</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Get exact chemical pesticide names, active ingredients, dosage per acre, mixing instructions, and eco-friendly organic bio-control alternatives directly from ICAR.
              </p>
            </div>
            <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-teal-300">
              <span>Official Guidelines</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 3 */}
          <div className="glass-card glass-card-hover p-6 space-y-4 relative overflow-hidden">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shadow-inner">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Model Metrics & ONNX</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Inspect transparent performance reports including mAP@0.5, precision-recall curves, loss convergence, per-class metrics, and quantized ONNX INT8 benchmarks.
              </p>
            </div>
            <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-cyan-400">
              <span>Transparent AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. HOW IT WORKS (3 SIMPLE STEPS) */}
      {/* ========================================================================= */}
      <section className="glass-card p-8 space-y-8 border-emerald-500/20">
        <div className="text-center space-y-2">
          <span className="badge-success text-xs font-bold uppercase tracking-wider">Simple Workflow</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">How AgroGuard Works</h2>
          <p className="text-xs sm:text-sm text-slate-400">3 quick steps to diagnose and treat crop pest infestations.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {/* Step 1 */}
          <div className="flex flex-col items-center text-center space-y-3 p-4">
            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-bold text-lg flex items-center justify-center shadow-lg shadow-emerald-950/60 border border-emerald-400/40">
              1
            </div>
            <h3 className="text-base font-bold text-white">Upload Crop Photo</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Take or upload a clear photo of the infected crop leaf from your field.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center space-y-3 p-4">
            <div className="w-12 h-12 rounded-full bg-teal-600 text-white font-bold text-lg flex items-center justify-center shadow-lg shadow-teal-950/60 border border-teal-400/40">
              2
            </div>
            <h3 className="text-base font-bold text-white">Instant AI Detection</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              YOLOv8 scans the image, locates pest bounding boxes, and calculates severity.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center space-y-3 p-4">
            <div className="w-12 h-12 rounded-full bg-cyan-600 text-white font-bold text-lg flex items-center justify-center shadow-lg shadow-cyan-950/60 border border-cyan-400/40">
              3
            </div>
            <h3 className="text-base font-bold text-white">Apply ICAR Advisory</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              View official pesticide spray dosages, active chemical ingredients, and organic remedies.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. SUPPORTED CROPS & PESTS */}
      {/* ========================================================================= */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-white">Supported Crops & Target Pests</h2>
          <p className="text-xs text-slate-400">Pre-trained detection models calibrated for primary agricultural crops.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-card p-4 space-y-2 text-center border-slate-700/50">
            <div className="text-2xl">🌾</div>
            <div className="font-bold text-sm text-white">Rice / Paddy</div>
            <div className="text-[11px] text-slate-400">Brown Planthopper, Stem Borer, Rice Blast</div>
          </div>

          <div className="glass-card p-4 space-y-2 text-center border-slate-700/50">
            <div className="text-2xl">☁️</div>
            <div className="font-bold text-sm text-white">Cotton</div>
            <div className="text-[11px] text-slate-400">Pink Bollworm, Whitefly, Aphids</div>
          </div>

          <div className="glass-card p-4 space-y-2 text-center border-slate-700/50">
            <div className="text-2xl">🍅</div>
            <div className="font-bold text-sm text-white">Tomato</div>
            <div className="text-[11px] text-slate-400">Leaf Miner, Early Blight, Spider Mites</div>
          </div>

          <div className="glass-card p-4 space-y-2 text-center border-slate-700/50">
            <div className="text-2xl">🌽</div>
            <div className="font-bold text-sm text-white">Maize / Corn</div>
            <div className="text-[11px] text-slate-400">Fall Armyworm, Leaf Blight</div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. BOTTOM CALL TO ACTION BANNER */}
      {/* ========================================================================= */}
      <section className="glass-elevated p-8 sm:p-10 text-center space-y-5 bg-gradient-to-r from-[#111A2E] via-[#162544] to-[#111A2E] border-emerald-500/30 relative overflow-hidden">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400 shadow-xl">
          <Sprout className="w-7 h-7" />
        </div>

        <div className="space-y-2 max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Ready to Protect Your Harvest?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Start using AI detection now or create your farmer profile to save field diagnostics across devices.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {farmerUser ? (
            <button
              onClick={() => setActiveTab('detection')}
              className="btn-primary py-3 px-6 text-xs font-bold"
            >
              <Search className="w-4 h-4" />
              <span>Go to AI Pest Detection</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('login')}
                className="btn-primary py-3 px-6 text-xs font-bold"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Farmer Profile</span>
              </button>
              <button
                onClick={() => setActiveTab('detection')}
                className="btn-secondary py-3 px-6 text-xs font-semibold"
              >
                <Search className="w-4 h-4 text-emerald-400" />
                <span>Try Instant Detection</span>
              </button>
            </>
          )}
        </div>
      </section>

    </div>
  );
}
