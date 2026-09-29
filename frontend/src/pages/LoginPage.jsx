import React, { useState, useEffect } from 'react';
import { 
  Sprout, User, Lock, Eye, EyeOff, ArrowRight, ArrowLeft,
  CheckCircle2, AlertCircle, RefreshCw, KeyRound, MapPin, Phone,
  Mail, Clock
} from 'lucide-react';
import AgroLeafLogo from '../components/AgroLeafLogo.jsx';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const NAME_REGEX = /^[a-zA-Z\s\.\-']{2,60}$/;
const LOCATION_REGEX = /^[a-zA-Z0-9\s\.\-',/]{2,100}$/;

const maskEmail = (email) => {
  if (!email || !email.includes('@')) return email;
  const [name, domain] = email.split('@');
  if (name.length <= 2) return `${name[0]}***@${domain}`;
  const start = name.slice(0, 2);
  const end = name.slice(-2);
  const masked = '*'.repeat(Math.max(3, name.length - 4));
  return `${start}${masked}${end}@${domain}`;
};

const formatTimer = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function LoginPage({ onLoginSuccess, setActiveTab, currentFarmer }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Form Fields
  const [formData, setFormData] = useState({
    identifier: currentFarmer?.email || currentFarmer?.phone || '',
    password: '',
    name: '',
    email: '',
    phone: '',
    location: '',
    farmSize: '2'
  });

  // Forgot Password Steps & Timers
  const [fpStep, setFpStep] = useState(1);
  const [fpEmail, setFpEmail] = useState('');
  const [devOtp, setDevOtp] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpTimer, setOtpTimer] = useState(300); // 5 minutes = 300s
  const [resendCooldown, setResendCooldown] = useState(60); // 60s cooldown
  const [resending, setResending] = useState(false);

  useEffect(() => {
    let interval = null;
    if (mode === 'forgot' && fpStep === 2) {
      interval = setInterval(() => {
        setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [mode, fpStep]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
  };

  // Handle Login Submit
  const handleLogin = async (e, customIdentifier = null, customPassword = null) => {
    if (e && e.preventDefault) e.preventDefault();
    setLoading(true);
    setError(null);

    const id = (customIdentifier || formData.identifier || formData.email || '').trim();
    const pwd = customPassword || formData.password;

    if (!id) {
      setError('Please enter your Farmer ID, Email, or Phone number.');
      setLoading(false);
      return;
    }
    if (!pwd || pwd.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: id, password: pwd }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const loggedFarmer = data.farmer;
        if (data.token) localStorage.setItem('agroguard_token', data.token);
        localStorage.setItem('agroguard_farmer', JSON.stringify(loggedFarmer));
        if (onLoginSuccess) onLoginSuccess(loggedFarmer);
        if (setActiveTab) setActiveTab('dashboard');
      } else {
        const errorDetail = Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg || JSON.stringify(d)).join(', ')
          : (data.detail || 'Incorrect Farmer ID, Email, or Password.');
        setError(errorDetail);
      }
    } catch (err) {
      setError('Network connection error. Is the backend server running?');
    } finally {
      setLoading(false);
    }
  };

  // Handle Registration Submit
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!NAME_REGEX.test(formData.name.trim())) {
      setError('Please enter a valid full name (letters, spaces, dots, hyphens only).');
      setLoading(false);
      return;
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }

    // Strip spaces, dashes, +91
    let rawPhone = (formData.phone || '').trim().replace(/[\s\-\(\)\+]/g, '');
    if (rawPhone.startsWith('91') && rawPhone.length === 12) {
      rawPhone = rawPhone.slice(2);
    }
    if (!PHONE_REGEX.test(rawPhone)) {
      setError('Phone number must be a valid 10-digit mobile number (e.g. 9876543210).');
      setLoading(false);
      return;
    }

    const loc = (formData.location || '').trim() || 'Telangana, India';
    if (!LOCATION_REGEX.test(loc)) {
      setError('Location / District must contain letters or digits (e.g. Warangal, Telangana).');
      setLoading(false);
      return;
    }

    if (!formData.password || formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    const regEmail = formData.email.trim();
    const regPassword = formData.password;

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: regEmail,
          phone: rawPhone,
          location: loc,
          farmSize: (formData.farmSize || '2').toString().trim(),
          password: regPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccessMessage('Account created successfully! Logging you in...');
        if (data.farmer) {
          const loggedFarmer = data.farmer;
          if (data.token) localStorage.setItem('agroguard_token', data.token);
          localStorage.setItem('agroguard_farmer', JSON.stringify(loggedFarmer));
          setTimeout(() => {
            if (onLoginSuccess) onLoginSuccess(loggedFarmer);
            if (setActiveTab) setActiveTab('dashboard');
          }, 600);
        } else {
          setTimeout(() => {
            handleLogin(null, regEmail, regPassword);
          }, 600);
        }
      } else {
        const errorDetail = Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg || JSON.stringify(d)).join(', ')
          : (data.detail || 'Registration failed. Email or phone may already exist.');
        setError(errorDetail);
      }
    } catch (err) {
      setError('Network error registering account. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password OTP Flow
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const email = fpEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFpStep(2);
        setSuccessMessage(data.message || 'If an account exists with this email, an OTP has been sent.');
        if (data.dev_otp) {
          setDevOtp(data.dev_otp);
          setOtpCode(data.dev_otp);
        } else {
          setDevOtp(null);
          setOtpCode('');
        }
        setOtpTimer(300); // 5 minutes
        setResendCooldown(60); // 60s cooldown
      } else {
        setError(data.detail || 'Could not send OTP. Please try again.');
      }
    } catch (err) {
      setError('Cannot connect to backend server. Make sure backend is running on port 8000 (run "python start.py").');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setSuccessMessage(null);

    const email = fpEmail.trim().toLowerCase();
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSuccessMessage(data.message || 'A fresh 6-digit OTP code has been dispatched to your email.');
        if (data.dev_otp) {
          setDevOtp(data.dev_otp);
          setOtpCode(data.dev_otp);
        } else {
          setDevOtp(null);
          setOtpCode('');
        }
        setOtpTimer(300); // Reset 5-minute timer
        setResendCooldown(60); // Reset 60s cooldown
      } else {
        setError(data.detail || 'Could not resend OTP. Please wait before trying again.');
      }
    } catch (err) {
      setError('Cannot connect to backend server. Make sure backend is running on port 8000.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const cleanOtp = otpCode.trim();
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the full 6-digit OTP code.');
      setLoading(false);
      return;
    }
    if (otpTimer === 0) {
      setError('This OTP has expired. Please click Resend OTP to receive a new code.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail.trim().toLowerCase(), otp: cleanOtp }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFpStep(3);
        setSuccessMessage('OTP verified successfully! Please enter your new password.');
        setError(null);
      } else {
        setError(data.detail || 'Invalid OTP code. Please check and try again.');
      }
    } catch (err) {
      setError('Cannot connect to backend server. Make sure backend is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      setLoading(false);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match. Please ensure both passwords match.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fpEmail.trim().toLowerCase(),
          otp: otpCode.trim(),
          new_password: newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSuccessMessage('Password reset successfully! Redirecting to login...');
        setFormData((prev) => ({ ...prev, identifier: fpEmail.trim(), password: '' }));
        setTimeout(() => {
          setMode('login');
          setFpStep(1);
          setFpEmail('');
          setOtpCode('');
          setNewPassword('');
          setConfirmNewPassword('');
          setSuccessMessage('Password updated successfully! You can now log in with your new password.');
        }, 1500);
      } else {
        setError(data.detail || 'Password reset failed. Please try again or request a new OTP.');
      }
    } catch (err) {
      setError('Cannot connect to backend server. Make sure backend is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] py-8 px-4 sm:px-6 lg:px-8 flex items-center justify-center relative overflow-hidden transition-colors duration-300">
      
      {/* Centered Split-Screen Container Exactly Matching Mockup Panel 2 (50/50 Split) */}
      <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[600px]">
        
        {/* =================================================================== */}
        {/* LEFT COLUMN: VISUAL AGRICULTURAL PANEL (MATCHING PANEL 2 OF MOCKUP) */}
        {/* =================================================================== */}
        <div 
          className="relative p-8 sm:p-12 flex flex-col justify-between text-white overflow-hidden select-none bg-cover bg-center min-h-[420px] lg:min-h-full"
          style={{ backgroundImage: `url('/assets/dewy_leaves.jpg')` }}
        >
          {/* Deep Green Crop Foliage Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/75 via-[#022c22]/70 to-[#011a14]/85" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_40%,_rgba(0,0,0,0.6)_100%)]" />

          {/* Top Home Back Button */}
          <div className="relative z-10">
            <button
              onClick={() => setActiveTab('intro')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/40 hover:bg-black/60 border border-white/20 text-emerald-200 text-xs font-bold transition-all cursor-pointer backdrop-blur-sm shadow-md"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
          </div>

          {/* Center Brand Identity: Leaf Logo + AgroGuard + Subtitle */}
          <div className="relative z-10 flex flex-col items-center text-center my-auto py-8 space-y-4">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shadow-[0_0_35px_rgba(52,211,153,0.4)] backdrop-blur-sm">
              <AgroLeafLogo className="w-12 h-12" leafColor="#4ade80" stemColor="#22c55e" />
            </div>

            <div className="space-y-1">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight drop-shadow-lg" style={{ color: '#ffffff' }}>
                AgroGuard
              </h1>
              <p className="text-sm sm:text-base font-bold tracking-wide" style={{ color: '#86efac' }}>
                Pest Detection & Smart Advisor
              </p>
            </div>

            <div className="pt-4 space-y-2.5 max-w-xs">
              <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: '#ffffff' }}>
                Smart Detection. Smarter Farming.
              </h2>
              <p className="text-xs sm:text-sm italic font-serif leading-relaxed" style={{ color: '#a7f3d0' }}>
                “Better decisions today, healthier harvests tomorrow.”
              </p>
            </div>
          </div>

          {/* Bottom Security / ICAR Badge */}
          <div className="relative z-10 text-center border-t border-white/15 pt-4">
            <p className="text-xs font-semibold tracking-wide" style={{ color: '#a7f3d0' }}>
              Verified ICAR Agricultural Protocols • YOLOv8 Edge
            </p>
          </div>
        </div>

        {/* =================================================================== */}
        {/* RIGHT COLUMN: LOGIN / REGISTER CARD (MATCHING PANEL 2 OF MOCKUP) */}
        {/* =================================================================== */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-start bg-white dark:bg-slate-900 text-slate-900 dark:text-white transition-colors overflow-y-auto max-h-[88vh]">
          
          {/* Notifications / Alerts */}
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* MODE: LOGIN FORM (MATCHING PANEL 2 RIGHT CARD) */}
          {/* ------------------------------------------------------------- */}
          {mode === 'login' && (
            <div className="space-y-6 my-auto py-2">
              <div>
                <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  Welcome Back!
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                  Login to your AgroGuard account
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {/* Identifier Input */}
                <div className="space-y-1 text-left">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Farmer ID, Email, or Mobile Phone
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="identifier"
                      placeholder="Enter Farmer ID, email, or mobile number"
                      value={formData.identifier}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1 text-left">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 pr-10 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-500 cursor-pointer transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password Row */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 select-none font-medium">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(null); }}
                    className="text-emerald-700 dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Submit Button Exactly as in Mockup: Green with Arrow */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-bold shadow-lg shadow-emerald-950/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.01]"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Login</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Register Switch */}
              <div className="text-center text-xs text-slate-600 dark:text-slate-400 pt-2">
                Don't have an account?{' '}
                <button
                  onClick={() => { setMode('register'); setError(null); }}
                  className="text-emerald-700 dark:text-emerald-400 font-extrabold hover:underline cursor-pointer ml-1 text-sm"
                >
                  Register
                </button>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* MODE: REGISTER FORM (LINE BY LINE WITH CLEAR FONT) */}
          {/* ------------------------------------------------------------- */}
          {mode === 'register' && (
            <div className="space-y-4 text-left pt-2 pb-6">
              <div className="pb-1">
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  Join AgroGuard
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                  Create your farmer account to track seasonal field scans & ICAR treatments
                </p>
              </div>

              <form onSubmit={handleRegister} className="space-y-3.5">
                {/* 1. Full Name (Line by Line) */}
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Full Name (Farmer Name)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="name"
                      placeholder="Enter farmer full name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                {/* 2. Email Address (Line by Line) */}
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    placeholder="Enter email address"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {/* 3. 10-Digit Mobile Phone (Line by Line) */}
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    10-Digit Mobile Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      name="phone"
                      maxLength={10}
                      placeholder="Enter 10-digit mobile number"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                {/* 4. Farm Location / State (Line by Line) */}
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Farm Location (District, State)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="location"
                      placeholder="Enter district and state"
                      value={formData.location}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                {/* 5. Farm Land Size (Line by Line) */}
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Farm Land Size (in Acres)
                  </label>
                  <input
                    type="number"
                    name="farmSize"
                    placeholder="Enter farm size in acres"
                    value={formData.farmSize}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {/* 6. Password (Line by Line) */}
                <div className="space-y-1">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                    Create Password (Minimum 8 Characters)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="Enter a secure password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-500 cursor-pointer transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Register Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-bold shadow-lg shadow-emerald-950/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-3 hover:scale-[1.01]"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Create Farmer Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center text-xs text-slate-600 dark:text-slate-400 pt-2">
                Already have an account?{' '}
                <button
                  onClick={() => { setMode('login'); setError(null); }}
                  className="text-emerald-700 dark:text-emerald-400 font-extrabold hover:underline cursor-pointer ml-1 text-sm"
                >
                  Login
                </button>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* MODE: FORGOT PASSWORD (OTP RESET) */}
          {/* ------------------------------------------------------------- */}
          {mode === 'forgot' && (
            <div className="space-y-5 my-auto py-2">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  Reset Password
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
                  {fpStep === 1 && 'Enter your registered email address to receive a secure 6-digit OTP code.'}
                  {fpStep === 2 && 'Enter the 6-digit verification code sent to your email.'}
                  {fpStep === 3 && 'Create and confirm your new secure account password.'}
                </p>
              </div>

              {/* STEP 1: ENTER EMAIL */}
              {fpStep === 1 && (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div className="space-y-1 text-left">
                    <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        placeholder="e.g. farmer@example.com"
                        value={fpEmail}
                        onChange={(e) => setFpEmail(e.target.value)}
                        required
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !fpEmail.trim()}
                    className="w-full py-3.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-bold shadow-lg shadow-emerald-950/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.01]"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Send OTP Code</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* STEP 2: VERIFY OTP */}
              {fpStep === 2 && (
                <form onSubmit={handleVerifyOtp} className="space-y-4 text-left">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Code sent to: <strong className="text-slate-900 dark:text-white font-mono">{maskEmail(fpEmail)}</strong></span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setFpStep(1); setError(null); setSuccessMessage(null); setDevOtp(null); }}
                      className="text-emerald-700 dark:text-emerald-400 hover:underline font-bold text-xs cursor-pointer shrink-0 ml-2"
                    >
                      Change
                    </button>
                  </div>

                  {devOtp && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-300 dark:border-emerald-700/60 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-medium">
                        <KeyRound className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Development OTP: <strong className="font-mono tracking-widest text-sm text-emerald-900 dark:text-emerald-100 font-bold">{devOtp}</strong> (Auto-filled)</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                      6-Digit OTP Verification Code
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="••••••"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        required
                        autoFocus
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-center tracking-[0.4em] font-mono text-xl font-black focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                      />
                    </div>
                  </div>

                  {/* Countdown Timer & Resend Button */}
                  <div className="flex items-center justify-between text-xs px-1 pt-1">
                    <div className={`flex items-center gap-1.5 font-semibold ${otpTimer === 0 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{otpTimer > 0 ? `Expires in ${formatTimer(otpTimer)}` : 'OTP Expired'}</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0 || resending}
                      className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      {resending ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                    </button>
                  </div>

                  {otpTimer === 0 && (
                    <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">
                      Your OTP code has expired. Please click <strong>Resend OTP</strong> above to receive a new code.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading || otpCode.trim().length !== 6 || otpTimer === 0}
                    className="w-full py-3.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-bold shadow-lg shadow-emerald-950/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.01]"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Verify OTP</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* STEP 3: RESET PASSWORD */}
              {fpStep === 3 && (
                <form onSubmit={handleResetPassword} className="space-y-4 text-left">
                  {/* New Password */}
                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                      New Password (Minimum 8 Characters)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="Enter your new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        autoFocus
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-500 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter your new password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        required
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-500 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Password Match Status */}
                  {confirmNewPassword && (
                    <p className={`text-xs font-semibold ${newPassword === confirmNewPassword ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>
                      {newPassword === confirmNewPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading || newPassword.length < 8 || newPassword !== confirmNewPassword}
                    className="w-full py-3.5 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-bold shadow-lg shadow-emerald-950/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.01]"
                  >
                    {loading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Reset Password</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Bottom Back to Login Link */}
              <div className="text-center text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(null); setSuccessMessage(null); setFpStep(1); }}
                  className="text-emerald-700 dark:text-emerald-400 font-extrabold hover:underline cursor-pointer ml-1 text-sm"
                >
                  Return to Login
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
