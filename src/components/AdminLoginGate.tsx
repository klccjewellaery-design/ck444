import React, { useState } from 'react';
import { ShieldCheck, Lock, User, X, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { UserAccount } from '../types';
import { authFetch, setSessionToken } from '../utils/authSession';
import { sound } from '../utils/soundEffects';
import { isStaffRole } from '../utils/rbac';

interface AdminLoginGateProps {
  brandName: string;
  currentUser: UserAccount | null;
  onAdminAuthenticated: (user: UserAccount) => void;
  onBackHome: () => void;
  isBangla: boolean;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  brandName,
  currentUser,
  onAdminAuthenticated,
  onBackHome,
  isBangla,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError(
        isBangla
          ? 'অ্যাডমিন ইমেইল, ইউজারনেম অথবা ফোন নম্বর এবং পাসওয়ার্ড দিন'
          : 'Enter admin email, username, or phone and password'
      );
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await authFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        user?: UserAccount;
        token?: string;
        error?: string;
      };
      if (res.status === 405) {
        setError(
          isBangla
            ? 'অ্যাডমিন API সংযুক্ত নেই (HTTP 405)। Cloudflare Pages Functions অথবা VITE_API_BASE_URL সক্রিয় করুন।'
            : 'Admin API is unreachable (HTTP 405). Enable Cloudflare Pages Functions or set VITE_API_BASE_URL.'
        );
        return;
      }
      if (!res.ok || !json.user) {
        setError(
          json.error ||
            (isBangla
              ? `ভুল ইউজারনেম বা পাসওয়ার্ড! (HTTP ${res.status})`
              : `Invalid credentials (HTTP ${res.status})`)
        );
        return;
      }
      if (!isStaffRole(json.user.role)) {
        setError(
          isBangla
            ? 'এই অ্যাকাউন্টটির অ্যাডমিন বা মডারেটর অ্যাক্সেস নেই।'
            : 'This account does not have admin or moderator access.'
        );
        return;
      }
      if (json.token) {
        setSessionToken(json.token);
      }
      sound.playWin();
      onAdminAuthenticated(json.user);
    } catch {
      setError(
        isBangla
          ? 'সার্ভারে সংযোগ করা যায়নি। পুনরায় চেষ্টা করুন।'
          : 'Unable to reach server. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto p-4 bg-[#001419]/95 backdrop-blur-md">
      <div className="relative my-auto w-full max-w-sm bg-[#002632] border border-[#0e6b73] rounded-3xl p-6 shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to home"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#013941] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-600 to-rose-900 border border-rose-400/50 flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-7 h-7 text-[#ffe600]" />
          </div>
          <h2 className="text-xl font-black text-white font-display tracking-wide">
            {isBangla ? 'অ্যাডমিন পোর্টাল' : 'Admin Portal'}
          </h2>
          <p className="text-xs text-[#23ffc8] font-mono">
            {brandName} · /admin
          </p>
        </div>

        {currentUser && !isStaffRole(currentUser.role) && (
          <div className="px-3 py-2 rounded-xl bg-amber-950/40 border border-amber-500/40 text-[11px] text-amber-200 text-center">
            {isBangla
              ? `বর্তমানে "${currentUser.username}" হিসেবে লগইন আছেন। অ্যাডমিন বা মডারেটর অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।`
              : `Signed in as "${currentUser.username}". Sign in with a staff or admin account to continue.`}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="admin-login-id" className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'অ্যাডমিন ইমেইল (অথবা ইউজারনেম / ফোন)' : 'Admin Email (or Username / Phone)'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <User className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                id="admin-login-id"
                type="text"
                autoComplete="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="w-full bg-transparent text-sm text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'পাসওয়ার্ড' : 'Password'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="ml-2 text-slate-400 hover:text-[#23ffc8] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-rose-400 font-medium text-center">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full ck-gold-btn py-3 text-sm disabled:opacity-50"
          >
            {submitting
              ? isBangla
                ? 'যাচাই হচ্ছে...'
                : 'Verifying...'
              : isBangla
                ? 'অ্যাডমিন লগইন করুন'
                : 'Sign In to Admin'}
          </button>
        </form>

        <button
          type="button"
          onClick={onBackHome}
          className="w-full py-2 text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isBangla ? 'হোম পেজে ফিরে যান' : 'Return to Home'}</span>
        </button>
      </div>
    </div>
  );
};
