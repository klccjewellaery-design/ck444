import React, { useState } from 'react';
import { X, Crown, Sparkles, AlertCircle, Clock } from 'lucide-react';
import { VIP_TIERS } from '../data/mockData';
import { sound } from '../utils/soundEffects';

interface VipProps {
  onClose: () => void;
  vipLevel: number;
  vipPoints: number;
  userTurnover: number;
  lastVipClaimAt?: string;
  minTurnoverRequired?: number;
  onClaimReward: () => Promise<{ ok: boolean; reward?: number; error?: string }>;
  isBangla: boolean;
}

export const VipModal: React.FC<VipProps> = ({
  onClose,
  vipLevel,
  vipPoints,
  userTurnover,
  lastVipClaimAt,
  minTurnoverRequired = 1000,
  onClaimReward,
  isBangla,
}) => {
  const [claiming, setClaiming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const currentTier = VIP_TIERS[vipLevel] || VIP_TIERS[0];
  const nextTier = VIP_TIERS[vipLevel + 1] || currentTier;
  const progressPercent =
    nextTier.level === currentTier.level
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((vipPoints - currentTier.minPoints) /
                Math.max(1, nextTier.minPoints - currentTier.minPoints)) *
                100
            )
          )
        );

  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const elapsed = lastVipClaimAt ? Date.now() - new Date(lastVipClaimAt).getTime() : Infinity;
  const cooldownDaysLeft =
    elapsed < WEEK_MS ? Math.max(1, Math.ceil((WEEK_MS - elapsed) / (24 * 60 * 60 * 1000))) : 0;
  const hasTurnover = userTurnover >= minTurnoverRequired;
  const canClaim = hasTurnover && cooldownDaysLeft === 0;

  const handleClaim = async () => {
    if (claiming) return;
    setErrorMsg(null);
    setClaiming(true);
    sound.playClick();
    try {
      const result = await onClaimReward();
      if (result.ok) {
        sound.playWin();
      } else {
        setErrorMsg(result.error || (isBangla ? 'বোনাস দাবি করা যায়নি' : 'Unable to claim bonus'));
      }
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Crown className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-display">
                {isBangla ? 'NagodJet (nagodjet.com) ভিআইপি ক্লাব' : 'NAGOD | JET VIP Club'}
              </h3>
              <p className="text-[11px] text-[#23ffc8]">
                {isBangla
                  ? 'বিশেষ পুরস্কার এবং দৈনিক রিবেট সুবিধা'
                  : 'Exclusive High-Roller Privileges & Daily Rebates'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#013941]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-gradient-to-r from-[#013941] via-[#002632] to-[#013941] border-b border-[#075a51] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-600 to-yellow-400 flex items-center justify-center text-slate-950 font-black text-2xl shadow-lg ring-4 ring-amber-500/30">
                V{vipLevel}
              </div>
              <div>
                <span className="text-xs text-amber-400 font-semibold uppercase tracking-wider block">
                  {currentTier.name} Level
                </span>
                <h4 className="text-xl font-extrabold text-white font-display">
                  VIP {vipLevel} Member
                </h4>
                <p className="text-xs text-[#e0fff7] mt-0.5">
                  Points:{' '}
                  <span className="text-[#ffe600] font-mono font-bold">
                    {vipPoints.toLocaleString()}
                  </span>{' '}
                  / {nextTier.minPoints.toLocaleString()}
                </p>
              </div>
            </div>

            <button
              onClick={handleClaim}
              disabled={claiming || !canClaim}
              className="ck-gold-btn px-4 py-2.5 text-xs flex items-center justify-center gap-1.5 whitespace-nowrap self-start sm:self-auto disabled:opacity-50"
            >
              {cooldownDaysLeft > 0 ? (
                <Clock className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4 fill-[#b64100]" />
              )}
              <span>
                {cooldownDaysLeft > 0
                  ? isBangla
                    ? `${cooldownDaysLeft} দিন পর ক্লেইম`
                    : `Available in ${cooldownDaysLeft}d`
                  : isBangla
                  ? `সাপ্তাহিক ৳${currentTier.weeklyBonus.toLocaleString()} নিন`
                  : `Claim Weekly ৳${currentTier.weeklyBonus.toLocaleString()}`}
              </span>
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#001f26] border border-[#0b5d66] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className={hasTurnover ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
              {isBangla
                ? `টার্নওভার শর্ত: ৳${Math.floor(userTurnover).toLocaleString()} / ৳${minTurnoverRequired.toLocaleString()}`
                : `Turnover Requirement: ৳${Math.floor(userTurnover).toLocaleString()} / ৳${minTurnoverRequired.toLocaleString()}`}
            </span>
            <span className="text-[#a4e8df] font-mono">
              {isBangla ? '৭ দিনে ১ বার · ১x ওয়েজারিং' : 'Once per 7 days · 1x wagering'}
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500 text-rose-200 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1 font-mono">
              <span>VIP {vipLevel}</span>
              <span className="text-[#23ffc8]">
                {progressPercent}% towards VIP {Math.min(8, vipLevel + 1)}
              </span>
              <span>VIP {Math.min(8, vipLevel + 1)}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#001c25] border border-[#075a51] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-[#ffe600] rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
            {isBangla ? 'ভিআইপি লেভেল স্তর ও সুবিধাসমূহ' : 'VIP Tier Rewards & Benefits'}
          </h4>

          <div className="divide-y divide-[#075a51] border border-[#075a51] rounded-2xl overflow-hidden bg-[#002632]">
            {VIP_TIERS.map((tier) => (
              <div
                key={tier.level}
                className={`p-3.5 flex items-center justify-between transition-colors ${
                  tier.level === vipLevel ? 'bg-[#004e56]' : 'hover:bg-[#013941]/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                      tier.level === vipLevel
                        ? 'bg-[#ffe600] text-[#002632]'
                        : 'bg-[#013941] text-slate-400 border border-[#075a51]'
                    }`}
                  >
                    V{tier.level}
                  </div>
                  <div>
                    <span className="text-sm font-bold text-white block">{tier.name}</span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {tier.minPoints === 0
                        ? 'Entry Tier'
                        : `${tier.minPoints.toLocaleString()} Pts`}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-[#ffe600] block">
                    +৳{tier.upgradeReward.toLocaleString()} Level-up
                  </span>
                  <span className="text-[11px] text-[#23ffc8] font-mono">
                    {tier.rebate} Daily Rebate
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
