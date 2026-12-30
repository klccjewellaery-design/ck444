import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Heart, Play, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { GameItem } from '../types';
import { sound } from '../utils/soundEffects';

interface JackpotShowcaseProps {
  jackpotPool: number;
  games: GameItem[];
  favorites: string[];
  onToggleFavorite: (gameId: string) => void;
  onLaunchGame: (game: GameItem) => void;
  onViewAll: () => void;
  isBangla: boolean;
}

const JACKPOT_MULTIPLIERS = ['15000X', '10000X', '5000X', 'GRAND', '25000X', 'MEGA', '8888X', 'HOT'];

export const JackpotShowcase: React.FC<JackpotShowcaseProps> = ({
  jackpotPool,
  games,
  favorites,
  onToggleFavorite,
  onLaunchGame,
  onViewAll,
  isBangla,
}) => {
  const baseValue = Math.max(1000000, Math.floor(jackpotPool || 316011336));
  const [livePool, setLivePool] = useState(baseValue);
  const [tickKey, setTickKey] = useState(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLivePool(Math.max(1000000, Math.floor(jackpotPool || 316011336)));
  }, [jackpotPool]);

  // Smooth live progressive ticker increment
  useEffect(() => {
    const timer = setInterval(() => {
      const inc = Math.floor(17 + Math.random() * 149);
      setLivePool((prev) => prev + inc);
      setTickKey((k) => k + 1);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const jackpotGames = useMemo(() => {
    const withImg = games.filter((g) => g.active && Boolean(g.image));
    const priority = withImg.filter(
      (g) =>
        g.isHot ||
        g.tag === 'HOT' ||
        /jackpot|bonanza|gems|ace|bounty|olympus|fortune|gold|dragon|mega|aviator|coins|queen/i.test(
          g.title
        )
    );
    const pool = priority.length >= 6 ? priority : withImg.length > 0 ? withImg : games;
    return pool.slice(0, 12);
  }, [games]);

  const formattedChars = useMemo(() => livePool.toLocaleString('en-US').split(''), [livePool]);

  const manualNudge = (dir: -1 | 1) => {
    sound.playClick();
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 200, behavior: 'smooth' });
  };

  if (jackpotGames.length === 0) return null;

  const marqueeList = [...jackpotGames, ...jackpotGames];

  return (
    <section
      aria-label={isBangla ? 'মেগা জ্যাকপট' : 'Mega Jackpot'}
      className="relative rounded-2xl p-[1.5px] bg-gradient-to-r from-[#ffe600]/80 via-[#23ffc8]/55 to-[#ff7b00]/80 shadow-[0_10px_28px_rgba(0,0,0,0.48),0_0_22px_rgba(255,214,0,0.14)] overflow-hidden"
    >
      <div className="relative rounded-[14.5px] bg-[radial-gradient(ellipse_at_15%_50%,#074c54_0%,#01252d_52%,#001920_100%)] overflow-hidden">
        {/* Ambient glow orbs */}
        <div className="pointer-events-none absolute -left-8 -top-8 w-40 h-40 rounded-full bg-[#ff3d00]/18 blur-3xl" />
        <div className="pointer-events-none absolute left-1/4 -bottom-10 w-48 h-28 rounded-full bg-[#ffe600]/14 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-2 sm:gap-3 p-2 sm:p-3">
          {/* LEFT COMPACT STAGE: Blended 3D Plane + Title + Flip Odometer */}
          <div className="lg:col-span-5 relative flex flex-col justify-center gap-1.5 px-1 sm:px-2 py-0.5">
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Soft radial-masked aviator plane — ZERO rectangular edge! */}
              <div className="relative w-[76px] h-[54px] sm:w-[96px] sm:h-[68px] shrink-0 select-none pointer-events-none">
                <img
                  src="/src/assets/images/jackpot_aviator_hero_1798191814141.jpg"
                  alt="Mega Jackpot"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-ck-plane-soar mix-blend-lighten [mask-image:radial-gradient(ellipse_at_center,black_52%,transparent_98%)]"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[24px] sm:text-[32px] font-black leading-none tracking-tight ck-jackpot-title-glow font-display">
                    {isBangla ? 'জ্যাকপট' : 'JACKPOT'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onViewAll();
                    }}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#04414a]/90 border border-[#23ffc8]/40 text-[9.5px] font-extrabold text-[#23ffc8] hover:text-[#ffe600] hover:border-[#ffe600] shrink-0 transition-colors"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>{isBangla ? 'সব' : 'All'}</span>
                  </button>
                </div>

                <div className="mt-1 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-200 bg-rose-600/25 border border-rose-400/40 px-1.5 py-[1px] rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                    LIVE
                  </span>
                  <span className="text-[9.5px] text-[#b8f7eb]/85 font-semibold truncate">
                    {isBangla ? 'প্রতি বেটে ৩% যুক্ত হচ্ছে' : '3% of every bet added live'}
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Split-Flap Mechanical Odometer Row */}
            <div className="flex items-center gap-[2px] sm:gap-[3px] overflow-x-auto no-scrollbar py-0.5">
              <span className="inline-flex items-center justify-center w-[21px] h-[27px] sm:w-[27px] sm:h-[34px] rounded-[5px] sm:rounded-md bg-gradient-to-b from-[#ffe600] via-[#ffbe00] to-[#d97706] border border-[#fff6b8] text-[#3b1500] font-black text-[13px] sm:text-[17px] shadow-[0_2px_0_#7c2d00] shrink-0">
                ৳
              </span>

              {formattedChars.map((ch, idx) => {
                if (ch === ',') {
                  return (
                    <span
                      key={`sep-${idx}`}
                      className="text-[#ffe600] font-black text-sm sm:text-lg leading-none px-[1px] self-end pb-0.5"
                    >
                      ,
                    </span>
                  );
                }
                const isLastThree = idx >= formattedChars.length - 3;
                return (
                  <span
                    key={isLastThree ? `d-${idx}-${tickKey}-${ch}` : `d-${idx}-${ch}`}
                    className={`relative inline-flex items-center justify-center w-[19px] h-[27px] sm:w-[25px] sm:h-[34px] rounded-[5px] sm:rounded-md bg-gradient-to-b from-[#ffffff] via-[#eef6f8] to-[#cbdbe0] border border-white/90 text-[#042c33] font-mono font-black text-[14px] sm:text-[19px] leading-none shadow-[inset_0_1px_0_#fff,0_2px_0_#0b454e,0_4px_8px_rgba(0,0,0,0.4)] overflow-hidden shrink-0 ${
                      isLastThree ? 'animate-ck-flip-digit' : ''
                    }`}
                  >
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#042c33]/15" />
                    <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/70 to-transparent" />
                    <span className="relative z-10">{ch}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* RIGHT COMPACT STAGE: Manual Swipe/Buttons on Mobile, Infinite Marquee on Desktop */}
          <div className="lg:col-span-7 relative min-w-0">
            <div className="flex items-center justify-between gap-2 px-0.5 mb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Flame className="w-3.5 h-3.5 text-[#ff9100] shrink-0 animate-pulse" />
                <span className="text-[11px] font-black text-white truncate">
                  {isBangla ? 'হট জ্যাকপট গেমস' : 'Hot Jackpot Games'}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => manualNudge(-1)}
                  aria-label="Scroll left"
                  className="w-6 h-6 rounded-md bg-[#04414a] hover:bg-[#096471] border border-[#1aa0ab]/60 text-[#23ffc8] flex items-center justify-center transition active:scale-95"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => manualNudge(1)}
                  aria-label="Scroll right"
                  className="w-6 h-6 rounded-md bg-[#04414a] hover:bg-[#096471] border border-[#1aa0ab]/60 text-[#23ffc8] flex items-center justify-center transition active:scale-95"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={scrollerRef}
              className="relative w-full overflow-x-auto no-scrollbar rounded-xl py-0.5 touch-pan-x"
            >
              <div className="animate-ck-jackpot-marquee gap-2 sm:gap-2.5 pr-2">
                {marqueeList.map((game, idx) => {
                  const isFav = favorites.includes(game.id);
                  const isDupCopy = idx >= jackpotGames.length;
                  const badgeText =
                    game.maxMultiplier && game.maxMultiplier !== '5,000x'
                      ? game.maxMultiplier.toUpperCase()
                      : JACKPOT_MULTIPLIERS[idx % JACKPOT_MULTIPLIERS.length];

                  return (
                    <div
                      key={`${game.id}-${idx}`}
                      className={`${isDupCopy ? 'hidden md:block ' : ''}group relative w-[92px] sm:w-[116px] shrink-0 rounded-xl p-[1.5px] bg-gradient-to-b from-[#ffe600]/45 via-[#0e7480]/55 to-[#032a33] hover:from-[#ffe600] hover:via-[#23ffc8] hover:to-[#ff8c00] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_18px_rgba(0,0,0,0.55),0_0_12px_rgba(255,230,0,0.3)] cursor-pointer`}
                      onClick={() => {
                        sound.playClick();
                        onLaunchGame(game);
                      }}
                    >
                      <div className="relative h-[108px] sm:h-[132px] rounded-[10.5px] overflow-hidden bg-[#001d24]">
                        {game.image ? (
                          <img
                            src={game.image}
                            alt={game.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                        ) : (
                          <div
                            className={`w-full h-full bg-gradient-to-br ${game.coverGradient} flex items-center justify-center text-3xl`}
                          >
                            {game.coverEmoji}
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-[#00161c]/95 via-transparent to-transparent" />

                        <span className="absolute top-1.5 left-1.5 px-1 py-[1px] rounded bg-gradient-to-r from-[#ff3d00] via-[#ff9100] to-[#ffe600] text-[#2c0d00] font-black text-[8px] sm:text-[9px] tracking-tight shadow">
                          {badgeText}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playClick();
                            onToggleFavorite(game.id);
                          }}
                          aria-label={isFav ? 'Remove favorite' : 'Add favorite'}
                          className={`absolute top-1.5 right-1.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full backdrop-blur-md flex items-center justify-center border transition-transform active:scale-90 ${
                            isFav
                              ? 'bg-rose-500/90 border-rose-200 text-white'
                              : 'bg-black/45 border-white/35 text-white hover:bg-rose-500/75'
                          }`}
                        >
                          <Heart className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isFav ? 'fill-white' : ''}`} />
                        </button>

                        <div className="absolute inset-0 flex items-center justify-center bg-[#001e24]/45 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <span className="w-8 h-8 rounded-full bg-gradient-to-b from-[#ffe600] to-[#ff9500] text-[#3b1500] flex items-center justify-center shadow">
                            <Play className="w-3.5 h-3.5 fill-[#3b1500] ml-0.5" />
                          </span>
                        </div>

                        <div className="absolute inset-x-0 bottom-0 px-1.5 pb-1">
                          <div className="text-[9.5px] sm:text-[10.5px] font-extrabold text-white truncate drop-shadow">
                            {isBangla ? game.titleBn : game.title}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
