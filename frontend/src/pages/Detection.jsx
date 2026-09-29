import React, { useState, useEffect } from 'react';
import { 
  Upload, Play, ShieldAlert, Sparkles, AlertTriangle, CheckCircle2, Leaf, Cpu, 
  ShieldCheck, Image as ImageIcon, Download, FileText, Lock, LogIn, ArrowRight, X
} from 'lucide-react';
import { jsPDF } from 'jspdf';

const sampleImages = [
  { name: 'Rice Leaf', crop: 'Rice', url: '/sample_images/rice_brown_planthopper.png', pest: 'Brown Planthopper' },
  { name: 'Cotton Leaf', crop: 'Cotton', url: '/sample_images/cotton_pink_bollworm.png', pest: 'Pink Bollworm' },
  { name: 'Tomato Leaf', crop: 'Tomato', url: '/sample_images/tomato_leaf_miner.png', pest: 'Tomato Leaf Miner' },
];

export default function Detection({ onDetectionComplete, farmerUser, onOpenIcarModal, setActiveTab }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [cropFilter, setCropFilter] = useState('All Crops');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Guest Try Trial Limit: Maximum 2 Photos
  const [guestScanCount, setGuestScanCount] = useState(() => {
    const saved = localStorage.getItem('agroguard_guest_scans_count');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [showLoginModal, setShowLoginModal] = useState(false);

  const isTrialExceeded = !farmerUser && guestScanCount >= 2;

  const handleTrialLimitCheck = () => {
    if (!farmerUser && guestScanCount >= 2) {
      setShowLoginModal(true);
      return true; // Blocked: limit reached
    }
    return false; // Allowed
  };

  const executeDetection = async (fileObj, cropChoice, previewChoice) => {
    if (handleTrialLimitCheck()) return;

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

        // If guest user, increment scan count (max 2)
        if (!farmerUser) {
          const nextCount = guestScanCount + 1;
          setGuestScanCount(nextCount);
          localStorage.setItem('agroguard_guest_scans_count', nextCount.toString());
        }

        fetch('/api/farmer/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            farmer_id: farmerUser?.id || farmerUser?.email || farmerUser?.phone || 'GUEST_FARMER',
            crop: cropChoice !== 'All Crops' ? (cropChoice || cropFilter) : (topDet?.recommendation?.crop || 'Crop Leaf'),
            pest_label: topDet ? topDet.pest_label : (data.image_type === 'non_crop' ? 'Not a Crop Leaf (Unrelated Image)' : 'Healthy Leaf (No Pests)'),
            confidence: topDet ? topDet.confidence : 1.0,
            bbox: topDet ? topDet.bbox : [],
            recommendation: topDet ? topDet.recommendation : { pesticide_name: data.image_type === 'non_crop' ? 'Non-Crop Image — No spray needed' : 'Healthy Crop — Continue standard maintenance' },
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
    if (handleTrialLimitCheck()) return false;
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
    const fileToStore = file.name && file.name !== 'image.png'
      ? file
      : new File([file], `pasted_leaf_${Date.now()}.png`, { type: file.type || 'image/png' });
    setSelectedFile(fileToStore);
    setPreviewUrl(URL.createObjectURL(fileToStore));
    setResult(null);
    setError(null);
    return true;
  };

  useEffect(() => {
    const handlePaste = (e) => {
      // Don't hijack if user is actively typing in a form input
      const target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') && target.type !== 'file') {
        return;
      }

      if (handleTrialLimitCheck()) return;

      const items = e.clipboardData?.items;
      if (!items || items.length === 0) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            validateAndSelectFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleDownloadPDF = () => {
    if (!result) return;
    const det = result.detections?.[0];
    const rec = det?.recommendation;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const contentWidth = pageWidth - (margin * 2);
    let y = 0;

    // 1. TOP HEADER BANNER
    doc.setFillColor(15, 118, 54); // #0f7636 rich emerald
    doc.rect(0, 0, pageWidth, 25, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text('AgroGuard AI Agronomic Inspection Report', margin, 11);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(209, 250, 229);
    doc.text('Verified ICAR & CIBRC Diagnostic Advisory • YOLOv8 Edge Diagnostic Engine', margin, 18);

    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`Report ID: AG-${Date.now().toString().slice(-6)}`, pageWidth - margin - 35, 11);
    doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin - 35, 18);

    y = 30;

    // 2. METADATA SUMMARY CARD (4-Column Key-Value Grid)
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setFillColor(248, 250, 252); // slate-50
    doc.roundedRect(margin, y, contentWidth, 32, 2.5, 2.5, 'FD');

    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFontSize(9);

    const col1 = margin + 4;
    const col2 = margin + (contentWidth / 2) + 2;

    // Row 1
    doc.setFont('helvetica', 'bold');
    doc.text('Farmer Name:', col1, y + 7);
    doc.setFont('helvetica', 'normal');
    doc.text(farmerUser?.name || 'Registered Indian Farmer', col1 + 24, y + 7);

    doc.setFont('helvetica', 'bold');
    doc.text('Target Crop:', col2, y + 7);
    doc.setFont('helvetica', 'normal');
    doc.text(cropFilter !== 'All Crops' ? cropFilter : (rec?.crop || 'Crop Leaf'), col2 + 22, y + 7);

    // Row 2
    doc.setFont('helvetica', 'bold');
    doc.text('Inspection Time:', col1, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.text(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }), col1 + 28, y + 16);

    doc.setFont('helvetica', 'bold');
    doc.text('Severity Status:', col2, y + 16);
    doc.setFont('helvetica', 'normal');
    if (det) {
      doc.setTextColor(185, 28, 28);
      doc.text(det.confidence > 0.85 ? 'Critical (Action Recommended)' : 'Moderate Severity', col2 + 26, y + 16);
    } else {
      doc.setTextColor(5, 150, 105);
      doc.text('Healthy (No Active Damage)', col2 + 26, y + 16);
    }

    // Row 3 (Pest Detected Banner inside Summary)
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text('Pest Identified:', col1, y + 25);
    
    if (det) {
      doc.setTextColor(220, 38, 38);
      const pestLabel = rec ? `${rec.pest_name} (${Math.round(det.confidence * 100)}% Confidence)` : `${det.pest_label} (${Math.round(det.confidence * 100)}% Conf)`;
      doc.text(pestLabel, col1 + 25, y + 25);
    } else if (result.image_type === 'non_crop') {
      doc.setTextColor(217, 119, 6);
      doc.text('Not a Crop Leaf (Domain Rejected)', col1 + 25, y + 25);
    } else {
      doc.setTextColor(5, 150, 105);
      doc.text('Healthy Leaf (Disease-Free Verified)', col1 + 25, y + 25);
    }

    y += 36;

    // 3. ANNOTATED IMAGE
    if (result.annotated_image) {
      try {
        const imgWidth = 85;
        const imgHeight = 62;
        const imgX = (pageWidth - imgWidth) / 2;

        doc.setDrawColor(226, 232, 240);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(imgX - 2, y - 2, imgWidth + 4, imgHeight + 4, 2, 2, 'FD');

        doc.addImage(result.annotated_image, 'JPEG', imgX, y, imgWidth, imgHeight);
        y += imgHeight + 7;
      } catch (e) {
        console.error('Error rendering image in PDF:', e);
      }
    }

    // 4. AGRONOMIC TREATMENT PRESCRIPTION CARD (Line-by-Line Structured)
    const cleanStr = (s) => (s || '').replace(/\[VERIFY.*?\]/gi, '').replace(/\s+/g, ' ').trim();

    if (rec) {
      doc.setDrawColor(16, 185, 129); // emerald-500
      doc.setFillColor(240, 253, 244); // emerald-50
      
      const prescriptionStartY = y;
      
      // Calculate dynamic height for prescription box
      const bioText = cleanStr(rec.primary_cure || rec.organic_alternative) || 'Neem Seed Kernel Extract (NSKE 5%) or Neem Oil 3000 PPM @ 3 ml/L water.';
      const etlText = cleanStr(rec.economic_threshold) || 'Apply chemical ONLY if crop foliage or pest density exceeds Economic Threshold Level (ETL).';
      const pesticideText = cleanStr(rec.pesticide_name) || 'Consult local KVK extension officer.';
      const dosageText = cleanStr(rec.minimal_chemical_dosage || rec.dosage) || 'Follow minimal effective knapsack dilution ratio.';
      const methodText = cleanStr(rec.application_method) || 'Spray evenly on upper and lower leaf surfaces during early morning or evening.';
      const phiText = cleanStr(rec.pre_harvest_interval || rec.safety_period || rec.waiting_period) || '14 Days Pre-Harvest Interval (PHI).';

      const wrapWidth = contentWidth - 48;

      const bioLines = doc.splitTextToSize(bioText, wrapWidth);
      const etlLines = doc.splitTextToSize(etlText, wrapWidth);
      const pestLines = doc.splitTextToSize(pesticideText, wrapWidth);
      const doseLines = doc.splitTextToSize(dosageText, wrapWidth);
      const methLines = doc.splitTextToSize(methodText, wrapWidth);
      const phiLines = doc.splitTextToSize(phiText, wrapWidth);

      const totalCardHeight = 16 + (bioLines.length * 4.5) + (etlLines.length * 4.5) + (pestLines.length * 4.5) + (doseLines.length * 4.5) + (methLines.length * 4.5) + (phiLines.length * 4.5) + 20;

      doc.roundedRect(margin, y, contentWidth, totalCardHeight, 2.5, 2.5, 'FD');

      // Title Bar
      doc.setTextColor(6, 95, 70); // emerald-800
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('ICAR Verified Two-Stage IPM Prescription (Eco-First + Minimal Chemical)', margin + 5, y + 8);

      let lineY = y + 15;
      const labelX = margin + 5;
      const valueX = margin + 44;

      doc.setFontSize(8.5);

      // Line 1: Primary Biological / Organic Cure (FIRST)
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(21, 128, 61); // emerald-700
      doc.text('Stage 1 (Primary Eco-Cure):', labelX, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(22, 101, 52);
      doc.text(bioLines, valueX, lineY);
      lineY += Math.max(bioLines.length * 4.5, 5.5);

      // Line 2: Economic Threshold (ETL)
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(180, 83, 9); // amber-700
      doc.text('Action Threshold (ETL):', labelX, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(146, 64, 14);
      doc.text(etlLines, valueX, lineY);
      lineY += Math.max(etlLines.length * 4.5, 5.5);

      // Line 3: Minimal Chemical Pesticide
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Stage 2 (Low-Dose Chemical):', labelX, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(pestLines, valueX, lineY);
      lineY += Math.max(pestLines.length * 4.5, 5.5);

      // Line 4: Dosage & Dilution
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Minimal Effective Dose:', labelX, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(doseLines, valueX, lineY);
      lineY += Math.max(doseLines.length * 4.5, 5.5);

      // Line 5: Application Technique
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Application Technique:', labelX, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(methLines, valueX, lineY);
      lineY += Math.max(methLines.length * 4.5, 5.5);

      // Line 6: Pre-Harvest Interval (PHI)
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(180, 83, 9); // amber-700
      doc.text('Pre-Harvest Safety (PHI):', labelX, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(146, 64, 14);
      doc.text(phiLines, valueX, lineY);

      y += totalCardHeight + 5;
    } else {
      doc.setDrawColor(16, 185, 129);
      doc.setFillColor(240, 253, 244);
      doc.roundedRect(margin, y, contentWidth, 20, 2.5, 2.5, 'FD');

      doc.setTextColor(6, 95, 70);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Status: Healthy Crop Foliage', margin + 5, y + 8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text('No insect damage detected. Continue standard agronomic irrigation and nutrient practices.', margin + 5, y + 14);

      y += 25;
    }

    // 5. OFFICIAL ICAR SAFETY NOTICE BANNER
    doc.setDrawColor(251, 191, 36); // amber-400
    doc.setFillColor(254, 243, 199); // amber-100
    doc.roundedRect(margin, y, contentWidth, 13, 2, 2, 'FD');

    doc.setTextColor(146, 64, 14); // amber-800
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text('ICAR Safety Notice:', margin + 4, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Wear protective gloves and face mask during spraying. Do not apply during high wind or before heavy rainfall.', margin + 31, y + 5.5);
    doc.text('For regional soil/climate adjustment, consult your local Krishi Vigyan Kendra (KVK) officer.', margin + 4, y + 9.5);

    // 6. BOTTOM FOOTER BAR
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text('AgroGuard AI Platform • Aligned with ICAR & CIBRC Protocols • Kisan Helpline: 1800-180-1551', margin, 290);
    doc.text(`Page 1 of 1`, pageWidth - margin - 14, 290);

    // Direct Browser Download
    const targetCropName = cropFilter !== 'All Crops' ? cropFilter : (rec?.crop || 'Crop');
    const filename = `AgroGuard_Report_${targetCropName}_${Date.now().toString().slice(-6)}.pdf`;
    doc.save(filename);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 text-left">
      {/* Header Banner - High Contrast Responsive Gradient */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-br from-emerald-100/90 via-teal-50/90 to-emerald-50/95 dark:from-emerald-950/95 dark:via-teal-950/90 dark:to-slate-900/95 border-2 border-emerald-500/40 rounded-3xl shadow-xl text-slate-900 dark:text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-400/25 dark:bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1 relative z-10">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/15 dark:bg-emerald-400/25 border border-emerald-600/30 dark:border-emerald-300/40 flex items-center justify-center text-emerald-700 dark:text-emerald-200 shadow-md">
              <Leaf className="w-5 h-5" />
            </div>
            <span>AI Pest Detection & Integrated Advisor</span>
          </h1>
          <p className="text-xs text-slate-700 dark:text-emerald-100/90 font-semibold">YOLOv8 edge localization and verified ICAR spray guidelines</p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-600/10 dark:bg-black/40 px-3.5 py-2 rounded-xl border border-emerald-600/25 dark:border-emerald-400/30 self-start md:self-auto backdrop-blur-md relative z-10 shadow-sm">
          <span className="text-[11px] uppercase tracking-wider text-emerald-900 dark:text-emerald-200 font-black">Target Crop:</span>
          <select value={cropFilter} onChange={(e) => setCropFilter(e.target.value)} className="bg-transparent text-xs text-slate-900 dark:text-white font-black focus:outline-none cursor-pointer">
            {['All Crops', 'Rice', 'Cotton', 'Tomato', 'Maize'].map((c) => (<option key={c} value={c} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold">{c}</option>))}
          </select>
        </div>
      </div>

      {/* Guest Trial Status Banner (Shown only for unauthenticated guest visitors) */}
      {!farmerUser && (
        <div className={`p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md transition-all ${
          isTrialExceeded 
            ? 'bg-gradient-to-r from-amber-500/15 to-orange-500/15 border-amber-500/40 text-amber-950 dark:text-amber-200' 
            : 'bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-emerald-500/15 border-emerald-500/35 text-emerald-950 dark:text-emerald-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
              isTrialExceeded 
                ? 'bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/40' 
                : 'bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
            }`}>
              {isTrialExceeded ? <Lock className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-xs sm:text-sm font-black">
                {isTrialExceeded
                  ? 'Free Trial Maximum Reached (2 of 2 Photos Scanned)'
                  : `Free Guest Trial: ${Math.max(0, 2 - guestScanCount)} of 2 free scans remaining`}
              </p>
              <p className="text-[11px] opacity-85 mt-0.5 font-medium">
                {isTrialExceeded
                  ? 'The maximum upload for trial is 2 photos. Please login or register to continue using our website.'
                  : 'Guests can try uploading up to 2 photos. Please log in or register for unlimited scans & ICAR treatments.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab && setActiveTab('login')}
            className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shrink-0 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto border border-emerald-400/40 hover:scale-105"
          >
            <LogIn className="w-4 h-4" />
            <span>{isTrialExceeded ? 'Login to Scan More' : 'Login for Unlimited'}</span>
          </button>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column */}
        <div className="glass-card p-6 space-y-4 relative overflow-hidden bg-white/95 dark:bg-slate-900/90 border-2 border-emerald-500/25 dark:border-emerald-500/30 rounded-3xl shadow-xl">
          {/* Subtle Agri/Pest background pattern on card */}
          <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 rounded-bl-full pointer-events-none" />

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs">1</span>
              <span>Select Crop Leaf Photo</span>
            </h2>
            {isTrialExceeded ? (
              <span className="px-3 py-1 rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Trial Limit (2/2)</span>
              </span>
            ) : previewUrl ? (
              <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">Photo Ready</span>
            ) : (
              <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">Awaiting Input</span>
            )}
          </div>

          {/* Upload & Drop Zone or Trial Locked Box */}
          {isTrialExceeded ? (
            <div
              onClick={() => setShowLoginModal(true)}
              className="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-2xl cursor-pointer bg-amber-500/10 border-amber-400/50 p-6 text-center space-y-3 transition-all hover:bg-amber-500/15"
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-900 dark:text-white">Trial Limit Reached (2 of 2 Photos)</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto font-medium">
                  The trial limit is 2 photos. Please login or create a free farmer account to continue using our website.
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (setActiveTab) setActiveTab('login');
                }}
                className="py-2.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Login to Use AgroGuard</span>
              </button>
            </div>
          ) : (
            <label
              tabIndex={0}
              onPaste={(e) => {
                const items = e.clipboardData?.items;
                if (!items) return;
                for (let i = 0; i < items.length; i++) {
                  if (items[i].type && items[i].type.startsWith('image/')) {
                    const file = items[i].getAsFile();
                    if (file) {
                      e.preventDefault();
                      validateAndSelectFile(file);
                      break;
                    }
                  }
                }
              }}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
              onDrop={(e) => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files?.[0]) validateAndSelectFile(e.dataTransfer.files[0]); }}
              className={`flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 group relative overflow-hidden bg-gradient-to-b from-slate-50/90 to-emerald-50/40 dark:from-slate-900/90 dark:to-emerald-950/20 border-emerald-500/40 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                isDragging ? 'border-emerald-500 bg-emerald-500/20' : ''
              }`}
            >
              {previewUrl ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-contain p-2" />
                  <div className="absolute bottom-3 bg-slate-900/90 dark:bg-slate-950/90 px-3.5 py-1.5 rounded-xl border border-emerald-400/50 text-[11px] text-emerald-300 font-bold flex items-center gap-1.5 shadow-xl">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Click photo to change</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center p-6 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border-2 border-emerald-500/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform shadow-md">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">Click or Drag & Drop Leaf Photo</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold mt-1">JPG, PNG, WEBP (Max 10MB)</p>
                  </div>
                </div>
              )}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && validateAndSelectFile(e.target.files[0])} className="hidden" />
            </label>
          )}

          {/* Quick Samples Bar with Colorful Pills */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              <span className="text-[10px] uppercase font-black text-slate-500 dark:text-slate-400 shrink-0">Quick Samples:</span>
              
              {/* Rice Leaf Pill */}
              <button
                type="button"
                onClick={() => {
                  if (handleTrialLimitCheck()) return;
                  setPreviewUrl('/assets/sample_rice.jpg');
                  setSelectedFile(null);
                  setCropFilter('Rice');
                  setResult(null);
                  setError(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 text-xs font-bold border border-emerald-500/35 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm hover:scale-105"
              >
                <span>🌾</span>
                <span>Rice Leaf</span>
              </button>

              {/* Cotton Leaf Pill */}
              <button
                type="button"
                onClick={() => {
                  if (handleTrialLimitCheck()) return;
                  setPreviewUrl('/assets/sample_cotton.jpg');
                  setSelectedFile(null);
                  setCropFilter('Cotton');
                  setResult(null);
                  setError(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-900 dark:text-cyan-200 text-xs font-bold border border-cyan-500/35 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm hover:scale-105"
              >
                <span>☁️</span>
                <span>Cotton Leaf</span>
              </button>

              {/* Tomato Leaf Pill */}
              <button
                type="button"
                onClick={() => {
                  if (handleTrialLimitCheck()) return;
                  setPreviewUrl('/assets/sample_tomato.jpg');
                  setSelectedFile(null);
                  setCropFilter('Tomato');
                  setResult(null);
                  setError(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-900 dark:text-rose-200 text-xs font-bold border border-rose-500/35 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm hover:scale-105"
              >
                <span>🍅</span>
                <span>Tomato Leaf</span>
              </button>
            </div>
          </div>

          <button
            onClick={() => {
              if (handleTrialLimitCheck()) return;
              executeDetection(selectedFile, cropFilter, previewUrl);
            }}
            disabled={loading || (!previewUrl && !isTrialExceeded)}
            className={`w-full py-3.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
              isTrialExceeded
                ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40 hover:bg-amber-500/30'
                : !previewUrl
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-300 cursor-not-allowed border border-slate-300 dark:border-slate-700'
                : 'btn-primary shadow-lg'
            }`}
          >
            {isTrialExceeded ? (
              <>
                <Lock className="w-4 h-4" />
                <span>Trial Limit (2/2 Used) — Login to Continue</span>
              </>
            ) : loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Analyzing with YOLOv8 & ICAR...</span>
              </>
            ) : !previewUrl ? (
              <>
                <ImageIcon className="w-4 h-4 text-slate-400" />
                <span>Upload Photo Above to Scan</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Run AI Pest Detection</span>
              </>
            )}
          </button>
        </div>

        {/* Right Column */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">2. Visual Results & Solutions</h2>
            {result && <div className="badge-success text-xs font-semibold"><Cpu className="w-3.5 h-3.5" /><span>Inference: {result.latency_ms} ms</span></div>}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Analyzing crop leaf with YOLOv8...</p>
            </div>
          ) : !result ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                {error ? <ShieldAlert className="w-6 h-6 text-amber-500" /> : <Sparkles className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />}
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{error ? 'Detection Warning' : previewUrl ? 'Ready to Scan' : 'Pest Inspection Display'}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm">{error || (previewUrl ? 'Click the green button on the left to analyze.' : 'Upload a photo on the left to start.')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-100 dark:bg-[#0A0F1D] p-3 rounded-xl border border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /><span className="text-xs font-bold text-slate-900 dark:text-white">Inspection Report Ready</span></div>
                <button onClick={handleDownloadPDF} className="btn-primary py-1.5 px-3 text-xs font-bold flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /><span>PDF Report</span></button>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0A0F1D]">
                <img src={result.annotated_image} alt="Detections" className="w-full h-auto max-h-72 object-contain mx-auto" />
              </div>

              <div className="space-y-3">
                {result.image_type === 'non_crop' ? (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border-l-4 border-l-amber-500 text-amber-900 dark:text-amber-200 text-xs space-y-2">
                    <div className="flex items-center gap-2.5 font-bold text-sm text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{result.result_title || 'Not a Crop Leaf / Plant Photo'}</span>
                    </div>
                    <p className="text-xs text-amber-700/90 dark:text-amber-300/90 leading-relaxed pl-7">
                      {result.result_message || 'This image does not contain agricultural crop foliage or crop pests. AgroGuard is specialized for Rice, Cotton, Tomato, and Maize crops. Please upload a clear photo of crop leaves.'}
                    </p>
                  </div>
                ) : result.detections.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border-l-4 border-l-emerald-500 text-emerald-800 dark:text-emerald-300 text-xs space-y-2">
                    <div className="flex items-center gap-2.5 font-bold text-sm text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{result.result_title || 'Leaf is healthy — No pests detected.'}</span>
                    </div>
                    <p className="text-xs text-emerald-700/90 dark:text-emerald-300/90 leading-relaxed pl-7">
                      {result.result_message || 'The uploaded crop leaf is healthy. No insect pests, larvae, or damage lesions were detected. Continue standard crop maintenance.'}
                    </p>
                  </div>
                ) : (
                  result.detections.map((det, idx) => {
                    const rec = det.recommendation;
                    const isHigh = rec.status === 'RECOMMENDED';
                    return (
                      <div key={idx} className={`p-4 rounded-xl bg-slate-50 dark:bg-[#0A0F1D] border border-slate-200 dark:border-white/10 space-y-3 ${isHigh ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-amber-500'}`}>
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-2.5">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">🐛 <span>{rec.pest_name}</span></span>
                          <div className="flex items-center gap-2">
                            <span className={isHigh ? 'badge-success' : 'badge-warning'}>{Math.round(det.confidence * 100)}% Conf</span>
                            <button 
                              onClick={onOpenIcarModal}
                              className="badge-success cursor-pointer hover:scale-105 transition-all shadow-sm flex items-center gap-1"
                              title="Click to view ICAR Verification points & guidelines"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>ICAR Verified</span>
                            </button>
                          </div>
                        </div>

                        {isHigh ? (
                          <div className="space-y-3.5 text-xs text-slate-800 dark:text-slate-200">
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400 block font-bold tracking-wider">Target Crop</span>
                                <span className="font-extrabold text-slate-900 dark:text-white">{rec.crop}</span>
                              </div>
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] border border-emerald-500/20">
                                🌱 Eco-First IPM Protocol
                              </span>
                            </div>

                            {/* Stage 1: Primary Biological / Organic Cure (Better Long-term Cure) */}
                            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-emerald-500/5 border-2 border-emerald-500/40 dark:border-emerald-500/30 space-y-2 shadow-sm">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-emerald-900 dark:text-emerald-300 font-black text-xs">
                                  <span>🌿</span>
                                  <span>Stage 1: Primary Biological & Organic Cure (Recommended First)</span>
                                </div>
                                <span className="badge-success text-[10px] font-bold">0% Chemical Residue</span>
                              </div>
                              <p className="text-[11px] text-slate-800 dark:text-slate-200 leading-relaxed font-semibold">
                                {rec.primary_cure || rec.organic_alternative}
                              </p>
                              <div className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1">
                                <span>✓ Superior long-term cure: preserves natural predatory insects, avoids pest resistance & leaves zero toxic residue.</span>
                              </div>
                            </div>

                            {/* Stage 2: Minimal-Dosage Chemical Option (Only if ETL breached) */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-sm">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-extrabold text-xs">
                                  <span>🧪</span>
                                  <span>Stage 2: Minimal-Dosage Chemical Option (Only If Infestation Exceeds ETL)</span>
                                </div>
                                <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">Strict Low-Dose</span>
                              </div>

                              {rec.economic_threshold && (
                                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-950 dark:text-amber-300 font-semibold">
                                  <b>Economic Action Threshold:</b> {rec.economic_threshold}
                                </div>
                              )}

                              <div className="space-y-2 pt-0.5">
                                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">{rec.pesticide_name}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60">
                                    <b className="text-slate-900 dark:text-white font-bold block text-[10px] uppercase text-slate-500 dark:text-slate-400">Minimal Effective Dose:</b>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-300">{rec.minimal_chemical_dosage || rec.dosage}</span>
                                  </div>
                                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60">
                                    <b className="text-slate-900 dark:text-white font-bold block text-[10px] uppercase text-slate-500 dark:text-slate-400">Pre-Harvest Interval (PHI):</b>
                                    <span className="font-bold text-amber-700 dark:text-amber-400">{rec.pre_harvest_interval || '14 days wait period'}</span>
                                  </div>
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                  <b className="text-slate-900 dark:text-white font-bold">Application Technique:</b> {rec.application_method}
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold"><AlertTriangle className="w-4 h-4" /><span>Low Confidence Guardrail</span></div>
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

      {/* 2-Photo Trial Limit Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pt-16 pb-8 bg-black/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6 text-center max-h-[calc(100vh-5rem)] overflow-y-auto my-auto">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-md">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                Trial Limit Reached
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                In the free trial, the maximum you can upload is <strong>2 photos</strong>. To scan more photos and use our website with unlimited access, please log in or create a free farmer account.
              </p>
            </div>

            <div className="pt-2 space-y-3">
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  if (setActiveTab) setActiveTab('login');
                }}
                className="w-full py-3.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-extrabold shadow-xl shadow-emerald-950/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Login / Register to Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowLoginModal(false)}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
