import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CategoryId, GameItem, SiteSettings } from '../types';
import type { PublicCatalogSummary } from '../utils/gameCloudCatalogMapper';
import { dedupeProviderTitles, isUsableGameImageUrl } from '../utils/catalogMerge';
import { DEFAULT_CATEGORY_MENU, PROVIDERS } from '../data/mockData';
import { sound } from '../utils/soundEffects';
import { GamePosterArtwork } from './GamePosterArtwork';

interface CatalogProps {
  games: GameItem[];
  catalogSummary?: PublicCatalogSummary | null;
  settings?: SiteSettings;
  activeCategory: CategoryId;
  favorites: string[];
  onSelectCategory: (cat: CategoryId) => void;
  onToggleFavorite: (gameId: string) => void;
  onLaunchGame: (game: GameItem) => void;
  isBangla: boolean;
  externalProviderCode?: string | null;
  onExternalProviderHandled?: () => void;
}

const SECTION_CONFIG: Array<{ id: CategoryId; titleBn: string; titleEn: string }> = [
  { id: 'hot', titleBn: 'হট গেমস', titleEn: 'Hot Games' },
  { id: 'slots', titleBn: 'স্লট', titleEn: 'Slots' },
  { id: 'live', titleBn: 'লাইভ ক্যাসিনো', titleEn: 'Live Casino' },
  { id: 'cricket', titleBn: 'ক্রিকেট গেম', titleEn: 'Cricket Games' },
  { id: 'fishing', titleBn: 'ফিশিং', titleEn: 'Fishing' },
  { id: 'lottery', titleBn: 'লটারি', titleEn: 'Lottery' },
  { id: 'my_games', titleBn: 'মাই গেমস', titleEn: 'My Games' },
];

