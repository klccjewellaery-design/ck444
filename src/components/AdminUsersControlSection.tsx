import React, { useMemo, useState } from 'react';
import {
  Ban,
  KeyRound,
  Search,
  TrendingDown,
  TrendingUp,
  Unlock,
  Wallet,
} from 'lucide-react';
import type { UserAccount } from '../types';
import { ROLE_LABELS } from '../utils/rbac';

interface Props {
  users: UserAccount[];
  onAdjustUser: (
    userId: string,
    payload: {
      balanceDelta?: number;
      bonusBalanceDelta?: number;
      turnoverDelta?: number;
      requiredTurnover?: number;
      rebateDelta?: number;
      lossCashbackDelta?: number;
      affiliateDelta?: number;
      vipLevel?: number;
      status?: 'active' | 'banned';
      newPassword?: string;
      notes?: string;
    }
  ) => Promise<void>;
  isBangla: boolean;
}

export const AdminUsersControlSection: React.FC<Props> = ({
  users,
  onAdjustUser,
  isBangla,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [balanceDelta, setBalanceDelta] = useState('');
  const [bonusDelta, setBonusDelta] = useState('');
  const [turnoverDelta, setTurnoverDelta] = useState('');
  const [reqTurnover, setReqTurnover] = useState('');
  const [cashbackDelta, setCashbackDelta] = useState('');
  const [rebateDelta, setRebateDelta] = useState('');
  const [affiliateDelta, setAffiliateDelta] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.boundWallet || '').toLowerCase().includes(q) ||
        (u.referralCode || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const activeUser = useMemo(
    () => filtered.find((u) => u.id === selectedUserId) || filtered[0] || null,
    [filtered, selectedUserId]
  );

  const handleApplyAdjust = async () => {
    if (!activeUser || busy) return;
    setBusy(true);
    try {
      await onAdjustUser(activeUser.id, {
        ...(balanceDelta ? { balanceDelta: Number(balanceDelta) } : {}),
        ...(bonusDelta ? { bonusBalanceDelta: Number(bonusDelta) } : {}),
        ...(turnoverDelta ? { turnoverDelta: Number(turnoverDelta) } : {}),
        ...(reqTurnover !== '' ? { requiredTurnover: Number(reqTurnover) } : {}),
        ...(cashbackDelta ? { lossCashbackDelta: Number(cashbackDelta) } : {}),
        ...(rebateDelta ? { rebateDelta: Number(rebateDelta) } : {}),
        ...(affiliateDelta ? { affiliateDelta: Number(affiliateDelta) } : {}),
        ...(newPassword.trim() ? { newPassword: newPassword.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      setBalanceDelta('');
      setBonusDelta('');
      setTurnoverDelta('');
      setReqTurnover('');
      setCashbackDelta('');
      setRebateDelta('');
      setAffiliateDelta('');
      setNewPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Fast Search & User List */}
      <div className="lg:col-span-5 bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5 space-y-3 flex flex-col max-h-[680px]">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-[#001c25] border border-[#0b5d66] rounded-xl px-3 py-2 flex-1">
            <Search className="w-4 h-4 text-[#23ffc8] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isBangla
                  ? 'ফোন নম্বর, ইউজার ID বা নাম দিয়ে খুঁজুন...'
                  : 'Search phone, user ID, username...'
              }
              className="w-full bg-transparent text-xs text-white focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-2 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-[11px] text-white"
          >
            <option value="all">{isBangla ? 'সবাই' : 'All'}</option>
            <option value="user">Player</option>
            <option value="moderator">Moderator</option>
            <option value="sub_agent">Sub-Agent</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filtered.map((u) => {
            const pnl = Number(u.netProfitLoss || 0);
            const isSelected = activeUser?.id === u.id;
            const roleMeta = ROLE_LABELS[u.role] || ROLE_LABELS.user;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedUserId(u.id);
                  setNotes(u.notes || '');
                }}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-[#013941] border-[#23ffc8] shadow-md'
                    : 'bg-[#001c25] border-[#0b5d66]/60 hover:border-[#0b5d66]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-black text-white truncate">{u.username}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#002632] text-[#23ffc8] uppercase">
                      {isBangla ? roleMeta.bn : roleMeta.en}
                    </span>
                    {u.status === 'banned' && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                        BANNED
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono font-black text-[#ffe600] shrink-0">
                    ৳{u.balance.toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono mt-1 flex flex-wrap gap-x-2.5">
                  <span>{u.phone}</span>
                  <span>ID: {u.id}</span>
                  <span className={pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    P/L: {pnl >= 0 ? '+' : ''}৳{pnl}
                  </span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center text-xs text-slate-400 py-8">
              {isBangla ? 'কোনো ইউজার পাওয়া যায়নি' : 'No users found'}
            </div>
          )}
        </div>
      </div>

      {/* Right: Full Customer P/L, Turnover & Balance Controls */}
      <div className="lg:col-span-7 bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 space-y-4">
        {!activeUser ? (
          <div className="text-center text-xs text-slate-400 py-16">
            {isBangla ? 'একজন ইউজার নির্বাচন করুন' : 'Select a user to manage'}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0b5d66] pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-black text-white">{activeUser.username}</h3>
                  <span className="text-[10px] font-mono bg-[#001c25] px-2 py-0.5 rounded text-[#23ffc8]">
                    ID: {activeUser.id}
                  </span>
                  <span className="text-[10px] font-mono bg-[#001c25] px-2 py-0.5 rounded text-amber-300">
                    VIP {activeUser.vipLevel}
                  </span>
                </div>
                <div className="text-xs text-slate-300 font-mono mt-1">
                  {isBangla ? 'মোবাইল:' : 'Phone:'} {activeUser.phone} ·{' '}
                  {isBangla ? 'ওয়ালেট:' : 'Wallet:'} {activeUser.boundWallet || '-'}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onAdjustUser(activeUser.id, {
                      status: activeUser.status === 'banned' ? 'active' : 'banned',
                    })
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    activeUser.status === 'banned'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-rose-600/90 hover:bg-rose-500 text-white'
                  }`}
                >
                  {activeUser.status === 'banned' ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>{isBangla ? 'আনব্যান' : 'Unban'}</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-3.5 h-3.5" />
                      <span>{isBangla ? 'ব্যান করুন' : 'Ban'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Profit / Loss & Turnover KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-[#001c25] border border-[#0b5d66] rounded-xl p-2.5">
                <div className="text-[10px] text-slate-400">{isBangla ? 'মেইন ব্যালেন্স' : 'Main Balance'}</div>
                <div className="text-sm font-black font-mono text-[#ffe600]">
                  ৳{activeUser.balance.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#001c25] border border-[#0b5d66] rounded-xl p-2.5">
                <div className="text-[10px] text-emerald-300">{isBangla ? 'মোট ডিপোজিট' : 'Total Deposit'}</div>
                <div className="text-sm font-black font-mono text-white">
                  ৳{Number(activeUser.totalDeposit || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-[#001c25] border border-[#0b5d66] rounded-xl p-2.5">
                <div className="text-[10px] text-rose-300">{isBangla ? 'মোট উইথড্র' : 'Total Withdraw'}</div>
                <div className="text-sm font-black font-mono text-white">
                  ৳{Number(activeUser.totalWithdraw || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-[#001c25] border border-[#0b5d66] rounded-xl p-2.5">
                <div className="text-[10px] text-slate-400">{isBangla ? 'বেট / উইন' : 'Total Bet / Win'}</div>
                <div className="text-xs font-black font-mono text-white">
                  ৳{Number(activeUser.totalBet || 0).toLocaleString()} / ৳
                  {Number(activeUser.totalWin || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-[#001c25] border border-[#0b5d66] rounded-xl p-2.5">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  {Number(activeUser.netProfitLoss || 0) >= 0 ? (
                    <TrendingUp className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <TrendingDown className="w-3 h-3 text-rose-400" />
                  )}
                  <span>{isBangla ? 'প্রফিট / লস' : 'Net Profit / Loss'}</span>
                </div>
                <div
                  className={`text-sm font-black font-mono ${
                    Number(activeUser.netProfitLoss || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {Number(activeUser.netProfitLoss || 0) >= 0 ? '+' : ''}৳
                  {Number(activeUser.netProfitLoss || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-[#001c25] border border-[#0b5d66] rounded-xl p-2.5">
                <div className="text-[10px] text-[#23ffc8]">
                  {isBangla ? 'টার্নওভার (বর্তমান / বাকি)' : 'Turnover / Required'}
                </div>
                <div className="text-xs font-black font-mono text-white">
                  ৳{activeUser.turnover.toLocaleString()} / ৳
                  {Number(activeUser.requiredTurnover || 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Adjustment Form */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] text-[#ffe600] block mb-1">
                  {isBangla ? 'ব্যালেন্স (+/- ৳)' : 'Balance Delta (+/-)'}
                </label>
                <input
                  type="number"
                  value={balanceDelta}
                  onChange={(e) => setBalanceDelta(e.target.value)}
                  placeholder="+500 or -200"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-300 block mb-1">
                  {isBangla ? 'বোনাস ব্যালেন্স (+/-)' : 'Bonus Delta (+/-)'}
                </label>
                <input
                  type="number"
                  value={bonusDelta}
                  onChange={(e) => setBonusDelta(e.target.value)}
                  placeholder="+100"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#23ffc8] block mb-1">
                  {isBangla ? 'টার্নওভার (+/-)' : 'Turnover Delta (+/-)'}
                </label>
                <input
                  type="number"
                  value={turnoverDelta}
                  onChange={(e) => setTurnoverDelta(e.target.value)}
                  placeholder="+1000"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-amber-300 block mb-1">
                  {isBangla ? 'প্রয়োজনীয় টার্নওভার (সেট)' : 'Set Required Turnover'}
                </label>
                <input
                  type="number"
                  value={reqTurnover}
                  onChange={(e) => setReqTurnover(e.target.value)}
                  placeholder={String(activeUser.requiredTurnover || 0)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-sky-300 block mb-1">
                  {isBangla ? 'লস ক্যাশব্যাক (+/-)' : 'Loss Cashback (+/-)'}
                </label>
                <input
                  type="number"
                  value={cashbackDelta}
                  onChange={(e) => setCashbackDelta(e.target.value)}
                  placeholder="+50"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-purple-300 block mb-1">
                  {isBangla ? 'রিবেট / অ্যাফিলিয়েট (+/-)' : 'Rebate (+/-)'}
                </label>
                <input
                  type="number"
                  value={rebateDelta}
                  onChange={(e) => setRebateDelta(e.target.value)}
                  placeholder="+50"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">
                  {isBangla ? 'অ্যাফিলিয়েট কমিশন (+/-)' : 'Affiliate Delta (+/-)'}
                </label>
                <input
                  type="number"
                  value={affiliateDelta}
                  onChange={(e) => setAffiliateDelta(e.target.value)}
                  placeholder="+200"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                  <KeyRound className="w-3 h-3" />
                  <span>{isBangla ? 'নতুন পাসওয়ার্ড (রিসেট)' : 'Reset Password'}</span>
                </label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={isBangla ? 'খালি রাখলে পরিবর্তন হবে না' : 'Leave blank to keep'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1">
                {isBangla ? 'অ্যাডমিন নোট' : 'Internal Admin Notes'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isBangla ? 'কাস্টমার সম্পর্কে নোট লিখুন...' : 'Note about customer...'}
                className="w-full px-3 py-2 rounded-lg bg-[#001c25] border border-[#0b5d66] text-xs text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleApplyAdjust}
                className="ck-gold-btn px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>{busy ? (isBangla ? 'আপডেট হচ্ছে...' : 'Updating...') : isBangla ? 'আপডেট সংরক্ষণ করুন' : 'Apply Adjustments'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
