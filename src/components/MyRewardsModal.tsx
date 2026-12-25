import React, { useState } from 'react';
import {
  X,
  Award,
  Coins,
  Target,
  History,
  CheckCircle,
  Sparkles,
  Crown,
  ArrowDownLeft,
  ArrowUpRight,
  Gamepad2,
  ShieldCheck,
  Trophy,
  Save,
  Gift,
} from 'lucide-react';
import {
  BetRecord,
  MissionItem,
  NexusBonusRecord,
  NexusTourRecord,
  SiteSettings,
  SportsBetRecord,
  Transaction,
  UserAccount,
} from '../types';
import { sound } from '../utils/soundEffects';
import { PaymentLogo } from './PaymentLogo';

interface MyRewardsModalProps {
  initialTab: 'rewards' | 'rebate' | 'missions' | 'history' | 'profile';
  user: UserAccount;
  missions: MissionItem[];
  transactions: Transaction[];
  bets: BetRecord[];
  sportsBets?: SportsBetRecord[];
  nexusBonuses?: NexusBonusRecord[];
  nexusTours?: NexusTourRecord[];
  settings: SiteSettings;
  onClose: () => void;
  onUserUpdate: (u: UserAccount) => void;
  onOpenLuckySpin: () => void;
  onOpenVip: () => void;
  isBangla: boolean;
}

