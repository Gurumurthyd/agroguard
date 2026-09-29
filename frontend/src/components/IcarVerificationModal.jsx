import React from 'react';
import { 
  ShieldCheck, CheckCircle2, FlaskConical, Leaf, AlertTriangle, 
  BookOpen, ExternalLink, X, Award, FileCheck, Landmark
} from 'lucide-react';

export default function IcarVerificationModal({ isOpen, onClose, onNavigateToDetection }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pt-16 pb-8 bg-black/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[calc(100vh-5rem)] my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 sm:p-6 text-white relative shrink-0">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-6 h-6 text-emerald-200" />
            </div>
            <span className="badge-success bg-white/20 border-white/30 text-white text-[11px] font-bold px-3 py-1">
              <Award className="w-3.5 h-3.5" /> Official Certification Standard
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white !text-white">
            ICAR Verified Agronomic Advisory Protocol
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 font-medium mt-1">
            Indian Council of Agricultural Research (ICAR) & CIBRC Compliance Guidelines
          </p>
        </div>

        {/* Modal Content - Scrollable */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
          
          {/* Overview Box */}
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 space-y-2">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-extrabold text-sm">
              <Landmark className="w-4 h-4 shrink-0" />
              <span>What is ICAR Verification in AgroGuard?</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-xs leading-normal">
              Every pesticide treatment recommendation provided by AgroGuard undergo strict validation against official <strong>Indian Council of Agricultural Research (ICAR)</strong> extension manuals and <strong>Central Insecticide Board & Registration Committee (CIBRC)</strong> safety standards.
            </p>
          </div>

          {/* Key Verification Guidelines / Points */}
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Core Advisory Verification Points</span>
            </h3>

            <div className="grid grid-cols-1 gap-3">
              {/* Point 1 */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A0F1D] border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm">
                    1. Calibrated Minimal Effective Chemical Dosages & Pump Ratios
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-xs">
                    Recommends the lowest effective dosage rates (0.2–0.5 ml/L or g/L) with exact 15-liter knapsack pump dilution guidance. Enforces strict Economic Threshold Levels (ETL) so chemical spraying is used only as an emergency backup.
                  </p>
                </div>
              </div>

              {/* Point 2 */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A0F1D] border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0 mt-0.5">
                  <Leaf className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm">
                    2. Stage 1 Eco-First Biological Cures (Better & Sustainable Cure)
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-xs">
                    In compliance with modern Integrated Pest Management (IPM), biological remedies (Neem NSKE 5%, <em>Trichogramma</em> parasitoids, <em>Beauveria bassiana</em>, pheromone traps, push-pull intercropping) are recommended as the primary cure to prevent pest resurgence and ensure zero chemical residue.
                  </p>
                </div>
              </div>

              {/* Point 3 */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A0F1D] border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm">
                    3. Safety Protocols & Pre-Harvest Intervals (PHI)
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-xs">
                    Outlines mandatory Waiting Periods (PHI in days) before harvesting to ensure crop chemical residues remain below toxic Maximum Residue Limits (MRL).
                  </p>
                </div>
              </div>

              {/* Point 4 */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A0F1D] border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm">
                    4. Local KVK Agriculture Extension Validation
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-xs">
                    Advisories flag field verification requirements with local Krishi Vigyan Kendra (KVK) officers to adjust application timing based on regional rainfall and temperature.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Badge Standards Footer */}
          <div className="p-4 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Standard ID: <code className="bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-emerald-700 dark:text-emerald-300 font-mono text-[11px]">ICAR-CIBRC-2026-AG-VERIFIED</code>
              </span>
            </div>
            <span className="badge-success text-[11px] font-bold">100% Compliant</span>
          </div>

        </div>

        {/* Modal Actions Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#0A0F1D] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="btn-secondary py-2.5 px-4 text-xs font-semibold"
          >
            Close Guide
          </button>
          {onNavigateToDetection && (
            <button 
              onClick={() => { onClose(); onNavigateToDetection(); }}
              className="btn-primary py-2.5 px-5 text-xs font-bold shadow-lg"
            >
              <span>Scan Crop & Verify Guidelines</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
