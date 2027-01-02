import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, Sparkles, Volume2, VolumeX, Zap, RotateCw, Square } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GameItem } from '../types';
import { sound } from '../utils/soundEffects';

interface SlotProps {
  game: GameItem;
  rtp?: number;
  onClose: () => void;
  userBalance: number;
  onRecordBet: (
    gameId: string,
    gameTitle: string,
    betAmount: number,
    payout: number
  ) => Promise<void>;
  isBangla: boolean;
}

interface SlotSymbol {
  id: string;
  label: string;
  short: string;
  multiplier: number; // 3-of-a-kind base multiplier (4x = 2.5x, 5x = 6x)
  bg: string;
  border: string;
  accent: string;
  isWild?: boolean;
  isScatter?: boolean;
}

type ThemeKey = 'cards' | 'gems' | 'western' | 'cash' | 'boxing' | 'candy';

function resolveTheme(gameId: string): ThemeKey {
  if (gameId.includes('wild-bounty')) return 'western';
  if (gameId.includes('fortune-gems')) return 'gems';
  if (gameId.includes('money-coming')) return 'cash';
  if (gameId.includes('boxing')) return 'boxing';
  if (gameId.includes('sweet-bonanza') || gameId.includes('royal-lion')) return 'candy';
  return 'cards';
}

