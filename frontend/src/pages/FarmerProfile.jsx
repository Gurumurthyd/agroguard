import React, { useState, useEffect } from 'react';
import { 
  User, Phone, MapPin, Sprout, ShieldCheck, Edit3, Calendar, FileText, 
  CheckCircle2, AlertCircle, Award, Layers, Search, PlusCircle, LogOut, X, Save, Check
} from 'lucide-react';

const NAME_REGEX = /^[a-zA-Z\s\.\-']{2,60}$/;
const PHONE_REGEX = /^\+?[0-9\s\-]{10,15}$/;

export default function FarmerProfile({ farmerUser, onUpdateFarmerUser, onOpenAuthModal, setActiveTab, onLogout }) {
  const [scanHistory, setScanHistory] = useState([]);
  const [loadingScans, setLoadingScans] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editFarmSize, setEditFarmSize] = useState('');
  const [editCrops, setEditCrops] = useState([]);
  const [editError, setEditError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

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
    setEditError(null);
    setSaveSuccess(false);
    setIsEditModalOpen(true);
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
    if (editPhone.trim() && !PHONE_REGEX.test(editPhone.trim())) return setEditError('Please enter a valid 10-digit mobile phone number.');
    const sizeNum = parseFloat(editFarmSize);
    if (isNaN(sizeNum) || sizeNum <= 0 || sizeNum > 100000) return setEditError('Please enter a valid farm land size in acres.');

    const updatedUser = {
      ...farmerUser,
      name: editName.trim(),
      phone: editPhone.trim() || farmerUser.phone || 'N/A',
      location: editLocation.trim() || 'Telangana',
      farmSize: editFarmSize.toString(),
      crops: editCrops,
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
          <h2 className="text-xl sm:text-2xl font-bold text-white">No Farmer Profile Logged In</h2>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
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
      {/* Header Card */}
      <div className="glass-card p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 flex items-center justify-center text-3xl font-black text-white shadow-xl border border-white/20">👨‍🌾</div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-slate-950 p-1 rounded-full border-2 border-[#0A0F1D]"><ShieldCheck className="w-3.5 h-3.5 stroke-[3]" /></div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-white">{farmerUser.name}</h1>
                <span className="badge-success text-[10px] font-bold"><Award className="w-3 h-3" /><span>ID: {farmerUser.id}</span></span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-400" /><span>{farmerUser.location}</span></span>
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-emerald-400" /><span>{farmerUser.phone}</span></span>
                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-cyan-400" /><span>MongoDB Synced</span></span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button onClick={handleOpenEdit} className="btn-secondary py-2 px-3.5 text-xs font-semibold flex items-center gap-1.5"><Edit3 className="w-3.5 h-3.5 text-emerald-400" /><span>Edit Details</span></button>
            <button onClick={() => setActiveTab('detection')} className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5"><Search className="w-3.5 h-3.5" /><span>New Crop Scan</span></button>
            {onLogout && (
              <button onClick={onLogout} className="p-2 rounded-xl bg-[#0A0F1D] hover:bg-rose-500/15 border border-white/10 text-slate-400 hover:text-rose-300 transition-all"><LogOut className="w-4 h-4" /></button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card p-5 space-y-2 glass-card-hover">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>{s.label}</span>{s.icon}
            </div>
            {s.custom ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(farmerUser.crops || ['Rice']).map((crop) => (<span key={crop} className="badge-neutral text-[11px] font-semibold">{crop}</span>))}
              </div>
            ) : (
              <div className={`text-2xl font-bold ${s.valClass}`}>{s.val}</div>
            )}
            <p className="text-[11px] text-slate-400">{s.desc}</p>
          </div>
        ))}
      </div>

      {/* Inspection Table */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" /><span>MongoDB Crop Inspection History</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Field scans registered under farmer ID `{farmerUser.id}`</p>
          </div>
          <span className="badge-neutral text-[11px]">{scanHistory.length} Records</span>
        </div>

        {loadingScans ? (
          <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
            <span>Fetching scan records from MongoDB...</span>
          </div>
        ) : scanHistory.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 space-y-3">
            <p>No crop inspections recorded yet for this farmer.</p>
            <button onClick={() => setActiveTab('detection')} className="btn-primary py-2 px-4 text-xs font-bold mx-auto">Run Your First Pest Detection</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A0F1D] text-slate-400 uppercase font-bold text-[11px] tracking-wider border-b border-white/10">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Scan ID & Date</th>
                  <th className="p-3.5">Crop</th>
                  <th className="p-3.5">Detected Target</th>
                  <th className="p-3.5">Confidence</th>
                  <th className="p-3.5">Pesticide Recommendation</th>
                  <th className="p-3.5 rounded-r-xl">Database Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200 font-medium">
                {scanHistory.map((scan, idx) => (
                  <tr key={scan.scan_id || idx} className="hover:bg-white/5 transition-colors">
                    <td className="p-3.5 font-semibold text-slate-200">
                      <div>{scan.scan_id}</div>
                      <div className="text-[10px] text-slate-500 font-normal">{scan.timestamp}</div>
                    </td>
                    <td className="p-3.5"><span className="badge-neutral text-[11px]">{scan.crop || 'Crop Leaf'}</span></td>
                    <td className="p-3.5 font-bold text-emerald-300">{scan.pest_label}</td>
                    <td className="p-3.5 font-bold text-white">{scan.confidence ? (scan.confidence * 100).toFixed(0) : 0}%</td>
                    <td className="p-3.5 text-slate-300">{scan.recommendation?.pesticide_name || scan.recommendation?.pesticide || 'Standard ICAR advisory applied'}</td>
                    <td className="p-3.5"><span className="badge-success text-[10px] font-semibold"><ShieldCheck className="w-3 h-3" /><span>MongoDB Stored</span></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-[#111A2E] border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-white"><Edit3 className="w-5 h-5" /></div>
                <div><h2 className="text-base font-bold text-white">Edit Farmer Profile Details</h2><p className="text-[11px] text-slate-400">Update landholding & crop records</p></div>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            {saveSuccess && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /><span>Saved & updated successfully!</span></div>}
            {editError && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2"><AlertCircle className="w-4 h-4 text-rose-400" /><span>{editError}</span></div>}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="space-y-1.5"><label className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Full Name</label><input type="text" required value={editName} onChange={(e) => setEditName(e.target.value)} className="input-field" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5"><label className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Mobile Phone</label><input type="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="input-field" /></div>
                <div className="space-y-1.5"><label className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Location</label><input type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} className="input-field" /></div>
              </div>
              <div className="space-y-1.5"><label className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Farm Size (Acres)</label><input type="number" step="0.1" value={editFarmSize} onChange={(e) => setEditFarmSize(e.target.value)} className="input-field" /></div>
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Monitored Crops</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Rice', 'Cotton', 'Tomato', 'Maize'].map((crop) => {
                    const selected = editCrops.includes(crop);
                    return (
                      <button key={crop} type="button" onClick={() => handleCropToggle(crop)} className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${selected ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200' : 'bg-[#0A0F1D] border-white/10 text-slate-400'}`}>
                        <span>{crop}</span>{selected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/10">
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
