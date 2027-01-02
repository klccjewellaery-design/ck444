import React, { useState, useEffect } from 'react';
import { X, Sparkles, Crosshair, RotateCw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GameItem } from '../types';
import { sound } from '../utils/soundEffects';

interface GameModalProps {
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

type EngineMode = 'wheel' | 'cards' | 'fishing' | 'lottery' | 'sports_match';

function getEngineMode(game: GameItem): EngineMode {
  if (game.id.includes('roulette') || game.id.includes('crazy-time')) return 'wheel';
  if (game.category === 'fishing') return 'fishing';
  if (game.category === 'lottery') return 'lottery';
  if (game.category === 'sports' || game.category === 'esports') return 'sports_match';
  return 'cards';
}

interface PlayingCard {
  rank: string;
  value: number;
  suit: '♠' | '♥' | '♦' | '♣';
  isRed: boolean;
}

const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS: Array<'♠' | '♥' | '♦' | '♣'> = ['♠', '♥', '♦', '♣'];

function drawRandomCard(): PlayingCard {
  const idx = Math.floor(Math.random() * RANKS.length);
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
  return {
    rank: RANKS[idx],
    value: idx + 2,
    suit,
    isRed: suit === '♥' || suit === '♦',
  };
}

const SvgCard: React.FC<{ card: PlayingCard | null; label: string; highlight?: boolean }> = ({
  card,
  label,
  highlight,
}) => (
  <div className="flex flex-col items-center gap-1.5">
    <span className="text-[11px] font-bold uppercase tracking-wider text-[#23ffc8]">{label}</span>
    <div
      className={`w-24 h-36 sm:w-28 sm:h-40 rounded-2xl flex flex-col justify-between p-2.5 shadow-2xl transition-all duration-300 ${
        card
          ? `bg-[#fffdf7] border-2 ${
              highlight ? 'border-[#ffe600] ring-4 ring-[#ffe600]/40 scale-105' : 'border-slate-300'
            }`
          : 'bg-gradient-to-br from-[#064e56] to-[#022429] border-2 border-[#168694]'
      }`}
    >
      {card ? (
        <>
          <div className={`text-left leading-none font-black ${card.isRed ? 'text-rose-600' : 'text-slate-900'}`}>
            <div className="text-lg sm:text-xl">{card.rank}</div>
            <div className="text-base">{card.suit}</div>
          </div>
          <div
            className={`text-center text-4xl sm:text-5xl leading-none ${
              card.isRed ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {card.suit}
          </div>
          <div
            className={`text-right leading-none font-black rotate-180 ${
              card.isRed ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            <div className="text-lg sm:text-xl">{card.rank}</div>
          </div>
        </>
      ) : (
        <div className="w-full h-full rounded-xl border border-dashed border-[#23ffc8]/40 flex items-center justify-center">
          <span className="text-xs font-black tracking-widest text-[#ffe600]/75">NAGODJET</span>
        </div>
      )}
    </div>
  </div>
);

interface FishTarget {
  uid: number;
  name: string;
  mult: number;
  color: string;
  accent: string;
  size: number;
  x: number;
  y: number;
  dir: 1 | -1;
}

const FISH_SPECIES = [
  { name: 'Gold Reef', mult: 2, color: '#fb923c', accent: '#fef08a', size: 46 },
  { name: 'Neon Koi', mult: 4, color: '#38bdf8', accent: '#bae6fd', size: 54 },
  { name: 'Emerald Ray', mult: 8, color: '#34d399', accent: '#a7f3d0', size: 62 },
  { name: 'Royal Shark', mult: 15, color: '#f43f5e', accent: '#fecdd3', size: 74 },
  { name: 'Golden Dragon', mult: 35, color: '#facc15', accent: '#fffbeb', size: 84 },
];

export const GenericGameModal: React.FC<GameModalProps> = ({
  game,
  rtp,
  onClose,
  userBalance,
  onRecordBet,
  isBangla,
}) => {
  const effectiveRtp = Math.max(50, Math.min(99, rtp ?? game.rtp));
  const rtpRatio = Math.max(0.4, Math.min(1.2, effectiveRtp / 97));
  const mode = getEngineMode(game);
  const [betStr, setBetStr] = useState(String(Math.max(10, game.minBet || 20)));
  const bet = parseInt(betStr, 10) || 0;
  const setBetValue = (val: number) => setBetStr(String(val));
  const [isPlaying, setIsPlaying] = useState(false);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Wheel state
  const [wheelPick, setWheelPick] = useState<'red' | 'black' | 'gold' | 'lucky'>('red');
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelResult, setWheelResult] = useState<{ label: string; color: string } | null>(null);

  // Cards state
  const [cardPick, setCardPick] = useState<'left' | 'tie' | 'right'>('left');
  const [leftCard, setLeftCard] = useState<PlayingCard | null>(null);
  const [rightCard, setRightCard] = useState<PlayingCard | null>(null);
  const [cardWinner, setCardWinner] = useState<'left' | 'tie' | 'right' | null>(null);

  // Fishing state
  const [fishes, setFishes] = useState<FishTarget[]>(() =>
    Array.from({ length: 7 }, (_, idx) => {
      const sp = FISH_SPECIES[idx % FISH_SPECIES.length];
      return {
        uid: idx + 1,
        ...sp,
        x: 12 + ((idx * 13) % 76),
        y: 18 + ((idx * 17) % 62),
        dir: idx % 2 === 0 ? 1 : -1,
      };
    })
  );
  const [catchFlash, setCatchFlash] = useState<{ id: number; text: string; won: boolean } | null>(null);

  // Lottery state
  const [lotteryPick, setLotteryPick] = useState<'big' | 'small' | 'lucky7'>('big');
  const [drawnBalls, setDrawnBalls] = useState<number[]>([4, 8, 1, 9, 2, 7]);

  // Sports/Esports quick predictor state
  const [matchPick, setMatchPick] = useState<'home' | 'draw' | 'away'>('home');
  const [matchScore, setMatchScore] = useState<{ a: number; b: number } | null>(null);

  // Swim animation for fishing mode
  useEffect(() => {
    if (mode !== 'fishing') return;
    const t = window.setInterval(() => {
      setFishes((prev) =>
        prev.map((f) => {
          let nextX = f.x + f.dir * (1.2 + (f.mult < 5 ? 0.6 : 0.25));
          let nextDir = f.dir;
          if (nextX > 88) {
            nextX = 88;
            nextDir = -1;
          } else if (nextX < 10) {
            nextX = 10;
            nextDir = 1;
          }
          return { ...f, x: nextX, dir: nextDir };
        })
      );
    }, 120);
    return () => window.clearInterval(t);
  }, [mode]);

  const finishOutcome = (payout: number, msg: string) => {
    setLastWin(payout);
    setStatusMsg(msg);
    if (payout > 0) {
      sound.playWin();
      confetti({ particleCount: 55, spread: 65, origin: { y: 0.65 } });
    } else {
      sound.playClick();
    }
    void onRecordBet(game.id, game.title, bet, payout);
  };

  // Play Wheel / Roulette
  const spinWheel = () => {
    if (userBalance < bet || isPlaying) return;
    setIsPlaying(true);
    setLastWin(null);
    setWheelResult(null);
    setStatusMsg('');
    sound.playSpinTick();

    const segments = [
      { key: 'red', label: 'RED 2x', color: '#dc2626', mult: 2 },
      { key: 'black', label: 'BLACK 2x', color: '#0f172a', mult: 2 },
      { key: 'gold', label: 'GOLD 5x', color: '#eab308', mult: 5 },
      { key: 'red', label: 'RED 2x', color: '#dc2626', mult: 2 },
      { key: 'black', label: 'BLACK 2x', color: '#0f172a', mult: 2 },
      { key: 'lucky', label: 'LIGHTNING 12x', color: '#7c3aed', mult: 12 },
    ] as const;

    let chosenIdx = Math.floor(Math.random() * segments.length);
    if (segments[chosenIdx].key === wheelPick && Math.random() > rtpRatio) {
      const losingIndices = segments
        .map((s, i) => (s.key !== wheelPick ? i : -1))
        .filter((i) => i >= 0);
      if (losingIndices.length > 0) {
        chosenIdx = losingIndices[Math.floor(Math.random() * losingIndices.length)];
      }
    }
    const segAngle = 360 / segments.length;
    const extraSpins = 360 * 4 + (360 - chosenIdx * segAngle - segAngle / 2);
    setWheelAngle((prev) => prev + extraSpins);

    window.setTimeout(() => {
      setIsPlaying(false);
      const res = segments[chosenIdx];
      setWheelResult({ label: res.label, color: res.color });
      const won = res.key === wheelPick;
      const payout = won ? bet * res.mult : 0;
      finishOutcome(
        payout,
        won
          ? `${res.label} HIT! +৳${payout.toLocaleString()}`
          : isBangla
          ? `ফলাফল: ${res.label} — আবার চেষ্টা করুন`
          : `Landed on ${res.label} — Try again!`
      );
    }, 1700);
  };

  // Play Cards (Dragon Tiger / Baccarat / Teen Patti / Andar Bahar / Holdem)
  const dealCards = () => {
    if (bet < 10 || userBalance < bet || isPlaying) return;
    setIsPlaying(true);
    setLastWin(null);
    setCardWinner(null);
    setLeftCard(null);
    setRightCard(null);
    setStatusMsg('');
    sound.playSpinTick();

    window.setTimeout(() => {
      let c1 = drawRandomCard();
      let c2 = drawRandomCard();
      let winner: 'left' | 'tie' | 'right' =
        c1.value > c2.value ? 'left' : c2.value > c1.value ? 'right' : 'tie';
      if (winner === cardPick && Math.random() > rtpRatio) {
        c1 = drawRandomCard();
        c2 = drawRandomCard();
        winner = c1.value > c2.value ? 'left' : c2.value > c1.value ? 'right' : 'tie';
      }
      setLeftCard(c1);
      setRightCard(c2);
      setIsPlaying(false);
      setCardWinner(winner);

      const won = winner === cardPick;
      const payout = won ? (winner === 'tie' ? bet * 8 : bet * 2) : 0;
      finishOutcome(
        payout,
        won
          ? isBangla
            ? `দারুণ! আপনি জিতেছেন ৳${payout.toLocaleString()}`
            : `Winner! +৳${payout.toLocaleString()} BDT`
          : isBangla
          ? 'এই হ্যান্ডে ডিলার জিতেছে'
          : 'House wins this hand'
      );
    }, 700);
  };

  // Play Fish Shoot
  const shootFish = (target: FishTarget) => {
    if (bet < 10) {
      setStatusMsg(isBangla ? 'সর্বনিম্ন বেট ৳১০' : 'Minimum bet is ৳10');
      return;
    }
    if (userBalance < bet) {
      setStatusMsg(isBangla ? 'অপর্যাপ্ত ব্যালেন্স!' : 'Insufficient balance!');
      return;
    }
    sound.playSpinTick();
    // Catch rate scales proportionally with admin-configured effective RTP%
    const catchChance = Math.min(0.65, (0.92 / target.mult) * rtpRatio);
    const caught = Math.random() < catchChance;
    const payout = caught ? bet * target.mult : 0;

    setCatchFlash({
      id: target.uid,
      text: caught ? `+৳${payout.toLocaleString()}` : 'MISS!',
      won: caught,
    });
    window.setTimeout(() => setCatchFlash(null), 900);

    if (caught) {
      // Respawn a fresh fish at random spot
      const nextSp = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
      setFishes((prev) =>
        prev.map((f) =>
          f.uid === target.uid
            ? { ...f, ...nextSp, x: Math.random() < 0.5 ? 12 : 85, y: 18 + Math.random() * 60 }
            : f
        )
      );
    }
    finishOutcome(
      payout,
      caught
        ? `${target.name} (${target.mult}x) Caught! +৳${payout.toLocaleString()}`
        : `${target.name} escaped! Fire again.`
    );
  };

  // Play Lottery Draw
  const drawLottery = () => {
    if (userBalance < bet || isPlaying) return;
    setIsPlaying(true);
    setLastWin(null);
    setStatusMsg('');
    sound.playSpinTick();

    window.setTimeout(() => {
      let balls = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10));
      const evalLottery = (bArr: number[]) => {
        const s = bArr.reduce((a, b) => a + b, 0);
        const has7 = bArr.includes(7);
        if (lotteryPick === 'big' && s >= 28) return { won: true, mult: 2, sum: s };
        if (lotteryPick === 'small' && s < 28) return { won: true, mult: 2, sum: s };
        if (lotteryPick === 'lucky7' && has7) {
          return { won: true, mult: bArr.filter((b) => b === 7).length >= 2 ? 8 : 2.5, sum: s };
        }
        return { won: false, mult: 0, sum: s };
      };
      let res = evalLottery(balls);
      if (res.won && rtpRatio < 1 && Math.random() > rtpRatio) {
        // Re-draw up to 5 times toward a non-winning draw when RTP is reduced
        for (let attempt = 0; attempt < 5; attempt++) {
          const alt = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10));
          const altRes = evalLottery(alt);
          if (!altRes.won) {
            balls = alt;
            res = altRes;
            break;
          }
        }
      }
      setDrawnBalls(balls);
      setIsPlaying(false);

      const payout = res.won ? Math.floor(bet * res.mult) : 0;
      finishOutcome(
        payout,
        res.won
          ? `6D Draw Sum ${res.sum} — Won ৳${payout.toLocaleString()}!`
          : `6D Draw Sum ${res.sum} — Better luck next draw!`
      );
    }, 900);
  };

  // Play Sports/Esports Quick Match
  const playQuickMatch = () => {
    if (userBalance < bet || isPlaying) return;
    setIsPlaying(true);
    setLastWin(null);
    setMatchScore(null);
    sound.playSpinTick();

    window.setTimeout(() => {
      let a = Math.floor(Math.random() * 4);
      let b = Math.floor(Math.random() * 4);
      let winner: 'home' | 'draw' | 'away' = a > b ? 'home' : b > a ? 'away' : 'draw';
      if (winner === matchPick && rtpRatio < 1 && Math.random() > rtpRatio) {
        for (let attempt = 0; attempt < 5; attempt++) {
          const na = Math.floor(Math.random() * 4);
          const nb = Math.floor(Math.random() * 4);
          const nw: 'home' | 'draw' | 'away' = na > nb ? 'home' : nb > na ? 'away' : 'draw';
          if (nw !== matchPick) {
            a = na;
            b = nb;
            winner = nw;
            break;
          }
        }
      }
      setMatchScore({ a, b });
      setIsPlaying(false);

      const won = winner === matchPick;
      const mult = winner === 'draw' ? 3.2 : 2.1;
      const payout = won ? Math.floor(bet * mult) : 0;
      finishOutcome(
        payout,
        won
          ? `Final Score ${a}-${b} · Won ৳${payout.toLocaleString()}!`
          : `Final Score ${a}-${b} · Try next match!`
      );
    }, 950);
  };

  const leftLabel = game.id.includes('dragon-tiger')
    ? isBangla
      ? 'ড্রাগন'
      : 'DRAGON'
    : game.id.includes('andar-bahar')
    ? isBangla
      ? 'অন্দর'
      : 'ANDAR'
    : isBangla
    ? 'প্লেয়ার'
    : 'PLAYER';

  const rightLabel = game.id.includes('dragon-tiger')
    ? isBangla
      ? 'টাইগার'
      : 'TIGER'
    : game.id.includes('andar-bahar')
    ? isBangla
      ? 'বাহার'
      : 'BAHAR'
    : isBangla
    ? 'ব্যাংকার'
    : 'BANKER';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md">
      <div className="relative w-full max-w-4xl bg-[#00222b] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
        {/* Top Bar */}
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
                className="w-8 h-8 rounded-lg object-cover border border-[#ffe600]/60 shrink-0"
              />
            ) : (
              <span className="text-xl">{game.coverEmoji || '🎲'}</span>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white tracking-wide truncate">
                {game.title} · <span className="text-[#ffe600] font-normal">{game.provider}</span>
              </h3>
              <p className="text-[10px] font-mono text-[#23ffc8]">
                RTP {effectiveRtp}% · Max {game.maxMultiplier}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-xs font-mono font-bold text-[#ffe600] px-3 py-1 bg-[#001c25] rounded-lg border border-[#075a51]">
              ৳{userBalance.toLocaleString()}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#013941] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive Arena */}
        <div className="relative flex-1 bg-gradient-to-b from-[#002833] via-[#001c24] to-[#001319] flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto min-h-[340px]">
          {mode === 'wheel' && (
            <div className="flex flex-col items-center gap-4 w-full max-w-lg">
              {/* Pointer */}
              <div className="relative flex items-center justify-center">
                <div className="absolute -top-3 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#ffe600] drop-shadow-md" />
                <div
                  className="w-52 h-52 sm:w-60 sm:h-60 rounded-full border-4 border-[#ffe600] shadow-[0_0_35px_rgba(255,230,0,0.3)] transition-transform duration-[1650ms] ease-out"
                  style={{ transform: `rotate(${wheelAngle}deg)` }}
                >
                  <svg viewBox="0 0 200 200" className="w-full h-full">
                    <path d="M100,100 L100,0 A100,100 0 0,1 186.6,50 Z" fill="#dc2626" />
                    <path d="M100,100 L186.6,50 A100,100 0 0,1 186.6,150 Z" fill="#0f172a" />
                    <path d="M100,100 L186.6,150 A100,100 0 0,1 100,200 Z" fill="#eab308" />
                    <path d="M100,100 L100,200 A100,100 0 0,1 13.4,150 Z" fill="#dc2626" />
                    <path d="M100,100 L13.4,150 A100,100 0 0,1 13.4,50 Z" fill="#0f172a" />
                    <path d="M100,100 L13.4,50 A100,100 0 0,1 100,0 Z" fill="#7c3aed" />
                    <circle cx="100" cy="100" r="24" fill="#002632" stroke="#ffe600" strokeWidth="4" />
                    <text x="100" y="105" textAnchor="middle" fill="#ffe600" fontSize="13" fontWeight="900">
                      SPIN
                    </text>
                  </svg>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 w-full">
                {[
                  { key: 'red', label: 'RED (2x)', cls: 'bg-red-600/80 border-red-400' },
                  { key: 'black', label: 'BLACK (2x)', cls: 'bg-slate-800 border-slate-500' },
                  { key: 'gold', label: 'GOLD (5x)', cls: 'bg-amber-500/80 text-slate-950 border-yellow-300' },
                  { key: 'lucky', label: '⚡ 12x', cls: 'bg-purple-600/80 border-purple-400' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => setWheelPick(opt.key as typeof wheelPick)}
                    className={`py-2 px-2 rounded-xl border text-xs font-black transition-all ${opt.cls} ${
                      wheelPick === opt.key ? 'ring-2 ring-[#ffe600] scale-105' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {wheelResult && (
                <div className="text-xs font-bold px-3 py-1 rounded-lg bg-black/50 text-[#ffe600]">
                  Result: {wheelResult.label}
                </div>
              )}
            </div>
          )}

          {mode === 'cards' && (
            <div className="flex flex-col items-center gap-5 w-full max-w-lg">
              <div className="flex items-center justify-center gap-6 sm:gap-10">
                <SvgCard card={leftCard} label={leftLabel} highlight={cardWinner === 'left'} />
                <div className="flex flex-col items-center">
                  <span className="text-xl sm:text-2xl font-black text-[#ffe600]">VS</span>
                  {cardWinner === 'tie' && (
                    <span className="mt-1 px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">
                      TIE 8x
                    </span>
                  )}
                </div>
                <SvgCard card={rightCard} label={rightLabel} highlight={cardWinner === 'right'} />
              </div>

              <div className="grid grid-cols-3 gap-2.5 w-full max-w-sm">
                <button
                  onClick={() => setCardPick('left')}
                  className={`py-2.5 rounded-xl border text-xs font-black transition-all ${
                    cardPick === 'left'
                      ? 'bg-[#ffe600] text-[#3a1600] border-[#fff7ad] shadow-lg'
                      : 'bg-[#013941] border-[#0b5d66] text-white'
                  }`}
                >
                  {leftLabel} (2x)
                </button>
                <button
                  onClick={() => setCardPick('tie')}
                  className={`py-2.5 rounded-xl border text-xs font-black transition-all ${
                    cardPick === 'tie'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-lg'
                      : 'bg-[#013941] border-[#0b5d66] text-[#23ffc8]'
                  }`}
                >
                  TIE (8x)
                </button>
                <button
                  onClick={() => setCardPick('right')}
                  className={`py-2.5 rounded-xl border text-xs font-black transition-all ${
                    cardPick === 'right'
                      ? 'bg-[#ffe600] text-[#3a1600] border-[#fff7ad] shadow-lg'
                      : 'bg-[#013941] border-[#0b5d66] text-white'
                  }`}
                >
                  {rightLabel} (2x)
                </button>
              </div>
            </div>
          )}

          {mode === 'fishing' && (
            <div className="relative w-full h-72 sm:h-80 rounded-2xl overflow-hidden border-2 border-[#0e7490] bg-gradient-to-b from-[#083344] via-[#0c4a6e] to-[#021926] shadow-inner select-none">
              <div className="absolute top-2.5 left-3 z-20 px-3 py-1 rounded-full bg-black/50 text-[11px] font-bold text-[#23ffc8] flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-[#ffe600]" />
                <span>
                  {isBangla
                    ? `মাছে ক্লিক করে গুলি করুন! (প্রতি শট ৳${bet})`
                    : `Tap any fish to fire cannon! (৳${bet} / shot)`}
                </span>
              </div>

              {fishes.map((fish) => (
                <button
                  key={fish.uid}
                  type="button"
                  onClick={() => shootFish(fish)}
                  style={{
                    left: `${fish.x}%`,
                    top: `${fish.y}%`,
                    transform: `translate(-50%, -50%) scaleX(${fish.dir})`,
                  }}
                  className="absolute z-10 group cursor-crosshair transition-[left] duration-100 ease-linear"
                  title={`${fish.name} (${fish.mult}x)`}
                >
                  <svg
                    width={fish.size}
                    height={fish.size * 0.65}
                    viewBox="0 0 80 52"
                    className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] group-hover:scale-110 transition-transform"
                  >
                    <path
                      d="M18 26 C26 8, 52 8, 66 26 C52 44, 26 44, 18 26 Z"
                      fill={fish.color}
                      stroke={fish.accent}
                      strokeWidth="2.5"
                    />
                    <polygon points="18,26 4,12 8,26 4,40" fill={fish.accent} />
                    <circle cx="53" cy="21" r="3.5" fill="#0f172a" />
                    <circle cx="54" cy="20" r="1.2" fill="#ffffff" />
                  </svg>
                  <span
                    style={{ transform: `scaleX(${fish.dir})` }}
                    className="inline-block -mt-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono font-black text-[#ffe600]"
                  >
                    {fish.mult}x
                  </span>
                  {catchFlash && catchFlash.id === fish.uid && (
                    <span
                      style={{ transform: `scaleX(${fish.dir})` }}
                      className={`inline-block ml-1 px-2 py-0.5 rounded-full text-xs font-black ${
                        catchFlash.won ? 'bg-emerald-500 text-slate-950' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {catchFlash.text}
                    </span>
                  )}
                </button>
              ))}

              {/* Bottom Cannon Turret */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-10 rounded-t-full bg-gradient-to-t from-[#b45309] to-[#ffe600] border-2 border-[#fff7ad] flex items-center justify-center shadow-lg">
                <span className="text-[11px] font-black text-[#2a1200]">৳{bet}</span>
              </div>
            </div>
          )}

          {mode === 'lottery' && (
            <div className="flex flex-col items-center gap-5 w-full max-w-lg">
              <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
                {drawnBalls.map((num, idx) => (
                  <div
                    key={idx}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-b from-[#ffe600] to-[#d97706] border-2 border-[#fff7ad] flex items-center justify-center text-xl font-black text-[#2a1200] shadow-xl ${
                      isPlaying ? 'animate-bounce' : ''
                    }`}
                  >
                    {num}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
                {[
                  { id: 'big', label: isBangla ? 'বড় (২৮+) · 2x' : 'BIG (28+) · 2x' },
                  { id: 'small', label: isBangla ? 'ছোট (<২৮) · 2x' : 'SMALL (<28) · 2x' },
                  { id: 'lucky7', label: isBangla ? 'লাকি ৭ · 2.5x+' : 'LUCKY 7 · 2.5x+' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setLotteryPick(opt.id as typeof lotteryPick)}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-black transition-all ${
                      lotteryPick === opt.id
                        ? 'bg-[#ffe600] text-[#3a1600] border-[#fff7ad] shadow-lg'
                        : 'bg-[#013941] border-[#0b5d66] text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'sports_match' && (
            <div className="flex flex-col items-center gap-5 w-full max-w-lg">
              <div className="w-full p-5 rounded-2xl bg-[#01333b] border border-[#0b5d66] flex items-center justify-between text-center">
                <div className="flex-1">
                  <div className="text-sm font-black text-white">
                    {game.category === 'esports' ? 'Team Radiant' : 'Comilla / BD'}
                  </div>
                  <div className="text-[11px] text-[#23ffc8] font-mono">Odds 2.10x</div>
                </div>
                <div className="px-4 text-2xl font-black font-mono text-[#ffe600]">
                  {matchScore ? `${matchScore.a} : ${matchScore.b}` : 'VS'}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-black text-white">
                    {game.category === 'esports' ? 'Team Dire' : 'Challengers'}
                  </div>
                  <div className="text-[11px] text-[#23ffc8] font-mono">Odds 2.10x</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
                {[
                  { id: 'home', label: isBangla ? 'হোম জয় (2.1x)' : 'HOME (2.1x)' },
                  { id: 'draw', label: isBangla ? 'ড্র (3.2x)' : 'DRAW (3.2x)' },
                  { id: 'away', label: isBangla ? 'অ্যাওয়ে (2.1x)' : 'AWAY (2.1x)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setMatchPick(opt.id as typeof matchPick)}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-black transition-all ${
                      matchPick === opt.id
                        ? 'bg-[#ffe600] text-[#3a1600] border-[#fff7ad]'
                        : 'bg-[#013941] border-[#0b5d66] text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Status Message */}
          {statusMsg && (
            <div
              className={`mt-4 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold border ${
                lastWin && lastWin > 0
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-black/45 border-[#0b5d66] text-slate-200'
              }`}
            >
              {statusMsg}
            </div>
          )}
        </div>

        {/* Bottom Controls */}
        <div className="p-3.5 sm:p-4 bg-[#00352f] border-t border-[#0b5d66] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-xs text-slate-300 font-medium mr-1">
              {isBangla ? 'বেট:' : 'Bet:'}
            </span>
            <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-lg px-2 py-1 w-20">
              <span className="text-[#ffe600] font-bold text-xs mr-1">৳</span>
              <input
                type="text"
                inputMode="numeric"
                disabled={isPlaying}
                value={betStr}
                onChange={(e) => setBetStr(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="20"
                className="w-full bg-transparent font-mono text-xs font-bold text-white focus:outline-none"
              />
            </div>
            {[10, 20, 50, 100, 500].map((amt) => (
              <button
                key={amt}
                onClick={() => {
                  sound.playClick();
                  setBetValue(amt);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                  bet === amt
                    ? 'bg-[#ffe600] text-[#002632]'
                    : 'bg-[#013941] border border-[#075a51] text-[#e0fff7] hover:bg-[#004e56]'
                }`}
              >
                ৳{amt}
              </button>
            ))}
          </div>

          {mode !== 'fishing' && (
            <button
              onClick={() => {
                if (mode === 'wheel') spinWheel();
                else if (mode === 'cards') dealCards();
                else if (mode === 'lottery') drawLottery();
                else playQuickMatch();
              }}
              disabled={isPlaying || bet < 10 || userBalance < bet}
              className="w-full sm:w-auto px-8 py-3 ck-gold-btn text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isPlaying ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 fill-[#b64100]" />
              )}
              <span>
                {isPlaying
                  ? isBangla
                    ? 'খেলা চলছে...'
                    : 'PLAYING...'
                  : mode === 'wheel'
                  ? isBangla
                    ? `হুইল ঘোরান (৳${bet})`
                    : `SPIN WHEEL (৳${bet})`
                  : mode === 'cards'
                  ? isBangla
                    ? `কার্ড ডিল করুন (৳${bet})`
                    : `DEAL CARDS (৳${bet})`
                  : mode === 'lottery'
                  ? isBangla
                    ? `ড্র করুন (৳${bet})`
                    : `DRAW 6D (৳${bet})`
                  : isBangla
                  ? `ম্যাচ খেলুন (৳${bet})`
                  : `PLAY MATCH (৳${bet})`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
