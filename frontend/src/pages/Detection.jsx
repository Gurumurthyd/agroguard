import React, { useState } from 'react';
import { 
  Upload, Play, ShieldAlert, Sparkles, AlertTriangle, CheckCircle2, Leaf, Cpu, 
  ShieldCheck, Image as ImageIcon, Download, FileText
} from 'lucide-react';

const sampleImages = [
  { name: 'Rice Leaf', crop: 'Rice', url: '/sample_images/rice_brown_planthopper.png', pest: 'Brown Planthopper' },
  { name: 'Cotton Leaf', crop: 'Cotton', url: '/sample_images/cotton_pink_bollworm.png', pest: 'Pink Bollworm' },
  { name: 'Tomato Leaf', crop: 'Tomato', url: '/sample_images/tomato_leaf_miner.png', pest: 'Tomato Leaf Miner' },
];

export default function Detection({ onDetectionComplete, farmerUser }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [cropFilter, setCropFilter] = useState('All Crops');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const executeDetection = async (fileObj, cropChoice, previewChoice) => {
    const fileToUse = fileObj || selectedFile;
    const urlToUse = previewChoice || previewUrl;
    if (!fileToUse && !urlToUse) return;

    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      if (fileToUse) {
        formData.append('file', fileToUse);
      } else if (urlToUse) {
        if (urlToUse.startsWith('data:')) {
          const arr = urlToUse.split(',');
          const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
          const bstr = atob(arr[1]);
          const u8arr = new Uint8Array(bstr.length);
          for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i);
          formData.append('file', new Blob([u8arr], { type: mime }), 'sample.jpg');
        } else {
          const res = await fetch(urlToUse);
          formData.append('file', await res.blob(), 'sample.jpg');
        }
      }
      formData.append('crop_filter', cropChoice || cropFilter || 'All Crops');
      formData.append('conf_threshold', '0.20');

      const apiRes = await fetch('/api/detect', { method: 'POST', body: formData });

      if (apiRes.ok) {
        const data = await apiRes.json();
        setResult(data);
        const topDet = data.detections?.[0];
        if (topDet && onDetectionComplete) onDetectionComplete(topDet);

        fetch('/api/farmer/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            farmer_id: farmerUser?.id || farmerUser?.email || farmerUser?.phone || 'GUEST_FARMER',
            crop: cropChoice !== 'All Crops' ? (cropChoice || cropFilter) : (topDet?.recommendation?.crop || 'Crop Leaf'),
            pest_label: topDet ? topDet.pest_label : 'Healthy Leaf (No Pests)',
            confidence: topDet ? topDet.confidence : 1.0,
            bbox: topDet ? topDet.bbox : [],
            recommendation: topDet ? topDet.recommendation : { pesticide_name: 'Healthy Crop — Continue standard maintenance' },
          }),
        }).catch(console.error);
      } else {
        const problem = await apiRes.json().catch(() => ({}));
        setResult(null);
        setError(problem.detail || 'Detection request declined by server.');
      }
    } catch (err) {
      setResult(null);
      setError(err?.message || 'Could not reach backend API server.');
    } finally {
      setLoading(false);
    }
  };

  const validateAndSelectFile = (file) => {
    if (!file) return false;
    const hasValidExt = ['.jpg', '.jpeg', '.png', '.webp'].some((ext) => file.name?.toLowerCase().endsWith(ext));
    if ((file.type && !file.type.startsWith('image/')) && !hasValidExt) {
      setError('Invalid file format. Please upload JPG, PNG, or WEBP.');
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError(`File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds 10MB limit.`);
      return false;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
    return true;
  };

  const handleDownloadPDF = () => {
    if (!result) return;
    const printWindow = window.open('', '_blank', 'width=900,height=1000');
    if (!printWindow) return alert('Please allow popups to download PDF report.');
    const det = result.detections?.[0];
    const rec = det?.recommendation;

    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>AgroGuard_Report_${Date.now()}</title>
      <style>
        body { font-family: sans-serif; padding: 24px; color: #0f172a; line-height: 1.5; }
        .h { border-bottom: 3px solid #059669; padding-bottom: 8px; margin-bottom: 16px; }
        .tbl { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 12px; }
        .tbl th, .tbl td { border: 1px solid #cbd5e1; padding: 6px 10px; }
        .tbl th { background: #f8fafc; }
        .card { border: 1px solid #a7f3d0; background: #f0fdf4; padding: 14px; border-radius: 8px; margin-top: 10px; }
        .warn { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; padding: 8px; border-radius: 6px; font-size: 11px; margin-top: 10px; }
      </style></head><body>
      <div class="h"><h2 style="color:#065f46;margin:0;">🌾 AgroGuard Inspection Report</h2><small>YOLOv8 Edge Localization & ICAR Advisory</small></div>
      <table class="tbl">
        <tr><th>Date:</th><td>${new Date().toLocaleString()}</td><th>Crop:</th><td><b>${cropFilter !== 'All Crops' ? cropFilter : (rec?.crop || 'Crop Leaf')}</b></td></tr>
        <tr><th>Farmer:</th><td>${farmerUser?.name || 'Guest'}</td><th>Pest Detected:</th><td><b style="color:${det ? '#dc2626' : '#059669'}">${rec ? rec.pest_name : 'Healthy Leaf'}</b></td></tr>
      </table>
      <div style="text-align:center;margin:12px 0;"><img src="${result.annotated_image}" style="max-height:300px;border-radius:6px;border:1px solid #cbd5e1;"/></div>
      <div class="card">
        <h4 style="color:#065f46;margin:0 0 6px 0;">🧪 Agronomic Treatment Prescription</h4>
        ${rec ? `<p><b>Pesticide:</b> ${rec.pesticide_name}<br/><b>Dosage:</b> ${rec.dosage}<br/><b>Method:</b> ${rec.application_method}</p>${rec.organic_alternative ? `<p style="color:#166534"><b>Organic:</b> ${rec.organic_alternative}</p>` : ''}` : '<p>Healthy leaf — continue regular maintenance.</p>'}
      </div>
      <div class="warn">⚠️ <b>ICAR Advisory:</b> Verify with local Agriculture Extension Officer prior to field application.</div>
      <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>
      </body></html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400"><Leaf className="w-4 h-4" /></div>
            <span>AI Pest Detection & Integrated Advisor</span>
          </h1>
          <p className="text-xs text-slate-400">YOLOv8 edge localization and verified ICAR spray guidelines</p>
        </div>

        <div className="flex items-center gap-2 bg-[#0A0F1D] px-3 py-1.5 rounded-xl border border-white/10 self-start md:self-auto">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Target Crop:</span>
          <select value={cropFilter} onChange={(e) => setCropFilter(e.target.value)} className="bg-transparent text-xs text-emerald-300 font-bold focus:outline-none cursor-pointer">
            {['All Crops', 'Rice', 'Cotton', 'Tomato', 'Maize'].map((c) => (<option key={c} value={c} className="bg-[#111A2E] text-white">{c}</option>))}
          </select>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">1. Select Crop Leaf Photo</h2>
            {previewUrl ? <span className="badge-success text-[10px]">Photo Ready</span> : <span className="badge-neutral text-[10px]">Awaiting Input</span>}
          </div>

          <label
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files?.[0]) validateAndSelectFile(e.dataTransfer.files[0]); }}
            className={`flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 group relative overflow-hidden ${
              isDragging ? 'border-emerald-400 bg-emerald-500/15' : 'border-white/10 hover:border-emerald-500 bg-[#0A0F1D]/60'
            }`}
          >
            {previewUrl ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <img src={previewUrl} alt="Preview" className="w-full h-full object-contain p-2" />
                <div className="absolute bottom-3 bg-[#0A0F1D]/90 px-3 py-1 rounded-lg border border-emerald-500/30 text-[11px] text-emerald-300">Click photo to change</div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400"><Upload className="w-5 h-5" /></div>
                <div><p className="text-sm font-semibold text-white">Click or Drag & Drop Crop Leaf Photo</p><p className="text-[11px] text-slate-400 mt-1">JPG, PNG, WEBP (Max 10MB)</p></div>
              </div>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && validateAndSelectFile(e.target.files[0])} className="hidden" />
          </label>

          <button
            onClick={() => executeDetection(selectedFile, cropFilter, previewUrl)}
            disabled={loading || !previewUrl}
            className={`w-full py-3.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${!previewUrl ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed border border-white/5' : 'btn-primary shadow-lg'}`}
          >
            {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /><span>Analyzing with YOLOv8 & ICAR...</span></> : !previewUrl ? <><ImageIcon className="w-4 h-4 text-slate-500" /><span>Upload Photo Above to Scan</span></> : <><Play className="w-4 h-4 fill-white" /><span>Run AI Pest Detection</span></>}
          </button>
        </div>

        {/* Right Column */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">2. Visual Results & Solutions</h2>
            {result && <div className="badge-success text-xs font-semibold"><Cpu className="w-3.5 h-3.5" /><span>Inference: {result.latency_ms} ms</span></div>}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium text-slate-300">Analyzing crop leaf with YOLOv8...</p>
            </div>
          ) : !result ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                {error ? <ShieldAlert className="w-6 h-6 text-amber-400" /> : <Sparkles className="w-6 h-6 text-emerald-400" />}
              </div>
              <p className="text-sm font-bold text-white">{error ? 'Detection Warning' : previewUrl ? 'Ready to Scan' : 'Pest Inspection Display'}</p>
              <p className="text-xs text-slate-400 max-w-sm">{error || (previewUrl ? 'Click the green button on the left to analyze.' : 'Upload a photo on the left to start.')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#0A0F1D] p-3 rounded-xl border border-white/10">
                <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-emerald-400" /><span className="text-xs font-bold text-white">Inspection Report Ready</span></div>
                <button onClick={handleDownloadPDF} className="btn-primary py-1.5 px-3 text-xs font-bold flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /><span>PDF Report</span></button>
              </div>

              <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0A0F1D]">
                <img src={result.annotated_image} alt="Detections" className="w-full h-auto max-h-72 object-contain mx-auto" />
              </div>

              <div className="space-y-3">
                {result.detections.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border-l-4 border-l-emerald-500 text-emerald-300 text-xs flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /><span>Leaf is healthy — No pests detected.</span>
                  </div>
                ) : (
                  result.detections.map((det, idx) => {
                    const rec = det.recommendation;
                    const isHigh = rec.status === 'RECOMMENDED';
                    return (
                      <div key={idx} className={`p-4 rounded-xl bg-[#0A0F1D] border border-white/10 space-y-3 ${isHigh ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-amber-500'}`}>
                        <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                          <span className="font-bold text-sm text-white flex items-center gap-2">🐛 <span>{rec.pest_name}</span></span>
                          <div className="flex items-center gap-2"><span className={isHigh ? 'badge-success' : 'badge-warning'}>{Math.round(det.confidence * 100)}% Conf</span><span className="badge-success"><ShieldCheck className="w-3 h-3" /><span>ICAR Verified</span></span></div>
                        </div>

                        {isHigh ? (
                          <div className="space-y-2.5 text-xs text-slate-200">
                            <div><span className="text-[10px] uppercase text-slate-500 block font-semibold">Target Crop</span><span className="font-semibold text-white">{rec.crop}</span></div>
                            <div className="p-3 rounded-xl bg-[#111A2E] border border-white/5 space-y-2">
                              <p className="text-xs font-bold text-emerald-300">{rec.pesticide_name}</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                                <div><b className="text-white">Dosage:</b> {rec.dosage}</div>
                                <div><b className="text-white">Method:</b> {rec.application_method}</div>
                              </div>
                            </div>
                            {rec.organic_alternative && <div className="p-2.5 rounded-xl bg-emerald-500/10 text-[11px] text-emerald-300"><b>🌱 Biological Alternative:</b> {rec.organic_alternative}</div>}
                          </div>
                        ) : (
                          <div className="space-y-2 text-xs text-slate-300">
                            <div className="flex items-center gap-1.5 text-amber-400 font-bold"><AlertTriangle className="w-4 h-4" /><span>Low Confidence Guardrail</span></div>
                            <p>{rec.recommendation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
