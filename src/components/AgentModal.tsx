import { authFetch } from '../utils/authSession';
import React, { useState } from 'react';
import {
  X,
  Users,
  Copy,
  CheckCircle,
  ShieldCheck,
  Wallet,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { UserAccount } from '../types';
import { sound } from '../utils/soundEffects';

export interface ReferredFriend {
  username: string;
  vipLevel?: number;
  turnover?: number;
  createdAt?: string;
  joinedAt?: string;
}

interface AgentProps {
  onClose: () => void;
  user: UserAccount | null;
  referredFriends?: ReferredFriend[];
  referralBonus: number;
  affiliateCommissionPercent?: number;
  onUserUpdate?: (u: UserAccount) => void;
  onRequireAuth?: () => void;
  isBangla: boolean;
}

export const AgentModal: React.FC<AgentProps> = ({
  onClose,
  user,
  referredFriends = [],
  referralBonus,
  affiliateCommissionPercent = 35,
  onUserUpdate,
  onRequireAuth,
  isBangla,
}) => {
  const [copied, setCopied] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const code = user?.referralCode || 'NAGODVIP';
  const referralLink = `https://nagodjet.com/?r=${code}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    sound.playClick();
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClaimAffiliate = async () => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if ((user.affiliateClaimable || 0) < 1 || claiming) return;
    setClaiming(true);
    setError(null);
    sound.playClick();
    try {
      const res = await authFetch(`/api/user/${user.id}/claim-affiliate`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to claim commission');
      } else {
        sound.playWin();
        onUserUpdate?.(json.user);
        setFeedback(
          isBangla
            ? `৳${json.claimed.toLocaleString()} কমিশন আপনার মূল ওয়ালেটে ট্রান্সফার সম্পন্ন!`
            : `৳${json.claimed.toLocaleString()} affiliate commission transferred to wallet!`
        );
        setTimeout(() => setFeedback(null), 3500);
      }
    } catch {
      setError('Server error while transferring commission');
    } finally {
      setClaiming(false);
    }
  };

  const tiers = [
    {
      tier: 'Level 1 Agent',
      members: '1 - 5 Active Friends',
      commission: `${Math.max(15, affiliateCommissionPercent - 10)}% Net Revenue`,
      daily: 'Instant Settlement',
    },
    {
      tier: 'Level 2 Senior',
      members: '6 - 20 Active Friends',
      commission: `${affiliateCommissionPercent}% Net Revenue`,
      daily: 'Daily Auto Settlement',
    },
    {
      tier: 'Level 3 Master',
      members: '21 - 50 Active Friends',
      commission: `${Math.min(50, affiliateCommissionPercent + 5)}% Net Revenue`,
      daily: 'VIP Priority Payout',
    },
    {
      tier: 'Official Partner',
      members: '50+ Active Friends',
      commission: `${Math.min(60, affiliateCommissionPercent + 10)}% Net Revenue`,
      daily: 'Dedicated Manager',
    },
  ];

  const claimable = Math.floor(user?.affiliateClaimable ?? 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-xl bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 bg-[#00352f] border-b border-[#0b5d66] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-display">
                {isBangla ? 'বন্ধুদের আমন্ত্রণ ও অ্যাফিলিয়েট ড্যাশবোর্ড' : 'Invite Friends & Affiliate Hub'}
              </h3>
              <p className="text-[11px] text-[#23ffc8]">
                {isBangla
                  ? `প্রতি রেফারে ৳${referralBonus} + ডিপোজিটে আজীবন ${affiliateCommissionPercent}% পর্যন্ত কমিশন`
                  : `৳${referralBonus} per invite + up to ${affiliateCommissionPercent}% lifetime commission`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500 text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500 text-rose-200 text-xs font-bold">
              {error}
            </div>
          )}

          {/* Claimable Commission Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#013941] via-[#002d35] to-[#001f26] border border-[#0b5d66] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#ffe600]/15 border border-[#ffe600]/40 flex items-center justify-center text-[#ffe600]">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] text-[#23ffc8] font-semibold block">
                  {isBangla ? 'উত্তোলনযোগ্য অ্যাফিলিয়েট কমিশন:' : 'Claimable Affiliate Commission:'}
                </span>
                <span className="text-2xl font-black font-mono text-[#ffe600]">
                  ৳{claimable.toLocaleString()} BDT
                </span>
              </div>
            </div>
            <button
              onClick={handleClaimAffiliate}
              disabled={!user || claimable < 1 || claiming}
              className="w-full sm:w-auto ck-gold-btn px-4 py-2.5 text-xs flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {claiming
                  ? isBangla
                    ? 'ট্রান্সফার হচ্ছে...'
                    : 'Transferring...'
                  : isBangla
                  ? 'ওয়ালেটে ট্রান্সফার করুন'
                  : 'Transfer to Wallet'}
              </span>
            </button>
          </div>

          {/* Invite Link Box */}
          <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#e0fff7]">
              <span>{isBangla ? 'আপনার ব্যক্তিগত রেফারেল লিংক:' : 'Your Exclusive Invite Link:'}</span>
              <span className="font-mono text-[#ffe600]">Code: {code}</span>
            </div>
            <div className="flex items-center gap-2 bg-[#002632] border border-[#075a51] rounded-xl px-3 py-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="w-full bg-transparent font-mono text-xs text-amber-400 focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-[#004e56] hover:bg-[#0f727c] text-xs font-bold text-white flex items-center gap-1 shrink-0 transition-colors"
              >
                {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isBangla ? 'কপি হয়েছে' : 'Copied') : isBangla ? 'কপি' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] text-center">
              <span className="text-[10px] text-slate-400 block">
                {isBangla ? 'আমন্ত্রিত বন্ধু' : 'Referred Friends'}
              </span>
              <span className="text-base font-black text-amber-400 font-mono">
                {user?.referredCount ?? 0}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] text-center">
              <span className="text-[10px] text-slate-400 block">
                {isBangla ? 'মোট আয়' : 'Lifetime Earned'}
              </span>
              <span className="text-base font-black text-[#23ffc8] font-mono">
                ৳{(user?.referralEarnings ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] text-center">
              <span className="text-[10px] text-slate-400 block">
                {isBangla ? 'প্রতি রেফার বোনাস' : 'Per Friend'}
              </span>
              <span className="text-base font-black text-white font-mono">৳{referralBonus}</span>
            </div>
          </div>

          {/* Referred Friends Live List */}
          <div>
            <h4 className="text-xs font-bold text-[#23ffc8] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5" />
              <span>
                {isBangla
                  ? `আমার রেফার করা বন্ধুরা (${referredFriends.length})`
                  : `My Referred Network (${referredFriends.length})`}
              </span>
            </h4>
            {referredFriends.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#001f26] border border-[#075a51] text-center text-xs text-slate-400">
                {isBangla
                  ? 'এখনও কোনো বন্ধু যোগ দেয়নি। উপরের লিংক শেয়ার করে প্রতিদিন কমিশন আয় করুন!'
                  : 'No referred friends yet. Share your link above to start earning commissions!'}
              </div>
            ) : (
              <div className="divide-y divide-[#075a51] border border-[#075a51] rounded-2xl overflow-hidden bg-[#001f26]">
                {referredFriends.map((f, idx) => {
                  const dateVal = f.createdAt || f.joinedAt;
                  return (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white block">{f.username}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Joined {dateVal ? new Date(dateVal).toLocaleDateString() : '—'}
                        </span>
                      </div>
                      <div className="text-right font-mono">
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-[#ffe600] text-[10px] font-bold">
                          VIP {f.vipLevel ?? 0}
                        </span>
                        <div className="text-[11px] text-[#23ffc8] mt-0.5">
                          Turnover: ৳{(f.turnover ?? 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tiers */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">
              {isBangla ? 'এজেন্ট কমিশন স্তর' : 'Agent Commission Tiers'}
            </h4>
            <div className="divide-y divide-[#075a51] border border-[#075a51] rounded-2xl overflow-hidden bg-[#002632]">
              {tiers.map((t, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white block">{t.tier}</span>
                    <span className="text-[10px] text-slate-400">{t.members}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-amber-400 block">{t.commission}</span>
                    <span className="text-[10px] text-[#23ffc8]">{t.daily}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-[#013941]/60 border border-[#075a51] text-[11px] text-slate-300">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              {isBangla
                ? 'NagodJet (nagodjet.com) অনুমোদিত এজেন্টরা সরাসরি বিকাশ ও নগদের মাধ্যমে প্রতিদিন কমিশন উত্তোলন করতে পারেন।'
                : 'Verified agents can transfer commission directly to main wallet and cash out via bKash/Nagad with 0% fee.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