export const MyRewardsModal: React.FC<MyRewardsModalProps> = ({
  initialTab,
  user,
  missions,
  transactions,
  bets,
  sportsBets = [],
  nexusBonuses = [],
  nexusTours = [],
  settings,
  onClose,
  onUserUpdate,
  onOpenLuckySpin,
  onOpenVip,
  isBangla,
}) => {
  const [tab, setTab] = useState<'rewards' | 'rebate' | 'missions' | 'history' | 'profile'>(
    initialTab
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [boundWallet, setBoundWallet] = useState(user.boundWallet || user.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('WELCOME10');

  const userDepositsTotal = transactions
    .filter((t) => t.type === 'deposit' && t.status === 'completed')
    .reduce((acc, t) => acc + t.amount, 0);

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setFeedback(null);
    } else {
      setFeedback(msg);
      setErrorMsg(null);
    }
    setTimeout(() => {
      setFeedback(null);
      setErrorMsg(null);
    }, 3500);
  };

  const handleClaimRebate = async () => {
    if (user.rebateClaimable < 1 || busyId) return;
    setBusyId('rebate');
    sound.playClick();
    try {
      const res = await fetch(`/api/user/${user.id}/claim-rebate`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to claim rebate', true);
      } else {
        sound.playWin();
        onUserUpdate(json.user);
        notify(
          isBangla
            ? `৳${json.claimed.toLocaleString()} বেট রিবেট আপনার ওয়ালেটে যোগ হয়েছে!`
            : `৳${json.claimed.toLocaleString()} Bet Rebate credited to wallet!`
        );
      }
    } catch {
      notify('Network error while claiming rebate', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimLossCashback = async () => {
    const claimable = user.lossCashbackClaimable || 0;
    if (claimable < 1 || busyId) return;
    setBusyId('loss_cashback');
    sound.playClick();
    try {
      const res = await fetch(`/api/user/${user.id}/claim-loss-cashback`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to claim loss cashback', true);
      } else {
        sound.playWin();
        onUserUpdate(json.user);
        notify(
          isBangla
            ? `৳${json.claimed.toLocaleString()} লস রিকভারি ক্যাশব্যাক যোগ হয়েছে!`
            : `৳${json.claimed.toLocaleString()} Loss Recovery Cashback credited!`
        );
      }
    } catch {
      notify('Network error while claiming loss cashback', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimDailyLogin = async () => {
    if (busyId) return;
    setBusyId('daily_login');
    sound.playClick();
    try {
      const res = await fetch(`/api/user/${user.id}/claim-daily-login`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Not eligible yet', true);
      } else {
        sound.playWin();
        onUserUpdate(json.user);
        notify(
          isBangla
            ? `দৈনিক ৳${json.claimed} লগইন বোনাস যোগ হয়েছে!`
            : `Daily ৳${json.claimed} Login Bonus credited!`
        );
      }
    } catch {
      notify('Network error while claiming daily login bonus', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimPromoCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCodeInput.trim() || busyId) return;
    setBusyId('promo_code');
    sound.playClick();
    try {
      const res = await fetch(`/api/user/${user.id}/claim-promo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoCodeInput.trim().toUpperCase() }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Invalid promo code', true);
      } else {
        sound.playWin();
        onUserUpdate(json.user);
        notify(
          isBangla
            ? `প্রোমো ৳${json.claimed} যোগ হয়েছে (৳${json.turnoverRequired} টার্নওভার)!`
            : `Promo ৳${json.claimed} credited (৳${json.turnoverRequired} turnover added)!`
        );
      }
    } catch {
      notify('Network error while redeeming promo', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimMission = async (mission: MissionItem) => {
    if (busyId) return;
    setBusyId(mission.id);
    sound.playClick();
    try {
      const res = await fetch(`/api/user/${user.id}/claim-mission`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ missionId: mission.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Mission not eligible yet', true);
      } else {
        sound.playWin();
        onUserUpdate(json.user);
        notify(
          isBangla
            ? `মিশন পুরস্কার ৳${json.reward} ক্লেইম সম্পন্ন!`
            : `Mission reward ৳${json.reward} claimed!`
        );
      }
    } catch {
      notify('Network error while claiming mission', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyId) return;
    setBusyId('profile');
    sound.playClick();
    try {
      const res = await fetch(`/api/user/${user.id}/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boundWallet: boundWallet.trim(),
          newPassword: newPassword.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to update profile', true);
      } else {
        sound.playWin();
        onUserUpdate(json.user);
        setNewPassword('');
        notify(
          isBangla
            ? 'ওয়ালেট নম্বর ও নিরাপত্তা তথ্য সংরক্ষণ হয়েছে!'
            : 'Bound wallet & security profile updated!'
        );
      }
    } catch {
      notify('Network error while updating profile', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[#ffe600]">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-display">
                {isBangla ? 'পুরস্কার, রিবেট ও প্রোফাইল' : 'Rewards, Rebate & Account'}
              </h3>
              <p className="text-[11px] text-[#23ffc8]">
                {user.username} · VIP {user.vipLevel} · ৳{user.balance.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#05444d]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2 bg-[#002028] border-b border-[#075a51] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'rewards' as const, labelBn: 'আমার পুরস্কার', labelEn: 'My Rewards', icon: <Award className="w-3.5 h-3.5" /> },
            { id: 'rebate' as const, labelBn: 'বেট রিবেট', labelEn: 'Bet Rebate', icon: <Coins className="w-3.5 h-3.5" /> },
            { id: 'missions' as const, labelBn: 'মিশন', labelEn: 'Missions', icon: <Target className="w-3.5 h-3.5" /> },
            { id: 'history' as const, labelBn: 'লেনদেন ও বেট', labelEn: 'History', icon: <History className="w-3.5 h-3.5" /> },
            { id: 'profile' as const, labelBn: 'ওয়ালেট সেটিংস', labelEn: 'Wallet & PIN', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                sound.playClick();
                setTab(t.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                tab === t.id
                  ? 'bg-[#ffe600] text-[#421700] shadow'
                  : 'bg-[#013941] text-[#e0fff7] hover:bg-[#05444d]'
              }`}
            >
              {t.icon}
              <span>{isBangla ? t.labelBn : t.labelEn}</span>
            </button>
          ))}
        </div>

        {/* Notification Banner */}
        {(feedback || errorMsg) && (
          <div
            className={`mx-5 mt-3 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
              errorMsg
                ? 'bg-rose-950/70 border border-rose-500 text-rose-200'
                : 'bg-emerald-950/70 border border-emerald-500 text-emerald-200'
            }`}
          >
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg || feedback}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'rewards' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                  <span className="text-[11px] text-[#23ffc8] block">
                    {isBangla ? 'মোট বোনাস প্রাপ্তি' : 'Total Bonus Credited'}
                  </span>
                  <span className="text-2xl font-black font-mono text-[#ffe600]">
                    ৳{user.bonusBalance.toLocaleString()}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                  <span className="text-[11px] text-[#23ffc8] block">
                    {isBangla ? 'রেফারেল আয়' : 'Referral Earnings'}
                  </span>
                  <span className="text-2xl font-black font-mono text-emerald-400">
                    ৳{user.referralEarnings.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Turnover & Withdrawal Status */}
              <div className="p-3.5 rounded-2xl bg-[#001f26] border border-[#0b5d66] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-[#23ffc8] block">
                    {isBangla ? 'উইথড্র টার্নওভার স্ট্যাটাস' : 'Withdrawal Turnover Status'}
                  </span>
                  <span className="text-xs text-slate-300">
                    {(user.requiredTurnover || 0) > 0
                      ? isBangla
                        ? `উত্তোলনের জন্য আর ৳${Math.ceil(user.requiredTurnover || 0).toLocaleString()} বেট প্রয়োজন (${settings.defaultTurnoverMultiplier || 1.1}x)`
                        : `Remaining wager needed: ৳${Math.ceil(user.requiredTurnover || 0).toLocaleString()} (${settings.defaultTurnoverMultiplier || 1.1}x)`
                      : isBangla
                      ? 'টার্নওভার সম্পন্ন — যেকোনো সময় ক্যাশ আউট করতে পারবেন'
                      : 'Turnover cleared — Ready for instant withdrawal'}
                  </span>
                </div>
                <span
                  className={`px-3 py-1 rounded-lg font-mono text-xs font-black shrink-0 ${
                    (user.requiredTurnover || 0) > 0
                      ? 'bg-amber-500/20 border border-amber-500/40 text-[#ffe600]'
                      : 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  {(user.requiredTurnover || 0) > 0
                    ? `৳${Math.ceil(user.requiredTurnover || 0)}`
                    : 'READY'}
                </span>
              </div>

              {/* 3-Day Deposit Streak Daily Login Bonus */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#013941] to-[#002830] border border-[#148894] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#ffe600]" />
                    <span>
                      {isBangla
                        ? `দৈনিক ৳${settings.dailyLoginBonusAmount || 20} লগইন বোনাস (৩ দিন ডিপোজিট)`
                        : `Daily ৳${settings.dailyLoginBonusAmount || 20} Login Bonus (3-Day Deposit)`}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {isBangla
                      ? `৩ আলাদা দিনে ডিপোজিট হলে প্রতিদিন ৳${settings.dailyLoginBonusAmount || 20} ফ্রি · বর্তমান স্ট্রিক: ${user.depositDates?.length || 0}/৩ দিন`
                      : `Deposit on 3 distinct days to unlock ৳${settings.dailyLoginBonusAmount || 20}/day · Progress: ${user.depositDates?.length || 0}/3 days`}
                  </p>
                </div>
                <button
                  onClick={handleClaimDailyLogin}
                  disabled={busyId === 'daily_login'}
                  className="ck-gold-btn px-4 py-2 text-xs shrink-0 disabled:opacity-50"
                >
                  {busyId === 'daily_login'
                    ? '...'
                    : isBangla
                    ? `ক্লেইম ৳${settings.dailyLoginBonusAmount || 20}`
                    : `Claim ৳${settings.dailyLoginBonusAmount || 20}`}
                </button>
              </div>

              {/* Promo Code Claim (WELCOME10) */}
              <form
                onSubmit={handleClaimPromoCode}
                className="p-4 rounded-2xl bg-[#001f26] border border-[#0b5d66] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {isBangla
                      ? `প্রোমো কোড রিডিম (WELCOME10 = ৳${settings.promoSignupBonus || 10})`
                      : `Redeem Promo Code (WELCOME10 = ৳${settings.promoSignupBonus || 10})`}
                  </h4>
                  <p className="text-[11px] text-slate-300">
                    {isBangla
                      ? `${settings.promoTurnoverMultiplier || 10}x টার্নওভার শর্তে ফ্রি বোনাস`
                      : `Instant bonus with ${settings.promoTurnoverMultiplier || 10}x wagering rule`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    placeholder="WELCOME10"
                    className="w-28 px-3 py-2 rounded-xl bg-[#013941] border border-[#0b5d66] font-mono text-xs text-[#ffe600] uppercase focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyId === 'promo_code'}
                    className="ck-teal-btn px-4 py-2 text-xs font-bold"
                  >
                    {isBangla ? 'রিডিম' : 'Redeem'}
                  </button>
                </div>
              </form>

              <div className="p-4 rounded-2xl bg-[#001f26] border border-[#0b5d66] flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#ffe600]" />
                    <span>{isBangla ? 'দৈনিক লাকি স্পিন হুইল' : 'Daily Lucky Spin Wheel'}</span>
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {isBangla ? 'স্পিন করে ৳৫,০০০ পর্যন্ত ক্যাশ জিতুন!' : 'Spin to win up to ৳5,000 instant cash!'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onOpenLuckySpin();
                  }}
                  className="ck-gold-btn px-4 py-2 text-xs shrink-0"
                >
                  {isBangla ? 'স্পিন করুন' : 'Spin Now'}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#001f26] border border-[#0b5d66] flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-[#ffe600]" />
                    <span>{isBangla ? 'ভিআইপি সাপ্তাহিক বোনাস' : 'VIP Weekly Cash Reward'}</span>
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {isBangla
                      ? `আপনার বর্তমান স্তর: VIP ${user.vipLevel} (${user.vipPoints.toLocaleString()} পয়েন্ট)`
                      : `Current Rank: VIP ${user.vipLevel} (${user.vipPoints.toLocaleString()} Pts)`}
                  </p>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onOpenVip();
                  }}
                  className="ck-teal-btn px-4 py-2 text-xs shrink-0"
                >
                  {isBangla ? 'ভিআইপি দেখুন' : 'Open VIP'}
                </button>
              </div>

              {/* NexusGGR Bonus API & FreeSpin Tours granted to player */}
              {(nexusBonuses.filter((b) => b.status !== 'cancelled').length > 0 ||
                nexusTours.filter((t) => t.status !== 'cancelled').length > 0) && (
                <div className="p-4 rounded-2xl bg-[#001f26] border border-[#0b5d66] space-y-2.5">
                  <h4 className="text-xs font-black text-[#23ffc8] uppercase tracking-wider flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#ffe600]" />
                    <span>
                      {isBangla ? 'সক্রিয় গেম বোনাস ও ফ্রি স্পিন' : 'Active Game Bonuses & Free Spins'}
                    </span>
                  </h4>
                  <div className="space-y-2">
                    {nexusBonuses
                      .filter((b) => b.status !== 'cancelled')
                      .map((b) => (
                        <div
                          key={b.id}
                          className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">
                              {b.providerCode} · {b.gameCode}
                            </div>
                            <div className="text-[10px] font-mono text-slate-300">
                              ID: {b.bonusId} · Max Bet ৳{b.maxBet}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-black text-[#ffe600] block">
                              ৳{b.amount.toLocaleString()}
                            </span>
                            <span className="text-[10px] uppercase text-emerald-300 font-bold">
                              {b.status === 'active' ? 'ACTIVE' : 'GRANTED'}
                            </span>
                          </div>
                        </div>
                      ))}
                    {nexusTours
                      .filter((t) => t.status !== 'cancelled')
                      .map((t) => (
                        <div
                          key={t.id}
                          className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">
                              {t.spinCount} Free Spins · {t.providerCode} ({t.gameCode})
                            </div>
                            <div className="text-[10px] font-mono text-slate-300">
                              Expires: {new Date(t.expirationTime).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-black text-[#23ffc8] block">
                              ৳{t.amount.toLocaleString()}
                            </span>
                            <span className="text-[10px] uppercase text-[#ffe600] font-bold">
                              {t.spinCount}x TOUR
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'rebate' && (
            <div className="space-y-4">
              <div className="p-6 rounded-2xl bg-gradient-to-br from-[#013941] via-[#002830] to-[#001f26] border-2 border-[#0b5d66] text-center space-y-2">
                <span className="text-xs font-bold text-[#23ffc8] uppercase tracking-wider">
                  {isBangla ? 'ক্লেইমযোগ্য বেট রিবেট' : 'Claimable Instant Bet Rebate'}
                </span>
                <div className="text-4xl font-black font-mono text-[#ffe600]">
                  ৳{user.rebateClaimable.toFixed(2)}
                </div>
                <p className="text-xs text-slate-300">
                  {isBangla
                    ? `প্রতিটি বেটে ${settings.rebatePercent}% অটো রিবেট! সর্বনিম্ন ক্লেইম ৳${settings.minRebateClaim ?? 10} · মোট টার্নওভার: ৳${user.turnover.toLocaleString()}`
                    : `Earn ${settings.rebatePercent}% rebate per bet! Min claim ৳${settings.minRebateClaim ?? 10} · Total Turnover: ৳${user.turnover.toLocaleString()}`}
                </p>
                <div className="pt-2">
                  <button
                    onClick={handleClaimRebate}
                    disabled={
                      user.turnover <= 0 ||
                      Math.floor(user.rebateClaimable || 0) < (settings.minRebateClaim ?? 10) ||
                      busyId === 'rebate'
                    }
                    className="ck-gold-btn px-8 py-3 text-sm disabled:opacity-50"
                  >
                    {busyId === 'rebate'
                      ? isBangla
                        ? 'প্রসেস হচ্ছে...'
                        : 'Claiming...'
                      : isBangla
                      ? 'এখনই রিবেট ক্লেইম করুন'
                      : 'Claim Rebate to Wallet'}
                  </button>
                </div>
              </div>

              {/* Instant Loss Recovery Cashback */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-[#002e29] via-[#00242c] to-[#001b22] border-2 border-emerald-500/40 text-center space-y-2">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  {isBangla
                    ? `লস রিকভারি ক্যাশব্যাক (${settings.lossCashbackPercent || 5}%)`
                    : `Instant Loss Recovery Cashback (${settings.lossCashbackPercent || 5}%)`}
                </span>
                <div className="text-4xl font-black font-mono text-emerald-400">
                  ৳{(user.lossCashbackClaimable || 0).toFixed(2)}
                </div>
                <p className="text-xs text-slate-300">
                  {isBangla
                    ? `গেমে হেরে গেলে স্বয়ংক্রিয়ভাবে জমা হয় — সর্বনিম্ন ৳${settings.lossCashbackMinClaim ?? 20} হলে ক্লেইম করা যাবে!`
                    : `Auto-accrued on bet losses — min claim ৳${settings.lossCashbackMinClaim ?? 20}!`}
                </p>
                <div className="pt-2">
                  <button
                    onClick={handleClaimLossCashback}
                    disabled={
                      Math.floor(user.lossCashbackClaimable || 0) <
                        (settings.lossCashbackMinClaim ?? 20) || busyId === 'loss_cashback'
                    }
                    className="px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm disabled:opacity-50 transition-colors"
                  >
                    {busyId === 'loss_cashback'
                      ? isBangla
                        ? 'প্রসেস হচ্ছে...'
                        : 'Claiming...'
                      : isBangla
                      ? 'লস ক্যাশব্যাক ক্লেইম করুন'
                      : 'Claim Loss Cashback'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'missions' && (
            <div className="space-y-3">
              {missions.map((m) => {
                const claimed = user.claimedMissions.includes(m.id);
                const currentVal =
                  m.targetType === 'deposit'
                    ? userDepositsTotal
                    : m.targetType === 'bets'
                    ? bets.length
                    : user.turnover;
                const pct = Math.min(100, Math.round((currentVal / Math.max(1, m.targetValue)) * 100));
                const canClaim = !claimed && currentVal >= m.targetValue;

                return (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {isBangla ? m.titleBn : m.title}
                        </h4>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {isBangla ? m.descriptionBn : m.description}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#002632] border border-[#ffe600]/40 font-mono text-xs font-black text-[#ffe600] shrink-0">
                        +৳{m.rewardAmount}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-mono text-[#23ffc8]">
                        <span>
                          {currentVal.toLocaleString()} / {m.targetValue.toLocaleString()}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#001c25] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#23ffc8] to-[#ffe600] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      {claimed ? (
                        <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {isBangla ? 'সংগৃহীত' : 'Claimed'}
                        </span>
                      ) : (
                        <button
                          onClick={() => handleClaimMission(m)}
                          disabled={!canClaim || busyId === m.id}
                          className="ck-gold-btn px-4 py-1.5 text-xs disabled:opacity-45"
                        >
                          {canClaim
                            ? isBangla
                              ? 'পুরস্কার নিন'
                              : 'Claim Reward'
                            : isBangla
                            ? 'লক্ষ্য বাকি'
                            : 'In Progress'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-5">
              {/* Transactions */}
              <div>
                <h4 className="text-xs font-bold text-[#23ffc8] uppercase tracking-wider mb-2">
                  {isBangla ? 'সাম্প্রতিক ডিপোজিট ও উত্তোলন' : 'Recent Deposits & Withdrawals'}
                </h4>
                {transactions.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 rounded-xl bg-[#001f26] border border-[#075a51]">
                    {isBangla ? 'কোনো লেনদেন পাওয়া যায়নি' : 'No transactions yet'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PaymentLogo id={tx.method} size="sm" showLabel={false} />
                          <div className="min-w-0">
                            <div className="font-bold text-white capitalize flex items-center gap-1">
                              {tx.type === 'deposit' ? (
                                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <ArrowUpRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                              <span>
                                {tx.type} · {tx.method}
                              </span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-300 truncate">
                              {tx.trxId} · {new Date(tx.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-[#ffe600]">
                            ৳{tx.amount.toLocaleString()}
                            {tx.bonusAmount > 0 && (
                              <span className="text-[10px] text-emerald-400 ml-1">
                                (+৳{tx.bonusAmount})
                              </span>
                            )}
                          </div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              tx.status === 'completed'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : tx.status === 'pending'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sports Bets */}
              {sportsBets.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-[#23ffc8] uppercase tracking-wider mb-2">
                    {isBangla ? 'স্পোর্টস বেট স্লিপ' : 'Sportsbook Slips'}
                  </h4>
                  <div className="space-y-2">
                    {sportsBets.map((sb) => (
                      <div
                        key={sb.id}
                        className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-[#ffe600]" />
                          <div>
                            <div className="font-bold text-white">{sb.matchTitle}</div>
                            <div className="text-[10px] text-slate-300 font-mono">
                              Pick: {sb.pick} @{sb.odds}
                            </div>
                          </div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-[#ffe600]">
                            ৳{sb.stake} → ৳{sb.potentialPayout}
                          </div>
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              sb.status === 'won'
                                ? 'text-emerald-400'
                                : sb.status === 'lost'
                                ? 'text-rose-400'
                                : 'text-amber-300'
                            }`}
                          >
                            {sb.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Game Bets */}
              <div>
                <h4 className="text-xs font-bold text-[#ffe600] uppercase tracking-wider mb-2">
                  {isBangla ? 'সাম্প্রতিক গেম বেট ইতিহাস' : 'Recent Game Bets'}
                </h4>
                {bets.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 rounded-xl bg-[#001f26] border border-[#075a51]">
                    {isBangla ? 'এখনও কোনো বেট খেলা হয়নি' : 'No bets placed yet'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bets.slice(0, 12).map((b) => (
                      <div
                        key={b.id}
                        className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Gamepad2 className="w-4 h-4 text-[#23ffc8]" />
                          <div>
                            <div className="font-bold text-white">{b.gameTitle}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {new Date(b.createdAt).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-slate-300">Bet: ৳{b.betAmount}</div>
                          <div className={b.payout > 0 ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                            Win: ৳{b.payout}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {isBangla ? 'ইউজারনেম:' : 'Username:'}
                  </span>
                  <span className="font-bold text-white font-mono">{user.username}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {isBangla ? 'নিবন্ধিত মোবাইল:' : 'Registered Phone:'}
                  </span>
                  <span className="font-bold text-[#23ffc8] font-mono">{user.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {isBangla ? 'রেফারেল কোড:' : 'Referral Code:'}
                  </span>
                  <span className="font-bold text-[#ffe600] font-mono">{user.referralCode}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#001f26] border border-[#0b5d66] space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
                    {isBangla
                      ? 'উইথড্র বাউন্ড ওয়ালেট নম্বর (bKash / Nagad / Rocket):'
                      : 'Bound Withdrawal Wallet Number (bKash / Nagad / Rocket):'}
                  </label>
                  <input
                    type="text"
                    value={boundWallet}
                    onChange={(e) => setBoundWallet(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#013941] border border-[#075a51] font-mono text-sm text-[#ffe600] focus:border-[#23ffc8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
                    {isBangla ? 'নতুন পাসওয়ার্ড পরিবর্তন করুন (ঐচ্ছিক):' : 'Change Password (Optional):'}
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#013941] border border-[#075a51] text-sm text-white focus:border-[#23ffc8] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'profile'}
                  className="w-full ck-gold-btn py-3 text-xs flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {busyId === 'profile'
                      ? isBangla
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : isBangla
                      ? 'প্রোফাইল ও ওয়ালেট সংরক্ষণ করুন'
                      : 'Save Wallet & Password'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
