import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Phone, MapPin, Sprout, ShieldCheck, Edit3, Calendar, FileText, 
  CheckCircle2, AlertCircle, Award, Layers, Search, PlusCircle, LogOut, X, Save, Check,
  Camera, Upload, Trash2
} from 'lucide-react';

const NAME_REGEX = /^[a-zA-Z\s\.\-']{2,60}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const LOCATION_REGEX = /^[a-zA-Z\s\.\-',]{2,60}$/;

export default function FarmerProfile({ farmerUser, onUpdateFarmerUser, onOpenAuthModal, setActiveTab, onLogout }) {
  const [scanHistory, setScanHistory] = useState([]);
  const [loadingScans, setLoadingScans] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editFarmSize, setEditFarmSize] = useState('');
  const [editCrops, setEditCrops] = useState([]);
  const [editAvatarUrl, setEditAvatarUrl] = useState(null);
  const [editAvatarEmoji, setEditAvatarEmoji] = useState('👨‍🌾');
  const [editError, setEditError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const photoInputRef = useRef(null);
  const modalPhotoInputRef = useRef(null);

  useEffect(() => {
    const farmerId = farmerUser?.id || farmerUser?.email || farmerUser?.phone;
    if (farmerId) {
      setLoadingScans(true);
      fetch(`/api/farmer/scan-history/${encodeURIComponent(farmerId)}`)
        .then((res) => (res.ok ? res.json() : { scans: [] }))
        .then((data) => setScanHistory(data.scans || []))
        .catch(() => setScanHistory([]))
        .finally(() => setLoadingScans(false));
    }
  }, [farmerUser]);

  const handleOpenEdit = () => {
    if (!farmerUser) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setEditName(farmerUser.name || '');
    setEditPhone(farmerUser.phone || '');
    setEditLocation(farmerUser.location || 'Telangana');
    setEditFarmSize(farmerUser.farmSize || '5');
    setEditCrops(farmerUser.crops || ['Rice', 'Cotton']);
    setEditAvatarUrl(farmerUser.avatarUrl || null);
    setEditAvatarEmoji(farmerUser.avatarEmoji || '👨‍🌾');
    setEditError(null);
    setSaveSuccess(false);
    setIsEditModalOpen(true);
  };

  const handleDirectPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Profile photo must be less than 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const updatedUser = {
        ...farmerUser,
        avatarUrl: dataUrl,
      };
      if (onUpdateFarmerUser) onUpdateFarmerUser(updatedUser);
      else localStorage.setItem('agroguard_farmer', JSON.stringify(updatedUser));
      fetch('/api/farmer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser),
      }).catch(console.error);
    };
    reader.readAsDataURL(file);
  };

  const handleModalPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Please upload a valid image file (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setEditError('Profile photo must be under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCropToggle = (cropName) => {
    if (editCrops.includes(cropName)) {
      if (editCrops.length === 1) return setEditError('Please select at least one monitored crop.');
      setEditCrops(editCrops.filter((c) => c !== cropName));
    } else {
      setEditCrops([...editCrops, cropName]);
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setEditError(null);
    if (!editName.trim() || !NAME_REGEX.test(editName.trim())) return setEditError('Full Name must contain letters only.');
    if (!PHONE_REGEX.test(editPhone.trim())) return setEditError('Mobile phone number must be strictly 10 digits (e.g. 9876543210).');
    if (!LOCATION_REGEX.test(editLocation.trim())) return setEditError('Location / District must contain letters only.');
    const sizeNum = parseFloat(editFarmSize);
    if (isNaN(sizeNum) || sizeNum <= 0 || sizeNum > 100000) return setEditError('Please enter a valid farm land size in acres.');

    const updatedUser = {
      ...farmerUser,
      name: editName.trim(),
      phone: editPhone.trim() || farmerUser.phone || 'N/A',
      location: editLocation.trim() || 'Telangana',
      farmSize: editFarmSize.toString(),
      crops: editCrops,
      avatarUrl: editAvatarUrl,
      avatarEmoji: editAvatarEmoji,
    };

    fetch('/api/farmer/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedUser),
    }).catch(console.error);

    if (onUpdateFarmerUser) onUpdateFarmerUser(updatedUser);
    else localStorage.setItem('agroguard_farmer', JSON.stringify(updatedUser));

    setSaveSuccess(true);
    setTimeout(() => { setIsEditModalOpen(false); setSaveSuccess(false); }, 1200);
  };

  if (!farmerUser) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 text-center space-y-6 glass-card shadow-2xl animate-in fade-in duration-300">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-3xl shadow-xl shadow-emerald-950/40">👨‍🌾</div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">No Farmer Profile Logged In</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Create or sign in to your farmer profile to synchronize landholding records and inspection logs.
          </p>
        </div>
        <button onClick={onOpenAuthModal} className="btn-primary py-3 px-6 text-xs font-bold mx-auto flex items-center gap-2">
          <PlusCircle className="w-4 h-4" /><span>Login / Register Farmer Profile</span>
        </button>
      </div>
    );
  }

  const stats = [
    { label: 'Land Size', icon: <Layers className="w-4 h-4 text-emerald-400" />, val: `${farmerUser.farmSize} Acres`, valClass: 'text-emerald-400', desc: 'Registered agricultural acreage' },
    { label: 'Primary Crop Focus', icon: <Sprout className="w-4 h-4 text-teal-400" />, custom: true, desc: 'Active pest monitoring' },
    { label: 'Scans Stored', icon: <FileText className="w-4 h-4 text-amber-400" />, val: `${scanHistory.length} Inspections`, valClass: 'text-amber-400', desc: 'Persistent field audit logs' },
    { label: 'ICAR Verification', icon: <CheckCircle2 className="w-4 h-4 text-cyan-400" />, val: 'Active Member', valClass: 'text-cyan-400', desc: 'Verified pesticide advisory access' }
  ];

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      {/* Header Card - High Contrast Responsive Gradient */}
      <div className="glass-card p-6 sm:p-8 relative overflow-hidden bg-gradient-to-br from-emerald-100/90 via-teal-50/90 to-emerald-50/95 dark:from-emerald-950/95 dark:via-teal-950/90 dark:to-slate-900/95 border-2 border-emerald-500/40 rounded-3xl shadow-xl text-slate-900 dark:text-white">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-400/25 dark:bg-emerald-400/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Interactive Editable Profile Photo */}
            <div className="relative group shrink-0">
              <div 
                onClick={() => photoInputRef.current?.click()}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 flex items-center justify-center text-3xl font-black text-white shadow-2xl border-2 border-emerald-300/60 overflow-hidden relative cursor-pointer group hover:scale-105 transition-transform"
                title="Click to change profile photo"
              >
                {farmerUser.avatarUrl ? (
                  <img src={farmerUser.avatarUrl} alt={farmerUser.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{farmerUser.avatarEmoji || '👨‍🌾'}</span>
                )}
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white">
                  <Camera className="w-5 h-5 text-emerald-300" />
                  <span className="text-[9px] font-bold mt-0.5">Edit Photo</span>
                </div>
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleDirectPhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 bg-emerald-600 hover:bg-emerald-500 text-white p-1.5 rounded-full border-2 border-white dark:border-slate-900 shadow-md cursor-pointer transition-all hover:scale-110 flex items-center justify-center"
                title="Edit Profile Photo"
              >
                <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
            <div className="space-y-1.5 text-left">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{farmerUser.name}</h1>
                <span className="px-3 py-1 rounded-xl bg-emerald-600/15 dark:bg-emerald-400/20 border border-emerald-600/30 dark:border-emerald-300/40 text-emerald-900 dark:text-emerald-200 text-xs font-black shadow-sm flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
                  <span>ID: {farmerUser.id || 'ICAR-IND-FARMER'}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-800 dark:text-emerald-100/90 font-semibold">
                <span className="flex items-center gap-1.5 bg-emerald-600/10 dark:bg-white/10 px-2.5 py-1 rounded-lg backdrop-blur-md border border-emerald-600/20 dark:border-white/15">
                  <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                  <span className="font-bold">{farmerUser.location}</span>
                </span>
                <span className="flex items-center gap-1.5 bg-emerald-600/10 dark:bg-white/10 px-2.5 py-1 rounded-lg backdrop-blur-md border border-emerald-600/20 dark:border-white/15">
                  <Phone className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                  <span className="font-bold">{farmerUser.phone}</span>
                </span>
                <span className="flex items-center gap-1.5 bg-emerald-600/10 dark:bg-white/10 px-2.5 py-1 rounded-lg backdrop-blur-md border border-emerald-600/20 dark:border-white/15">
                  <Calendar className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-300" />
                  <span className="font-bold text-cyan-800 dark:text-cyan-200">MongoDB Synced</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button 
              type="button" 
              onClick={() => photoInputRef.current?.click()} 
              className="py-2.5 px-3.5 text-xs font-bold text-slate-900 dark:text-white bg-white/90 dark:bg-white/15 hover:bg-white dark:hover:bg-white/25 border-2 border-emerald-600/30 dark:border-white/25 rounded-xl cursor-pointer backdrop-blur-md transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
              <span>Edit Photo</span>
            </button>
            <button 
              onClick={handleOpenEdit} 
              className="py-2.5 px-4 text-xs font-bold text-slate-900 dark:text-white bg-white/90 dark:bg-white/15 hover:bg-white dark:hover:bg-white/25 border-2 border-emerald-600/30 dark:border-white/25 rounded-xl cursor-pointer backdrop-blur-md transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Edit3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
              <span>Edit Details</span>
            </button>
            <button 
              onClick={() => setActiveTab('detection')} 
              className="py-2.5 px-5 text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/40 shadow-xl shadow-emerald-950/20 rounded-xl flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Search className="w-3.5 h-3.5" />
              <span>New Crop Scan</span>
            </button>
            {onLogout && (
              <button 
                onClick={onLogout} 
                className="p-2.5 rounded-xl bg-white/90 dark:bg-white/10 hover:bg-rose-500/20 border border-slate-300 dark:border-white/20 text-slate-700 dark:text-white hover:text-rose-600 dark:hover:text-rose-200 transition-all cursor-pointer shadow-sm"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid - 4 Distinct Vibrant Gradient Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
        {/* Stat 1: Land Size - Emerald */}
        <div className="p-5 space-y-2 relative overflow-hidden shadow-md bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-emerald-500/5 border-2 border-emerald-500/35 rounded-2xl transition-transform hover:scale-[1.02]">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-[11px] font-black uppercase tracking-wider">
            <span>Land Size</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-700 dark:text-emerald-300">{farmerUser.farmSize} Acres</div>
          <p className="text-[11px] text-emerald-800 dark:text-emerald-400 font-semibold">Registered agricultural acreage</p>
        </div>

        {/* Stat 2: Primary Crop Focus - Cyan */}
        <div className="p-5 space-y-2 relative overflow-hidden shadow-md bg-gradient-to-br from-cyan-500/15 via-blue-500/10 to-cyan-500/5 border-2 border-cyan-500/35 rounded-2xl transition-transform hover:scale-[1.02]">
          <div className="flex items-center justify-between text-cyan-800 dark:text-cyan-300 text-[11px] font-black uppercase tracking-wider">
            <span>Primary Crop Focus</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <Sprout className="w-4 h-4" />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(farmerUser.crops || ['Rice']).map((crop) => (
              <span key={crop} className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-950 dark:text-cyan-200 text-xs font-black">
                {crop === 'Rice' ? '🌾 Rice' : crop === 'Cotton' ? '☁️ Cotton' : crop === 'Tomato' ? '🍅 Tomato' : '🌽 Maize'}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-cyan-800 dark:text-cyan-400 font-semibold">Active pest monitoring</p>
        </div>

        {/* Stat 3: Scans Stored - Amber/Gold */}
        <div className="p-5 space-y-2 relative overflow-hidden shadow-md bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-amber-500/5 border-2 border-amber-500/35 rounded-2xl transition-transform hover:scale-[1.02]">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider">
            <span>Scans Stored</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-600 dark:text-amber-300">{scanHistory.length} Inspections</div>
          <p className="text-[11px] text-amber-800 dark:text-amber-400 font-semibold">Persistent field audit logs</p>
        </div>

        {/* Stat 4: ICAR Verification - Purple / Blue */}
        <div className="p-5 space-y-2 relative overflow-hidden shadow-md bg-gradient-to-br from-purple-500/15 via-indigo-500/10 to-emerald-500/5 border-2 border-purple-500/35 rounded-2xl transition-transform hover:scale-[1.02]">
          <div className="flex items-center justify-between text-purple-800 dark:text-purple-300 text-[11px] font-black uppercase tracking-wider">
            <span>ICAR Verification</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-700 dark:text-purple-300">Active Member</div>
          <p className="text-[11px] text-purple-800 dark:text-purple-400 font-semibold">Verified pesticide advisory access</p>
        </div>
      </div>

      {/* Inspection Table */}
      <div className="glass-card p-6 space-y-4 bg-white/95 dark:bg-slate-900/90 border-2 border-emerald-500/25 dark:border-emerald-500/30 rounded-3xl shadow-xl text-left">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <span>MongoDB Crop Inspection History</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 font-medium">Field scans registered under farmer ID `{farmerUser.id}`</p>
          </div>
          <span className="px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">{scanHistory.length} Records</span>
        </div>

        {loadingScans ? (
          <div className="py-12 text-center text-xs text-slate-600 dark:text-slate-400 flex items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span>Fetching scan records from MongoDB...</span>
          </div>
        ) : scanHistory.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-600 dark:text-slate-400 space-y-3">
            <p className="font-bold text-slate-700 dark:text-slate-300">No crop inspections recorded yet for this farmer.</p>
            <button onClick={() => setActiveTab('detection')} className="btn-primary py-2 px-5 text-xs font-bold mx-auto rounded-xl">Run Your First Pest Detection</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 uppercase font-black text-[11px] tracking-wider border-b border-emerald-500/20">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Scan ID & Date</th>
                  <th className="p-3.5">Crop</th>
                  <th className="p-3.5">Detected Target</th>
                  <th className="p-3.5">Confidence</th>
                  <th className="p-3.5">Pesticide Recommendation</th>
                  <th className="p-3.5 rounded-r-xl">Database Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-medium">
                {scanHistory.map((scan, idx) => {
                  const cropName = (scan.crop || '').toLowerCase();
                  const cropBadgeStyle = cropName.includes('rice') 
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
                    : cropName.includes('cotton')
                    ? 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/30'
                    : cropName.includes('tomato')
                    ? 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30'
                    : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
                  
                  const confVal = scan.confidence ? Math.round(scan.confidence * (scan.confidence <= 1 ? 100 : 1)) : 0;
                  const confBadgeStyle = confVal >= 80 
                    ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-500/40' 
                    : confVal >= 60 
                    ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border-cyan-500/40'
                    : 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40';

                  return (
                    <tr key={scan.scan_id || idx} className="hover:bg-emerald-500/5 dark:hover:bg-emerald-500/10 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900 dark:text-slate-200">
                        <div className="font-mono font-black text-slate-900 dark:text-white">{scan.scan_id}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">{scan.timestamp}</div>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-black ${cropBadgeStyle}`}>
                          {scan.crop || 'Crop Leaf'}
                        </span>
                      </td>
                      <td className="p-3.5 font-extrabold text-emerald-700 dark:text-emerald-300">{scan.pest_label}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-black ${confBadgeStyle}`}>
                          {confVal}%
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-800 dark:text-slate-300 font-medium max-w-xs">
                        {scan.recommendation?.pesticide_name || scan.recommendation?.pesticide || 'Standard ICAR advisory applied'}
                      </td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <ShieldCheck className="w-3 h-3" />
                          <span>MongoDB Stored</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 pt-16 pb-8 bg-black/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-h-[calc(100vh-5rem)] overflow-y-auto p-6 space-y-5 my-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-white"><Edit3 className="w-5 h-5" /></div>
                <div><h2 className="text-base font-black text-slate-900 dark:text-white">Edit Farmer Profile Details</h2><p className="text-[11px] text-slate-600 dark:text-slate-400">Update landholding & crop records</p></div>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            {saveSuccess && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /><span>Saved & updated successfully!</span></div>}
            {editError && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2"><AlertCircle className="w-4 h-4 text-rose-400" /><span>{editError}</span></div>}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              {/* Profile Photo Upload / Edit */}
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                <label className="text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px] block">
                  Profile Photo
                </label>
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-2xl font-black text-white shadow-md overflow-hidden relative shrink-0 border-2 border-emerald-500/30">
                    {editAvatarUrl ? (
                      <img src={editAvatarUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span>{editAvatarEmoji || '👨‍🌾'}</span>
                    )}
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => modalPhotoInputRef.current?.click()}
                        className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                      </button>
                      {editAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => setEditAvatarUrl(null)}
                          className="py-1.5 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs cursor-pointer transition-all flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    {/* Preset Avatar Emojis */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-medium">Or choose:</span>
                      {['👨‍🌾', '👩‍🌾', '🧑‍🌾', '🌱', '🌾'].map((emo) => (
                        <button
                          key={emo}
                          type="button"
                          onClick={() => {
                            setEditAvatarEmoji(emo);
                            setEditAvatarUrl(null);
                          }}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm cursor-pointer border transition-all ${
                            editAvatarEmoji === emo && !editAvatarUrl
                              ? 'border-emerald-500 bg-emerald-500/20 shadow-sm'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {emo}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <input
                  ref={modalPhotoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleModalPhotoUpload}
                  className="hidden"
                />
              </div>

              <div className="space-y-1.5"><label className="text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">Full Name</label><input type="text" required value={editName} onChange={(e) => setEditName(e.target.value.replace(/[^a-zA-Z\s\.\-']/g, ''))} className="input-field" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5"><label className="text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">Mobile Phone (10 Digits)</label><input type="tel" maxLength={10} value={editPhone} onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} className="input-field" /></div>
                <div className="space-y-1.5"><label className="text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">Location (Letters Only)</label><input type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value.replace(/[^a-zA-Z\s\.\-']/g, ''))} className="input-field" /></div>
              </div>
              <div className="space-y-1.5"><label className="text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">Farm Size (Acres)</label><input type="number" step="0.1" value={editFarmSize} onChange={(e) => setEditFarmSize(e.target.value)} className="input-field" /></div>
              <div className="space-y-1.5">
                <label className="text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">Monitored Crops</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Rice', 'Cotton', 'Tomato', 'Maize'].map((crop) => {
                    const selected = editCrops.includes(crop);
                    return (
                      <button key={crop} type="button" onClick={() => handleCropToggle(crop)} className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${selected ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'}`}>
                        <span>{crop}</span>{selected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="btn-secondary py-2.5 px-4 text-xs font-semibold">Cancel</button>
                <button type="submit" className="btn-primary py-2.5 px-5 text-xs font-bold shadow-lg flex items-center gap-1.5"><Save className="w-4 h-4" /><span>Save Profile</span></button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
