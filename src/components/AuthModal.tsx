import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, UserCheck, Lock, Phone, Gift, KeyRound, CheckCircle } from 'lucide-react';
import { UserAccount } from '../types';
import { sound } from '../utils/soundEffects';
import { setSessionToken } from '../utils/authSession';

interface AuthProps {
  onClose: () => void;
  onLoginSuccess: (user: UserAccount) => void;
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
    return { error: res.ok ? '' : 'সার্ভার থেকে সঠিক উত্তর পাওয়া যায়নি। পুনরায় চেষ্টা করুন।' };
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
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotHint, setShowForgotHint] = useState(false);

  const [otpCode, setOtpCode] = useState('');
  const [otpPreview, setOtpPreview] = useState('');
  const [otpSending, setOtpSending] = useState(false);

  const [refCode, setRefCode] = useState(defaultRefCode || 'SHAKIB75');
  const [promoCode, setPromoCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const remembered = localStorage.getItem('ck44_remember_id');
    if (remembered && mode === 'login') {
      setIdentifier(remembered);
    }
  }, [mode]);

  // Auto-generate & auto-fill verification code in Register mode as soon as modal opens or phone changes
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
        const res = await fetch('/api/auth/send-otp', {
          method: 'POST',
          credentials: 'same-origin',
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
        // Keep auto-generated local code gracefully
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
        isBangla ? 'আগে সঠিক মোবাইল নম্বর দিন (৮+ সংখ্যা)' : 'Enter a valid phone number (8+ digits)'
      );
      return null;
    }
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: cleanPhone }),
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      setError(
        json.error ||
          (isBangla ? 'ভেরিফিকেশন কোড পাঠানো যায়নি' : 'Failed to send verification code')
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
      setError(
        isBangla
          ? 'ভেরিফিকেশন সার্ভারে সংযোগ করা যায়নি। পুনরায় চেষ্টা করুন।'
          : 'Failed to reach verification service. Please try again.'
      );
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawId = identifier.trim();
    if (!rawId) {
      setError(
        isBangla ? 'ফোন নম্বর বা ইউজারনেম লিখুন' : 'Please enter phone number or username'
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

      // Auto-generate & fill OTP smoothly if user submits Register directly
      if (mode === 'register') {
        if (cleanPhone.length < 8) {
          setError(
            isBangla ? 'সঠিক মোবাইল নম্বর দিন (৮+ সংখ্যা)' : 'Enter a valid phone number (8+ digits)'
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

      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        setError(
          json.error ||
            (isBangla ? 'নিবন্ধন বা লগইন ব্যর্থ হয়েছে। পুনরায় চেষ্টা করুন।' : 'Authentication failed')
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
      sound.playWin();
      onLoginSuccess(json.user as UserAccount);
      onClose();
    } catch {
      setError(
        isBangla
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
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const json = await parseJsonSafe(res);
      if (res.ok && json.user) {
        if (json.token) {
          setSessionToken(String(json.token));
        }
        sound.playWin();
        onLoginSuccess(json.user as UserAccount);
        onClose();
      } else {
        setError(json.error || (isBangla ? 'ডেমো লগইন বন্ধ আছে' : 'Demo login is disabled'));
      }
    } catch {
      setError('Failed to start demo session');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-md bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl my-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#013941] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Banner */}
        <div className="p-6 pb-4 bg-gradient-to-b from-[#00352f] via-[#002632] to-[#002632] text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-[#ffe600] text-xs font-bold mb-2">
            <Gift className="w-3.5 h-3.5" />
            {mode === 'register'
              ? isBangla
                ? `ফ্রি ৳${signupBonus} ভেরিফাইড বোনাস (WELCOME10 = ৳১০)`
                : `FREE ৳${signupBonus} VERIFIED BONUS`
              : 'NAGODJET.COM SECURE'}
          </div>
          <h2 className="text-2xl font-black text-white tracking-wide font-display">
            {mode === 'login'
              ? isBangla
                ? 'লগইন করুন'
                : 'Member Login'
              : isBangla
              ? 'ভেরিফাইড নিবন্ধন'
              : 'Verified Registration'}
          </h2>
          <p className="text-xs text-[#23ffc8] mt-1 font-medium">
            {isBangla
              ? 'বাংলাদেশের #১ অফিসিয়াল গেমিং প্ল্যাটফর্ম'
              : 'Bangladesh #1 Official Gaming Platform'}
          </p>

          {/* Toggle Tabs */}
          <div className="grid grid-cols-2 p-1 bg-[#001c25] rounded-xl mt-4 border border-[#075a51]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                sound.playClick();
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-[#004e56] text-[#ffe600] shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isBangla ? 'লগইন' : 'Login'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                sound.playClick();
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-[#ffe600] text-[#002632] shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isBangla ? 'নিবন্ধন' : 'Register'}
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 pt-2 flex flex-col gap-3">
          <div>
            <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
              {mode === 'login'
                ? isBangla
                  ? 'মোবাইল নম্বর বা ইউজারনেম:'
                  : 'Phone Number or Username:'
                : isBangla
                ? 'মোবাইল নম্বর (যাচাইকৃত):'
                : 'Verified Phone Number:'}
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center bg-[#001c25] border border-[#075a51] rounded-xl px-3 py-2 focus-within:border-[#23ffc8]">
                <Phone className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder={mode === 'login' ? '01798442211 or admin' : '017XXXXXXXX'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-transparent font-mono text-sm text-white focus:outline-none"
                />
              </div>
              {mode === 'register' && (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpSending}
                  className="px-3 py-2.5 rounded-xl bg-[#004e56] hover:bg-[#096d78] border border-[#23ffc8]/50 text-[#23ffc8] text-xs font-bold whitespace-nowrap shrink-0"
                >
                  {otpSending
                    ? '...'
                    : otpPreview
                    ? isBangla
                      ? 'পুনরায় OTP'
                      : 'Resend'
                    : isBangla
                    ? 'OTP পাঠান'
                    : 'Send OTP'}
                </button>
              )}
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#e0fff7]">
                  {isBangla ? 'ভেরিফিকেশন কোড (OTP):' : 'Verification Code (OTP):'}
                </label>
                {otpPreview && (
                  <span className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    {isBangla ? `অটো কোড: ${otpPreview}` : `Auto: ${otpPreview}`}
                  </span>
                )}
              </div>
              <div className="flex items-center bg-[#001c25] border border-emerald-500/50 rounded-xl px-3 py-2 focus-within:border-[#23ffc8]">
                <KeyRound className="w-4 h-4 text-[#ffe600] mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="6-digit OTP code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="w-full bg-transparent font-mono text-sm font-bold tracking-widest text-[#ffe600] focus:outline-none"
                />
                {otpCode && (
                  <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 px-2 py-0.5 rounded-md shrink-0">
                    {isBangla ? 'অটো বসে গেছে' : 'Auto-filled'}
                  </span>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
              {isBangla ? 'পাসওয়ার্ড:' : 'Password:'}
            </label>
            <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-xl px-3 py-2 focus-within:border-[#23ffc8]">
              <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>
          </div>

          {mode === 'login' ? (
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[#ffe600]"
                />
                <span>{isBangla ? 'মনে রাখুন' : 'Remember me'}</span>
              </label>
              <button
                type="button"
                onClick={() => setShowForgotHint((p) => !p)}
                className="text-[#23ffc8] hover:underline"
              >
                {isBangla ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#e0fff7] block mb-1">
                    {isBangla ? 'রেফারেল কোড (ঐচ্ছিক):' : 'Referral Code:'}
                  </label>
                  <input
                    type="text"
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#075a51] font-mono text-xs text-[#ffe600] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#e0fff7] block mb-1">
                    {isBangla ? 'প্রোমো কোড (WELCOME10):' : 'Promo (WELCOME10):'}
                  </label>
                  <input
                    type="text"
                    placeholder="WELCOME10"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#075a51] font-mono text-xs text-[#23ffc8] focus:outline-none uppercase"
                  />
                </div>
              </div>

              <div className="px-3 py-2 rounded-xl bg-emerald-950/35 border border-emerald-500/30 text-[10px] text-emerald-200 leading-relaxed">
                {isBangla
                  ? '✓ ভেরিফিকেশন কোড (OTP) অটো জেনারেট হয়ে ঘরে বসে যাবে। মোবাইল নম্বর ও পাসওয়ার্ড দিয়েই সরাসরি নিবন্ধন করতে পারবেন।'
                  : '✓ Verification OTP is auto-generated and filled automatically. Just enter your phone & password to register.'}
              </div>
            </>
          )}

          {showForgotHint && mode === 'login' && (
            <div className="px-3 py-2 rounded-xl bg-[#013941] border border-[#0b5d66] text-[11px] text-[#23ffc8]">
              {isBangla
                ? 'পাসওয়ার্ড রিসেট করতে ২৪/৭ লাইভ চ্যাট বা হোয়াটসঅ্যাপে আপনার নিবন্ধিত নম্বর পাঠান।'
                : 'Contact 24/7 Live Chat or WhatsApp with your registered phone to reset password.'}
            </div>
          )}

          {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full ck-gold-btn py-3 text-sm disabled:opacity-50"
          >
            {submitting
              ? isBangla
                ? 'অপেক্ষা করুন...'
                : 'Authenticating...'
              : mode === 'login'
              ? isBangla
                ? 'লগইন করুন'
                : 'Sign In Now'
              : isBangla
              ? 'ভেরিফাই ও নিবন্ধন সম্পন্ন করুন'
              : 'Verify & Register'}
          </button>

          {(allowDemoLogin || showAdminQuickFill) && (
            <>
              <div className="relative flex py-0.5 items-center">
                <div className="flex-grow border-t border-[#075a51]" />
                <span className="flex-shrink mx-3 text-[11px] text-slate-400 font-medium">
                  QUICK ACCESS
                </span>
                <div className="flex-grow border-t border-[#075a51]" />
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
                    className="py-2.5 px-2 rounded-xl bg-[#217c1e] hover:bg-[#289625] text-xs font-bold text-white border border-[#2db12a] transition-colors flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span className="truncate">{isBangla ? 'ডেমো প্লেয়ার' : '1-Click Demo'}</span>
                  </button>
                )}

                {showAdminQuickFill && (
                  <button
                    type="button"
                    onClick={handleAdminQuickFill}
                    className="py-2.5 px-2 rounded-xl bg-[#05444d] hover:bg-[#095964] text-xs font-bold text-[#ffe600] border border-[#0b5d66] transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
                    <span className="truncate">{isBangla ? 'অ্যাডমিন লগইন' : 'Fill Admin'}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
