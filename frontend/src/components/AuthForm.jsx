import React, { useState } from 'react';
import { 
  Sprout, UserPlus, LogIn, ShieldCheck, MapPin, Phone, User, 
  Layers, AlertCircle, Mail, Lock, KeyRound, 
  CheckCircle2, ArrowLeft, RefreshCw, Eye, EyeOff
} from 'lucide-react';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const NAME_REGEX = /^[a-zA-Z\s\.\-']{2,60}$/;
const LOCATION_REGEX = /^[a-zA-Z0-9\s\.\-',/]{2,100}$/;

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-700' };
  if (pwd.length < 8) return { score: 1, label: 'Too Short (Min 8 Chars)', color: 'bg-rose-500' };
  let score = 2;
  if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd) && pwd.length >= 10) score += 1;

  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-teal-400' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-400' };
};

export default function AuthForm({ onLoginSuccess, setActiveTab, currentFarmer, onClose, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [signupSuccess, setSignupSuccess] = useState(false);

  const [fpStep, setFpStep] = useState(1);
  const [fpEmail, setFpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resendingOtp, setResendingOtp] = useState(false);

  const [formData, setFormData] = useState({
    name: currentFarmer?.name || '',
    email: currentFarmer?.email || '',
    phone: currentFarmer?.phone || '',
    location: currentFarmer?.location || '',
    farmSize: currentFarmer?.farmSize || '',
    password: '',
    confirmPassword: '',
  });

  const resetAllStates = () => {
    setError(null);
    setSuccessMessage(null);
    setSignupSuccess(false);
    setFpStep(1);
    setOtpCode('');
    setDevOtp(null);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
  };

  const handleSwitchMode = (newMode) => {
    resetAllStates();
    setMode(newMode);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!EMAIL_REGEX.test(formData.email.trim())) {
      setError('Please enter a valid email address (e.g. farmer@example.com).');
      setLoading(false);
      return;
    }
    if (!formData.password || formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email.trim(), password: formData.password }),
      });

      if (res.ok) {
        const data = await res.json();
        const loggedFarmer = data.farmer;
        if (data.token) localStorage.setItem('agroguard_token', data.token);
        localStorage.setItem('agroguard_farmer', JSON.stringify(loggedFarmer));
        if (onLoginSuccess) onLoginSuccess(loggedFarmer);
        if (setActiveTab) setActiveTab('dashboard');
        if (onClose) onClose();
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(errData.detail || 'Incorrect email or password. Please verify and try again.');
      }
    } catch (err) {
      setError('Network error. Could not connect to AgroGuard backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!NAME_REGEX.test(formData.name.trim())) {
      setError('Full Name must contain only letters, spaces, dots, or hyphens (at least 2 chars).');
      setLoading(false);
      return;
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }
    let rawPhone = (formData.phone || '').trim().replace(/[\s\-\(\)\+]/g, '');
    if (rawPhone.startsWith('91') && rawPhone.length === 12) {
      rawPhone = rawPhone.slice(2);
    }
    if (!PHONE_REGEX.test(rawPhone)) {
      setError('Mobile phone number must be strictly 10 digits (e.g. 9876543210).');
      setLoading(false);
      return;
    }
    const loc = (formData.location || '').trim() || 'Telangana, India';
    if (!LOCATION_REGEX.test(loc)) {
      setError('Location / District must contain letters or digits (e.g. Ludhiana, Punjab).');
      setLoading(false);
      return;
    }
    const fsVal = parseFloat(formData.farmSize);
    if (isNaN(fsVal) || fsVal <= 0 || fsVal > 100000) {
      setError('Land size must be a valid positive number in acres (e.g. 5.0).');
      setLoading(false);
      return;
    }
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: rawPhone,
        location: loc,
        farmSize: formData.farmSize.toString().trim(),
        password: formData.password,
      };

      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSignupSuccess(true);
        setSuccessMessage('Farmer profile created successfully — please log in to continue.');
      } else {
        setError(Array.isArray(data.detail) ? data.detail.map(d => d.msg).join(', ') : (data.detail || 'Could not create farmer profile.'));
      }
    } catch (err) {
      setError('Network error. Failed to reach server.');
    } finally {
      setLoading(false);
    }
  };

  const handleFpStep1 = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    if (!EMAIL_REGEX.test(fpEmail.trim())) {
      setError('Please enter a valid email address format.');
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFpStep(2);
        setSuccessMessage(data.message || `A 6-digit OTP code has been dispatched to ${fpEmail.trim()}.`);
        setOtpCode('');
      } else {
        setError(Array.isArray(data.detail) ? data.detail.map(d => d.msg).join(', ') : (data.detail || 'No account found with this email address.'));
      }
    } catch (err) {
      setError('Network error sending request.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter a 6-digit OTP code.');
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail.trim(), otp: otpCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFpStep(4);
        setSuccessMessage('OTP code verified! Please set your new account password.');
      } else {
        setError(data.detail || 'Invalid or expired OTP code.');
      }
    } catch (err) {
      setError('Network error verifying OTP.');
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
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail.trim(), otp: otpCode.trim(), new_password: newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFpStep(5);
        setSuccessMessage('Password reset complete! You can now log in with your new password.');
      } else {
        setError(data.detail || 'Password reset failed.');
      }
    } catch (err) {
      setError('Network error resetting password.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResendingOtp(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSuccessMessage('A fresh OTP code has been sent to your email.');
        setOtpCode('');
      } else {
        setError(data.detail || 'Failed to resend OTP.');
      }
    } catch (err) {
      setError('Network error resending OTP.');
    } finally {
      setResendingOtp(false);
    }
  };

  const renderInputField = (icon, label, type, name, placeholder, value, onChange, required = true, togglePass = null, showPass = false) => (
    <div>
      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">{label}</label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600 dark:text-emerald-400">
          {icon}
        </div>
        <input
          type={togglePass ? (showPass ? 'text' : 'password') : type}
          name={name}
          maxLength={name === 'phone' ? 10 : name === 'otpCode' ? 6 : 60}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={required}
          className="w-full pl-11 pr-[#40px] py-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-sm font-medium"
        />
        {togglePass && (
          <button
            type="button"
            onClick={togglePass}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-500 transition-colors"
          >
            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );

  const pwdStrength = getPasswordStrength(mode === 'register' ? formData.password : newPassword);

  return (
    <div className="w-full max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-xl dark:shadow-2xl relative overflow-hidden text-slate-900 dark:text-white transition-colors duration-300">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 mb-3">
          {mode === 'login' ? <LogIn className="w-6 h-6" /> : mode === 'register' ? <UserPlus className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Register Farmer Account' : 'Password Recovery'}
        </h2>
        <p className="text-slate-600 dark:text-slate-300 text-xs mt-1.5 font-medium">
          {mode === 'login' ? 'Access your AgroGuard AI crop health portal' : mode === 'register' ? 'Join thousands of farmers protecting crop yields' : 'Reset your AgroGuard password securely'}
        </p>
      </div>

      {/* Mode Switches */}
      {mode !== 'forgot_password' && (
        <div className="flex bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl mb-6 border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => handleSwitchMode('login')}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${mode === 'login' ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`}
          >
            <LogIn className="w-4 h-4" /> Sign In
          </button>
          <button
            onClick={() => handleSwitchMode('register')}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${mode === 'register' ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`}
          >
            <UserPlus className="w-4 h-4" /> Create Account
          </button>
        </div>
      )}

      {/* Banners */}
      {error && (
        <div className="mb-5 p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-700 dark:text-rose-300 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div className="flex-1 font-medium">{error}</div>
        </div>
      )}
      {successMessage && (
        <div className="mb-5 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
          <div className="flex-1 font-medium">{successMessage}</div>
        </div>
      )}

      {/* LOGIN FORM */}
      {mode === 'login' && (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          {renderInputField(<Mail className="w-5 h-5" />, 'Email Address', 'email', 'email', 'Enter email address', formData.email, e => setFormData({ ...formData, email: e.target.value }))}
          {renderInputField(<Lock className="w-5 h-5" />, 'Password (Min 8 Chars)', 'password', 'password', '••••••••', formData.password, e => setFormData({ ...formData, password: e.target.value }), true, () => setShowPassword(!showPassword), showPassword)}

          <div className="flex justify-end">
            <button type="button" onClick={() => handleSwitchMode('forgot_password')} className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-bold">
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><LogIn className="w-5 h-5" /> Sign In to Portal</>}
          </button>
        </form>
      )}

      {/* SIGNUP FORM */}
      {mode === 'register' && (
        <form onSubmit={handleSignupSubmit} className="space-y-4">
          {signupSuccess ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Registration Complete!</h3>
              <p className="text-slate-600 dark:text-slate-300 text-xs max-w-sm mx-auto font-medium">Your farmer profile is created. Click below to sign in with your credentials.</p>
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className="py-3 px-6 bg-emerald-500 text-slate-950 font-extrabold rounded-xl text-xs hover:bg-emerald-400 transition-all shadow-lg"
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <>
              {renderInputField(<User className="w-5 h-5" />, 'Full Name', 'text', 'name', 'Enter farmer full name', formData.name, e => setFormData({ ...formData, name: e.target.value.replace(/[^a-zA-Z\s\.\-']/g, '') }))}
              {renderInputField(<Mail className="w-5 h-5" />, 'Email Address', 'email', 'email', 'Enter email address', formData.email, e => setFormData({ ...formData, email: e.target.value }))}
              {renderInputField(<Phone className="w-5 h-5" />, 'Mobile Number (Strictly 10 Digits)', 'tel', 'phone', 'Enter 10-digit mobile number', formData.phone, e => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderInputField(<MapPin className="w-5 h-5" />, 'Location / District (Letters Only)', 'text', 'location', 'Enter district and state', formData.location, e => setFormData({ ...formData, location: e.target.value.replace(/[^a-zA-Z\s\.\-']/g, '') }))}
                {renderInputField(<Layers className="w-5 h-5" />, 'Farm Size (Acres)', 'number', 'farmSize', 'Enter farm size in acres', formData.farmSize, e => setFormData({ ...formData, farmSize: e.target.value }))}
              </div>
              {renderInputField(<Lock className="w-5 h-5" />, 'Password (Min 8 Chars)', 'password', 'password', '••••••••', formData.password, e => setFormData({ ...formData, password: e.target.value }), true, () => setShowPassword(!showPassword), showPassword)}
              
              {formData.password && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 font-semibold">
                    <span>Password Strength:</span>
                    <span className="text-slate-900 dark:text-white font-bold">{pwdStrength.label}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className={`h-full ${pwdStrength.color} transition-all duration-300`} style={{ width: `${(pwdStrength.score / 4) * 100}%` }} />
                  </div>
                </div>
              )}

              {renderInputField(<ShieldCheck className="w-5 h-5" />, 'Confirm Password', 'password', 'confirmPassword', '••••••••', formData.confirmPassword, e => setFormData({ ...formData, confirmPassword: e.target.value }), true, () => setShowConfirmPassword(!showConfirmPassword), showConfirmPassword)}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 text-sm disabled:opacity-50 mt-2"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><UserPlus className="w-5 h-5" /> Complete Registration</>}
              </button>
            </>
          )}
        </form>
      )}

      {/* FORGOT PASSWORD FORM */}
      {mode === 'forgot_password' && (
        <div className="space-y-4">
          {fpStep === 1 && (
            <form onSubmit={handleFpStep1} className="space-y-4">
              {renderInputField(<Mail className="w-5 h-5" />, 'Registered Email Address', 'email', 'fpEmail', 'e.g. farmer@example.com', fpEmail, e => setFpEmail(e.target.value))}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Send OTP Code'}
              </button>
            </form>
          )}

          {fpStep === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {renderInputField(<KeyRound className="w-5 h-5" />, 'Enter 6-Digit OTP Code', 'text', 'otpCode', '123456', otpCode, e => setOtpCode(e.target.value))}
              <div className="flex justify-between items-center text-xs">
                <button type="button" onClick={handleResendOtp} disabled={resendingOtp} className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-bold">
                  {resendingOtp ? 'Resending...' : 'Resend OTP Code'}
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Verify Code'}
              </button>
            </form>
          )}

          {fpStep === 4 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {renderInputField(<Lock className="w-5 h-5" />, 'New Password', 'password', 'newPassword', '••••••••', newPassword, e => setNewPassword(e.target.value), true, () => setShowNewPassword(!showNewPassword), showNewPassword)}
              {renderInputField(<ShieldCheck className="w-5 h-5" />, 'Confirm New Password', 'password', 'confirmNewPassword', '••••••••', confirmNewPassword, e => setConfirmNewPassword(e.target.value), true, () => setShowConfirmNewPassword(!showConfirmNewPassword), showConfirmNewPassword)}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Reset Password'}
              </button>
            </form>
          )}

          {fpStep === 5 && (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Password Updated!</h3>
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className="py-3 px-6 bg-emerald-500 text-slate-950 font-extrabold rounded-xl text-xs hover:bg-emerald-400 transition-all shadow-lg"
              >
                Sign In Now
              </button>
            </div>
          )}

          {fpStep !== 5 && (
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className="w-full py-2.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 mt-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Sign In
            </button>
          )}
        </div>
      )}
    </div>
  );
}
