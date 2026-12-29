import React, { useMemo, useState } from 'react';
import { Shield, Search, MessageSquare, Save, CheckCircle } from 'lucide-react';
import type { StaffPermissions, UserAccount, UserRole } from '../types';
import {
  ALL_PERMISSION_KEYS,
  getDefaultPermissionsForRole,
  getEffectivePermissions,
  ROLE_LABELS,
} from '../utils/rbac';

interface Props {
  users: UserAccount[];
  currentRole?: UserRole;
  onUpdateRole: (userId: string, role: UserRole, permissions: StaffPermissions) => Promise<void>;
  isBangla: boolean;
}

const PERMISSION_META: Record<keyof StaffPermissions, { en: string; bn: string }> = {
  canManageChat: { en: 'Live Chat Management', bn: 'লাইভ চ্যাট ম্যানেজ' },
  canViewProofs: { en: 'View SS / Payment Proofs', bn: 'স্ক্রিনশট প্রুফ দেখা' },
  canManageDeposits: { en: 'Approve/Reject Deposits', bn: 'ডিপোজিট অনুমোদন' },
  canManageWithdraws: { en: 'Approve/Reject Withdraws', bn: 'উইথড্র অনুমোদন' },
  canManageUsers: { en: 'Manage Users & Balances', bn: 'ইউজার ও ব্যালেন্স কন্ট্রোল' },
  canManageGateways: { en: 'Manage Payment Gateways', bn: 'পেমেন্ট গেটওয়ে' },
  canBroadcast: { en: 'Send Push Notifications', bn: 'পুশ নোটিফিকেশন পাঠানো' },
  canManageGames: { en: 'Manage Games & API', bn: 'গেম ও API কন্ট্রোল' },
  canManageRoles: { en: 'Manage Staff Roles', bn: 'রোল ও অ্যাক্সেস রুলস' },
  canSyncFirebase: { en: 'Cloudflare ↔ Firebase Sync', bn: 'ফায়ারবেস সিঙ্ক' },
};

