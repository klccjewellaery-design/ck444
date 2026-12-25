import React, { useState } from 'react';
import { X, Sparkles, AlertCircle, Clock, Gift, Crown, Coins, Banknote } from 'lucide-react';
import confetti from 'canvas-confetti';
import { LUCKY_SPIN_SECTORS } from '../data/mockData';
import { sound } from '../utils/soundEffects';
import { LuxurySpinWheel } from './LuxurySpinWheel';

export interface SpinApiResult {
  ok: boolean;
  winningIndex?: number;
  prize?: { label: string; value: number; type: 'cash' | 'vip' };
  error?: string;
}

interface LuckySpinProps {
  onClose: () => void;
  onSpinRequest: () => Promise<SpinApiResult>;
  spinEnabled?: boolean;
  spinFreeForAll?: boolean;
  spinCooldownHours?: number;
  spinMinDeposit?: number;
  lastSpinAt?: string;
  isBangla: boolean;
}

export const LuckySpinModal: React.FC<LuckySpinProps> = ({
  onClose,
  onSpinRequest,
  spinEnabled = true,
  spinFreeForAll = true,
  spinCooldownHours = 24,
  spinMinDeposit = 100,
  lastSpinAt,
  isBangla,
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [hasSpun, setHasSpun] = useState(false);
  const [result, setResult] = useState<(typeof LUCKY_SPIN_SECTORS)[number] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const COOLDOWN_MS = Math.max(1, spinCooldownHours) * 60 * 60 * 1000;
  const elapsed = lastSpinAt ? Date.now() - new Date(lastSpinAt).getTime() : Infinity;
  const hrsLeft =
    elapsed < COOLDOWN_MS ? Math.max(1, Math.ceil((COOLDOWN_MS - elapsed) / (60 * 60 * 1000))) : 0;

  const spinWheel = async () => {
    if (isSpinning || requesting || hasSpun || hrsLeft > 0) return;
    setErrorMsg(null);
    setRequesting(true);
    sound.playClick();

    const apiRes = await onSpinRequest();
    setRequesting(false);

    if (!apiRes.ok || typeof apiRes.winningIndex !== 'number') {
      setErrorMsg(
        apiRes.error ||
          (isBangla ? 'স্পিন আনলক করতে শর্ত পূরণ করুন' : 'Please meet requirements to spin')
      );
      return;
    }

    const winningIndex = apiRes.winningIndex;
    const won = LUCKY_SPIN_SECTORS[winningIndex] || LUCKY_SPIN_SECTORS[0];
    setIsSpinning(true);
    sound.playSpinTick();

    const sectorAngle = 360 / LUCKY_SPIN_SECTORS.length;
    const fullTurns = 360 * 7;
    const targetAngle = fullTurns + (360 - winningIndex * sectorAngle - sectorAngle / 2);
    setRotation(targetAngle);

    setTimeout(() => {
      setIsSpinning(false);
      setHasSpun(true);
      setResult(won);
      sound.playWin();
      confetti({
        particleCount: 120,
        spread: 95,
        origin: { y: 0.45 },
        colors: ['#ffe600', '#23ffc8', '#ff5e2b', '#10b981', '#ffffff'],
      });
    }, 4500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/88 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.9)] border-2 border-[#f5c842]/60 bg-gradient-to-b from-[#043b3e] via-[#002229] to-[#00151b] p-4 sm:p-6 flex flex-col items-center my-auto">
        {/* Top Stage Spotlights */}
        <div className="pointer-events-none absolute -top-16 inset-x-0 h-44 bg-gradient-to-b from-[#ffe600]/22 via-[#23ffc8]/10 to-transparent blur-2xl" />

        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-30 p-2 text-slate-300 hover:text-white rounded-xl bg-black/30 hover:bg-[#054c57] border border-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="relative z-10 text-center mb-3 sm:mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#4d2f00] to-[#2e1c00] border border-[#ffe600]/60 text-[#ffe600] text-[11px] font-black tracking-wide mb-2 shadow">
            <Sparkles className="w-3.5 h-3.5" />
            {!spinEnabled
              ? isBangla
                ? 'অ্যাডমিন কর্তৃক স্পিন বন্ধ'
                : 'SPIN PAUSED BY ADMIN'
              : spinFreeForAll
              ? isBangla
                ? 'ডেইলি ফ্রি স্পিন · সবার জন্য'
                : 'FREE DAILY SPIN FOR ALL USERS'
              : isBangla
              ? 'মেগা লাকি স্পিন · ডিপোজিট স্পিন'
              : 'MEGA LUCKY SPIN · PRIZE WHEEL'}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-b from-[#fff5b8] via-[#ffd000] to-[#d97706] font-display drop-shadow">
            {isBangla ? 'স্পিন ঘোরান ও ক্যাশ জিতুন!' : 'Spin & Win Real Cash!'}
          </h2>
          <p className="text-[11px] sm:text-xs text-[#23ffc8] font-medium mt-1">
            {!spinEnabled
              ? isBangla
                ? 'শীঘ্রই পুনরায় চালু হবে'
                : 'Temporarily paused — check back soon'
              : spinFreeForAll
              ? isBangla
                ? `সম্পূর্ণ ফ্রি! প্রতি ${spinCooldownHours} ঘণ্টায় ১টি স্পিন`
                : `100% Free! 1 spin every ${spinCooldownHours}h`
              : isBangla
              ? `সর্বনিম্ন ৳${spinMinDeposit} ডিপোজিট · প্রতি ${spinCooldownHours} ঘণ্টায় ১টি স্পিন`
              : `Min ৳${spinMinDeposit} verified deposit · 1 spin every ${spinCooldownHours}h`}
          </p>
        </div>

        {/* Luxury Illustrated Wheel */}
        <div className="relative z-10 my-2 sm:my-3">
          <LuxurySpinWheel
            rotation={rotation}
            isSpinning={isSpinning}
            size="lg"
            onCenterClick={() => void spinWheel()}
            disabled={!spinEnabled || isSpinning || requesting || hasSpun || hrsLeft > 0}
            centerLabel={spinFreeForAll ? (isBangla ? 'ফ্রি' : 'FREE') : isBangla ? 'স্পিন' : 'SPIN'}
          />
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="relative z-10 w-full mt-3 p-3 rounded-xl bg-rose-950/75 border border-rose-500 text-rose-200 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Win Result Banner or CTA Button */}
        <div className="relative z-10 w-full mt-3.5">
          {result ? (
            <div className="w-full text-center p-4 rounded-2xl bg-gradient-to-r from-[#043e3a] via-[#075248] to-[#043e3a] border-2 border-[#ffe600] shadow-[0_0_25px_rgba(255,230,0,0.3)] space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#23ffc8]">
                <Gift className="w-4 h-4 text-[#ffe600]" />
                <span>{isBangla ? 'অভিনন্দন! আপনি জিতেছেন:' : 'Congratulations! You Won:'}</span>
              </div>
              <div className="text-3xl font-black text-[#ffe600] font-display drop-shadow">
                {result.type === 'cash'
                  ? `৳${result.value.toLocaleString()} BDT`
                  : `${result.value} VIP Points`}
              </div>
              <p className="text-[11px] text-emerald-200 font-medium">
                {isBangla
                  ? result.type === 'cash'
                    ? '১x টার্নওভারসহ আপনার ওয়ালেটে যোগ হয়েছে!'
                    : 'ভিআইপি পয়েন্ট আপনার অ্যাকাউন্টে যোগ হয়েছে!'
                  : result.type === 'cash'
                  ? 'Credited to your wallet with 1x wagering!'
                  : 'VIP points added to your profile!'}
              </p>
            </div>
          ) : (
            <button
              onClick={() => void spinWheel()}
              disabled={!spinEnabled || isSpinning || requesting || hasSpun || hrsLeft > 0}
              className="w-full ck-gold-btn py-3.5 sm:py-4 text-sm sm:text-base font-black tracking-wide flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(255,230,0,0.35)] disabled:opacity-50"
            >
              {hrsLeft > 0 ? (
                <Clock className="w-5 h-5" />
              ) : (
                <Sparkles className="w-5 h-5 fill-[#b64100]" />
              )}
              <span>
                {!spinEnabled
                  ? isBangla
                    ? 'স্পিন বন্ধ আছে'
                    : 'SPIN PAUSED'
                  : hrsLeft > 0
                  ? isBangla
                    ? `পরবর্তী স্পিন ${hrsLeft} ঘণ্টা পর`
                    : `Next spin in ${hrsLeft}h`
                  : requesting
                  ? isBangla
                    ? 'যাচাই হচ্ছে...'
                    : 'VERIFYING...'
                  : isSpinning
                  ? isBangla
                    ? 'চাকা ঘুরছে...'
                    : 'SPINNING...'
                  : spinFreeForAll
                  ? isBangla
                    ? 'ফ্রি লাকি স্পিন করুন!'
                    : 'SPIN FREE NOW!'
                  : isBangla
                  ? 'এখনই লাকি স্পিন করুন!'
                  : 'SPIN NOW TO WIN!'}
              </span>
            </button>
          )}
        </div>

        {/* Illustrated Prize Tiers Grid beneath the wheel */}
        <div className="relative z-10 w-full mt-4 pt-3.5 border-t border-[#0b5d66]/70">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#ffe600] uppercase tracking-wider">
              {isBangla ? 'হুইলের পুরস্কারসমূহ' : 'Wheel Prizes'}
            </span>
            <span className="text-[10px] text-[#23ffc8] font-medium">
              {isBangla ? 'লাইভ সার্ভার ভেরিফায়েড' : 'Server Verified Fair Draw'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {LUCKY_SPIN_SECTORS.map((sec, idx) => {
              const isVip = sec.type === 'vip';
              const isBig = sec.type === 'cash' && sec.value >= 100;
              return (
                <div
                  key={idx}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-center ${
                    sec.value >= 500 && !isVip
                      ? 'bg-gradient-to-b from-[#4f2e00] to-[#2b1700] border-[#ffe600]/70'
                      : isVip
                      ? 'bg-[#2a1242]/70 border-purple-400/50'
                      : 'bg-[#01323a] border-[#0b5d66]'
                  }`}
                >
                  {isVip ? (
                    <Crown className="w-4 h-4 text-[#fde047]" />
                  ) : isBig ? (
                    <Banknote className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Coins className="w-4 h-4 text-[#ffe600]" />
                  )}
                  <span className="text-[11px] font-black text-white leading-tight">
                    {sec.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
