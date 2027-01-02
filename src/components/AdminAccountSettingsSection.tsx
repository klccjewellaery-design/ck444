import React, { useEffect, useState } from 'react';
import {
  CheckCircle,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  User,
  AlertTriangle,
} from 'lucide-react';
import { UserRole } from '../types';
import { authFetch, setSessionToken } from '../utils/authSession';
import { sound } from '../utils/soundEffects';

interface AdminAccountSettingsSectionProps {
  currentStaff: {
    id: string;
    username: string;
    email?: string;
    phone?: string;
    role: UserRole;
  } | null;
  onLogout: () => void;
  notify: (msg: string) => void;
  isBangla: boolean;
}

export const AdminAccountSettingsSection: React.FC<AdminAccountSettingsSectionProps> = ({
  currentStaff,
  onLogout,
  notify,
  isBangla,
}) => {
  const [adminEmail, setAdminEmail] = useState(currentStaff?.email || '');
  const [envManagedEmail, setEnvManagedEmail] = useState(false);
  const [envManagedPassword, setEnvManagedPassword] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPassword, setShowEmailPassword] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');
  const [emailEnvWarning, setEmailEnvWarning] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [envWarning, setEnvWarning] = useState(false);

  useEffect(() => {
    let active = true;
    authFetch('/api/admin/account')
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json().catch(() => ({}))) as {
          user?: { email?: string };
          envManagedEmail?: boolean;
          envManagedPassword?: boolean;
        };
        if (!active) return;
        if (json.user?.email) {
          setAdminEmail(json.user.email);
        }
        setEnvManagedEmail(Boolean(json.envManagedEmail));
        setEnvManagedPassword(Boolean(json.envManagedPassword));
      })
      .catch(() => {
        // Keep currentStaff email fallback quietly
      });
    return () => {
      active = false;
    };
  }, [currentStaff?.id]);

  useEffect(() => {
    if (currentStaff?.email && !adminEmail) {
      setAdminEmail(currentStaff.email);
    }
  }, [currentStaff?.email, adminEmail]);

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setEmailSuccess('');

    const cleanedEmail = newEmail.trim().toLowerCase();
    if (!cleanedEmail || !emailPassword) {
      setEmailError(
        isBangla
          ? 'নতুন ইমেইল এবং বর্তমান পাসওয়ার্ড দিন।'
          : 'Enter both your new admin email and current password.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanedEmail)) {
      setEmailError(
        isBangla ? 'সঠিক একটি ইমেইল ঠিকানা লিখুন।' : 'Please enter a valid email address.'
      );
      return;
    }
    if (cleanedEmail === adminEmail.toLowerCase()) {
      setEmailError(
        isBangla
          ? 'এই ইমেইলটি ইতিমধ্যেই আপনার অ্যাকাউন্টে সেট করা আছে।'
          : 'That email is already assigned to your account.'
      );
      return;
    }

    setSavingEmail(true);
    try {
      const res = await authFetch('/api/admin/account/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newEmail: cleanedEmail, currentPassword: emailPassword }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        user?: { email?: string };
        error?: string;
        envOverrideWarning?: boolean;
      };
      if (!res.ok) {
        setEmailError(
          json.error ||
            (isBangla ? 'ইমেইল আপডেট করা যায়নি।' : 'Could not update admin email.')
        );
        return;
      }
      if (json.token) {
        setSessionToken(json.token);
      }
      setAdminEmail(json.user?.email || cleanedEmail);
      setNewEmail('');
      setEmailPassword('');
      setEmailEnvWarning(Boolean(json.envOverrideWarning));
      const msg = isBangla
        ? 'নতুন অ্যাডমিন ইমেইল সেট হয়েছে! পরের বার এই ইমেইল দিয়ে লগইন করতে পারবেন।'
        : 'Admin login email updated! You can now sign in with this new email.';
      setEmailSuccess(msg);
      sound.playWin();
      notify(msg);
    } catch {
      setEmailError(
        isBangla
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি।'
          : 'Network error while updating email.'
      );
    } finally {
      setSavingEmail(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError(
        isBangla
          ? 'বর্তমান, নতুন এবং কনফার্ম পাসওয়ার্ড ঘর পূরণ করুন।'
          : 'Please complete all three password fields.'
      );
      return;
    }
    if (newPassword.length < 8) {
      setError(
        isBangla
          ? 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
          : 'New password must be at least 8 characters long.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        isBangla
          ? 'নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মিলছে না।'
          : 'New password and confirm password do not match.'
      );
      return;
    }
    if (newPassword === currentPassword) {
      setError(
        isBangla
          ? 'নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।'
          : 'New password must be different from your current password.'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await authFetch('/api/admin/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
        message?: string;
        envOverrideWarning?: boolean;
      };
      if (!res.ok) {
        setError(
          json.error ||
            (isBangla ? 'পাসওয়ার্ড পরিবর্তন করা যায়নি।' : 'Could not update password.')
        );
        return;
      }
      if (json.token) {
        setSessionToken(json.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setEnvWarning(Boolean(json.envOverrideWarning));
      const msg = isBangla
        ? 'পাসওয়ার্ড সফলভাবে আপডেট করা হয়েছে!'
        : 'Password updated successfully!';
      setSuccess(msg);
      sound.playWin();
      notify(msg);
    } catch {
      setError(
        isBangla
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি।'
          : 'Network error while updating password.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutClick = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    sound.playClick();
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless of network status
    } finally {
      setSessionToken(null);
      setLoggingOut(false);
      onLogout();
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      {/* Logged-In Admin Profile Summary */}
      <div className="p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ffe600]/25 to-[#23ffc8]/15 border border-[#23ffc8]/40 flex items-center justify-center text-[#ffe600] shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white font-display">
                {isBangla ? 'অ্যাডমিন অ্যাকাউন্ট সেটিংস' : 'Admin Account Settings'}
              </h3>
              <p className="text-xs text-[#23ffc8]">
                {isBangla
                  ? 'আপনার লগইন তথ্য, পাসওয়ার্ড পরিবর্তন এবং সেশন নিয়ন্ত্রণ'
                  : 'Manage your logged-in admin email, password, and active session'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogoutClick()}
            disabled={loggingOut}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-700/85 hover:bg-rose-600 border border-rose-400/50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>
              {loggingOut
                ? isBangla
                  ? 'লগআউট হচ্ছে...'
                  : 'Logging out...'
                : isBangla
                ? 'লগআউট করুন'
                : 'Logout'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#094e56]">
          <div className="p-3 rounded-xl bg-[#001b22] border border-[#0b5d66]">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#23ffc8]" />
              {isBangla ? 'লগইনকৃত অ্যাডমিন ইমেইল' : 'Logged-in Admin Email'}
            </span>
            <p className="mt-1 text-sm font-mono font-bold text-[#ffe600] break-all">
              {adminEmail || (isBangla ? 'ইমেইল সেট করা নেই' : 'Not configured')}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#001b22] border border-[#0b5d66]">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#23ffc8]" />
              {isBangla ? 'ইউজারনেম ও রোল' : 'Username & Role'}
            </span>
            <p className="mt-1 text-sm font-mono font-bold text-white flex items-center gap-2 flex-wrap">
              <span>{currentStaff?.username || 'admin'}</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] uppercase">
                {(currentStaff?.role || 'super_admin').replace('_', ' ')}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Change Admin Login Email Form */}
      <form
        onSubmit={handleChangeEmail}
        className="p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4"
      >
        <div className="flex items-center gap-2">
          <Mail className="w-5 h-5 text-[#23ffc8]" />
          <div>
            <h4 className="text-sm font-black text-white">
              {isBangla ? 'নতুন অ্যাডমিন লগইন ইমেইল সেট / পরিবর্তন' : 'Set or Change Admin Login Email'}
            </h4>
            <p className="text-[11px] text-slate-300">
              {isBangla
                ? 'নতুন ইমেইল সেট করলে সেই ইমেইল এবং পাসওয়ার্ড দিয়ে সরাসরি অ্যাডমিন প্যানেলে লগইন করতে পারবেন।'
                : 'Update the email address used to sign in to the admin portal.'}
            </p>
          </div>
        </div>

        {(envManagedEmail || emailEnvWarning) && (
          <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {isBangla
                ? 'সার্ভার এনভায়রনমেন্টে ADMIN_EMAIL সেট করা আছে। রিস্টার্টের পর নতুন ইমেইল স্থায়ী রাখতে সেখানেও আপডেট করুন।'
                : 'ADMIN_EMAIL is set in the server environment. Update it there as well to persist across server restarts.'}
            </span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label htmlFor="admin-new-email" className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'নতুন অ্যাডমিন ইমেইল' : 'New Admin Email'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <input
                id="admin-new-email"
                type="email"
                autoComplete="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="newadmin@yourdomain.com"
                className="w-full bg-transparent text-sm text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-email-pw" className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'নিশ্চিত করতে বর্তমান পাসওয়ার্ড দিন' : 'Current Password (Verification)'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <input
                id="admin-email-pw"
                type={showEmailPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowEmailPassword((v) => !v)}
                aria-label={showEmailPassword ? 'Hide password' : 'Show password'}
                className="ml-2 text-slate-400 hover:text-[#23ffc8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded"
              >
                {showEmailPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {emailError && (
          <p className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/50 text-xs text-rose-200 font-semibold" role="alert">
            {emailError}
          </p>
        )}
        {emailSuccess && (
          <p className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs text-emerald-200 font-semibold flex items-center gap-2" role="status">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{emailSuccess}</span>
          </p>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingEmail}
            className="min-h-[42px] px-5 py-2.5 ck-teal-btn text-xs sm:text-sm flex items-center gap-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
          >
            <Mail className="w-4 h-4 text-[#23ffc8]" />
            <span>
              {savingEmail
                ? isBangla
                  ? 'আপডেট হচ্ছে...'
                  : 'Updating...'
                : isBangla
                ? 'অ্যাডমিন ইমেইল সেভ করুন'
                : 'Save Admin Email'}
            </span>
          </button>
        </div>
      </form>

      {/* Change Password Form */}
      <form
        onSubmit={handleChangePassword}
        className="p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#ffe600]" />
          <div>
            <h4 className="text-sm font-black text-white">
              {isBangla ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'Change Password'}
            </h4>
            <p className="text-[11px] text-slate-300">
              {isBangla
                ? 'কমপক্ষে ৮ অক্ষরের একটি শক্তিশালী নতুন পাসওয়ার্ড ব্যবহার করুন।'
                : 'Choose a strong password with at least 8 characters. Your session refreshes automatically.'}
            </p>
          </div>
        </div>

        {(envManagedPassword || envWarning) && (
          <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {isBangla
                ? 'সার্ভার এনভায়রনমেন্টে ADMIN_PASSWORD সেট করা আছে। সার্ভার রিস্টার্টের পর নতুন পাসওয়ার্ড স্থায়ী রাখতে এনভায়রনমেন্ট ভ্যারিয়েবলটিও আপডেট করুন।'
                : 'ADMIN_PASSWORD is set in the server environment. To keep this password after server restarts, update ADMIN_PASSWORD there as well.'}
            </span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label htmlFor="admin-current-pw" className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <input
                id="admin-current-pw"
                type={showCurrent ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                className="ml-2 text-slate-400 hover:text-[#23ffc8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="admin-new-pw" className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'নতুন পাসওয়ার্ড' : 'New Password'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <input
                id="admin-new-pw"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={isBangla ? 'কমপক্ষে ৮ অক্ষর' : 'Minimum 8 characters'}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="ml-2 text-slate-400 hover:text-[#23ffc8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="admin-confirm-pw" className="block text-xs font-semibold text-[#e0fff7] mb-1">
              {isBangla ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}
            </label>
            <div className="flex items-center bg-[#001a21] border border-[#0b5d66] rounded-xl px-3 py-2.5 focus-within:border-[#23ffc8]">
              <input
                id="admin-confirm-pw"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={isBangla ? 'নতুন পাসওয়ার্ড পুনরায় লিখুন' : 'Re-enter new password'}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="ml-2 text-slate-400 hover:text-[#23ffc8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/50 text-xs text-rose-200 font-semibold" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs text-emerald-200 font-semibold flex items-center gap-2" role="status">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </p>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 py-2.5 ck-gold-btn text-xs sm:text-sm flex items-center gap-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#23ffc8] cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {saving
                ? isBangla
                  ? 'আপডেট হচ্ছে...'
                  : 'Updating...'
                : isBangla
                ? 'পাসওয়ার্ড আপডেট করুন'
                : 'Update Password'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