export const AdminRolesAccessSection: React.FC<Props> = ({
  users,
  currentRole,
  onUpdateRole,
  isBangla,
}) => {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [roleDraft, setRoleDraft] = useState<UserRole>('moderator');
  const [permsDraft, setPermsDraft] = useState<StaffPermissions>(
    getDefaultPermissionsForRole('moderator')
  );
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search]);

  const activeUser = filtered.find((u) => u.id === selectedId) || filtered[0] || null;

  const selectUser = (u: UserAccount) => {
    setSelectedId(u.id);
    setRoleDraft(u.role);
    setPermsDraft(getEffectivePermissions(u));
  };

  const applyChatOnlyModeratorPreset = () => {
    setRoleDraft('moderator');
    setPermsDraft({
      canManageChat: true,
      canViewProofs: true,
      canManageDeposits: false,
      canManageWithdraws: false,
      canManageUsers: false,
      canManageGateways: false,
      canBroadcast: false,
      canManageGames: false,
      canManageRoles: false,
      canSyncFirebase: false,
    });
  };

  const handleSave = async () => {
    if (!activeUser || saving) return;
    setSaving(true);
    try {
      await onUpdateRole(activeUser.id, roleDraft, permsDraft);
    } finally {
      setSaving(false);
    }
  };

  const isSuper = currentRole === 'super_admin';

  return (
    <div className="space-y-4">
      <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#ffe600]" />
            <span>
              {isBangla
                ? 'অ্যাডমিন / সাব-এজেন্ট / মডারেটর রোল ও অ্যাক্সেস রুলস'
                : 'Super Admin / Admin / Sub-Agent / Moderator Access Rules'}
            </span>
          </h3>
          <p className="text-xs text-[#a4e8df] mt-1">
            {isBangla
              ? 'যেকোনো ইউজারকে শুধুমাত্র লাইভ চ্যাট ও SS প্রুফ পরিচালনার জন্য "মডারেটর" অ্যাক্সেস দিতে পারেন অথবা সাব-এজেন্ট/অ্যাডমিন বানাতে পারেন।'
              : 'Grant chat-only Moderator access (live chat + screenshot proofs only), Sub-Agent finance access, or Admin privileges with strict server-side enforcement.'}
          </p>
        </div>
        <div className="text-[11px] font-mono px-3 py-1.5 rounded-xl bg-[#001c25] border border-[#0b5d66] text-[#23ffc8] shrink-0">
          {isBangla ? 'বর্তমান রোল:' : 'Your Role:'}{' '}
          {ROLE_LABELS[currentRole || 'admin']?.[isBangla ? 'bn' : 'en']}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Staff & Users Directory */}
        <div className="lg:col-span-5 bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5 space-y-3 max-h-[600px] flex flex-col">
          <div className="flex items-center gap-2 bg-[#001c25] border border-[#0b5d66] rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-[#23ffc8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBangla ? 'ফোন, ID বা নাম খুঁজুন...' : 'Search phone, ID, username...'}
              className="w-full bg-transparent text-xs text-white focus:outline-none"
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filtered.map((u) => {
              const meta = ROLE_LABELS[u.role] || ROLE_LABELS.user;
              const isSelected = activeUser?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => selectUser(u)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-[#013941] border-[#23ffc8]'
                      : 'bg-[#001c25] border-[#0b5d66]/60 hover:border-[#0b5d66]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white">{u.username}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#002632] text-[#ffe600] uppercase">
                      {isBangla ? meta.bn : meta.en}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1">
                    {u.phone} · ID: {u.id}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Permission Matrix */}
        <div className="lg:col-span-7 bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 space-y-4">
          {!activeUser ? (
            <div className="text-center text-xs text-slate-400 py-14">
              {isBangla ? 'রোল পরিবর্তনের জন্য ইউজার নির্বাচন করুন' : 'Select a user to configure access'}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0b5d66] pb-3">
                <div>
                  <h4 className="text-sm font-black text-white">{activeUser.username}</h4>
                  <p className="text-[11px] font-mono text-slate-400">
                    {activeUser.phone} · ID: {activeUser.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={applyChatOnlyModeratorPreset}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>
                    {isBangla
                      ? 'চ্যাট-অনলি মডারেটর প্রিসেট'
                      : 'Chat-Only Moderator Preset'}
                  </span>
                </button>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1.5">
                  {isBangla ? 'রোল নির্বাচন করুন' : 'Assign Role'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(['user', 'moderator', 'sub_agent', 'admin', 'super_admin'] as UserRole[]).map(
                    (r) => {
                      const disabled = r === 'super_admin' && !isSuper;
                      const meta = ROLE_LABELS[r];
                      return (
                        <button
                          key={r}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setRoleDraft(r);
                            setPermsDraft(getDefaultPermissionsForRole(r));
                          }}
                          className={`px-2 py-2 rounded-xl border text-[11px] font-bold transition-all disabled:opacity-40 ${
                            roleDraft === r
                              ? 'bg-[#ffe600] text-[#002632] border-[#ffe600]'
                              : 'bg-[#001c25] text-slate-300 border-[#0b5d66]'
                          }`}
                        >
                          {isBangla ? meta.bn : meta.en}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {roleDraft !== 'user' && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-[#23ffc8]">
                    {isBangla ? 'নির্দিষ্ট পারমিশন (Access Rules)' : 'Granular Permissions'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_PERMISSION_KEYS.map((key) => {
                      const checked = roleDraft === 'super_admin' ? true : Boolean(permsDraft[key]);
                      return (
                        <label
                          key={key}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                            checked
                              ? 'bg-emerald-500/10 border-emerald-400/40 text-white'
                              : 'bg-[#001c25] border-[#0b5d66]/60 text-slate-400'
                          }`}
                        >
                          <span>{isBangla ? PERMISSION_META[key].bn : PERMISSION_META[key].en}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={roleDraft === 'super_admin'}
                            onChange={(e) =>
                              setPermsDraft((prev) => ({
                                ...prev,
                                [key]: e.target.checked,
                              }))
                            }
                            className="accent-[#23ffc8]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {isBangla
                      ? 'সার্ভার ও Cloudflare API-তে রোল ভ্যালিডেশন সক্রিয়'
                      : 'Enforced server-side on Express & Cloudflare'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="ck-gold-btn px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? (isBangla ? 'সেভ হচ্ছে...' : 'Saving...') : isBangla ? 'রোল সেভ করুন' : 'Save Access Rules'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
