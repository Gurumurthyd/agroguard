import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Filter, ShieldCheck, CheckCircle2, Layers, Search, Sparkles } from 'lucide-react';

export default function DatasetGallery({ setActiveTab }) {
  const [items, setItems] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState('All');
  const [selectedPest, setSelectedPest] = useState(null);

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
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ImageIcon className="w-4 h-4" />
            </div>
            <span>Visual Training Dataset Gallery</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Browse thumbnail sample grids and class annotations across all 80 pest categories (20 verified classes per crop)
          </p>
        </div>

        {/* Crop Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#0A0F1D] p-1.5 rounded-2xl border border-slate-200 dark:border-[rgba(255,255,255,0.08)] self-start md:self-auto shadow-inner">
          {['All', 'Rice', 'Cotton', 'Tomato', 'Maize'].map((c) => {
            const count = c === 'All' ? items.length : items.filter(i => i.crop === c).length;
            return (
              <button
                key={c}
                onClick={() => setSelectedCrop(c)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedCrop === c
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/5'
                }`}
              >
                <span>{c}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  selectedCrop === c ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}>
                  {count || (c === 'All' ? 80 : 20)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dataset Summary Banner */}
      <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <span className="text-slate-700 dark:text-slate-300">
            Curated YOLOv8 Research Dataset: <b className="text-slate-900 dark:text-white">80 Real Pest Classes</b> across 4 Critical Crops ({selectedCrop === 'All' ? '20 per crop' : `Showing all 20 ${selectedCrop} Classes`})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge-success text-[10px] self-start sm:self-auto">
            100% Balanced ({filteredItems.length} Categories Displayed)
          </span>
        </div>
      </div>

      {/* Thumbnail Grid */}
      {filteredItems.length === 0 ? (
        <div className="glass-card p-12 text-center space-y-3 bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
            <ImageIcon className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <p className="text-sm font-bold text-slate-900 dark:text-white">Loading Dataset Gallery...</p>
            <p className="text-xs text-slate-500">
              Fetching annotated training samples across all 80 classes.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredItems.map((item, idx) => (
            <div 
              key={idx} 
              onClick={() => setSelectedPest(item)}
              className="glass-card p-3 group glass-card-hover bg-white/95 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl cursor-pointer hover:border-emerald-500/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-inner">
                  {item.url ? (
                    <img 
                      src={item.url} 
                      alt={item.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-600">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                  {/* Class Index Tag */}
                  <div className="absolute top-2 left-2 bg-slate-900/90 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/10 text-[10px] font-black text-emerald-400">
                    #{item.class_index || idx + 1}
                  </div>
                </div>

                <div className="mt-3 text-left space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                      {item.crop}
                    </span>
                    <span className="text-[9px] text-slate-500 font-medium">ICAR Standard</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {item.name}
                  </p>
                  {item.scientific_name && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 italic line-clamp-1">
                      {item.scientific_name}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                <span>View Details</span>
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Pest Detail Modal */}
      {selectedPest && (
        <div 
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPest(null)}
        >
          <div 
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-emerald-500/30 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-black uppercase">
                  <span>{selectedPest.crop}</span>
                  <span>•</span>
                  <span>Class #{selectedPest.class_index}</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedPest.name}
                </h3>
                {selectedPest.scientific_name && (
                  <p className="text-xs text-slate-500 italic">
                    Scientific Name: {selectedPest.scientific_name}
                  </p>
                )}
              </div>
              <button 
                onClick={() => setSelectedPest(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {selectedPest.url && (
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800">
                <img src={selectedPest.url} alt={selectedPest.name} className="w-full h-full object-cover" />
              </div>
            )}

            <div className="space-y-3 text-left">
              {selectedPest.treatment && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 block">ICAR Chemical Remedy:</span>
                  <p className="text-slate-700 dark:text-slate-300">{selectedPest.treatment}</p>
                </div>
              )}
              {selectedPest.organic && (
                <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs space-y-1">
                  <span className="font-bold text-teal-700 dark:text-teal-300 block">Biological / Cultural Control:</span>
                  <p className="text-slate-700 dark:text-slate-300">{selectedPest.organic}</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              {setActiveTab && (
                <button
                  onClick={() => {
                    setSelectedPest(null);
                    setActiveTab('detection');
                  }}
                  className="flex-1 btn-primary py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Scan {selectedPest.crop} Leaf</span>
                </button>
              )}
              <button
                onClick={() => setSelectedPest(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
