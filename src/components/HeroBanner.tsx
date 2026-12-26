import React, { useState, useEffect, useRef } from 'react';
import { Crown, ChevronLeft, ChevronRight } from 'lucide-react';
import { BannerSlide, CategoryId, SiteSettings } from '../types';
import { sound } from '../utils/soundEffects';
import {
  HotGamesIcon,
  Slots777Icon,
  LiveCasinoIcon,
  CricketRealIcon,
  FishingRealIcon,
  LotteryRealIcon,
  MyGamesRealIcon,
  DailyWheelRealIcon,
} from './RealIcons';

interface HeroProps {
  banners: BannerSlide[];
  settings: SiteSettings;
  activeCategory: CategoryId;
  jackpotSlot?: React.ReactNode;
  onSelectCategory: (cat: CategoryId) => void;
  onAction: (actionType: string) => void;
  onOpenAnnouncements?: () => void;
  isBangla: boolean;
}

export const HeroBanner: React.FC<HeroProps> = ({
  banners,
  settings,
  activeCategory,
  jackpotSlot,
  onSelectCategory,
  onAction,
  onOpenAnnouncements,
  isBangla,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const catScrollRef = useRef<HTMLDivElement | null>(null);
  const catPausedRef = useRef(false);
  const catResumeTimerRef = useRef<number | null>(null);

  const safeBanners = banners.length > 0 ? banners : [];

  useEffect(() => {
    if (safeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % safeBanners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [safeBanners.length]);

  useEffect(() => {
    if (currentIndex >= safeBanners.length && safeBanners.length > 0) {
      setCurrentIndex(0);
    }
  }, [currentIndex, safeBanners.length]);

  useEffect(() => {
    const el = catScrollRef.current;
    if (!el) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 36;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!catPausedRef.current && el.scrollWidth > el.clientWidth + 4) {
        el.scrollLeft += speedPxPerSec * dt;
        const halfWidth = el.scrollWidth / 2;
        if (el.scrollLeft >= halfWidth) {
          el.scrollLeft -= halfWidth;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (catResumeTimerRef.current) {
        window.clearTimeout(catResumeTimerRef.current);
      }
    };
  }, []);

  const pauseCategoryAutoSlide = () => {
    catPausedRef.current = true;
    if (catResumeTimerRef.current) {
      window.clearTimeout(catResumeTimerRef.current);
      catResumeTimerRef.current = null;
    }
  };

  const scheduleCategoryResume = (delayMs = 1800) => {
    if (catResumeTimerRef.current) {
      window.clearTimeout(catResumeTimerRef.current);
    }
    catResumeTimerRef.current = window.setTimeout(() => {
      catPausedRef.current = false;
    }, delayMs);
  };

  const activeSlide = safeBanners[currentIndex];
  const prevSlide =
    safeBanners.length > 1
      ? safeBanners[(currentIndex - 1 + safeBanners.length) % safeBanners.length]
      : null;
  const nextSlide =
    safeBanners.length > 1
      ? safeBanners[(currentIndex + 1) % safeBanners.length]
      : null;

  const navStripItems: Array<{
    id: CategoryId;
    labelBn: string;
    labelEn: string;
    icon: React.ReactNode;
  }> = [
    { id: 'hot', labelBn: 'হট গেমস', labelEn: 'Hot Games', icon: <HotGamesIcon className="w-6 h-6" /> },
    { id: 'slots', labelBn: 'স্লট', labelEn: 'Slots', icon: <Slots777Icon className="w-6 h-6" /> },
    { id: 'live', labelBn: 'লাইভ ক্যাসিনো', labelEn: 'Live Casino', icon: <LiveCasinoIcon className="w-6 h-6" /> },
    { id: 'cricket', labelBn: 'ক্রিকেট গেম', labelEn: 'Cricket Games', icon: <CricketRealIcon className="w-6 h-6" /> },
    { id: 'fishing', labelBn: 'ফিশিং', labelEn: 'Fishing', icon: <FishingRealIcon className="w-6 h-6" /> },
    { id: 'lottery', labelBn: 'লটারি', labelEn: 'Lottery', icon: <LotteryRealIcon className="w-6 h-6" /> },
    { id: 'my_games', labelBn: 'মাই গেমস', labelEn: 'My Games', icon: <MyGamesRealIcon className="w-6 h-6" /> },
    { id: 'daily_wheel', labelBn: 'ডেইলি হুইল', labelEn: 'Daily Wheel', icon: <DailyWheelRealIcon className="w-6 h-6" /> },
  ];

  const announcement = isBangla ? settings.announcementBn : settings.announcementEn;

  return (
    <div className="w-full space-y-2.5 sm:space-y-3.5">
      {/* Announcement Pill Bar + Daily Wheel Trigger */}
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (onOpenAnnouncements) {
              sound.playClick();
              onOpenAnnouncements();
            }
          }}
          title={isBangla ? 'সকল ঘোষণা দেখুন' : 'View all announcements'}
          className="flex-1 h-9 rounded-full bg-[#002830]/95 hover:bg-[#003640] border border-[#0e6b73] hover:border-[#23ffc8]/60 px-4 flex items-center gap-2.5 overflow-hidden shadow-inner cursor-pointer transition-colors text-left"
        >
          <span className="text-base shrink-0">📢</span>
          <div className="flex-1 overflow-hidden relative">
            <div className="animate-ck-marquee text-xs font-medium text-[#e0fff7] tracking-wide">
              <span className="pr-16">{announcement}</span>
              <span className="pr-16">{announcement}</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onSelectCategory('daily_wheel');
          }}
          className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#2c1900] via-[#452400] to-[#2c1900] border border-[#ffe600]/60 hover:border-[#ffe600] flex items-center justify-center gap-2 shrink-0 shadow-[0_0_14px_rgba(255,230,0,0.2)] cursor-pointer transition-all"
        >
          <Crown className="w-4 h-4 text-[#ffe600]" />
          <span className="text-[11px] font-black tracking-wide text-[#ffe600]">
            {isBangla ? 'ডেইলি হুইল · ৩ বিজয়ী' : 'DAILY WHEEL · 3 WINNERS'}
          </span>
        </button>
      </div>

      {/* 3-Panel Coverflow Banner Carousel NagodJet (nagodjet.com) screenshot */}
      {activeSlide && (
        <div className="relative max-w-5xl mx-auto">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {/* Left peeking slide */}
            {prevSlide && (
              <div
                onClick={() => {
                  sound.playClick();
                  setCurrentIndex((currentIndex - 1 + safeBanners.length) % safeBanners.length);
                }}
                className="hidden md:block w-[17%] h-[195px] lg:h-[240px] rounded-2xl overflow-hidden border border-[#0b5d66] opacity-75 hover:opacity-100 transition-all cursor-pointer relative shrink-0 shadow-lg"
              >
                <img
                  src={prevSlide.image}
                  alt={prevSlide.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-[28%_18%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5">
                  <span className="inline-block px-1.5 py-0.5 rounded bg-[#ffe600] text-[#421700] text-[9px] font-black shadow">
                    {prevSlide.badge}
                  </span>
                </div>
              </div>
            )}

            {/* Center Active Banner */}
            <div
              onClick={() => {
                sound.playClick();
                onAction(activeSlide.actionType);
              }}
              className="relative w-full md:w-[66%] h-[168px] sm:h-[240px] lg:h-[285px] rounded-2xl overflow-hidden border-2 border-[#16858f] hover:border-[#ffe600]/80 shadow-[0_14px_42px_rgba(0,0,0,0.7)] cursor-pointer group bg-[#001a20] transition-colors"
            >
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-[22%_18%] sm:object-[20%_20%] group-hover:scale-[1.03] transition-transform duration-700"
              />
              {/* Right-side scrim keeps left hostess crystal clear while making promo typography razor sharp */}
              <div className="absolute inset-0 bg-gradient-to-l from-[#021218]/92 via-[#021218]/48 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

              <div className="relative z-10 h-full p-3.5 sm:p-6 flex items-center justify-between gap-2 sm:gap-4">
                {/* Left Badge only at top (keeps hostess face completely unobstructed!) */}
                <div className="flex flex-col justify-between h-full py-0.5 shrink-0">
                  <span className="inline-block w-fit px-2 py-0.5 rounded-md bg-[#ffe600] text-[#421700] font-black text-[9px] sm:text-[10px] tracking-wider shadow-md">
                    {activeSlide.badge}
                  </span>

                  <span className="hidden sm:inline-block w-fit text-sm font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#fff5b8] to-[#f59e0b] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] font-display">
                    {settings.brandLeft} | {settings.brandRight}
                  </span>
                </div>

                {/* Right Offer Typography */}
                <div className="flex flex-col items-end justify-center text-right max-w-[60%] sm:max-w-[52%] space-y-1.5 sm:space-y-2">
                  <div className="inline-flex items-baseline gap-1.5 bg-black/60 backdrop-blur-sm border border-[#ffe600]/65 px-2.5 py-1 rounded-xl shadow-lg">
                    <span className="text-[9px] sm:text-[10px] font-bold text-[#23ffc8] uppercase">
                      {activeSlide.actionType === 'lucky_spin' ? 'WIN' : 'BONUS'}
                    </span>
                    <span className="text-lg sm:text-3xl font-black font-mono text-[#ffe600] leading-none">
                      {activeSlide.highlightStat}
                    </span>
                  </div>
                  <h2 className="text-xs sm:text-base lg:text-lg font-black text-[#fff7d6] leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] line-clamp-2 font-display">
                    {isBangla ? activeSlide.titleBn : activeSlide.title}
                  </h2>
                  <p className="hidden sm:line-clamp-2 text-[11px] text-[#e0fff7]/90 leading-relaxed drop-shadow max-w-xs">
                    {isBangla ? activeSlide.subtitleBn : activeSlide.subtitle}
                  </p>
                  <span className="ck-gold-btn px-3 sm:px-5 py-1.5 sm:py-2 text-[10px] sm:text-xs font-black shadow-[0_6px_18px_rgba(255,200,0,0.35)]">
                    {isBangla ? activeSlide.actionTextBn : activeSlide.actionText}
                  </span>
                </div>
              </div>

              {/* Left / Right Arrows (Desktop/Tablet only so mobile face/text stays clean) */}
              {safeBanners.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.playClick();
                      setCurrentIndex((currentIndex - 1 + safeBanners.length) % safeBanners.length);
                    }}
                    className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/85 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.playClick();
                      setCurrentIndex((currentIndex + 1) % safeBanners.length);
                    }}
                    className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/85 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Right peeking slide */}
            {nextSlide && (
              <div
                onClick={() => {
                  sound.playClick();
                  setCurrentIndex((currentIndex + 1) % safeBanners.length);
                }}
                className="hidden md:block w-[17%] h-[195px] lg:h-[240px] rounded-2xl overflow-hidden border border-[#0b5d66] opacity-75 hover:opacity-100 transition-all cursor-pointer relative shrink-0 shadow-lg"
              >
                <img
                  src={nextSlide.image}
                  alt={nextSlide.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-[28%_18%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5">
                  <span className="inline-block px-1.5 py-0.5 rounded bg-[#23ffc8] text-[#002632] text-[9px] font-black shadow">
                    {nextSlide.badge}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Horizontal Bar Pagination Dots matching screenshot */}
          <div className="flex items-center justify-center gap-2 mt-3">
            {safeBanners.map((b, idx) => (
              <button
                key={b.id}
                onClick={() => {
                  sound.playClick();
                  setCurrentIndex(idx);
                }}
                className={`h-1 rounded-full transition-all ${
                  idx === currentIndex
                    ? 'w-7 bg-[#23ffc8]'
                    : 'w-4 bg-[#4a7c82] hover:bg-[#75b2b8]'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Compact Jackpot Showcase nestled cleanly between Hero Banner & Category Strip */}
      {jackpotSlot && <div className="max-w-5xl mx-auto">{jackpotSlot}</div>}

      {/* Auto-Sliding Category Nav Strip with Live Animated 3D RealIcons */}
      <div className="max-w-5xl mx-auto">
        <div
          ref={catScrollRef}
          onMouseEnter={pauseCategoryAutoSlide}
          onMouseLeave={() => scheduleCategoryResume(600)}
          onTouchStart={pauseCategoryAutoSlide}
          onTouchEnd={() => scheduleCategoryResume(2200)}
          onPointerDown={pauseCategoryAutoSlide}
          onPointerUp={() => scheduleCategoryResume(2200)}
          className="relative flex items-center justify-start lg:justify-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-1.5 scroll-auto touch-pan-x [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] lg:[mask-image:none]"
        >
          {/* First Track (visible on both mobile & desktop) */}
          {navStripItems.map((item) => {
            const isActive = activeCategory === item.id;
            return (
              <button
                key={`cat-a-${item.id}`}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectCategory(item.id);
                }}
                className={`ck-tile-btn min-w-[78px] sm:min-w-[94px] h-[60px] sm:h-[64px] px-2 sm:px-2.5 py-1.5 flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer ${
                  isActive ? 'active' : ''
                }`}
              >
                <div className="ck-tile-icon">{item.icon}</div>
                <span className="text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap drop-shadow-sm">
                  {isBangla ? item.labelBn : item.labelEn}
                </span>
              </button>
            );
          })}
          {/* Seamless Duplicate Track (only on mobile/tablet so auto-slide loops cleanly with zero gap) */}
          {navStripItems.map((item) => {
            const isActive = activeCategory === item.id;
            return (
              <button
                key={`cat-b-${item.id}`}
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={() => {
                  sound.playClick();
                  onSelectCategory(item.id);
                }}
                className={`lg:hidden ck-tile-btn min-w-[78px] sm:min-w-[94px] h-[60px] sm:h-[64px] px-2 sm:px-2.5 py-1.5 flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer ${
                  isActive ? 'active' : ''
                }`}
              >
                <div className="ck-tile-icon">{item.icon}</div>
                <span className="text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap drop-shadow-sm">
                  {isBangla ? item.labelBn : item.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
