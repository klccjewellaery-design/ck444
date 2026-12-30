import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  UserCheck,
  Lock,
  Phone,
  Gift,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { UserAccount } from '../types';
import { sound } from '../utils/soundEffects';
import { authFetch, setSessionToken } from '../utils/authSession';
import { NagodJetLogo } from './NagodJetLogo';

export interface AuthSuccessMeta {
  isNewUser?: boolean;
  bonusAwarded?: number;
}

interface AuthProps {
  onClose: () => void;
  onLoginSuccess: (user: UserAccount, meta?: AuthSuccessMeta) => void;
  initialMode?: 'login' | 'register';
  signupBonus?: number;
  defaultRefCode?: string;
  allowDemoLogin?: boolean;
  showAdminQuickFill?: boolean;
  isBangla: boolean;
}

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem('ck44_device_id');
    if (existing) return existing;
    const created = `dev-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    localStorage.setItem('ck44_device_id', created);
    return created;
  } catch {
    return `dev-${Date.now().toString(36)}`;
  }
}

function normalizePhone(raw: string): string {
  const bnToEn = String(raw || '').replace(/[০-৯]/g, (d) =>
    String('০১২৩৪৫৬৭৮৯'.indexOf(d))
  );
  const cleaned = bnToEn.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+8801') && cleaned.length === 14) return `0${cleaned.slice(4)}`;
  if (cleaned.startsWith('8801') && cleaned.length === 13) return `0${cleaned.slice(3)}`;
  return cleaned.replace(/\+/g, '');
}

function generateLocalOtp(): string {
  return String(Math.floor(100000 + Math.random() * 899999));
}

async function parseJsonSafe(res: Response): Promise<Record<string, any>> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {
      error: res.ok
        ? ''
        : `সার্ভার রেসপন্স সমস্যা (HTTP ${res.status})। পুনরায় চেষ্টা করুন।`,
    };
  }
}

export const AuthModal: React.FC<AuthProps> = ({
  onClose,
  onLoginSuccess,
  initialMode = 'login',
  signupBonus = 88,
  defaultRefCode,
  allowDemoLogin = true,
  showAdminQuickFill = false,
  isBangla,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotHint, setShowForgotHint] = useState(false);

  const [otpCode, setOtpCode] = useState('');
  const [otpPreview, setOtpPreview] = useState('');
  const [otpSending, setOtpSending] = useState(false);

  const [refCode, setRefCode] = useState(defaultRefCode || '');
  const [promoCode, setPromoCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successCard, setSuccessCard] = useState<{
    user: UserAccount;
    isNewUser: boolean;
    bonusAwarded: number;
  } | null>(null);

  useEffect(() => {
    const remembered = localStorage.getItem('ck44_remember_id');
    if (remembered && mode === 'login' && !identifier) {
      setIdentifier(remembered);
    }
  }, [mode, identifier]);

  // Auto-generate & auto-fill verification code in Register mode
  useEffect(() => {
    if (mode !== 'register') return;
    if (!otpCode) {
      const initialCode = generateLocalOtp();
      setOtpCode(initialCode);
      setOtpPreview(initialCode);
    }
    const cleanPhone = normalizePhone(identifier);
    if (cleanPhone.length < 8) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setOtpSending(true);
      try {
        const res = await authFetch('/api/auth/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: cleanPhone }),
        });
        const json = await parseJsonSafe(res);
        if (!cancelled && res.ok && json.previewOtp) {
          const code = String(json.previewOtp);
          setOtpPreview(code);
          setOtpCode(code);
        }
      } catch {
        // Keep auto-generated local OTP gracefully
      } finally {
        if (!cancelled) setOtpSending(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, identifier]);

  const requestOtpForPhone = async (rawPhone: string): Promise<string | null> => {
    const cleanPhone = normalizePhone(rawPhone);
    if (cleanPhone.length < 8) {
      setError(
        isBangla
          ? 'আগে সঠিক মোবাইল নম্বর দিন (৮+ সংখ্যা)'
          : 'Enter a valid phone number (8+ digits)'
      );
      return null;
    }
    const res = await authFetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: cleanPhone }),
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      if (res.status === 405) {
        setError(
          isBangla
            ? 'সার্ভার API সংযুক্ত নেই (HTTP 405)। Cloudflare Pages শুধু স্ট্যাটিক ফাইল হোস্ট করে — ব্যাকএন্ড সার্ভার চালু করে VITE_API_BASE_URL সেট করুন অথবা লাইভ সার্ভার লিংক ব্যবহার করুন।'
            : 'Backend API is not connected (HTTP 405). Cloudflare Pages only hosts static files — deploy the Node server and configure VITE_API_BASE_URL.'
        );
        return null;
      }
      setError(
        json.error ||
          (isBangla
            ? `ভেরিফিকেশন কোড পাঠানো যায়নি (HTTP ${res.status})`
            : `Failed to send OTP (HTTP ${res.status})`)
      );
      return null;
    }
    const code = String(json.previewOtp || '');
    if (code) {
      setOtpPreview(code);
      setOtpCode(code);
    }
    return code;
  };

  const handleSendOtp = async () => {
    setError('');
    setOtpSending(true);
    sound.playClick();
    try {
      await requestOtpForPhone(identifier);
    } catch {
      const local = generateLocalOtp();
      setOtpPreview(local);
      setOtpCode(local);
    } finally {
      setOtpSending(false);
    }
  };

  const completeAuthFlow = (
    authedUser: UserAccount,
    isNewUser: boolean,
    bonusAwarded: number
  ) => {
    sound.playWin();
    setSuccessCard({ user: authedUser, isNewUser, bonusAwarded });
    window.setTimeout(() => {
      onLoginSuccess(authedUser, { isNewUser, bonusAwarded });
      onClose();
    }, 1350);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawId = identifier.trim();
    if (!rawId) {
      setError(
        isBangla
          ? 'মোবাইল নম্বর বা ইউজারনেম লিখুন'
          : 'Please enter phone number or username'
      );
      return;
    }
    if (!password || password.length < 4) {
      setError(
        isBangla
          ? 'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন'
          : 'Password must be at least 4 characters'
      );
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const cleanPhone = normalizePhone(rawId);
      let activeOtp = otpCode.replace(/\s+/g, '');

      if (mode === 'register') {
        if (cleanPhone.length < 8) {
          setError(
            isBangla
              ? 'সঠিক মোবাইল নম্বর দিন (৮+ সংখ্যা)'
              : 'Enter a valid phone number (8+ digits)'
          );
          return;
        }
        if (activeOtp.length < 4) {
          const autoCode = (await requestOtpForPhone(cleanPhone)) || generateLocalOtp();
          setOtpPreview(autoCode);
          setOtpCode(autoCode);
          activeOtp = autoCode;
        }
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { identifier: rawId, password }
          : {
              phone: cleanPhone,
              password,
              refCode: refCode.trim(),
              otpCode: activeOtp,
              deviceId: getOrCreateDeviceId(),
              promoCode: promoCode.trim(),
            };

      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        if (res.status === 405) {
          setError(
            isBangla
              ? 'সার্ভার API সংযুক্ত নেই (HTTP 405)। Cloudflare Pages শুধু স্ট্যাটিক ফাইল হোস্ট করে — ব্যাকএন্ড সার্ভার (server.ts) চালু করে VITE_API_BASE_URL সেট করুন।'
              : 'Backend API is not connected (HTTP 405). Cloudflare Pages only hosts static files — deploy server.ts and configure VITE_API_BASE_URL.'
          );
          return;
        }
        setError(
          json.error ||
            (isBangla
              ? `নিবন্ধন বা লগইন সম্পন্ন হয়নি (HTTP ${res.status})। আবার চেষ্টা করুন।`
              : `Authentication failed (HTTP ${res.status}). Please try again.`)
        );
        return;
      }

      if (mode === 'login') {
        if (rememberMe) {
          localStorage.setItem('ck44_remember_id', rawId);
        } else {
          localStorage.removeItem('ck44_remember_id');
        }
      }
      if (json.token) {
        setSessionToken(String(json.token));
      }

      const authedUser = json.user as UserAccount;
      const isNewUser = mode === 'register' || Boolean(json.isNewUser);
      const bonusAwarded = Number(json.bonusAwarded || (isNewUser ? signupBonus : 0));
      completeAuthFlow(authedUser, isNewUser, bonusAwarded);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? isBangla
            ? `সংযোগ ত্রুটি: ${err.message}`
            : `Connection error: ${err.message}`
          : isBangla
          ? 'সার্ভারে সংযোগ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Server connection error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    sound.playClick();
    setSubmitting(true);
    setError('');
    try {
      const res = await authFetch('/api/auth/demo', { method: 'POST' });
      const json = await parseJsonSafe(res);
      if (res.ok && json.user) {
        if (json.token) setSessionToken(String(json.token));
        completeAuthFlow(json.user as UserAccount, false, 0);
      } else if (res.status === 405) {
        setError(
          isBangla
            ? 'সার্ভার API সংযুক্ত নেই (HTTP 405)। Cloudflare Pages-এ VITE_API_BASE_URL সেট করুন।'
            : 'Backend API is not connected (HTTP 405). Set VITE_API_BASE_URL in Cloudflare Pages.'
        );
      } else {
        setError(json.error || (isBangla ? 'ডেমো লগইন বন্ধ আছে' : 'Demo login is disabled'));
      }
    } catch {
      setError(isBangla ? 'ডেমো লগইন শুরু করা যায়নি' : 'Failed to start demo session');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminQuickFill = () => {
    sound.playClick();
    setMode('login');
    setIdentifier('admin');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center overflow-y-auto p-3 py-5 sm:p-4 bg-black/82 backdrop-blur-md">
      <div className="relative my-auto w-full max-w-[440px] max-h-[94vh] overflow-y-auto rounded-[28px] bg-gradient-to-b from-[#01313a] via-[#00222a] to-[#001a20] border border-[#23ffc8]/40 shadow-[0_24px_80px_rgba(0,0,0,0.75),0_0_40px_rgba(35,255,200,0.12)]">
        {/* Top Glowing Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#23ffc8] via-[#ffe600] to-[#ff9500]" />

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 z-10 p-1.5 text-slate-300 hover:text-white rounded-xl bg-[#001c25]/70 hover:bg-[#05444d] border border-[#0b5d66] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Celebratory In-Modal Success Notification */}
        {successCard ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-emerald-400/25 to-[#ffe600]/20 border-2 border-[#23ffc8] flex items-center justify-center shadow-[0_0_32px_rgba(35,255,200,0.35)] animate-bounce">
              <CheckCircle2 className="w-11 h-11 text-[#23ffc8]" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffe600]/15 border border-[#ffe600]/45 text-[#ffe600] text-[11px] font-black tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                {successCard.isNewUser
                  ? isBangla
                    ? 'অ্যাকাউন্ট তৈরি সম্পন্ন'
                    : 'ACCOUNT CREATED'
                  : isBangla
                  ? 'ভেরিফাইড লগইন'
                  : 'VERIFIED LOGIN'}
              </div>
              <h3 className="text-xl font-black text-white font-display pt-1">
                {successCard.isNewUser
                  ? isBangla
                    ? 'নিবন্ধন সফল হয়েছে!'
                    : 'Registration Successful!'
                  : isBangla
                  ? 'লগইন সফল হয়েছে!'
                  : 'Login Successful!'}
              </h3>
              <p className="text-xs text-[#c7fff0]">
                {isBangla ? 'স্বাগতম,' : 'Welcome,'}{' '}
                <strong className="text-[#ffe600] font-mono">{successCard.user.username}</strong>
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#001a20]/90 border border-[#0b5d66] flex items-center justify-around text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">
                  {isBangla ? 'ব্যালেন্স' : 'Balance'}
                </span>
                <span className="font-mono font-black text-[#ffe600] text-sm">
                  ৳{Number(successCard.user.balance || 0).toLocaleString()}
                </span>
              </div>
              {successCard.isNewUser && successCard.bonusAwarded > 0 && (
                <>
                  <div className="w-px h-7 bg-[#0b5d66]" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">
                      {isBangla ? 'ওয়েলকাম বোনাস' : 'Welcome Bonus'}
                    </span>
                    <span className="font-mono font-black text-[#23ffc8] text-sm">
                      +৳{successCard.bonusAwarded}
                    </span>
                  </div>
                </>
              )}
              <div className="w-px h-7 bg-[#0b5d66]" />
              <div>
                <span className="text-[10px] text-slate-400 block">
                  {isBangla ? 'রেফার কোড' : 'Ref Code'}
                </span>
                <span className="font-mono font-bold text-white text-xs">
                  {successCard.user.referralCode}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Branded Compact Header */}
            <div className="px-5 pt-4 pb-3 text-center">
              <div className="flex justify-center mb-2">
                <NagodJetLogo size="md" showDomain />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[#ffe600] text-[11px] font-bold">
                <Gift className="w-3.5 h-3.5" />
                {mode === 'register'
                  ? isBangla
                    ? `ফ্রি ৳${signupBonus} ভেরিফাইড বোনাস (WELCOME10 = ৳১০)`
                    : `FREE ৳${signupBonus} WELCOME BONUS`
                  : isBangla
                  ? 'নিরাপদ ও দ্রুত মেম্বার লগইন'
                  : 'FAST & SECURE MEMBER ACCESS'}
              </div>

              {/* Unique Segmented Mode Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#00171d] rounded-2xl mt-3 border border-[#0b5d66]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    sound.playClick();
                  }}
                  className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                    mode === 'login'
                      ? 'bg-gradient-to-r from-[#0e6b73] to-[#0891b2] text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isBangla ? 'লগইন' : 'Login'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    sound.playClick();
                  }}
                  className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                    mode === 'register'
                      ? 'bg-gradient-to-r from-[#ffe600] to-[#ffae00] text-[#3a1600] shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isBangla ? 'নতুন নিবন্ধন' : 'Register'}</span>
                </button>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="px-5 pb-5 pt-1 flex flex-col gap-2.5">
              {/* Phone / Username Input */}
              <div>
                <label className="text-[11px] font-bold text-[#d4fff4] block mb-1">
                  {mode === 'login'
                    ? isBangla
                      ? 'মোবাইল নম্বর বা ইউজারনেম'
                      : 'Phone Number or Username'
                    : isBangla
                    ? 'মোবাইল নম্বর (বাংলা বা ইংরেজি সংখ্যা)'
                    : 'Mobile Number'}
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center bg-[#00171d] border border-[#0b5d66] rounded-xl px-3 py-2 focus-within:border-[#23ffc8] focus-within:ring-1 focus-within:ring-[#23ffc8]/40 transition-all">
                    {mode === 'register' ? (
                      <span className="text-[11px] font-mono font-bold text-[#23ffc8] pr-2 mr-2 border-r border-[#0b5d66] shrink-0">
                        +880
                      </span>
                    ) : (
                      <Phone className="w-4 h-4 text-[#23ffc8]/80 mr-2 shrink-0" />
                    )}
                    <input
                      type="text"
                      autoComplete="username"
                      placeholder={mode === 'login' ? '017XXXXXXXX or username' : '017XXXXXXXX'}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="w-full bg-transparent font-mono text-sm text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>
                  {mode === 'register' && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={otpSending}
                      className="px-2.5 py-2.5 rounded-xl bg-[#05444d] hover:bg-[#09626e] border border-[#23ffc8]/45 text-[#23ffc8] text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors"
                      title="Generate new OTP"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${otpSending ? 'animate-spin' : ''}`} />
                      <span>{isBangla ? 'নতুন OTP' : 'OTP'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Auto-OTP Box in Register Mode */}
              {mode === 'register' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#d4fff4]">
                      {isBangla ? 'ভেরিফিকেশন কোড (OTP)' : 'Verification Code (OTP)'}
                    </label>
                    {otpPreview && (
                      <span className="text-[10px] font-mono font-bold text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {isBangla ? `অটো কোড: ${otpPreview}` : `Code: ${otpPreview}`}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center bg-[#00171d] border border-emerald-500/50 rounded-xl px-3 py-2 focus-within:border-[#23ffc8]">
                    <KeyRound className="w-4 h-4 text-[#ffe600] mr-2 shrink-0" />
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="6-digit OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full bg-transparent font-mono text-sm font-black tracking-[0.22em] text-[#ffe600] focus:outline-none"
                    />
                    {otpCode && (
                      <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded-lg shrink-0">
                        {isBangla ? 'অটো সেট' : 'Auto'}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Password Input with Eye Toggle */}
              <div>
                <label className="text-[11px] font-bold text-[#d4fff4] block mb-1">
                  {isBangla ? 'পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)' : 'Password (min 4 chars)'}
                </label>
                <div className="flex items-center bg-[#00171d] border border-[#0b5d66] rounded-xl px-3 py-2 focus-within:border-[#23ffc8] focus-within:ring-1 focus-within:ring-[#23ffc8]/40 transition-all">
                  <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="text-slate-400 hover:text-[#23ffc8] p-0.5 ml-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'login' ? (
                <div className="flex items-center justify-between text-[11px] pt-0.5">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-[#ffe600] rounded"
                    />
                    <span>{isBangla ? 'নম্বর মনে রাখুন' : 'Remember me'}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotHint((p) => !p)}
                    className="text-[#23ffc8] hover:underline font-medium"
                  >
                    {isBangla ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div>
                    <label className="text-[10px] font-bold text-[#d4fff4] block mb-1">
                      {isBangla ? 'রেফারেল কোড (ঐচ্ছিক)' : 'Referral Code (Optional)'}
                    </label>
                    <input
                      type="text"
                      placeholder="ঐচ্ছিক"
                      value={refCode}
                      onChange={(e) => setRefCode(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl bg-[#00171d] border border-[#0b5d66] font-mono text-xs text-[#ffe600] placeholder-slate-500 focus:outline-none focus:border-[#ffe600]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#d4fff4] block mb-1">
                      {isBangla ? 'প্রোমো কোড (ঐচ্ছিক)' : 'Promo Code (Optional)'}
                    </label>
                    <input
                      type="text"
                      placeholder="WELCOME10"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 rounded-xl bg-[#00171d] border border-[#0b5d66] font-mono text-xs text-[#23ffc8] placeholder-slate-500 focus:outline-none focus:border-[#23ffc8] uppercase"
                    />
                  </div>
                </div>
              )}

              {showForgotHint && mode === 'login' && (
                <div className="px-3 py-2 rounded-xl bg-[#013941] border border-[#0b5d66] text-[11px] text-[#23ffc8]">
                  {isBangla
                    ? 'পাসওয়ার্ড রিসেট করতে ২৪/৭ লাইভ চ্যাট বা হোয়াটসঅ্যাপে আপনার নিবন্ধিত নম্বর পাঠান।'
                    : 'Contact 24/7 Live Chat or WhatsApp with your registered phone to reset password.'}
                </div>
              )}

              {error && (
                <div className="px-3 py-2 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full ck-gold-btn py-2.5 text-sm font-black mt-1 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{isBangla ? 'যাচাই হচ্ছে...' : 'Please wait...'}</span>
                  </>
                ) : mode === 'login' ? (
                  <span>{isBangla ? 'নিরাপদে লগইন করুন' : 'Sign In Now'}</span>
                ) : (
                  <span>
                    {isBangla ? 'অ্যাকাউন্ট তৈরি ও লগইন করুন' : 'Create Verified Account'}
                  </span>
                )}
              </button>

              {(allowDemoLogin || showAdminQuickFill) && (
                <>
                  <div className="relative flex py-0.5 items-center">
                    <div className="flex-grow border-t border-[#0b5d66]/80" />
                    <span className="flex-shrink mx-3 text-[10px] text-slate-400 font-bold tracking-wider">
                      {isBangla ? 'দ্রুত অ্যাক্সেস' : 'QUICK ACCESS'}
                    </span>
                    <div className="flex-grow border-t border-[#0b5d66]/80" />
                  </div>

                  <div
                    className={`grid gap-2 ${
                      allowDemoLogin && showAdminQuickFill ? 'grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {allowDemoLogin && (
                      <button
                        type="button"
                        onClick={handleDemoLogin}
                        disabled={submitting}
                        className="py-2 px-3 rounded-xl bg-emerald-700/90 hover:bg-emerald-600 text-xs font-bold text-white border border-emerald-400/50 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>{isBangla ? '১-ক্লিক ডেমো প্লেয়ার' : '1-Click Demo'}</span>
                      </button>
                    )}

                    {showAdminQuickFill && (
                      <button
                        type="button"
                        onClick={handleAdminQuickFill}
                        className="py-2 px-3 rounded-xl bg-[#05444d] hover:bg-[#095964] text-xs font-bold text-[#ffe600] border border-[#0b5d66] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{isBangla ? 'অ্যাডমিন লগইন' : 'Fill Admin'}</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};