const THEME_SYMBOLS: Record<ThemeKey, SlotSymbol[]> = {
  cards: [
    { id: 'wild', label: 'Golden Joker', short: 'WILD', multiplier: 15, bg: 'from-amber-500/35 to-yellow-700/45', border: '#fde047', accent: '#fde047', isWild: true },
    { id: 'scatter', label: 'Royal Crown', short: 'SCAT', multiplier: 10, bg: 'from-purple-600/35 to-fuchsia-900/45', border: '#f472b6', accent: '#f9a8d4', isScatter: true },
    { id: 'ace', label: 'Ace Spades', short: 'A♠', multiplier: 5, bg: 'from-emerald-700/35 to-teal-950/50', border: '#34d399', accent: '#a7f3d0' },
    { id: 'king', label: 'King Hearts', short: 'K♥', multiplier: 3.5, bg: 'from-rose-700/35 to-red-950/50', border: '#fb7185', accent: '#fda4af' },
    { id: 'queen', label: 'Queen Diamonds', short: 'Q♦', multiplier: 2.5, bg: 'from-sky-700/35 to-blue-950/50', border: '#38bdf8', accent: '#bae6fd' },
    { id: 'jack', label: 'Jack Clubs', short: 'J♣', multiplier: 1.5, bg: 'from-slate-700/40 to-slate-900/60', border: '#94a3b8', accent: '#e2e8f0' },
  ],
  gems: [
    { id: 'wild', label: 'Aztec Idol', short: 'WILD', multiplier: 20, bg: 'from-amber-500/40 to-orange-800/50', border: '#fde047', accent: '#fde047', isWild: true },
    { id: 'ruby', label: 'Garuda Ruby', short: 'RUBY', multiplier: 10, bg: 'from-rose-600/40 to-red-950/50', border: '#fb7185', accent: '#fda4af' },
    { id: 'emerald', label: 'Jade Emerald', short: 'JADE', multiplier: 6, bg: 'from-emerald-600/40 to-teal-950/50', border: '#34d399', accent: '#6ee7b7' },
    { id: 'sapphire', label: 'Blue Sapphire', short: 'BLUE', multiplier: 4, bg: 'from-blue-600/40 to-indigo-950/50', border: '#60a5fa', accent: '#93c5fd' },
    { id: 'amethyst', label: 'Royal Violet', short: 'GEMS', multiplier: 2.5, bg: 'from-purple-600/40 to-violet-950/50', border: '#c084fc', accent: '#e9d5ff' },
    { id: 'coin', label: 'Gold Relic', short: 'COIN', multiplier: 1.5, bg: 'from-yellow-700/35 to-amber-950/50', border: '#fbbf24', accent: '#fef08a' },
  ],
  western: [
    { id: 'wild', label: 'Bounty Sheriff', short: 'WILD', multiplier: 18, bg: 'from-amber-500/40 to-orange-900/50', border: '#fbbf24', accent: '#fde047', isWild: true },
    { id: 'gold', label: 'Bullion Vault', short: 'GOLD', multiplier: 10, bg: 'from-yellow-600/40 to-amber-950/50', border: '#fde047', accent: '#fef08a' },
    { id: 'revolver', label: 'Six Shooter', short: 'GUN', multiplier: 6, bg: 'from-slate-600/40 to-zinc-900/60', border: '#cbd5e1', accent: '#f1f5f9' },
    { id: 'hat', label: 'Cowboy Hat', short: 'HAT', multiplier: 4, bg: 'from-orange-700/40 to-amber-950/50', border: '#fb923c', accent: '#fed7aa' },
    { id: 'badge', label: 'Wanted Star', short: 'STAR', multiplier: 2.5, bg: 'from-red-700/40 to-rose-950/50', border: '#f87171', accent: '#fecaca' },
    { id: 'ace', label: 'Saloon Ace', short: 'A', multiplier: 1.5, bg: 'from-emerald-800/35 to-slate-900/60', border: '#34d399', accent: '#a7f3d0' },
  ],
  cash: [
    { id: 'wild', label: 'Lucky 10x', short: '10X', multiplier: 22, bg: 'from-emerald-500/40 to-green-950/50', border: '#4ade80', accent: '#bbf7d0', isWild: true },
    { id: 'stack', label: 'Cash Bundle', short: '৳৳৳', multiplier: 12, bg: 'from-amber-500/40 to-yellow-900/50', border: '#fde047', accent: '#fef08a' },
    { id: 'seven', label: 'Triple 777', short: '777', multiplier: 7, bg: 'from-rose-600/40 to-red-950/50', border: '#fb7185', accent: '#fecdd3' },
    { id: 'safe', label: 'Gold Vault', short: 'SAFE', multiplier: 4.5, bg: 'from-cyan-600/40 to-teal-950/50', border: '#22d3ee', accent: '#a5f3fc' },
    { id: 'bar', label: 'Gold Ingot', short: 'BAR', multiplier: 2.5, bg: 'from-yellow-700/40 to-amber-950/50', border: '#fbbf24', accent: '#fde68a' },
    { id: 'coin', label: 'Taka Coin', short: '৳100', multiplier: 1.5, bg: 'from-slate-700/40 to-slate-950/60', border: '#94a3b8', accent: '#e2e8f0' },
  ],
  boxing: [
    { id: 'wild', label: 'Champion Belt', short: 'WILD', multiplier: 18, bg: 'from-amber-500/40 to-yellow-900/50', border: '#fde047', accent: '#fef08a', isWild: true },
    { id: 'glove', label: 'Gold Gloves', short: 'KO', multiplier: 10, bg: 'from-red-600/40 to-rose-950/50', border: '#fb7185', accent: '#fda4af' },
    { id: 'trophy', label: 'Arena Cup', short: 'CUP', multiplier: 6, bg: 'from-blue-600/40 to-indigo-950/50', border: '#60a5fa', accent: '#bfdbfe' },
    { id: 'bell', label: 'Ring Bell', short: 'BELL', multiplier: 4, bg: 'from-amber-600/40 to-orange-950/50', border: '#fb923c', accent: '#fed7aa' },
    { id: 'shorts', label: 'Fighter Emblem', short: 'PRO', multiplier: 2.5, bg: 'from-purple-600/40 to-indigo-950/50', border: '#a78bfa', accent: '#ddd6fe' },
    { id: 'ace', label: 'Power Ace', short: 'A', multiplier: 1.5, bg: 'from-slate-700/40 to-slate-950/60', border: '#94a3b8', accent: '#e2e8f0' },
  ],
  candy: [
    { id: 'wild', label: 'Rainbow Bomb', short: '100x', multiplier: 20, bg: 'from-fuchsia-500/40 to-purple-900/50', border: '#f472b6', accent: '#fbcfe8', isWild: true },
    { id: 'heart', label: 'Royal Heart', short: 'HRT', multiplier: 11, bg: 'from-rose-600/40 to-pink-950/50', border: '#fb7185', accent: '#fecdd3' },
    { id: 'lolli', label: 'Sweet Swirl', short: 'SWIRL', multiplier: 6, bg: 'from-cyan-500/40 to-blue-950/50', border: '#22d3ee', accent: '#a5f3fc' },
    { id: 'crown', label: 'Golden Crown', short: 'KING', multiplier: 4, bg: 'from-amber-500/40 to-orange-950/50', border: '#fbbf24', accent: '#fde68a' },
    { id: 'grape', label: 'Sugar Berry', short: 'GUM', multiplier: 2.5, bg: 'from-purple-600/40 to-violet-950/50', border: '#c084fc', accent: '#e9d5ff' },
    { id: 'apple', label: 'Candy Drop', short: 'DROP', multiplier: 1.5, bg: 'from-emerald-600/40 to-teal-950/50', border: '#34d399', accent: '#a7f3d0' },
  ],
};

