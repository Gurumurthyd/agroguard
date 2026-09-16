import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Filter, ShieldCheck, CheckCircle2, Layers } from 'lucide-react';

export default function DatasetGallery() {
  const [items, setItems] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState('All');

  useEffect(() => {
    fetch('/api/gallery')
      .then((res) => res.json())
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]));
  }, []);

  const filteredItems = selectedCrop === 'All' ? items : items.filter((item) => item.crop === selectedCrop);

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ImageIcon className="w-4 h-4" />
            </div>
            <span>Visual Training Dataset Gallery</span>
          </h1>
          <p className="text-xs text-slate-400">
            Browse thumbnail sample grids and class annotations across all 40 pest categories (10 per crop)
          </p>
        </div>

        {/* Crop Filter Tabs */}
        <div className="flex items-center gap-1 bg-[#0A0F1D] p-1 rounded-xl border border-[rgba(255,255,255,0.08)] self-start md:self-auto">
          {['All', 'Rice', 'Cotton', 'Tomato', 'Maize'].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCrop(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCrop === c
                  ? 'bg-emerald-600 text-white font-bold shadow-md shadow-emerald-950/60'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Dataset Summary Banner */}
      <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <span>
            Curated YOLOv8 Research Dataset: <b className="text-white">40 Real Pest Classes</b> across 4 Critical Crops (10 per crop)
          </span>
        </div>
        <span className="badge-success text-[10px] self-start sm:self-auto">
          100% Balanced Class Distribution
        </span>
      </div>

      {/* Thumbnail Grid */}
      {filteredItems.length === 0 ? (
        <div className="glass-card p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
            <ImageIcon className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <p className="text-sm font-bold text-white">Dataset Gallery Overview</p>
            <p className="text-xs text-slate-400">
              Annotated training gallery images can also be inspected in the generated dataset reports.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {filteredItems.map((item, idx) => (
            <div key={idx} className="glass-card p-2 group glass-card-hover">
              <div className="aspect-square rounded-lg overflow-hidden bg-[#0A0F1D] border border-[rgba(255,255,255,0.06)]">
                <img src={item.url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <div className="mt-2 text-center px-1">
                <p className="text-[11px] font-semibold text-white truncate">{item.name}</p>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block mt-0.5">{item.crop}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

