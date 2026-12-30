import React, { useState, useEffect, useRef } from 'react';
import { Play, Volume2, VolumeX, X, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/soundEffects';

interface AviatorProps {
  onClose: () => void;
  userBalance: number;
  rtp?: number;
  gameId?: string;
  gameTitle?: string;
  onRecordBet: (
    gameId: string,
    gameTitle: string,
    betAmount: number,
    payout: number
  ) => Promise<void>;
  isBangla: boolean;
}

interface FeedBet {
  user: string;
  amount: number;
  cashedAt?: number;
  profit?: number;
}

export const AviatorSimulator: React.FC<AviatorProps> = ({
  onClose,
  userBalance,
  rtp = 97.0,
  gameId = 'nxs-spribe-aviator',
  gameTitle = 'Aviator',
  onRecordBet,
  isBangla,
}) => {
  const [multiplier, setMultiplier] = useState(1.0);
  const [gameState, setGameState] = useState<'idle' | 'running' | 'crashed'>('idle');
  const [betAmountStr, setBetAmountStr] = useState('100');
  const betAmount = parseInt(betAmountStr, 10) || 0;
  const setBetAmountValue = (val: number) => setBetAmountStr(String(Math.max(10, Math.min(50000, val))));
  const [hasBet, setHasBet] = useState(false);
  const [hasCashedOut, setHasCashedOut] = useState(false);
  const [cashoutMultiplier, setCashoutMultiplier] = useState(0);
  const [history, setHistory] = useState<number[]>([
    1.45, 2.12, 1.15, 8.4, 1.02, 3.85, 14.2, 1.95,
  ]);
  const [soundMuted, setSoundMuted] = useState(false);
  const [autoCashout, setAutoCashout] = useState<number | null>(null);
  const [autoCashoutEnabled, setAutoCashoutEnabled] = useState(false);
  const [autoCashoutValue, setAutoCashoutValue] = useState('2.00');
  const [errorMessage, setErrorMessage] = useState('');

  const [otherBets, setOtherBets] = useState<FeedBet[]>([
    { user: 'shakib_75', amount: 500 },
    { user: 'tamim_bd', amount: 1200 },
    { user: 'mushfiq_99', amount: 300 },
    { user: 'bangla_king', amount: 2000 },
    { user: 'riyad_017', amount: 150 },
    { user: 'mustafiz_cutter', amount: 800 },
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const crashPointRef = useRef<number>(2.0);
  const startTimeRef = useRef<number>(0);
  const settledRef = useRef<boolean>(false);

  const generateCrashPoint = () => {
    const rtpFactor = Math.max(0.35, Math.min(1.2, rtp / 97));
    const earlyCrashChance = Math.min(0.45, 0.04 + Math.max(0, (97 - rtp) * 0.008));
    const rand = Math.random();
    if (rand < earlyCrashChance) return 1.0;
    if (rand < 0.45) return parseFloat((1.05 + Math.random() * 0.9 * rtpFactor).toFixed(2));
    if (rand < 0.75) return parseFloat((1.8 + Math.random() * 2.5 * rtpFactor).toFixed(2));
    if (rand < 0.92) return parseFloat((4.0 + Math.random() * 6.0 * rtpFactor).toFixed(2));
    return parseFloat((10.0 + Math.random() * 35.0 * rtpFactor).toFixed(2));
  };

  const startRound = () => {
    if (betAmount < 10) {
      setErrorMessage(isBangla ? 'সর্বনিম্ন বেট ৳১০' : 'Minimum bet is ৳10');
      return;
    }
    if (userBalance < betAmount) {
      setErrorMessage(
        isBangla
          ? 'অপর্যাপ্ত ব্যালেন্স! অনুগ্রহ করে ডিপোজিট করুন।'
          : 'Insufficient balance! Please deposit.'
      );
      return;
    }
    setErrorMessage('');
    settledRef.current = false;
    setHasBet(true);
    setHasCashedOut(false);
    setCashoutMultiplier(0);
    setMultiplier(1.0);
    setGameState('running');
    sound.playClick();

    crashPointRef.current = generateCrashPoint();
    startTimeRef.current = 0;

    setOtherBets([
      { user: 'shakib_75', amount: 500 },
      { user: 'tamim_bd', amount: 1200 },
      { user: 'mushfiq_99', amount: 300 },
      { user: 'bangla_king', amount: 2000 },
      { user: 'riyad_017', amount: 150 },
      { user: 'mustafiz_cutter', amount: 800 },
    ]);
  };

  const cashOut = (overrideMult?: number) => {
    if (gameState !== 'running' || hasCashedOut || !hasBet || settledRef.current) return;
    settledRef.current = true;
    const rawMult = overrideMult ?? multiplier;
    const currentMult = Number.isFinite(rawMult) && rawMult >= 1 ? rawMult : 1.0;
    setHasCashedOut(true);
    setCashoutMultiplier(currentMult);
    const winAmount = Math.floor(betAmount * currentMult);
    void Promise.resolve(onRecordBet(gameId, gameTitle, betAmount, winAmount)).catch((err) => {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : isBangla
          ? 'বেট রেকর্ড করা যায়নি'
          : 'Could not record bet'
      );
    });
    sound.playWin();

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  useEffect(() => {
    if (gameState !== 'running') return;
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      if (startTimeRef.current <= 0 || !Number.isFinite(startTimeRef.current)) {
        startTimeRef.current = now;
      }
      const elapsed = Math.max(0, (now - startTimeRef.current) / 1000);
      const rawCurrent = 1 + Math.pow(elapsed, 1.45) * 0.55;
      const current = Number.isFinite(rawCurrent) ? parseFloat(rawCurrent.toFixed(2)) : 1.0;
      setMultiplier(current);

      if (
        autoCashoutEnabled &&
        !hasCashedOut &&
        hasBet &&
        autoCashout &&
        current >= autoCashout
      ) {
        cashOut(current);
      }

      setOtherBets((prev) =>
        prev.map((b) => {
          if (!b.cashedAt && Math.random() < 0.03 && current > 1.3) {
            return {
              ...b,
              cashedAt: current,
              profit: Math.floor(b.amount * current),
            };
          }
          return b;
        })
      );

      if (current >= crashPointRef.current) {
        sound.playCrash();
        setGameState('crashed');
        setHistory((h) => [crashPointRef.current, ...h.slice(0, 9)]);
        if (hasBet && !settledRef.current) {
          settledRef.current = true;
          void Promise.resolve(onRecordBet(gameId, gameTitle, betAmount, 0)).catch((err) => {
            setErrorMessage(
              err instanceof Error
                ? err.message
                : isBangla
                ? 'বেট রেকর্ড করা যায়নি'
                : 'Could not record bet'
            );
          });
        }
        return;
      }

      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [gameState, hasCashedOut, hasBet, autoCashoutEnabled, autoCashout]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      return;
    }
    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(7, 90, 81, 0.4)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (gameState === 'running' || gameState === 'crashed') {
      const safeMultiplier = Number.isFinite(multiplier) && multiplier >= 1 ? multiplier : 1.0;
      const progress = Math.max(0, Math.min((safeMultiplier - 1.0) / 4.0, 1.0));
      const startX = 40;
      const startY = height - 40;
      const endX = startX + progress * (width - 120);
      const endY = startY - progress * (height - 100);
      if (!Number.isFinite(endX) || !Number.isFinite(endY)) return;

      const gradient = ctx.createLinearGradient(0, endY, 0, height);
      gradient.addColorStop(
        0,
        gameState === 'crashed' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(255, 230, 0, 0.35)'
      );
      gradient.addColorStop(1, 'rgba(0, 38, 50, 0)');

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(startX + (endX - startX) * 0.4, startY, endX, endY);
      ctx.lineTo(endX, height - 40);
      ctx.lineTo(startX, startY);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(startX + (endX - startX) * 0.4, startY, endX, endY);
      ctx.strokeStyle = gameState === 'crashed' ? '#ef4444' : '#ffe600';
      ctx.lineWidth = 4;
      ctx.shadowColor = gameState === 'crashed' ? '#ef4444' : '#ffe600';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.save();
      ctx.translate(endX, endY);
      if (gameState === 'crashed') {
        ctx.fillStyle = '#ef4444';
        ctx.font = '24px sans-serif';
        ctx.fillText('💥', -12, 8);
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-12, -8);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 8);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffe600';
        ctx.beginPath();
        ctx.arc(-14, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }, [multiplier, gameState]);

  const displayedBalance =
    gameState === 'running' && hasBet && !hasCashedOut
      ? Math.max(0, userBalance - betAmount)
      : userBalance;

  const presetBets = [20, 50, 100, 200, 500, 1000];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-4xl bg-[#002632] border-2 border-[#0b5d66] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
        <div className="flex items-center justify-between px-4 py-3 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-600/20 border border-red-500/40 text-red-400 font-bold text-xs tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              {gameTitle} PRO
            </span>
            <span className="text-xs text-[#23ffc8] hidden sm:inline">
              RTP {rtp}% · Crash Engine
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                const nextMuted = !soundMuted;
                setSoundMuted(nextMuted);
                sound.isMuted = nextMuted;
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#013941] transition-colors"
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#013941] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 bg-[#001c25] border-b border-[#075a51] overflow-x-auto text-xs no-scrollbar">
          <span className="text-slate-400 text-[11px] font-medium whitespace-nowrap shrink-0">
            {isBangla ? 'পূর্ববর্তী রাউন্ড:' : 'Past Rounds:'}
          </span>
          {history.map((val, idx) => (
            <span
              key={idx}
              className={`px-2 py-0.5 rounded font-mono font-bold text-xs whitespace-nowrap shrink-0 ${
                val >= 10.0
                  ? 'bg-amber-500/20 text-[#ffe600] border border-amber-500/40'
                  : val >= 2.0
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'bg-[#013941] text-[#23ffc8] border border-[#075a51]'
              }`}
            >
              {val.toFixed(2)}x
            </span>
          ))}
        </div>

        <div className="relative flex-1 min-h-[260px] sm:min-h-[320px] bg-gradient-to-b from-[#00352f] via-[#002632] to-[#001c25] flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={780}
            height={320}
            className="absolute inset-0 w-full h-full"
          />

          <div className="relative z-10 flex flex-col items-center justify-center text-center">
            {gameState === 'running' && (
              <div className="animate-in zoom-in-90 duration-150">
                <span className="text-5xl sm:text-7xl font-extrabold font-mono tracking-tight text-white drop-shadow-[0_0_30px_rgba(255,230,0,0.7)]">
                  {multiplier.toFixed(2)}
                  <span className="text-[#ffe600] text-3xl sm:text-5xl ml-1">x</span>
                </span>
                <p className="text-xs sm:text-sm text-[#ffe600] font-medium mt-1">
                  {isBangla ? 'প্লেন উড়ছে... ক্যাশআউট করুন!' : 'Plane is flying... Cash out in time!'}
                </p>
              </div>
            )}

            {gameState === 'crashed' && (
              <div className="flex flex-col items-center">
                <span className="text-4xl sm:text-6xl font-extrabold font-mono text-red-500 drop-shadow-[0_0_25px_rgba(239,68,68,0.7)]">
                  FLEW AWAY!
                </span>
                <span className="text-xl sm:text-2xl font-mono text-red-300 font-bold mt-1">
                  @ {crashPointRef.current.toFixed(2)}x
                </span>
                <p className="text-xs text-slate-400 mt-2">
                  {isBangla ? 'পরবর্তী রাউন্ড শুরু করতে বেট করুন' : 'Place bet to launch next round'}
                </p>
              </div>
            )}

            {gameState === 'idle' && (
              <div className="flex flex-col items-center p-6 text-center max-w-sm">
                <div className="w-16 h-16 rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center text-3xl mb-3 shadow-[0_0_20px_rgba(220,38,38,0.4)]">
                  ✈️
                </div>
                <h3 className="text-xl font-bold text-white font-display">
                  {isBangla ? 'এভিয়েটর ক্র্যাশ গেমে স্বাগতম' : 'Aviator Crash Multiplier'}
                </h3>
                <p className="text-xs text-[#e0fff7] mt-1">
                  {isBangla
                    ? 'আপনার বেট নির্ধারণ করুন এবং "বেট করুন" বাটনে চাপ দিন। বিমান উড়ে যাওয়ার আগেই ক্যাশ আউট করুন!'
                    : 'Set your bet and press Bet. Cash out before the aircraft flies away!'}
                </p>
              </div>
            )}

            {hasCashedOut && (
              <div className="mt-3 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold text-sm flex items-center gap-2 backdrop-blur-sm animate-in fade-in zoom-in-95">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                {isBangla ? 'ক্যাশআউট সফল!' : 'Cashed Out!'} ৳
                {Math.floor(betAmount * cashoutMultiplier).toLocaleString()} (
                {cashoutMultiplier.toFixed(2)}x)
              </div>
            )}
          </div>

          <div className="absolute top-3 left-4 z-10 px-3 py-1.5 rounded-lg bg-[#001c25]/90 border border-[#075a51] text-xs backdrop-blur-sm">
            <span className="text-slate-400">{isBangla ? 'ওয়ালেট: ' : 'Wallet: '}</span>
            <span className="font-mono font-bold text-[#ffe600]">
              ৳{displayedBalance.toLocaleString()}
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="px-4 py-2 bg-red-950/60 border-t border-red-800 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="p-3 sm:p-4 bg-[#00352f] border-t border-[#0b5d66]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
            <div className="md:col-span-7 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#e0fff7] font-medium">
                  {isBangla ? 'বেট পরিমাণ (টাকা):' : 'Bet Amount (BDT):'}
                </span>
                <div className="flex items-center gap-1.5 text-xs text-[#23ffc8]">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCashoutEnabled}
                      onChange={(e) => {
                        setAutoCashoutEnabled(e.target.checked);
                        if (e.target.checked) {
                          setAutoCashout(parseFloat(autoCashoutValue) || 2.0);
                        } else {
                          setAutoCashout(null);
                        }
                      }}
                      className="rounded border-[#075a51] text-[#ffe600] focus:ring-0"
                    />
                    <span>{isBangla ? 'অটো ক্যাশআউট' : 'Auto Cashout'}</span>
                  </label>
                  {autoCashoutEnabled && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        min="1.1"
                        value={autoCashoutValue}
                        onChange={(e) => {
                          setAutoCashoutValue(e.target.value);
                          setAutoCashout(parseFloat(e.target.value) || 2.0);
                        }}
                        className="w-16 px-1.5 py-0.5 text-xs font-mono bg-[#001c25] border border-[#075a51] rounded text-[#ffe600] text-center"
                      />
                      <span className="text-slate-400">x</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center bg-[#001c25] border border-[#075a51] rounded-xl px-3 py-2">
                  <span className="text-[#ffe600] font-bold mr-1">৳</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="10"
                    value={betAmountStr}
                    disabled={gameState === 'running'}
                    onChange={(e) => setBetAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full bg-transparent font-mono text-base sm:text-lg font-bold text-white focus:outline-none"
                  />
                </div>
                <button
                  disabled={gameState === 'running'}
                  onClick={() => setBetAmountValue(Math.floor((betAmount || 20) / 2))}
                  className="px-3 py-2.5 rounded-xl bg-[#013941] hover:bg-[#004e56] text-xs font-bold text-slate-300 disabled:opacity-50"
                >
                  ½
                </button>
                <button
                  disabled={gameState === 'running'}
                  onClick={() => setBetAmountValue((betAmount || 10) * 2)}
                  className="px-3 py-2.5 rounded-xl bg-[#013941] hover:bg-[#004e56] text-xs font-bold text-slate-300 disabled:opacity-50"
                >
                  2X
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {presetBets.map((amt) => (
                  <button
                    key={amt}
                    disabled={gameState === 'running'}
                    onClick={() => setBetAmountValue(amt)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                      betAmount === amt
                        ? 'bg-[#ffe600] text-[#002632] font-black shadow-sm'
                        : 'bg-[#013941] border border-[#075a51] text-[#e0fff7] hover:bg-[#004e56]'
                    }`}
                  >
                    ৳{amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col h-full justify-center">
              {gameState === 'running' && hasBet && !hasCashedOut ? (
                <button
                  onClick={() => cashOut()}
                  className="w-full ck-gold-btn py-4 text-lg sm:text-xl flex flex-col items-center justify-center shadow-2xl"
                >
                  <span className="tracking-wide">{isBangla ? 'ক্যাশ আউট' : 'CASH OUT'}</span>
                  <span className="text-xs font-mono font-semibold opacity-90">
                    ৳{(betAmount * multiplier).toFixed(0)} ({multiplier.toFixed(2)}x)
                  </span>
                </button>
              ) : (
                <button
                  onClick={startRound}
                  disabled={gameState === 'running'}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-rose-600 text-white font-black text-lg sm:text-xl shadow-[0_0_25px_rgba(220,38,38,0.5)] hover:brightness-110 active:scale-[0.98] transition-all flex flex-col items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="flex items-center gap-2">
                    <Play className="w-5 h-5 fill-white" />
                    {isBangla ? 'বেট করুন' : 'BET & LAUNCH'}
                  </span>
                  <span className="text-xs font-mono opacity-90">
                    ৳{betAmount.toLocaleString()} BDT
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-3 bg-[#001c25] border-t border-[#075a51] flex items-center justify-between text-[11px] text-slate-400 overflow-x-auto no-scrollbar">
          <span className="font-semibold text-[#23ffc8] whitespace-nowrap mr-3">
            {isBangla ? 'লাইভ প্লেয়ার বেট:' : 'Live Bets:'}
          </span>
          <div className="flex items-center gap-4">
            {otherBets.map((b, i) => (
              <div key={i} className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-slate-400 font-mono">{b.user}</span>
                <span className="text-[#e0fff7]">৳{b.amount}</span>
                {b.cashedAt ? (
                  <span className="text-[#ffe600] font-mono font-bold">
                    +{b.profit} ({b.cashedAt.toFixed(2)}x)
                  </span>
                ) : (
                  <span className="text-slate-500 font-mono">betting...</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
