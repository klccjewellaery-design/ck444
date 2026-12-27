import React, { useEffect, useState } from 'react';
import { X, Trophy, Users, Sparkles, Crown, AlertCircle, Clock, Gift } from 'lucide-react';
import confetti from 'canvas-confetti';
import { DailyWheelState, UserAccount } from '../types';
import { LUCKY_SPIN_SECTORS } from '../data/mockData';
import { sound } from '../utils/soundEffects';
import { LuxurySpinWheel } from './LuxurySpinWheel';
import type { SpinApiResult } from './LuckySpinModal';
import { authFetch } from '../utils/authSession';

interface DailyWheelModalProps {
  user: UserAccount | null;
  spinEnabled?: boolean;
  spinFreeForAll?: boolean;
  spinCooldownHours?: number;
  spinMinDeposit?: number;
  onClose: () => void;
  onSpinRequest: () => Promise<SpinApiResult>;
  onRequireAuth: () => void;
  isBangla: boolean;
}

export const DailyWheelModal: React.FC<DailyWheelModalProps> = ({
  user,
  spinEnabled = true,
  spinFreeForAll = true,
  spinCooldownHours = 24,
  spinMinDeposit = 100,
  onClose,
  onSpinRequest,
  onRequireAuth,
  isBangla,
}) => {
  const [wheelState, setWheelState] = useState<DailyWheelState | null>(null);
  const [eligiblePlayers, setEligiblePlayers] = useState<string[]>([]);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wonSector, setWonSector] = useState<(typeof LUCKY_SPIN_SECTORS)[number] | null>(null);

  const COOLDOWN_MS = Math.max(1, spinCooldownHours) * 60 * 60 * 1000;
  const elapsed = user?.lastSpinAt ? Date.now() - new Date(user.lastSpinAt).getTime() : Infinity;
  const hrsLeft =
    elapsed < COOLDOWN_MS ? Math.max(1, Math.ceil((COOLDOWN_MS - elapsed) / (60 * 60 * 1000))) : 0;

  useEffect(() => {
    authFetch('/api/daily-wheel')
      .then((res) => (res.ok ? res.json() : {}))
      .then((json: { dailyWheel?: DailyWheelState; eligiblePlayers?: string[] }) => {
        if (json.dailyWheel) setWheelState(json.dailyWheel);
        if (Array.isArray(json.eligiblePlayers)) setEligiblePlayers(json.eligiblePlayers);
      })
      .catch(() => {});
  }, []);

  const handleSpin = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!spinEnabled || isSpinning || requesting || wonSector || hrsLeft > 0) return;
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
    const targetAngle = 360 * 7 + (360 - winningIndex * sectorAngle - sectorAngle / 2);
    setRotation(targetAngle);

    setTimeout(() => {
      setIsSpinning(false);
      setWonSector(won);
      sound.playWin();
      confetti({
        particleCount: 120,
        spread: 95,
        origin: { y: 0.48 },
        colors: ['#ffe600', '#23ffc8', '#ff5e2b', '#10b981', '#ffffff'],
      });
    }, 4500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/88 backdrop-blur-md">
      <div className="relative w-full max-w-3xl bg-gradient-to-b from-[#03363b] via-[#002229] to-[#00151b] border-2 border-[#f5c842]/55 rounded-3xl overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.9)] flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-gradient-to-r from-[#003a38] via-[#014445] to-[#042d3a] border-b border-[#0f6c75]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ffe600] to-[#d97706] flex items-center justify-center text-[#3b0f00] shadow-lg shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-white font-display truncate">
                {isBangla ? 'ডেইলি হুইল চ্যাম্পিয়নশিপ' : 'Daily Wheel Championship'}
              </h3>
              <p className="text-[11px] text-[#23ffc8] truncate">
                {wheelState?.prizePoolLabel || '৳50,000 Daily Depositor Pool'} ·{' '}
                {!spinEnabled
                  ? isBangla
                    ? 'স্পিন বন্ধ'
                    : 'Paused'
                  : spinFreeForAll
                  ? isBangla
                    ? `ফ্রি স্পিন (${spinCooldownHours} ঘণ্টা)`
                    : `Free Daily Spin (${spinCooldownHours}h)`
                  : isBangla
                  ? `সর্বনিম্ন ৳${spinMinDeposit} ডিপোজিট`
                  : `Min ৳${spinMinDeposit} deposit`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-300 hover:text-white rounded-xl bg-black/25 hover:bg-[#05444d] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Left: Luxury Illustrated Daily Wheel */}
          <div className="md:col-span-6 flex flex-col items-center">
            <div className="my-2">
              <LuxurySpinWheel
                rotation={rotation}
                isSpinning={isSpinning}
                size="md"
                onCenterClick={() => void handleSpin()}
                disabled={!spinEnabled || isSpinning || requesting || Boolean(wonSector) || hrsLeft > 0}
                centerLabel={spinFreeForAll ? (isBangla ? 'ফ্রি' : 'FREE') : isBangla ? 'স্পিন' : 'SPIN'}
              />
            </div>

            {errorMsg && (
              <div className="w-full mt-3 p-2.5 rounded-xl bg-rose-950/75 border border-rose-500 text-rose-200 text-[11px] font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="w-full mt-3.5">
              {wonSector ? (
                <div className="w-full text-center p-3.5 rounded-2xl bg-gradient-to-r from-[#043e3a] to-[#065249] border-2 border-[#ffe600] shadow-lg">
                  <div className="inline-flex items-center gap-1 text-[11px] text-[#23ffc8] font-bold">
                    <Gift className="w-4 h-4 text-[#ffe600]" />
                    <span>{isBangla ? 'অভিনন্দন! আপনি পেয়েছেন:' : 'Congratulations! You Won:'}</span>
                  </div>
                  <div className="text-2xl font-black text-[#ffe600] font-display">
                    {wonSector.type === 'cash'
                      ? `৳${wonSector.value.toLocaleString()} BDT`
                      : `${wonSector.value} VIP Pts`}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => void handleSpin()}
                  disabled={!spinEnabled || isSpinning || requesting || hrsLeft > 0}
                  className="w-full ck-gold-btn py-3.5 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,230,0,0.3)] disabled:opacity-50"
                >
                  {hrsLeft > 0 ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4 fill-[#b64100]" />
                  )}
                  <span>
                    {!spinEnabled
                      ? isBangla
                        ? 'স্পিন সাময়িকভাবে বন্ধ আছে'
                        : 'SPIN PAUSED BY ADMIN'
                      : hrsLeft > 0
                      ? isBangla
                        ? `পরবর্তী স্পিন ${hrsLeft} ঘণ্টা পর`
                        : `Next spin in ${hrsLeft}h`
                      : requesting
                      ? isBangla
                        ? 'যাচাই হচ্ছে...'
                        : 'CHECKING...'
                      : isSpinning
                      ? isBangla
                        ? 'স্পিন হচ্ছে...'
                        : 'SPINNING...'
                      : spinFreeForAll
                      ? isBangla
                        ? 'ফ্রি ডেইলি হুইল স্পিন করুন'
                        : 'SPIN FREE DAILY WHEEL'
                      : isBangla
                      ? 'ডেইলি হুইল স্পিন করুন'
                      : 'SPIN DAILY WHEEL'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Right: 3 Daily Prize Winners + Active Depositor Pool */}
          <div className="md:col-span-6 space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#023840] to-[#002229] border border-[#f5c842]/45 shadow-lg space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-[#ffe600] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  <span>
                    {isBangla ? 'আজকের ৩ জন মেগা বিজয়ী' : "Today's 3 Mega Prize Winners"}
                  </span>
                </h4>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-mono text-emerald-300 font-bold">
                  LIVE DRAW
                </span>
              </div>

              <div className="space-y-2">
                {(wheelState?.winners || []).slice(0, 3).map((w, idx) => (
                  <div
                    key={w.id}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                      idx === 0
                        ? 'bg-gradient-to-r from-[#452b00]/80 to-[#00242c] border-[#ffe600]/60'
                        : 'bg-[#001d24] border-[#0b5d66]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 shadow ${
                          idx === 0
                            ? 'bg-gradient-to-br from-[#fff1a6] to-[#f59e0b] text-[#421700]'
                            : idx === 1
                            ? 'bg-slate-200 text-slate-900'
                            : 'bg-amber-700 text-white'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-white truncate">{w.username}</span>
                    </div>
                    <span className="font-mono font-black text-emerald-400 shrink-0 ml-2">
                      +৳{w.prizeAmount.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#001d24] border border-[#0b5d66] space-y-2.5">
              <h4 className="text-xs font-bold text-[#23ffc8] flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span>
                  {isBangla
                    ? `আজকের যোগ্য ডিপোজিটর (${eligiblePlayers.length})`
                    : `Eligible Depositors Today (${eligiblePlayers.length})`}
                </span>
              </h4>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {isBangla
                  ? 'প্রতিদিন যারা ডিপোজিট বা বেট করেন তারা স্বয়ংক্রিয়ভাবে ৩ জন মেগা বিজয়ীর ড্র-তে অংশ নেন।'
                  : 'All active depositors and bettors today are automatically entered into the 3-winner Daily Draw.'}
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-0.5">
                {eligiblePlayers.map((name) => (
                  <span
                    key={name}
                    className="px-2 py-0.5 rounded-lg bg-[#013941] border border-[#0b5d66] text-[10px] font-mono text-[#e0fff7]"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