// 5 reels x 3 rows grid: grid[col][row]
type GridState = SlotSymbol[][];

const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // Center line
  [0, 0, 0, 0, 0], // Top line
  [2, 2, 2, 2, 2], // Bottom line
  [0, 1, 2, 1, 0], // V shape
  [2, 1, 0, 1, 2], // Inverted V
];

const SymbolGraphic: React.FC<{ sym: SlotSymbol; isWinner?: boolean }> = ({ sym, isWinner }) => {
  return (
    <div
      className={`relative w-full h-full rounded-xl bg-gradient-to-b ${sym.bg} border flex flex-col items-center justify-center p-1 transition-all duration-200 select-none overflow-hidden ${
        isWinner
          ? 'scale-105 shadow-[0_0_18px_rgba(255,230,0,0.85)] ring-2 ring-[#ffe600]'
          : ''
      }`}
      style={{ borderColor: isWinner ? '#ffe600' : `${sym.border}77` }}
    >
      <svg viewBox="0 0 64 64" className="w-8 h-8 sm:w-10 sm:h-10 drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)]">
        {sym.isWild ? (
          <>
            <polygon
              points="32,4 40,20 58,22 44,35 48,54 32,44 16,54 20,35 6,22 24,20"
              fill={sym.accent}
              stroke="#fffbeb"
              strokeWidth="2.5"
            />
            <text x="32" y="36" textAnchor="middle" fill="#451a03" fontSize="11" fontWeight="900">
              {sym.short}
            </text>
          </>
        ) : sym.isScatter ? (
          <>
            <path
              d="M10 46 L14 20 L26 32 L32 14 L38 32 L50 20 L54 46 Z"
              fill={sym.accent}
              stroke="#fff"
              strokeWidth="2"
            />
            <rect x="12" y="47" width="40" height="7" rx="3" fill="#fde047" />
          </>
        ) : sym.id === 'ace' || sym.id === 'king' || sym.id === 'queen' || sym.id === 'jack' ? (
          <>
            <rect x="12" y="6" width="40" height="52" rx="7" fill="#fffdf7" stroke={sym.border} strokeWidth="2.5" />
            <text
              x="32"
              y="40"
              textAnchor="middle"
              fill={sym.id === 'king' || sym.id === 'queen' ? '#dc2626' : '#0f172a'}
              fontSize="22"
              fontWeight="900"
            >
              {sym.short}
            </text>
          </>
        ) : sym.id === 'ruby' || sym.id === 'emerald' || sym.id === 'sapphire' || sym.id === 'amethyst' || sym.id === 'heart' ? (
          <>
            <polygon
              points="32,8 54,24 44,54 20,54 10,24"
              fill={sym.accent}
              stroke="#ffffff"
              strokeWidth="2"
            />
            <polygon points="32,14 46,25 39,47 25,47 18,25" fill="#ffffff" opacity="0.25" />
          </>
        ) : (
          <>
            <circle cx="32" cy="32" r="23" fill={sym.accent} stroke="#fffbeb" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="17" fill="none" stroke="#451a03" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.55" />
            <text x="32" y="37" textAnchor="middle" fill="#271200" fontSize="13" fontWeight="900">
              {sym.short}
            </text>
          </>
        )}
      </svg>
      <span
        className="text-[9px] sm:text-[10px] font-black tracking-tight uppercase mt-0.5 leading-none"
        style={{ color: sym.accent }}
      >
        {sym.short}
      </span>
      <span className="absolute top-0.5 right-1 text-[8px] font-mono text-white/75">
        {sym.multiplier}x
      </span>
    </div>
  );
};

