import React, { useState } from 'react';
import { X, Dices, Sparkles, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/soundEffects';

interface SevenUpDownProps {
  onClose: () => void;
  userBalance: number;
  rtp?: number;
  onRecordBet: (
    gameId: string,
    gameTitle: string,
    betAmount: number,
    payout: number
  ) => Promise<void>;
  isBangla: boolean;
}

type BetPick = 'down' | 'seven' | 'up';

const PIP_MAP: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DiceFace: React.FC<{ value: number; rolling: boolean }> = ({ value, rolling }) => {
  const pips = PIP_MAP[value] || PIP_MAP[1];
  return (
    <div
      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#fffdf5] to-[#f2e8cf] border-4 border-[#ffe600] shadow-[0_10px_28px_rgba(0,0,0,0.6)] p-2.5 grid grid-cols-3 grid-rows-3 gap-1 transition-transform duration-300 ${
        rolling ? 'animate-spin scale-95' : 'scale-100'
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && (
            <div
              className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full shadow-inner ${
                value === 1 || value === 4 ? 'bg-rose-600' : 'bg-[#002632]'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export const SevenUpDownModal: React.FC<SevenUpDownProps> = ({
  onClose,
  userBalance,
  rtp = 97.8,
  onRecordBet,
  isBangla,
}) => {
  const effectiveRtp = Math.max(50, Math.min(99, rtp));
  const rtpRatio = Math.max(0.4, Math.min(1.2, effectiveRtp / 97));
  const [die1, setDie1] = useState(3);
  const [die2, setDie2] = useState(4);
  const [selectedPick, setSelectedPick] = useState<BetPick>('up');
  const [stakeStr, setStakeStr] = useState('50');
  const stake = parseInt(stakeStr, 10) || 0;
  const setStakeValue = (val: number) => setStakeStr(String(val));
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<Array<{ sum: number; d1: number; d2: number }>>([
    { sum: 7, d1: 3, d2: 4 },
    { sum: 10, d1: 4, d2: 6 },
    { sum: 4, d1: 1, d2: 3 },
  ]);
  const [banner, setBanner] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState('');

  const handleRoll = async () => {
    if (rolling) return;
    if (stake < 10) {
      setError(isBangla ? 'সর্বনিম্ন বেট ৳১০' : 'Minimum bet is ৳10');
      return;
    }
    if (stake > userBalance) {
      setError(isBangla ? 'অপর্যাপ্ত ব্যালেন্স! ডিপোজিট করুন।' : 'Insufficient wallet balance!');
      return;
    }

    setError('');
    setBanner(null);
    setRolling(true);
    sound.playSpinTick();

    const rollInterval = setInterval(() => {
      setDie1(1 + Math.floor(Math.random() * 6));
      setDie2(1 + Math.floor(Math.random() * 6));
    }, 90);

    setTimeout(async () => {
      clearInterval(rollInterval);
      let final1 = 1 + Math.floor(Math.random() * 6);
      let final2 = 1 + Math.floor(Math.random() * 6);
      let total = final1 + final2;
      const wouldWin =
        (selectedPick === 'down' && total <= 6) ||
        (selectedPick === 'seven' && total === 7) ||
        (selectedPick === 'up' && total >= 8);
      if (wouldWin && Math.random() > rtpRatio) {
        final1 = 1 + Math.floor(Math.random() * 6);
        final2 = 1 + Math.floor(Math.random() * 6);
        total = final1 + final2;
      }
      setDie1(final1);
      setDie2(final2);
      setHistory((prev) => [{ sum: total, d1: final1, d2: final2 }, ...prev.slice(0, 9)]);

      let mult = 0;
      if (selectedPick === 'down' && total <= 6) mult = 2;
      else if (selectedPick === 'seven' && total === 7) mult = 5;
      else if (selectedPick === 'up' && total >= 8) mult = 2;

      const payout = stake * mult;
      try {
        await onRecordBet('my-7up7down', '7 Up 7 Down Dice', stake, payout);
        if (payout > 0) {
          sound.playWin();
          confetti({ particleCount: 70, spread: 70, origin: { y: 0.55 } });
          setBanner({
            text: isBangla
              ? `জিতেছেন! মোট ${total} (${mult}x) → +৳${payout.toLocaleString()}`
              : `YOU WON! Total ${total} (${mult}x) → +৳${payout.toLocaleString()}`,
            won: true,
          });
        } else {
          sound.playClick();
          setBanner({
            text: isBangla
              ? `মোট ${total} — আবার চেষ্টা করুন!`
              : `Rolled ${total} — Better luck next roll!`,
            won: false,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Bet failed');
      } finally {
        setRolling(false);
      }
    }, 900);
  };

  const sum = die1 + die2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-[#ffe600]">
              <Dices className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white font-display">
                {isBangla ? '৭ আপ ৭ ডাউন (7 Up 7 Down)' : '7 Up 7 Down Dice'}
              </h3>
              <p className="text-[11px] text-[#23ffc8] font-mono">
                Wallet: ৳{userBalance.toLocaleString()} · RTP {effectiveRtp.toFixed(1)}%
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

        <div className="p-5 space-y-4">
          {/* History Dots */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] text-slate-400 uppercase font-bold mr-1 shrink-0">
              {isBangla ? 'ফলাফল:' : 'History:'}
            </span>
            {history.map((h, i) => (
              <span
                key={i}
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-black shrink-0 ${
                  h.sum === 7
                    ? 'bg-[#ffe600] text-[#421700]'
                    : h.sum > 7
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                }`}
              >
                {h.sum}
              </span>
            ))}
          </div>

          {/* Dice Table */}
          <div className="py-6 px-4 rounded-2xl bg-gradient-to-b from-[#013941] via-[#002830] to-[#001a21] border-2 border-[#0b5d66] flex flex-col items-center justify-center gap-4">
            <div className="flex items-center gap-5 sm:gap-7">
              <DiceFace value={die1} rolling={rolling} />
              <DiceFace value={die2} rolling={rolling} />
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#001c25] border border-[#0b5d66]">
              <span className="text-xs text-slate-300">{isBangla ? 'মোট সংখ্যা:' : 'Dice Total:'}</span>
              <span className="text-lg font-black font-mono text-[#ffe600]">{sum}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#05444d] text-[#23ffc8]">
                {sum === 7 ? 'LUCKY 7' : sum < 7 ? 'DOWN (2-6)' : 'UP (8-12)'}
              </span>
            </div>

            {banner && (
              <div
                className={`px-4 py-2 rounded-xl text-xs font-black text-center ${
                  banner.won
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                    : 'bg-slate-800/80 border border-slate-600 text-slate-300'
                }`}
              >
                {banner.text}
              </div>
            )}
          </div>

          {/* 3 Bet Choices */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={rolling}
              onClick={() => {
                sound.playClick();
                setSelectedPick('down');
              }}
              className={`p-3 rounded-2xl border-2 text-center transition-all ${
                selectedPick === 'down'
                  ? 'border-[#ffe600] bg-[#004e56] ring-2 ring-[#ffe600]/60'
                  : 'border-[#075a51] bg-[#013941] hover:bg-[#004e56]'
              }`}
            >
              <span className="text-xs font-black text-rose-300 block">
                {isBangla ? '৭ এর নিচে' : '7 DOWN'}
              </span>
              <span className="text-[11px] font-mono text-slate-300 block">2 – 6</span>
              <span className="text-sm font-black font-mono text-[#ffe600]">2x</span>
            </button>

            <button
              type="button"
              disabled={rolling}
              onClick={() => {
                sound.playClick();
                setSelectedPick('seven');
              }}
              className={`p-3 rounded-2xl border-2 text-center transition-all ${
                selectedPick === 'seven'
                  ? 'border-[#ffe600] bg-amber-900/50 ring-2 ring-[#ffe600]/60'
                  : 'border-[#075a51] bg-[#013941] hover:bg-[#004e56]'
              }`}
            >
              <span className="text-xs font-black text-[#ffe600] block">
                {isBangla ? 'ভাগ্যবান ৭' : 'LUCKY 7'}
              </span>
              <span className="text-[11px] font-mono text-amber-200 block">Exact 7</span>
              <span className="text-sm font-black font-mono text-[#23ffc8]">5x</span>
            </button>

            <button
              type="button"
              disabled={rolling}
              onClick={() => {
                sound.playClick();
                setSelectedPick('up');
              }}
              className={`p-3 rounded-2xl border-2 text-center transition-all ${
                selectedPick === 'up'
                  ? 'border-[#ffe600] bg-[#004e56] ring-2 ring-[#ffe600]/60'
                  : 'border-[#075a51] bg-[#013941] hover:bg-[#004e56]'
              }`}
            >
              <span className="text-xs font-black text-emerald-300 block">
                {isBangla ? '৭ এর উপরে' : '7 UP'}
              </span>
              <span className="text-[11px] font-mono text-slate-300 block">8 – 12</span>
              <span className="text-sm font-black font-mono text-[#ffe600]">2x</span>
            </button>
          </div>

          {/* Stake Controls */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-lg px-2.5 py-1.5 w-24 shrink-0">
                <span className="text-[#ffe600] font-bold text-xs mr-1">৳</span>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={rolling}
                  value={stakeStr}
                  onChange={(e) => setStakeStr(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="50"
                  className="w-full bg-transparent font-mono text-xs font-bold text-white focus:outline-none"
                />
              </div>
              {[10, 20, 50, 100, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={rolling}
                  onClick={() => setStakeValue(amt)}
                  className={`flex-1 min-w-[44px] py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    stake === amt
                      ? 'bg-[#ffe600] text-[#421700]'
                      : 'bg-[#013941] border border-[#075a51] text-[#e0fff7]'
                  }`}
                >
                  ৳{amt}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-400 font-semibold text-center">{error}</p>}

          <button
            type="button"
            disabled={rolling}
            onClick={handleRoll}
            className="w-full ck-gold-btn py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {rolling ? (
              <>
                <RotateCcw className="w-4 h-4 animate-spin" />
                <span>{isBangla ? 'ডাইস ঘুরছে...' : 'Rolling Dice...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 fill-[#b64100]" />
                <span>
                  {isBangla
                    ? `৳${stake} বেট ধরে ডাইস রোল করুন`
                    : `Roll Dice (Bet ৳${stake})`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
