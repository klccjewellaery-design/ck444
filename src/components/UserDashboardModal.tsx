import React, { useState } from 'react';
import {
  X,
  Plus,
  ArrowUpRight,
  Crown,
  Award,
  Coins,
  Target,
  History,
  Users,
  Gift,
  ShieldCheck,
  Headphones,
  Smartphone,
  LogOut,
  Copy,
  Check,
  RotateCw,
  Sparkles,
  Lock,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { SiteSettings, UserAccount } from '../types';
import { VIP_TIERS } from '../data/mockData';
import { sound } from '../utils/soundEffects';
import { isStaffRole } from '../utils/rbac';
import { resolveReferralTier } from './ReferralTierCard';

interface UserDashboardModalProps {
  user: UserAccount;
  settings: SiteSettings;
  onClose: () => void;
  onRefreshUser: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenDailyWheel: () => void;
  onOpenLuckySpin: () => void;
  onOpenRewards: (tab: 'rewards' | 'rebate' | 'missions' | 'history' | 'profile') => void;
  onOpenVip: () => void;
  onOpenAgent: () => void;
  onOpenPromos: () => void;
  onOpenSupport: () => void;
  onOpenAppDownload: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  activeReferrals?: number;
  isBangla: boolean;
}

export const UserDashboardModal: React.FC<UserDashboardModalProps> = ({
  user,
  settings,
  onClose,
  onRefreshUser,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenDailyWheel,
  onOpenLuckySpin,
  onOpenRewards,
  onOpenVip,
  onOpenAgent,
  onOpenPromos,
  onOpenSupport,
  onOpenAppDownload,
  onOpenAdmin,
  onLogout,
  activeReferrals = 0,
  isBangla,
}) => {
  const [copiedRef, setCopiedRef] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const currentTier = VIP_TIERS[user.vipLevel] || VIP_TIERS[0];
  const nextTier = VIP_TIERS[user.vipLevel + 1] || currentTier;
  const vipProgress =
    nextTier.level === currentTier.level
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((user.vipPoints - currentTier.minPoints) /
                Math.max(1, nextTier.minPoints - currentTier.minPoints)) *
                100
            )
          )
        );

  const remainingTurnover = Math.max(0, Math.ceil(user.requiredTurnover || 0));
  const depositStreak = Math.min(3, user.depositDates?.length || 0);
  const minRebate = Number(settings.minRebateClaim ?? 10);
  const minCashback = Number(settings.lossCashbackMinClaim ?? 20);
  const rebateReady = (user.rebateClaimable || 0) >= minRebate && user.turnover > 0;
  const cashbackReady = (user.lossCashbackClaimable || 0) >= minCashback;
  const refTierInfo = resolveReferralTier(activeReferrals, settings.affiliateCommissionPercent);

  const handleCopyRef = () => {
    sound.playClick();
    navigator.clipboard?.writeText(user.referralCode).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    sound.playClick();
    onRefreshUser();
    setTimeout(() => setRefreshing(false), 700);
  };

  const go = (action: () => void) => {
    sound.playClick();
    onClose();
    action();
  };

  const menuTiles = [
    {
      id: 'rewards',
      title: isBangla ? 'আমার পুরস্কার' : 'My Rewards',
      subtitle: isBangla ? 'বোনাস, লগইন ও প্রোমো' : 'Daily Bonus & Promos',
      icon: <Award className="w-5 h-5" />,
      accent: 'text-[#ffe600] bg-amber-500/15 border-amber-500/30',
      badge: cashbackReady
        ? `৳${Math.floor(user.lossCashbackClaimable || 0)}`
        : undefined,
      badgeTone: 'bg-emerald-500 text-slate-950',
      onClick: () => go(() => onOpenRewards('rewards')),
    },
    {
      id: 'rebate',
      title: isBangla ? 'বেট রিবেট ও ক্যাশব্যাক' : 'Rebate & Cashback',
      subtitle: isBangla ? `সর্বনিম্ন ৳${minRebate} ক্লেইম` : `Min claim ৳${minRebate}`,
      icon: <Coins className="w-5 h-5" />,
      accent: 'text-[#23ffc8] bg-cyan-500/15 border-cyan-500/30',
      badge: `৳${Math.floor(user.rebateClaimable || 0)}`,
      badgeTone: rebateReady ? 'bg-[#ffe600] text-[#421700]' : 'bg-[#002028] text-slate-300 border border-[#0b5d66]',
      onClick: () => go(() => onOpenRewards('rebate')),
    },
    {
      id: 'missions',
      title: isBangla ? 'মিশন ও টার্গেট' : 'Missions',
      subtitle: isBangla ? 'শর্ত পূরণে নগদ পুরস্কার' : 'Complete & Claim Cash',
      icon: <Target className="w-5 h-5" />,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
      onClick: () => go(() => onOpenRewards('missions')),
    },
    {
      id: 'vip',
      title: isBangla ? 'ভিআইপি ক্লাব' : 'VIP Club',
      subtitle: isBangla
        ? `${currentTier.name} · ${user.vipPoints.toLocaleString()} Pts`
        : `${currentTier.name} · ${user.vipPoints.toLocaleString()} Pts`,
      icon: <Crown className="w-5 h-5" />,
      accent: 'text-[#ffe600] bg-yellow-500/15 border-yellow-500/30',
      badge: `VIP ${user.vipLevel}`,
      badgeTone: 'bg-amber-400/20 text-[#ffe600] border border-amber-400/40',
      onClick: () => go(onOpenVip),
    },
    {
      id: 'history',
      title: isBangla ? 'লেনদেন ও বেট হিস্ট্রি' : 'Wallet & Bet History',
      subtitle: isBangla ? 'ডিপোজিট, উত্তোলন ও গেম লগ' : 'Deposits, Withdraws & Bets',
      icon: <History className="w-5 h-5" />,
      accent: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
      onClick: () => go(() => onOpenRewards('history')),
    },
    {
      id: 'agent',
      title: isBangla ? 'বন্ধুদের আমন্ত্রণ' : 'Invite Friends',
      subtitle: isBangla
        ? `রেফার আয়: ৳${user.referralEarnings.toLocaleString()}`
        : `Earned: ৳${user.referralEarnings.toLocaleString()}`,
      icon: <Users className="w-5 h-5" />,
      accent: 'text-teal-300 bg-teal-500/15 border-teal-500/30',
      badge: `${settings.affiliateCommissionPercent}%`,
      badgeTone: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
      onClick: () => go(onOpenAgent),
    },
    {
      id: 'promos',
      title: isBangla ? 'অফার ও প্রোমো' : 'Promotions',
      subtitle: isBangla ? 'চলমান সকল বোনাস অফার' : 'Active Deposit Bonuses',
      icon: <Gift className="w-5 h-5" />,
      accent: 'text-pink-300 bg-pink-500/15 border-pink-500/30',
      onClick: () => go(onOpenPromos),
    },
    {
      id: 'profile',
      title: isBangla ? 'প্রোফাইল ও পাসওয়ার্ড' : 'Wallet & Security',
      subtitle: isBangla ? 'ওয়ালেট নম্বর ও পাসওয়ার্ড' : 'Bound Wallet & Password',
      icon: <Lock className="w-5 h-5" />,
      accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30',
      onClick: () => go(() => onOpenRewards('profile')),
    },
    {
      id: 'support',
      title: isBangla ? '২৪/৭ লাইভ সাপোর্ট' : '24/7 Live Support',
      subtitle: isBangla ? 'তাৎক্ষণিক কাস্টমার কেয়ার' : 'Direct Chat Help Desk',
      icon: <Headphones className="w-5 h-5" />,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
      onClick: () => go(onOpenSupport),
    },
    {
      id: 'app',
      title: isBangla ? 'অ্যাপ ডাউনলোড' : 'Download App',
      subtitle: isBangla
        ? `শর্তসাপেক্ষে ৳${settings.appBonusAmount ?? 88} বোনাস`
        : `৳${settings.appBonusAmount ?? 88} eligible bonus`,
      icon: <Smartphone className="w-5 h-5" />,
      accent: 'text-[#23ffc8] bg-cyan-500/15 border-cyan-500/30',
      onClick: () => go(onOpenAppDownload),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:justify-end p-2 sm:p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[94vh] bg-gradient-to-b from-[#00343c] via-[#002830] to-[#001d24] border-2 border-[#0e6b73] rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden animate-in slide-in-from-right-6 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Profile Identity Banner */}
        <div className="relative px-5 pt-5 pb-4 bg-gradient-to-r from-[#00444a] via-[#00353c] to-[#002930] border-b border-[#0d646b]">
          <button
            onClick={onClose}
            aria-label="Close dashboard"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#ffe600] hover:bg-amber-300 text-[#421700] flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>

          <div className="flex items-center gap-3.5 pr-10">
            <div className="relative shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ffe600] via-amber-500 to-orange-600 p-0.5 shadow-lg">
                <div className="w-full h-full rounded-[14px] bg-[#002632] flex items-center justify-center text-[#ffe600] font-black text-xl font-display">
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
              </div>
              <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded-md bg-[#ffe600] text-[#421700] text-[9px] font-black shadow">
                V{user.vipLevel}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-base sm:text-lg font-black text-white font-display truncate">
                  {user.username}
                </h2>
                {user.verified !== false && (
                  <UserCheck className="w-4 h-4 text-[#23ffc8] shrink-0" />
                )}
              </div>
              <div className="text-xs font-mono text-[#a4e8df]">{user.phone}</div>
              <div className="flex items-center gap-2 mt-1.5">
                <button
                  onClick={handleCopyRef}
                  className="px-2 py-0.5 rounded-lg bg-[#002229] border border-[#0b5d66] hover:border-[#23ffc8] text-[10px] font-mono text-[#ffe600] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>ID: {user.referralCode}</span>
                  {copiedRef ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#23ffc8]" />
                  )}
                </button>
                <button
                  onClick={handleRefresh}
                  className="px-2 py-0.5 rounded-lg bg-[#002229] border border-[#0b5d66] hover:border-[#23ffc8] text-[10px] text-[#23ffc8] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{isBangla ? 'রিফ্রেশ' : 'Sync'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* VIP Level Progress */}
          <div className="mt-4 pt-3 border-t border-[#0a575e]/70">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="font-bold text-[#ffe600] flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" />
                {currentTier.name} (VIP {user.vipLevel})
              </span>
              <span className="font-mono text-[#a4e8df]">
                {user.vipPoints.toLocaleString()} / {nextTier.minPoints.toLocaleString()} Pts ({vipProgress}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#001b22] border border-[#0a575e] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#23ffc8] via-amber-400 to-[#ffe600] rounded-full transition-all duration-500"
                style={{ width: `${vipProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Dashboard Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Wallet Summary Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#001f26] border border-[#0b5d66] shadow-inner">
              <span className="text-[10px] text-[#a4e8df] font-semibold block">
                {isBangla ? 'মেইন ব্যালেন্স' : 'Main Balance'}
              </span>
              <span className="text-lg font-black font-mono text-[#ffe600]">
                ৳{user.balance.toLocaleString()}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-[#001f26] border border-[#0b5d66] shadow-inner">
              <span className="text-[10px] text-[#a4e8df] font-semibold block">
                {isBangla ? 'মোট বোনাস' : 'Bonus Wallet'}
              </span>
              <span className="text-lg font-black font-mono text-[#23ffc8]">
                ৳{user.bonusBalance.toLocaleString()}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-[#001f26] border border-[#0b5d66] flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] text-[#a4e8df] font-semibold block">
                  {isBangla ? 'বাকি টার্নওভার' : 'Turnover Left'}
                </span>
                <span
                  className={`text-sm font-black font-mono ${
                    remainingTurnover > 0 ? 'text-amber-300' : 'text-emerald-400'
                  }`}
                >
                  {remainingTurnover > 0
                    ? `৳${remainingTurnover.toLocaleString()}`
                    : isBangla
                    ? 'উত্তোলন যোগ্য'
                    : 'READY'}
                </span>
              </div>
              {remainingTurnover === 0 && (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              )}
            </div>

            <div className="p-3 rounded-2xl bg-[#001f26] border border-[#0b5d66]">
              <span className="text-[10px] text-[#a4e8df] font-semibold block">
                {isBangla ? 'ডিপোজিট স্ট্রিক (বোনাস)' : 'Deposit Streak'}
              </span>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-sm font-black font-mono text-white">
                  {depositStreak} / 3 {isBangla ? 'দিন' : 'Days'}
                </span>
                <div className="flex gap-1">
                  {[1, 2, 3].map((d) => (
                    <span
                      key={d}
                      className={`w-2.5 h-2.5 rounded-full ${
                        d <= depositStreak ? 'bg-[#ffe600]' : 'bg-[#0b444b]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Quick Actions */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => go(onOpenDeposit)}
              className="ck-gold-btn py-2.5 px-2 text-[11px] flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{isBangla ? 'ডিপোজিট' : 'Deposit'}</span>
            </button>
            <button
              onClick={() => go(onOpenWithdraw)}
              className="ck-teal-btn py-2.5 px-2 text-[11px] flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4 text-[#ffe600]" />
              <span>{isBangla ? 'উত্তোলন' : 'Withdraw'}</span>
            </button>
            <button
              onClick={() => go(onOpenDailyWheel)}
              className="py-2.5 px-2 rounded-xl bg-[#013941] hover:bg-[#054c56] border border-[#0e6b73] text-[11px] font-bold text-[#23ffc8] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Crown className="w-4 h-4 text-[#ffe600]" />
              <span className="truncate">{isBangla ? 'ডেইলি হুইল' : 'Daily Wheel'}</span>
            </button>
            <button
              onClick={() => go(onOpenLuckySpin)}
              className="py-2.5 px-2 rounded-xl bg-[#013941] hover:bg-[#054c56] border border-[#0e6b73] text-[11px] font-bold text-[#ffe600] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span className="truncate">{isBangla ? 'লাকি স্পিন' : 'Lucky Spin'}</span>
            </button>
          </div>

          {/* Compact Referral Tier & QR Shortcut */}
          <button
            type="button"
            onClick={() => go(onOpenAgent)}
            className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#013941] via-[#012c34] to-[#002029] hover:from-[#034952] border border-[#0e6b73] hover:border-[#23ffc8] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#23ffc8] block">
                  {isBangla ? 'রেফারেল টিয়ার ও QR শেয়ার' : 'Referral Tier & QR Share'}
                </span>
                <span
                  className="text-sm font-black font-display truncate block"
                  style={{ color: refTierInfo.current.badgeColor }}
                >
                  {isBangla ? refTierInfo.current.nameBn : refTierInfo.current.name} · {refTierInfo.current.commissionBonus}%
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#001d24] border border-[#12737c] text-[10px] font-bold text-[#ffe600] shrink-0">
                {isBangla ? 'QR খুলুন' : 'Share QR'}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#00181f] overflow-hidden">
              <div
                className="nj-tier-progress-fill h-full w-full rounded-full origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.03, refTierInfo.progress / 100)})`,
                  background: `linear-gradient(90deg, ${refTierInfo.current.accentFrom}, ${refTierInfo.current.accentTo})`,
                }}
              />
            </div>
          </button>

          {/* Unique Dashboard Tiles Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {menuTiles.map((tile) => (
              <button
                key={tile.id}
                onClick={tile.onClick}
                className="group relative p-3 rounded-2xl bg-[#013239] hover:bg-[#04414a] border border-[#0c5d66] hover:border-[#23ffc8]/60 text-left transition-all cursor-pointer flex items-start gap-2.5"
              >
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${tile.accent}`}
                >
                  {tile.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white leading-tight truncate">
                    {tile.title}
                  </div>
                  <div className="text-[10px] text-[#9bd8d0] mt-0.5 truncate">
                    {tile.subtitle}
                  </div>
                </div>
                {tile.badge && (
                  <span
                    className={`absolute -top-1.5 right-2 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-black shadow ${tile.badgeTone}`}
                  >
                    {tile.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Admin Panel (staff/admin roles) & Logout Row */}
          <div className={`grid gap-2.5 pt-1 ${isStaffRole(user.role) ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            {isStaffRole(user.role) && (
              <button
                onClick={() => go(onOpenAdmin)}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-rose-700/80 to-rose-600/80 hover:from-rose-600 hover:to-rose-500 border border-rose-400/50 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isBangla ? 'অ্যাডমিন কন্ট্রোল প্যানেল' : 'Admin Control Panel'}</span>
              </button>
            )}

            <button
              onClick={() => go(onLogout)}
              className="w-full py-3 px-4 rounded-2xl bg-[#001d24] hover:bg-red-950/50 border border-red-500/40 text-red-300 hover:text-red-200 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isBangla ? 'লগআউট করুন' : 'Logout Account'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