export const SlotSimulator: React.FC<SlotProps> = ({
  game,
  rtp,
  onClose,
  userBalance,
  onRecordBet,
  isBangla,
}) => {
  const effectiveRtp = Math.max(50, Math.min(99, rtp ?? game.rtp));
  const themeKey = useMemo(() => resolveTheme(game.id), [game.id]);
  const symbolPool = THEME_SYMBOLS[themeKey];

  const makeRandomGrid = (): GridState =>
    Array.from({ length: 5 }, () =>
      Array.from({ length: 3 }, () => symbolPool[Math.floor(Math.random() * symbolPool.length)])
    );

  const [grid, setGrid] = useState<GridState>(makeRandomGrid);
  const [spinningCols, setSpinningCols] = useState<boolean[]>([false, false, false, false, false]);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [betStr, setBetStr] = useState<string>(String(Math.max(10, game.minBet || 20)));
  const bet = parseInt(betStr, 10) || 0;
  const setBetValue = (val: number) => setBetStr(String(val));
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [cascadeMult, setCascadeMult] = useState<number>(1);
  const [soundMuted, setSoundMuted] = useState(false);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpinsLeft, setAutoSpinsLeft] = useState(0);
  const [winMessage, setWinMessage] = useState('');

  const isSpinning = spinningCols.some(Boolean);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setGrid(makeRandomGrid());
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id]);

  // Evaluate 5 paylines left-to-right (3+ matching or with WILD)
  const evaluateGrid = (finalGrid: GridState, currentBet: number, multStage: number) => {
    let totalPayout = 0;
    const hitCells = new Set<string>();

    PAYLINES.forEach((line) => {
      const syms = line.map((rowIdx, colIdx) => finalGrid[colIdx][rowIdx]);
      // Pick base symbol (first non-wild, or wild if all wild)
      const baseSym = syms.find((s) => !s.isWild) || syms[0];
      let matchCount = 0;
      for (let c = 0; c < 5; c++) {
        if (syms[c].id === baseSym.id || syms[c].isWild) {
          matchCount++;
        } else {
          break;
        }
      }
      if (matchCount >= 3) {
        const lenFactor = matchCount === 3 ? 1 : matchCount === 4 ? 2.4 : 5.5;
        totalPayout += Math.round((currentBet / 5) * baseSym.multiplier * lenFactor * multStage);
        for (let c = 0; c < matchCount; c++) {
          hitCells.add(`${c}-${line[c]}`);
        }
      }
    });

    // Scatter bonus anywhere on board (3+ scatters or wilds)
    let wildOrScatCount = 0;
    finalGrid.forEach((col, c) =>
      col.forEach((sym, r) => {
        if (sym.isScatter || sym.isWild) wildOrScatCount++;
        if (wildOrScatCount >= 4 && (sym.isScatter || sym.isWild)) {
          hitCells.add(`${c}-${r}`);
        }
      })
    );
    if (wildOrScatCount >= 4) {
      totalPayout += currentBet * 2 * multStage;
    }

    return { totalPayout, hitCells };
  };

  const buildOutcomeGrid = (): GridState => {
    const rtpRatio = Math.max(0.4, Math.min(1.2, effectiveRtp / 97));
    const roll = Math.random();
    const g = makeRandomGrid();

    if (roll < 0.14 * rtpRatio) {
      // Big 4-5 symbol win on center or V line
      const sym = symbolPool[Math.floor(Math.random() * 3)];
      const line = PAYLINES[Math.floor(Math.random() * 3)];
      const len = Math.random() < 0.35 ? 5 : 4;
      for (let c = 0; c < len; c++) {
        g[c][line[c]] = c === 2 && Math.random() < 0.4 ? symbolPool[0] : sym;
      }
    } else if (roll < 0.4 * rtpRatio) {
      // Standard 3-symbol win
      const sym = symbolPool[1 + Math.floor(Math.random() * (symbolPool.length - 1))];
      const line = PAYLINES[Math.floor(Math.random() * PAYLINES.length)];
      for (let c = 0; c < 3; c++) {
        g[c][line[c]] = c === 1 && Math.random() < 0.25 ? symbolPool[0] : sym;
      }
    }
    return g;
  };

  const spin = () => {
    if (bet < 10) {
      setAutoSpinsLeft(0);
      setWinMessage(isBangla ? 'সর্বনিম্ন বেট ৳১০' : 'Minimum bet is ৳10');
      return;
    }
    if (userBalance < bet) {
      setAutoSpinsLeft(0);
      setWinMessage(
        isBangla ? 'অপর্যাপ্ত ব্যালেন্স! দয়া করে ডিপোজিট করুন।' : 'Insufficient balance! Please deposit.'
      );
      return;
    }
    if (isSpinning) return;

    setWinMessage('');
    setLastWin(null);
    setWinningCells(new Set());
    setCascadeMult(1);
    setSpinningCols([true, true, true, true, true]);
    sound.playSpinTick();

    const targetGrid = buildOutcomeGrid();
    const stepMs = turboMode ? 120 : 210;

    // Animated shuffle while spinning
    const shimmerTimer = window.setInterval(() => {
      sound.playSpinTick();
      setGrid((prev) =>
        prev.map((col, cIdx) =>
          col.map((_, rIdx) =>
            symbolPool[(Math.floor(Math.random() * symbolPool.length) + cIdx + rIdx) % symbolPool.length]
          )
        )
      );
    }, turboMode ? 65 : 90);
    timersRef.current.push(shimmerTimer);

    // Stop reels staggered 0..4
    for (let c = 0; c < 5; c++) {
      const stopTimer = window.setTimeout(() => {
        setSpinningCols((prev) => {
          const next = [...prev];
          next[c] = false;
          return next;
        });
        setGrid((prev) => {
          const next = [...prev];
          next[c] = targetGrid[c];
          return next;
        });

        if (c === 4) {
          window.clearInterval(shimmerTimer);
          const { totalPayout, hitCells } = evaluateGrid(targetGrid, bet, 1);

          if (totalPayout > 0) {
            setWinningCells(hitCells);
            // Trigger 2x cascade bonus chance on hot wins!
            const hasCascade = Math.random() < 0.38;
            const finalMult = hasCascade ? (Math.random() < 0.35 ? 3 : 2) : 1;
            const finalPayout = totalPayout * finalMult;

            if (hasCascade) {
              setCascadeMult(finalMult);
            }
            setLastWin(finalPayout);
            setWinMessage(
              isBangla
                ? `জয়ী ৳${finalPayout.toLocaleString()}${finalMult > 1 ? ` (${finalMult}x কম্বো!)` : '!'}`
                : `WIN ৳${finalPayout.toLocaleString()}${finalMult > 1 ? ` (${finalMult}x CASCADE!)` : '!'}`
            );

            if (finalPayout >= bet * 4) {
              sound.playWin();
              confetti({ particleCount: 75, spread: 72, origin: { y: 0.6 } });
            } else {
              sound.playCoin();
            }
            void onRecordBet(game.id, game.title, bet, finalPayout);
          } else {
            setWinMessage(isBangla ? 'আবার স্পিন করুন!' : 'Spin again for Fortune!');
            void onRecordBet(game.id, game.title, bet, 0);
          }
        }
      }, (c + 1) * stepMs + (turboMode ? 120 : 250));
      timersRef.current.push(stopTimer);
    }
  };

  // Auto-spin loop
  useEffect(() => {
    if (!isSpinning && autoSpinsLeft > 0) {
      const t = window.setTimeout(() => {
        setAutoSpinsLeft((n) => Math.max(0, n - 1));
        spin();
      }, turboMode ? 450 : 800);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSpinning, autoSpinsLeft]);

  const presetBets = [10, 20, 50, 100, 250, 500];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 bg-black/90 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-[#00222b] border-2 border-[#0e6a74] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[96vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5 min-w-0">
            {game.image ? (
              <img
                src={game.image}
                alt={game.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-9 h-9 rounded-lg object-cover border border-[#ffe600]/60 shrink-0"
              />
            ) : (
              <span className="text-xl">{game.coverEmoji || '🎰'}</span>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white tracking-wide truncate">
                {game.title} <span className="text-[#23ffc8] font-normal">· {game.provider}</span>
              </h3>
              <p className="text-[11px] text-[#ffe600] font-mono">
                5x3 Video Slot · RTP {effectiveRtp}% · Max {game.maxMultiplier}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#001c25] border border-[#075a51] text-xs font-mono">
              <span className="text-slate-400">{isBangla ? 'ব্যালেন্স' : 'BAL'}:</span>
              <span className="text-[#ffe600] font-bold">৳{userBalance.toLocaleString()}</span>
            </div>
            <button
              onClick={() => {
                const next = !soundMuted;
                setSoundMuted(next);
                sound.isMuted = next;
              }}
              className="p-2 text-slate-300 hover:text-white rounded-lg hover:bg-[#013941]"
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setAutoSpinsLeft(0);
                onClose();
              }}
              className="p-2 text-slate-300 hover:text-white rounded-lg hover:bg-[#013941]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Reel Cabinet */}
        <div className="p-3 sm:p-5 bg-gradient-to-b from-[#003138] via-[#001e26] to-[#00141a] flex flex-col items-center overflow-y-auto">
          {/* Combo Multiplier Ladder */}
          <div className="w-full max-w-lg flex items-center justify-between gap-2 mb-3">
            <div className="sm:hidden px-3 py-1 rounded-lg bg-[#001c25] border border-[#075a51] text-xs font-mono">
              <span className="text-[#ffe600] font-bold">৳{userBalance.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5 mx-auto">
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                {isBangla ? 'কম্বো গুণক:' : 'Multiplier:'}
              </span>
              {[1, 2, 3, 5].map((m) => (
                <span
                  key={m}
                  className={`px-2 py-0.5 rounded-md text-xs font-mono font-black border transition-all ${
                    cascadeMult === m
                      ? 'bg-[#ffe600] text-[#3a1600] border-[#fff7ad] scale-110 shadow-[0_0_12px_rgba(255,230,0,0.65)]'
                      : 'bg-[#002831] text-slate-400 border-[#094a52]'
                  }`}
                >
                  {m}x
                </span>
              ))}
            </div>
          </div>

          {/* 5x3 Reel Matrix */}
          <div className="relative w-full max-w-lg p-2.5 sm:p-3 rounded-2xl bg-[#00181f] border-2 border-[#127985] shadow-[0_0_35px_rgba(0,120,130,0.35)]">
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {grid.map((colSymbols, cIdx) => (
                <div key={cIdx} className="flex flex-col gap-1.5 sm:gap-2">
                  {colSymbols.map((sym, rIdx) => {
                    const isWin = winningCells.has(`${cIdx}-${rIdx}`);
                    return (
                      <div
                        key={`${cIdx}-${rIdx}`}
                        className={`h-16 sm:h-20 transition-transform ${
                          spinningCols[cIdx] ? 'opacity-80 scale-95 animate-pulse' : 'scale-100'
                        }`}
                      >
                        <SymbolGraphic sym={sym} isWinner={isWin} />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            {/* Center Payline Marker */}
            <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-4 rounded-r bg-[#ffe600]" />
            <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-4 rounded-l bg-[#ffe600]" />
          </div>

          {/* Win Banner */}
          <div className="h-9 mt-2.5 flex items-center justify-center text-center">
            {winMessage && (
              <span
                className={`text-sm sm:text-base font-black font-display tracking-wide ${
                  lastWin
                    ? 'text-[#ffe600] drop-shadow-[0_0_16px_rgba(255,230,0,0.8)]'
                    : 'text-slate-300 text-xs font-medium'
                }`}
              >
                {winMessage}
              </span>
            )}
          </div>

          {/* Bet & Spin Controls */}
          <div className="w-full max-w-lg mt-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-lg px-2.5 py-1.5 w-24 shrink-0">
                <span className="text-[#ffe600] font-bold text-xs mr-1">৳</span>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={isSpinning}
                  value={betStr}
                  onChange={(e) => setBetStr(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="20"
                  className="w-full bg-transparent font-mono text-xs font-bold text-white focus:outline-none"
                />
              </div>
              {presetBets.map((amt) => (
                <button
                  key={amt}
                  disabled={isSpinning}
                  onClick={() => {
                    sound.playClick();
                    setBetValue(amt);
                  }}
                  className={`flex-1 min-w-[44px] py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    bet === amt
                      ? 'bg-[#ffe600] text-[#002632] shadow-md'
                      : 'bg-[#013941] border border-[#075a51] text-[#e0fff7] hover:bg-[#004e56]'
                  }`}
                >
                  ৳{amt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {/* Turbo Toggle */}
              <button
                type="button"
                onClick={() => setTurboMode((v) => !v)}
                className={`px-3 py-3 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
                  turboMode
                    ? 'bg-amber-500/20 border-[#ffe600] text-[#ffe600]'
                    : 'bg-[#013941] border-[#0b5d66] text-slate-300'
                }`}
                title="Turbo Spin"
              >
                <Zap className="w-4 h-4" />
                <span className="hidden sm:inline">TURBO</span>
              </button>

              {/* Main SPIN CTA */}
              <button
                onClick={spin}
                disabled={isSpinning}
                className="flex-1 ck-gold-btn py-3.5 text-sm sm:text-base tracking-wider flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <Sparkles className="w-5 h-5 fill-[#b64100]" />
                <span>
                  {isSpinning
                    ? isBangla
                      ? 'স্পিন হচ্ছে...'
                      : 'SPINNING...'
                    : `${isBangla ? 'স্পিন' : 'SPIN'} · ৳${bet}`}
                </span>
              </button>

              {/* Auto-Spin Toggle */}
              <button
                type="button"
                onClick={() => {
                  if (autoSpinsLeft > 0) {
                    setAutoSpinsLeft(0);
                  } else {
                    setAutoSpinsLeft(10);
                  }
                }}
                className={`px-3 py-3 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all ${
                  autoSpinsLeft > 0
                    ? 'bg-rose-600/80 border-rose-400 text-white'
                    : 'bg-[#013941] border-[#0b5d66] text-[#23ffc8]'
                }`}
              >
                {autoSpinsLeft > 0 ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-white" />
                    <span>{autoSpinsLeft}</span>
                  </>
                ) : (
                  <>
                    <RotateCw className="w-4 h-4" />
                    <span className="hidden sm:inline">AUTO 10</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Paytable Footer */}
        <div className="px-3 py-2.5 bg-[#00171e] border-t border-[#075a51] flex items-center justify-around flex-wrap gap-2 text-[10px] font-mono text-[#23ffc8]">
          {symbolPool.slice(0, 5).map((s) => (
            <span key={s.id}>
              {s.short}: <strong className="text-[#ffe600]">{s.multiplier}x</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
