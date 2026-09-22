import React, { useState } from 'react';
import { 
  Sprout, ShieldCheck, Phone, Mail, MapPin, ExternalLink, 
  FileText, Shield, AlertTriangle, X, CheckCircle2, ChevronRight,
  Sparkles, Heart, Activity, Globe, Landmark, BookOpen
} from 'lucide-react';
import AgroLeafLogo from './AgroLeafLogo.jsx';

/**
 * Terms & Conditions Modal
 */
function TermsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pt-14 pb-8 bg-black/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="w-full max-w-3xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[calc(100vh-4rem)] my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 p-5 sm:p-6 text-white relative shrink-0">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
            aria-label="Close Terms Modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
              <FileText className="w-5 h-5 text-emerald-200" />
            </div>
            <span className="badge-success bg-white/20 border-white/30 text-white text-[11px] font-bold px-3 py-0.5">
              Legal Agreement
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white !text-white">
            AgroGuard Terms & Conditions of Use
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 font-medium mt-1">
            Last Updated: January 2026 • Aligned with ICAR & CIBRC Agronomic Standards
          </p>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
          
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-extrabold text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Summary of Terms for Indian Farmers & Agronomists</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-xs leading-normal">
              By accessing or using the AgroGuard intelligent crop advisory platform, you agree to comply with these Terms of Service. AgroGuard is engineered to assist farmers with rapid AI pest identification and verified ICAR diagnostic recommendations.
            </p>
          </div>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">1</span>
              Scope of Agricultural AI Advisory
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              AgroGuard utilizes computer vision algorithms (YOLOv8) trained on verified agricultural entomology datasets. All pest classifications, damage severity ratings, and treatment dosages are intended to support agricultural decision-making. While the system operates at high scientific accuracy (&gt;94% mAP), field factors such as multi-pest co-infestation, severe weather, and unusual leaf necrosis should be cross-verified with local Krishi Vigyan Kendra (KVK) officers.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center text-xs font-bold shrink-0">2</span>
              Pesticide Application & Safety Compliance (CIBRC)
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              All chemical recommendations follow active ingredient guidelines approved by the <strong>Central Insecticide Board & Registration Committee (CIBRC)</strong> and ICAR extension manuals. Users agree to:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300 pl-10 font-medium">
              <li>Wear certified personal protective gear (gloves, face masks, eye shields) during spraying.</li>
              <li>Strictly adhere to recommended dilution rates (e.g. ml/liter water) to prevent foliage phytotoxicity.</li>
              <li>Observe mandatory Pre-Harvest Intervals (PHI) before marketing or consuming harvested produce.</li>
              <li>Give first priority to organic biological alternatives (Neem Oil 1500 PPM, Pheromone traps) where pest severity is low.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 flex items-center justify-center text-xs font-bold shrink-0">3</span>
              Leaf Image Upload & Scouting Rights
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              When you upload crop leaf photographs, you grant AgroGuard permission to analyze the image in real time for diagnostic purposes. Uploaded photos are processed securely and may be utilized anonymously for agricultural research and continuous model calibration for Indian staples (Rice, Cotton, Tomato, Maize).
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center text-xs font-bold shrink-0">4</span>
              Domain Rejection & Out-of-Distribution Policy
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              AgroGuard incorporates strict agronomic safety filters. Non-crop inputs (selfies, animals, random objects) are automatically rejected to prevent synthetic or misleading agricultural outputs. Attempting to bypass these safety barriers is prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center justify-center text-xs font-bold shrink-0">5</span>
              Limitation of Liability
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              AgroGuard and its affiliated agronomy researchers shall not be held liable for damages, crop loss, or regulatory non-compliance resulting from improper pesticide handling, illegal tank-mix combinations, expired chemicals, or extreme meteorological occurrences beyond algorithmic advisory prediction.
            </p>
          </section>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#0A0F1D] border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500 font-medium">
            AgroGuard Legal Protocol v2.6
          </span>
          <button 
            onClick={onClose}
            className="btn-primary py-2 px-6 text-xs font-bold shadow-md cursor-pointer"
          >
            I Understand & Agree
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Privacy Policy Modal
 */
function PrivacyModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pt-14 pb-8 bg-black/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="w-full max-w-3xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[calc(100vh-4rem)] my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-700 via-emerald-700 to-cyan-800 p-5 sm:p-6 text-white relative shrink-0">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
            aria-label="Close Privacy Modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
              <Shield className="w-5 h-5 text-teal-200" />
            </div>
            <span className="badge-success bg-white/20 border-white/30 text-white text-[11px] font-bold px-3 py-0.5">
              Privacy & Data Protection
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white !text-white">
            AgroGuard Farmer Privacy Policy
          </h2>
          <p className="text-xs sm:text-sm text-teal-100 font-medium mt-1">
            Dedicated to protecting Indian farmers' data sovereignty and confidentiality
          </p>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
          
          <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/25 space-y-1.5">
            <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-extrabold text-sm">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Our Privacy Pledge to Farmers</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-xs leading-normal">
              AgroGuard does <strong>NOT</strong> sell, rent, or commercialize your personal or farm data. All crop scouting photographs are processed securely with end-to-end encryption.
            </p>
          </div>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center text-xs font-bold shrink-0">1</span>
              Information We Collect
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              To provide personalized diagnostic reports, AgroGuard collects only essential agricultural details:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300 pl-10 font-medium">
              <li><strong>Farmer Profile:</strong> Name, phone number (for SMS verification), state/district, and primary cultivated crops.</li>
              <li><strong>Leaf Scouting Images:</strong> Photographs captured via phone camera or uploaded for disease/pest inference.</li>
              <li><strong>Local Diagnostics History:</strong> Past scan records and chemical recommendations stored in your local browser profile.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">2</span>
              Edge & On-Device Processing
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              Where supported, edge neural models run locally on your device to ensure zero data egress. When server inference is used, communication occurs over TLS/HTTPS 256-bit encrypted channels and images are processed transiently without persistent personal profiling.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 flex items-center justify-center text-xs font-bold shrink-0">3</span>
              Pest Outbreak Mapping & Anonymization
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              Aggregated pest occurrence metrics (e.g. high incidence of Fall Armyworm in Karnataka) are stripped of all personally identifiable farmer markers (PII) to generate regional early-warning heatmaps that assist KVK extension scientists.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-700 dark:text-purple-300 flex items-center justify-center text-xs font-bold shrink-0">4</span>
              Farmer Rights & Data Deletion
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed pl-8">
              You retain complete ownership over your data. You can export your detection history as a PDF report or erase your account data at any time from the Farmer Profile tab with one click.
            </p>
          </section>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#0A0F1D] border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500 font-medium">
            AgroGuard Data Privacy Standard • ISO/IEC 27001 Aligned
          </span>
          <button 
            onClick={onClose}
            className="btn-primary py-2 px-6 text-xs font-bold shadow-md cursor-pointer"
          >
            Acknowledge Policy
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Main Rich Footer Component
 */
export default function Footer({ setActiveTab, onOpenIcarModal }) {
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  const handleNavClick = (tabId, targetSectionId) => {
    if (tabId === 'intro' && targetSectionId) {
      setActiveTab('intro');
      setTimeout(() => {
        if (targetSectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(targetSectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      setActiveTab(tabId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer className="relative z-20 bg-slate-100/90 dark:bg-[#070B14]/95 border-t border-slate-200 dark:border-white/10 py-3.5 px-4 sm:px-6 transition-colors select-none">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          
          {/* LEFT: BRAND IDENTITY */}
          <div 
            className="flex items-center gap-2 cursor-pointer group"
            onClick={() => handleNavClick('intro', 'top')}
            title="AgroGuard • AI Agronomic Advisory"
          >
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-all">
              <AgroLeafLogo className="w-4 h-4" leafColor="#15803d" stemColor="#166534" />
            </div>
            <div className="flex items-center gap-1.5 font-bold">
              <span className="text-slate-900 dark:text-white font-black text-sm tracking-tight">Agro<span className="text-[#15803d] dark:text-emerald-400">Guard</span></span>
              <span className="text-slate-400 dark:text-slate-600">•</span>
              <span className="text-slate-600 dark:text-slate-400 font-medium hidden sm:inline">Pest Detection & Smart Advisory</span>
            </div>
          </div>

          {/* CENTER: ICAR & HELPLINE PILL */}
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
            <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              ICAR Verified
            </span>
            <span className="hidden md:inline text-slate-400">•</span>
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Helpline: <a href="tel:18001801551" className="font-bold text-slate-800 dark:text-slate-200 hover:text-emerald-600">1800-180-1551</a></span>
            </span>
          </div>

          {/* RIGHT: TERMS & CONDITIONS, PRIVACY POLICY & COPYRIGHT */}
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <button
              onClick={() => setIsTermsOpen(true)}
              className="hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
            >
              Terms & Conditions
            </button>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <button
              onClick={() => setIsPrivacyOpen(true)}
              className="hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-slate-500 dark:text-slate-500 text-[11px] font-medium">
              © 2026 AgroGuard
            </span>
          </div>

        </div>
      </footer>

      {/* Interactive Modals */}
      <TermsModal isOpen={isTermsOpen} onClose={() => setIsTermsOpen(false)} />
      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </>
  );
}