const PortraitGameCard: React.FC<{
  game: GameItem;
  isFav: boolean;
  onToggleFavorite: (id: string) => void;
  onLaunch: (g: GameItem) => void;
  isBangla: boolean;
}> = ({ game, isFav, onToggleFavorite, onLaunch, isBangla }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [game.image]);

  const hasUsableImage = isUsableGameImageUrl(game.image) && !imgFailed;

  return (
    <div
      onClick={() => {
        sound.playClick();
        onLaunch(game);
      }}
      aria-label={game.title}
      className="group relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-[#11727b] hover:border-[#ffe600] shadow-lg hover:shadow-[0_0_24px_rgba(255,230,0,0.3)] transition-all duration-300 cursor-pointer select-none bg-[#001d24]"
    >
      {/* Background artwork */}
      {hasUsableImage ? (
        <img
          key={game.image}
          src={game.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
      ) : (
        <GamePosterArtwork game={game} />
      )}

      {/* Subtle bottom vignette for crisp title contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/20" />

      {/* Top-left Corner Provider Stamp NagodJet JL / PG / FC ribbon */}
      <div className="absolute top-0 left-0 z-10">
        <span className="inline-block px-2 py-0.5 rounded-br-lg bg-gradient-to-b from-[#ffe600] to-[#d97706] text-[#2a1200] font-black text-[10px] tracking-tighter shadow-md border-r border-b border-[#fff2a6]/80">
          {game.providerShort}
        </span>
      </div>

      {/* Top-right Favorite Heart Toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          sound.playClick();
          onToggleFavorite(game.id);
        }}
        className="absolute top-1.5 right-1.5 z-20 w-7 h-7 rounded-full bg-black/45 hover:bg-black/75 backdrop-blur-sm flex items-center justify-center transition-transform active:scale-90"
        title={isBangla ? 'প্রিয় তালিকায় রাখুন' : 'Toggle Favorite'}
      >
        <Heart
          className={`w-4 h-4 transition-colors ${
            isFav ? 'fill-rose-500 text-rose-500' : 'text-white/95 fill-white/25'
          }`}
        />
      </button>

      {/* Clean Bottom Stylized Game Title for external poster artwork */}
      {hasUsableImage && (
        <div className="absolute inset-x-0 bottom-0 p-2 z-10 flex flex-col justify-end">
          <h4
            className="text-center text-xs sm:text-[13px] font-black uppercase tracking-tight leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,1)] font-display line-clamp-2"
            style={{ color: '#fff8d6' }}
          >
            {game.title}
          </h4>
        </div>
      )}

      {/* Hover Play Action Overlay (shows RTP, Max Multiplier & Play CTA on hover) */}
      <div className="absolute inset-0 z-10 bg-[#002229]/85 backdrop-blur-[1.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center p-3 gap-2">
        {game.tag && (
          <span
            className={`px-2 py-0.5 rounded text-[9px] font-black tracking-wider shadow ${
              game.tag === 'HOT'
                ? 'bg-red-600 text-white'
                : game.tag === 'JACKPOT'
                ? 'bg-amber-500 text-slate-950'
                : game.tag === 'TOP'
                ? 'bg-purple-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {game.tag}
          </span>
        )}
        <div className="w-11 h-11 rounded-full bg-gradient-to-b from-[#ffe600] to-[#ffb800] flex items-center justify-center text-[#421700] shadow-xl">
          <Play className="w-5 h-5 fill-[#421700] ml-0.5" />
        </div>
        <span className="ck-gold-btn px-4 py-1.5 text-xs">
          {isBangla ? 'এখনই খেলুন' : 'PLAY NOW'}
        </span>
        <span className="text-[10px] font-mono text-[#23ffc8] font-semibold">
          RTP {game.rtp}% · {game.maxMultiplier}
        </span>
      </div>
    </div>
  );
};

const GameRowSection: React.FC<{
  title: string;
  games: GameItem[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onLaunchGame: (g: GameItem) => void;
  onMoreClick: () => void;
  isBangla: boolean;
}> = ({
  title,
  games,
  favorites,
  onToggleFavorite,
  onLaunchGame,
  onMoreClick,
  isBangla,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (games.length === 0) return null;

  const scrollRow = (dir: 'left' | 'right') => {
    sound.playClick();
    if (!scrollRef.current) return;
    const step = 360;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <div className="space-y-3">
      {/* Header matching screenshot: "গরম খেলা" on left, "আরও  <  >" on right */}
      <div className="flex items-center justify-between">
        <h3 className="text-base sm:text-lg font-extrabold text-[#23ffc8] font-display tracking-wide flex items-center gap-2">
          <span>{title}</span>
          <span className="text-xs font-mono text-slate-400 font-normal">({games.length})</span>
        </h3>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sound.playClick();
              onMoreClick();
            }}
            className="ck-teal-btn px-3 py-1 text-xs"
          >
            {isBangla ? 'আরও' : 'More'}
          </button>
          <button
            onClick={() => scrollRow('left')}
            className="w-7 h-7 rounded-lg bg-[#05444d] hover:bg-[#095964] border border-[#0b5d66] text-[#e0fff7] flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scrollRow('right')}
            className="w-7 h-7 rounded-lg bg-[#05444d] hover:bg-[#095964] border border-[#0b5d66] text-[#e0fff7] flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal / Grid Row of Portrait Cards (up to 28 in carousel; full list via More) */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto no-scrollbar scroll-smooth pb-1"
      >
        {games.slice(0, 28).map((g) => (
          <div key={g.id} className="w-[142px] sm:w-[164px] md:w-[176px] shrink-0">
            <PortraitGameCard
              game={g}
              isFav={favorites.includes(g.id)}
              onToggleFavorite={onToggleFavorite}
              onLaunch={onLaunchGame}
              isBangla={isBangla}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export const GameCatalog: React.FC<CatalogProps> = ({
  games,
  catalogSummary,
  settings,
  activeCategory,
  favorites,
  onSelectCategory,
  onToggleFavorite,
  onLaunchGame,
  isBangla,
  externalProviderCode,
  onExternalProviderHandled,
}) => {
  const [selectedProviderCode, setSelectedProviderCode] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [browseAllMode, setBrowseAllMode] = useState(false);
  const [officialArtOnly, setOfficialArtOnly] = useState(false);
  const [slotSubTab, setSlotSubTab] = useState<'all' | 'favorites'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [remoteGames, setRemoteGames] = useState<GameItem[] | null>(null);
  const [remoteTotal, setRemoteTotal] = useState<number>(0);
  const [remoteLoading, setRemoteLoading] = useState<boolean>(false);
  const providerScrollRef = useRef<HTMLDivElement | null>(null);
  const isServerPaginated = Boolean(catalogSummary?.paginated);

  const orderedCategorySections = useMemo(() => {
    const rawMenu =
      Array.isArray(settings?.categoryMenu) && settings.categoryMenu.length > 0
        ? settings.categoryMenu.filter((item) => item.enabled !== false)
        : DEFAULT_CATEGORY_MENU;
    return rawMenu
      .filter((item) => item.id !== 'daily_wheel')
      .map((item) => ({
        id: item.id,
        titleBn: item.labelBn,
        titleEn: item.labelEn,
      }));
  }, [settings?.categoryMenu]);

  useEffect(() => {
    if (externalProviderCode) {
      setSelectedProviderCode(externalProviderCode);
      setBrowseAllMode(false);
      setSearchQuery('');
      setCurrentPage(1);
      onExternalProviderHandled?.();
    }
  }, [externalProviderCode, onExternalProviderHandled]);
  const PAGE_SIZE = 20;

  useEffect(() => {
    if (selectedProviderCode !== 'ALL') {
      setCurrentPage(1);
    }
  }, [selectedProviderCode]);

  useEffect(() => {
    setCurrentPage(1);
    if (activeCategory !== 'slots') {
      setSlotSubTab('all');
    }
    if (activeCategory !== 'hot') {
      setBrowseAllMode(false);
    }
  }, [activeCategory, searchQuery, officialArtOnly]);

  const fullCatalog = useMemo(() => dedupeProviderTitles(games), [games]);

  const providerButtons = useMemo(() => {
    if (catalogSummary?.providers && catalogSummary.providers.length > 0) {
      return [
        {
          code: 'ALL',
          label: isBangla
            ? `সব প্রভাইডার (${catalogSummary.totalGames.toLocaleString()})`
            : `All Providers (${catalogSummary.totalGames.toLocaleString()})`,
        },
        ...catalogSummary.providers.map((info) => ({
          code: info.code,
          label: `${info.name} (${info.count.toLocaleString()})`,
        })),
      ];
    }
    const counts = new Map<string, { label: string; count: number }>();
    for (const g of fullCatalog) {
      const code = (g.providerCode || g.provider || '').toUpperCase();
      if (!code) continue;
      const existing = counts.get(code);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(code, { label: g.provider || code, count: 1 });
      }
    }
    if (counts.size > 0) {
      return [
        {
          code: 'ALL',
          label: isBangla
            ? `সব প্রভাইডার (${fullCatalog.length.toLocaleString()})`
            : `All Providers (${fullCatalog.length.toLocaleString()})`,
        },
        ...Array.from(counts.entries())
          .sort((a, b) => b[1].count - a[1].count)
          .map(([code, info]) => ({
            code,
            label: `${info.label} (${info.count})`,
          })),
      ];
    }
    return PROVIDERS.map((p) => ({
      code: p.code,
      label: p.code === 'ALL' && isBangla ? 'সব প্রভাইডার' : p.name,
    }));
  }, [catalogSummary, fullCatalog, isBangla]);

  // Game source filtered by selected provider
  const activePool = useMemo(() => {
    if (selectedProviderCode === 'ALL') {
      return fullCatalog;
    }
    return fullCatalog.filter(
      (g) => (g.providerCode || g.provider).toUpperCase() === selectedProviderCode
    );
  }, [fullCatalog, selectedProviderCode]);

  const filteredGames = useMemo(() => {
    return activePool.filter((game) => {
      if (officialArtOnly && !isUsableGameImageUrl(game.image)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          game.title.toLowerCase().includes(q) ||
          game.titleBn.toLowerCase().includes(q) ||
          game.provider.toLowerCase().includes(q) ||
          (game.providerCode || '').toLowerCase().includes(q) ||
          (game.gameCode || '').toLowerCase().includes(q)
        );
      }
      if (selectedProviderCode !== 'ALL' || browseAllMode) {
        if (activeCategory === 'favorites') return favorites.includes(game.id);
        return true;
      }
      if (activeCategory === 'hot' || activeCategory === 'daily_wheel') return true;
      if (activeCategory === 'favorites') return favorites.includes(game.id);
      if (activeCategory === 'slots') {
        if (slotSubTab === 'favorites') return favorites.includes(game.id);
        return game.category === 'slots' || game.category === 'crash';
      }
      if (activeCategory === 'cricket') {
        return game.category === 'cricket' || game.category === 'sports' || game.category === 'esports';
      }
      if (activeCategory === 'my_games') return game.category === 'my_games';
      if (activeCategory === 'crash') return game.category === 'crash';
      return game.category === activeCategory;
    });
  }, [activePool, activeCategory, slotSubTab, selectedProviderCode, browseAllMode, officialArtOnly, searchQuery, favorites]);

  const showSectionedView =
    (activeCategory === 'hot' || activeCategory === 'daily_wheel') &&
    selectedProviderCode === 'ALL' &&
    !browseAllMode &&
    !officialArtOnly &&
    !searchQuery.trim();

  // Fetch exact live page from /api/games when server catalog is large (>400 games)
  useEffect(() => {
    if (!isServerPaginated || showSectionedView) {
      setRemoteGames(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setRemoteLoading(true);
      try {
        const effCategory =
          slotSubTab === 'favorites' && activeCategory === 'slots'
            ? 'favorites'
            : (browseAllMode || officialArtOnly) && selectedProviderCode === 'ALL'
            ? 'all'
            : activeCategory;
        const qs = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
          category: effCategory,
          provider: selectedProviderCode,
          search: searchQuery.trim(),
        });
        if (officialArtOnly) {
          qs.set('artOnly', '1');
        }
        if (effCategory === 'favorites' && favorites.length > 0) {
          qs.set('favorites', favorites.join(','));
        }
        const res = await fetch(`/api/games?${qs.toString()}`, { signal: controller.signal });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json.games)) {
          setRemoteGames(json.games);
          setRemoteTotal(Number(json.total || 0));
        }
      } catch {
        // Keep local fallback quietly on abort or transient failure
      } finally {
        if (!cancelled) setRemoteLoading(false);
      }
    }, searchQuery.trim() ? 220 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    isServerPaginated,
    showSectionedView,
    activeCategory,
    slotSubTab,
    browseAllMode,
    officialArtOnly,
    selectedProviderCode,
    searchQuery,
    currentPage,
    favorites,
    PAGE_SIZE,
  ]);

  const usingRemote = isServerPaginated && !showSectionedView && remoteGames !== null;
  const totalCount = usingRemote ? remoteTotal : filteredGames.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const displayedGridGames = usingRemote
    ? remoteGames || []
    : filteredGames.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  void remoteLoading;

  const paginationNumbers = useMemo(() => {
    const pages: Array<number | 'ellipsis'> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('ellipsis');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [totalPages, safePage]);

  const catalogTotalCount = catalogSummary?.totalGames || fullCatalog.length;
  const activeProviderName =
    catalogSummary?.providers?.find((p) => p.code === selectedProviderCode)?.name ||
    providerButtons
      .find((p) => p.code === selectedProviderCode)
      ?.label.replace(/\s*\([\d,]+\)\s*$/, '') ||
    selectedProviderCode;

  const sectionRef = useRef<HTMLElement>(null);
  const goToPage = (page: number) => {
    setCurrentPage(page);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={sectionRef} className="my-5 space-y-6 max-w-5xl mx-auto">
      {/* Search + All API Games Bar */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#23ffc8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={
                isBangla
                  ? `${catalogTotalCount.toLocaleString()}+ API গেম বা প্রভাইডার খুঁজুন...`
                  : `Search ${catalogTotalCount.toLocaleString()}+ API games or providers...`
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#002229] border border-[#0b5d66] text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#23ffc8]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setOfficialArtOnly((prev) => !prev);
                setCurrentPage(1);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                officialArtOnly
                  ? 'bg-[#ffe600] text-[#421700] shadow'
                  : 'bg-[#013941] border border-[#0b5d66] text-[#e0fff7] hover:border-[#23ffc8]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{isBangla ? 'অরিজিনাল লোগো' : 'Official Logos'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedProviderCode('ALL');
                setSearchQuery('');
                onSelectCategory('hot');
                setBrowseAllMode((prev) => !prev);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                browseAllMode
                  ? 'ck-gold-btn'
                  : 'bg-[#013941] border border-[#23ffc8]/50 text-[#23ffc8] hover:border-[#ffe600] hover:text-[#ffe600]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {browseAllMode
                  ? isBangla
                    ? 'ক্যাটাগরি ভিউ'
                    : 'Section View'
                  : isBangla
                  ? `সব API গেম দেখুন (${catalogTotalCount.toLocaleString()}+)`
                  : `Browse All (${catalogTotalCount.toLocaleString()}+)`}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              providerScrollRef.current?.scrollBy({ left: -240, behavior: 'smooth' });
            }}
            aria-label="Scroll providers left"
            className="w-7 h-8 rounded-lg bg-[#05444d] hover:bg-[#095964] border border-[#0b5d66] text-[#23ffc8] flex items-center justify-center shrink-0 transition-colors active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={providerScrollRef}
            className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 scroll-smooth touch-pan-x"
          >
            {providerButtons.map((prov) => (
              <button
                key={prov.code}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setBrowseAllMode(false);
                  setSelectedProviderCode(prov.code);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  selectedProviderCode === prov.code
                    ? 'bg-[#ffe600] text-[#421700] shadow-sm'
                    : 'bg-[#013941] border border-[#0b5d66] text-[#e0fff7] hover:border-[#23ffc8]'
                }`}
              >
                {prov.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              providerScrollRef.current?.scrollBy({ left: 240, behavior: 'smooth' });
            }}
            aria-label="Scroll providers right"
            className="w-7 h-8 rounded-lg bg-[#05444d] hover:bg-[#095964] border border-[#0b5d66] text-[#23ffc8] flex items-center justify-center shrink-0 transition-colors active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showSectionedView ? (
        <div className="space-y-7">
          {orderedCategorySections.map((sec) => {
            if (sec.id === 'hot') {
              const hotGamesList = fullCatalog
                .filter((g) => g.isHot)
                .sort((a, b) => (a.hotOrder ?? 9999) - (b.hotOrder ?? 9999));
              return (
                <GameRowSection
                  key={sec.id}
                  title={isBangla ? sec.titleBn : sec.titleEn}
                  games={hotGamesList}
                  favorites={favorites}
                  onToggleFavorite={onToggleFavorite}
                  onLaunchGame={onLaunchGame}
                  onMoreClick={() => setBrowseAllMode(true)}
                  isBangla={isBangla}
                />
              );
            }
            const catGames = fullCatalog.filter((g) =>
              sec.id === 'slots'
                ? g.category === 'slots' || g.category === 'crash'
                : sec.id === 'cricket'
                ? g.category === 'cricket' || g.category === 'sports' || g.category === 'esports'
                : g.category === sec.id
            );
            return (
              <GameRowSection
                key={sec.id}
                title={isBangla ? sec.titleBn : sec.titleEn}
                games={catGames}
                favorites={favorites}
                onToggleFavorite={onToggleFavorite}
                onLaunchGame={onLaunchGame}
                onMoreClick={() => onSelectCategory(sec.id)}
                isBangla={isBangla}
              />
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-extrabold text-[#23ffc8] font-display flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#ffe600]" />
              <span>
                {selectedProviderCode !== 'ALL'
                  ? activeProviderName
                  : browseAllMode
                  ? isBangla
                    ? 'সকল গেম (GameCloud ক্যাটালগ)'
                    : 'All GameCloud Games'
                  : activeCategory === 'favorites'
                  ? isBangla
                    ? 'প্রিয় স্লট গেম'
                    : 'Favorite Slots'
                  : isBangla
                  ? orderedCategorySections.find((s) => s.id === activeCategory)?.titleBn ||
                    SECTION_CONFIG.find((s) => s.id === activeCategory)?.titleBn ||
                    'গেম তালিকা'
                  : orderedCategorySections.find((s) => s.id === activeCategory)?.titleEn ||
                    SECTION_CONFIG.find((s) => s.id === activeCategory)?.titleEn ||
                    'Games'}
              </span>
              <span className="text-xs font-mono text-slate-400">({totalCount.toLocaleString()})</span>
            </h3>

            <div className="flex items-center gap-2">
              {activeCategory === 'slots' && (
                <div className="inline-flex rounded-xl bg-[#001f26] border border-[#0b5d66] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSlotSubTab('all');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      slotSubTab === 'all' ? 'bg-[#ffe600] text-[#421700]' : 'text-slate-300'
                    }`}
                  >
                    {isBangla ? 'সব স্লট' : 'All Slots'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSlotSubTab('favorites');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      slotSubTab === 'favorites' ? 'bg-rose-500 text-white' : 'text-slate-300'
                    }`}
                  >
                    ❤️ {isBangla ? `প্রিয় (${favorites.length})` : `Favorites (${favorites.length})`}
                  </button>
                </div>
              )}

              <button
                onClick={() => {
                  setSearchQuery('');
                  setBrowseAllMode(false);
                  setOfficialArtOnly(false);
                  setSelectedProviderCode('ALL');
                  onSelectCategory('hot');
                }}
                className="ck-teal-btn px-3 py-1 text-xs"
              >
                {isBangla ? 'হোম-এ ফিরে যান' : 'Back to Lobby'}
              </button>
            </div>
          </div>

          {totalCount === 0 && !remoteLoading ? (
            <div className="p-10 rounded-2xl bg-[#01333b]/70 border border-[#0b5d66] text-center space-y-2">
              <p className="text-sm text-[#e0fff7]">
                {activeCategory === 'favorites' || slotSubTab === 'favorites'
                  ? isBangla
                    ? 'আপনার প্রিয় তালিকা খালি। যেকোনো গেমের ❤️ আইকনে ক্লিক করে এখানে যোগ করুন!'
                    : 'Your favorites list is empty. Tap the ❤️ icon on any game card!'
                  : isBangla
                  ? 'কোন গেম পাওয়া যায়নি'
                  : 'No games found'}
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSlotSubTab('all');
                  setOfficialArtOnly(false);
                  setSelectedProviderCode('ALL');
                  onSelectCategory('hot');
                }}
                className="ck-gold-btn px-4 py-2 text-xs"
              >
                {isBangla ? 'হট গেমসে ফিরে যান' : 'Browse Hot Games'}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {displayedGridGames.map((g) => (
                  <PortraitGameCard
                    key={g.id}
                    game={g}
                    isFav={favorites.includes(g.id)}
                    onToggleFavorite={onToggleFavorite}
                    onLaunch={onLaunchGame}
                    isBangla={isBangla}
                  />
                ))}
              </div>

              {/* Responsive Numbered Page Pagination (20 games/page, < Prev 1 2 3 ... Next >) */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-[#0b5d66]/60">
                  <span className="text-[11px] font-mono text-[#23ffc8]">
                    {isBangla
                      ? `পৃষ্ঠা ${safePage} / ${totalPages} · প্রতি পৃষ্ঠায় ২০টি গেম (মোট ${totalCount.toLocaleString()})`
                      : `Page ${safePage} of ${totalPages} · 20 games/page (${totalCount.toLocaleString()} total)`}
                  </span>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => {
                        sound.playClick();
                        goToPage(Math.max(1, safePage - 1));
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#013941] border border-[#0b5d66] text-white text-xs font-bold flex items-center gap-1 disabled:opacity-40 hover:border-[#23ffc8]"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span className="hidden xs:inline">{isBangla ? 'আগে' : 'Prev'}</span>
                    </button>

                    {paginationNumbers.map((item, idx) =>
                      item === 'ellipsis' ? (
                        <span key={`e-${idx}`} className="px-1.5 text-xs text-slate-400">
                          ...
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            goToPage(item);
                          }}
                          className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-mono font-bold transition-all ${
                            safePage === item
                              ? 'bg-[#ffe600] text-[#421700] shadow'
                              : 'bg-[#013941] border border-[#0b5d66] text-[#e0fff7] hover:border-[#23ffc8]'
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        sound.playClick();
                        goToPage(Math.min(totalPages, safePage + 1));
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#ffe600] text-xs font-bold flex items-center gap-1 disabled:opacity-40 hover:border-[#ffe600]"
                    >
                      <span>{isBangla ? 'পরবর্তী' : 'Next'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};
