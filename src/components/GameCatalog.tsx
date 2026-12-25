import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CategoryId, GameItem, NexusPublicProvider } from '../types';
import { PROVIDERS } from '../data/mockData';
import { sound } from '../utils/soundEffects';

interface CatalogProps {
  games: GameItem[];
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

const IllustratedPosterArtwork: React.FC<{ game: GameItem }> = ({ game }) => {
  const id = game.id;
  const accent = game.coverAccent || '#ffe600';

  // Crash / Mines / Plinko / Go Rush
  if (id.includes('mines')) {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#0f4c5c" />
            <stop offset="60%" stopColor="#071f2b" />
            <stop offset="100%" stopColor="#020912" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        {/* 4x4 Mines Tile Grid */}
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            const x = 46 + c * 54;
            const y = 66 + r * 54;
            const isStar = (r === 0 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 0) || (r === 2 && c === 3);
            const isBomb = (r === 1 && c === 1) || (r === 3 && c === 2);
            return (
              <g key={`${r}-${c}`} transform={`translate(${x} ${y})`}>
                <rect
                  width="46"
                  height="46"
                  rx="9"
                  fill={isBomb ? '#7f1d1d' : isStar ? '#b45309' : '#0c3b47'}
                  stroke={isBomb ? '#f87171' : isStar ? '#fde047' : '#166b7a'}
                  strokeWidth="2"
                />
                {isStar && (
                  <polygon points="23,7 27,17 38,18 30,25 32,36 23,30 14,36 16,25 8,18 19,17" fill="#fef08a" />
                )}
                {isBomb && (
                  <>
                    <circle cx="23" cy="25" r="10" fill="#111827" stroke="#f87171" strokeWidth="2" />
                    <path d="M23 15 L29 9" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
                  </>
                )}
              </g>
            );
          })
        )}
      </svg>
    );
  }

  if (id.includes('plinko') || id.includes('go-rush')) {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="72%">
            <stop offset="0%" stopColor={id.includes('plinko') ? '#047857' : '#6d28d9'} />
            <stop offset="60%" stopColor="#082f3a" />
            <stop offset="100%" stopColor="#020b12" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        {id.includes('plinko') ? (
          <>
            {[0, 1, 2, 3, 4, 5].map((row) =>
              Array.from({ length: row + 2 }).map((_, col) => {
                const cx = 150 - (row + 1) * 18 + col * 36;
                const cy = 78 + row * 32;
                return <circle key={`${row}-${col}`} cx={cx} cy={cy} r="5" fill="#e2e8f0" opacity="0.85" />;
              })
            )}
            <circle cx="150" cy="142" r="14" fill="#fde047" stroke="#fff" strokeWidth="2.5" />
            <circle cx="170" cy="206" r="12" fill="#34d399" stroke="#fff" strokeWidth="2" />
            <rect x="44" y="268" width="44" height="22" rx="5" fill="#dc2626" />
            <rect x="98" y="268" width="44" height="22" rx="5" fill="#f59e0b" />
            <rect x="152" y="268" width="44" height="22" rx="5" fill="#10b981" />
            <rect x="206" y="268" width="44" height="22" rx="5" fill="#dc2626" />
          </>
        ) : (
          <>
            <path d="M50 250 Q150 210 235 82" fill="none" stroke="#fb923c" strokeWidth="6" strokeLinecap="round" />
            <polygon points="242,68 212,92 232,110" fill="#fde047" />
            <circle cx="150" cy="165" r="52" fill="#f97316" opacity="0.18" />
            <text x="150" y="176" textAnchor="middle" fill="#fde047" fontSize="34" fontWeight="900">100x</text>
          </>
        )}
      </svg>
    );
  }

  // Slots without raster images
  if (game.category === 'slots') {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="72%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
            <stop offset="50%" stopColor="#3b0764" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#090d16" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill="#0f172a" />
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        <circle cx="150" cy="155" r="98" fill={accent} opacity="0.15" />
        <circle cx="150" cy="155" r="76" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="10 6" opacity="0.65" />
        {id.includes('777') ? (
          <g transform="translate(150 165)">
            <text x="-48" y="12" textAnchor="middle" fill="#fef08a" fontSize="62" fontWeight="900" stroke="#991b1b" strokeWidth="3">7</text>
            <text x="48" y="12" textAnchor="middle" fill="#fef08a" fontSize="62" fontWeight="900" stroke="#991b1b" strokeWidth="3">7</text>
            <text x="0" y="18" textAnchor="middle" fill="#fde047" fontSize="78" fontWeight="900" stroke="#7f1d1d" strokeWidth="3.5">7</text>
          </g>
        ) : id.includes('fortune-gems') || id.includes('aztec') || id.includes('empire') || id.includes('pharaoh') ? (
          <g transform="translate(150 155)">
            <polygon points="0,-68 58,-18 36,56 -36,56 -58,-18" fill={accent} stroke="#fffbeb" strokeWidth="3" />
            <polygon points="0,-48 38,-12 24,38 -24,38 -38,-12" fill="#ffffff" opacity="0.28" />
            <circle cx="-62" cy="48" r="14" fill="#fde047" stroke="#fff" strokeWidth="2" />
            <circle cx="64" cy="-38" r="11" fill="#fde047" stroke="#fff" strokeWidth="2" />
          </g>
        ) : (
          <g transform="translate(150 152)">
            <path d="M-56 36 L-44 -34 L-14 4 L0 -46 L14 4 L44 -34 L56 36 Z" fill={accent} stroke="#fffbeb" strokeWidth="3" />
            <rect x="-54" y="40" width="108" height="16" rx="6" fill="#fde047" stroke="#78350f" strokeWidth="2" />
            <circle cx="0" cy="-52" r="9" fill="#f43f5e" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
    );
  }

  // Live Casino
  if (game.category === 'live') {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="70%">
            <stop offset="0%" stopColor={id.includes('monopoly') || id.includes('blackjack') ? '#065f46' : '#9d174d'} />
            <stop offset="55%" stopColor="#3b0724" />
            <stop offset="100%" stopColor="#12030b" />
          </radialGradient>
          <linearGradient id={`gold-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        <circle cx="150" cy="150" r="110" fill={accent} opacity="0.16" />
        <circle cx="150" cy="150" r="78" fill="none" stroke={`url(#gold-${id})`} strokeWidth="2.5" opacity="0.6" />
        <g transform="translate(82 95) rotate(-14)">
          <rect width="74" height="106" rx="10" fill="#fffdf7" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="12" y="28" fill="#be123c" fontSize="22" fontWeight="900">{id.includes('blackjack') ? 'A' : 'Q'}</text>
          <path d="M37 44 C37 37, 25 37, 25 46 C25 56, 37 64, 37 68 C37 64, 49 56, 49 46 C49 37, 37 37, 37 44Z" fill="#e11d48" />
        </g>
        <g transform="translate(142 82) rotate(12)">
          <rect width="74" height="106" rx="10" fill="#fffdf7" stroke="#f59e0b" strokeWidth="2.5" />
          <text x="12" y="28" fill="#111827" fontSize="22" fontWeight="900">{id.includes('blackjack') ? 'K' : '9'}</text>
          <polygon points="37,42 50,58 37,74 24,58" fill="#0f172a" />
        </g>
        <g transform="translate(150 228)">
          <circle cx="-42" cy="8" r="24" fill="#be123c" stroke="#fde047" strokeWidth="3" strokeDasharray="8 5" />
          <circle cx="44" cy="10" r="24" fill="#047857" stroke="#fde047" strokeWidth="3" strokeDasharray="8 5" />
          <circle cx="0" cy="0" r="28" fill={`url(#gold-${id})`} stroke="#fffbeb" strokeWidth="3" strokeDasharray="9 5" />
          <text x="0" y="6" textAnchor="middle" fill="#451a03" fontSize="14" fontWeight="900">LIVE</text>
        </g>
      </svg>
    );
  }

  // Poker / Ludo / Dice / My Games 7Up7Down
  if (game.category === 'poker' || game.category === 'my_games' || id.includes('7up')) {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor={id.includes('7up') ? '#b45309' : id.includes('ludo') ? '#1d4ed8' : '#065f46'} />
            <stop offset="60%" stopColor="#022c22" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        <ellipse cx="150" cy="165" rx="120" ry="88" fill="#047857" opacity="0.35" stroke="#fbbf24" strokeWidth="3" />
        {id.includes('ludo') || id.includes('7up') ? (
          <g transform="translate(150 155)">
            <rect x="-56" y="-50" width="52" height="52" rx="12" fill="#fffbeb" stroke="#f59e0b" strokeWidth="3" transform="rotate(-12)" />
            <circle cx="-38" cy="-32" r="5" fill="#dc2626" />
            <circle cx="-20" cy="-16" r="5" fill="#dc2626" />
            <rect x="6" y="-36" width="54" height="54" rx="12" fill="#fef08a" stroke="#b45309" strokeWidth="3" transform="rotate(14)" />
            <text x="32" y="-2" textAnchor="middle" fill="#451a03" fontSize="22" fontWeight="900">7</text>
          </g>
        ) : (
          <>
            <g transform="translate(65 102) rotate(-18)">
              <rect width="62" height="90" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
              <text x="10" y="25" fill="#0f172a" fontSize="19" fontWeight="900">K♠</text>
            </g>
            <g transform="translate(115 84) rotate(-2)">
              <rect width="64" height="94" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2.5" />
              <text x="10" y="26" fill="#0f172a" fontSize="20" fontWeight="900">A♠</text>
              <path d="M32 42 C24 54 16 58 22 66 C26 70 30 67 32 64 C34 67 38 70 42 66 C48 58 40 54 32 42 Z" fill="#0f172a" />
            </g>
            <g transform="translate(166 96) rotate(16)">
              <rect width="62" height="90" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
              <text x="10" y="25" fill="#dc2626" fontSize="19" fontWeight="900">A♥</text>
            </g>
          </>
        )}
        <g transform="translate(150 238)">
          <ellipse cx="0" cy="12" rx="46" ry="12" fill="#b45309" />
          <ellipse cx="0" cy="5" rx="46" ry="12" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.5" />
          <ellipse cx="0" cy="-2" rx="46" ry="12" fill="#fde047" stroke="#b45309" strokeWidth="2" />
          <text x="0" y="2" textAnchor="middle" fill="#451a03" fontSize="11" fontWeight="900">{id.includes('7up') ? '7 UP/DOWN' : 'DEAL'}</text>
        </g>
      </svg>
    );
  }

  // Fishing
  if (game.category === 'fishing') {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`bg-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0e7490" />
            <stop offset="55%" stopColor="#0f3d4c" />
            <stop offset="100%" stopColor="#041923" />
          </linearGradient>
          <linearGradient id={`dgold-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor={accent} />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        <circle cx="150" cy="145" r="95" fill="#22d3ee" opacity="0.16" />
        <circle cx="62" cy="95" r="8" fill="#a5f3fc" opacity="0.4" />
        <circle cx="242" cy="118" r="11" fill="#a5f3fc" opacity="0.35" />
        <path
          d="M72 182 C84 122, 145 86, 206 112 C232 124, 240 156, 212 172 C192 184, 160 162, 134 182 C110 202, 136 226, 178 214 C150 240, 90 236, 72 182 Z"
          fill={`url(#dgold-${id})`}
          stroke="#fffbeb"
          strokeWidth="2.5"
        />
        <circle cx="195" cy="132" r="6" fill="#7f1d1d" />
        <circle cx="150" cy="245" r="26" fill={`url(#dgold-${id})`} stroke="#fef9c3" strokeWidth="3" />
        <text x="150" y="251" textAnchor="middle" fill="#451a03" fontSize="14" fontWeight="900">{game.maxMultiplier}</text>
      </svg>
    );
  }

  // Cricket / Sports
  if (game.category === 'sports' || game.category === 'cricket') {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="72%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="55%" stopColor="#064e3b" />
            <stop offset="100%" stopColor="#021814" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        <ellipse cx="150" cy="160" rx="112" ry="74" fill="none" stroke="#4ade80" strokeWidth="2.5" opacity="0.45" />
        <circle cx="150" cy="152" r="46" fill="#fde047" stroke="#fffbeb" strokeWidth="3" />
        <text x="150" y="160" textAnchor="middle" fill="#064e3b" fontSize="22" fontWeight="900">LIVE</text>
      </svg>
    );
  }

  // Lottery
  if (game.category === 'lottery') {
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="72%">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="55%" stopColor="#4c0519" />
            <stop offset="100%" stopColor="#140208" />
          </radialGradient>
        </defs>
        <rect width="300" height="400" fill={`url(#bg-${id})`} />
        {[
          { x: 95, y: 120, n: '7', c: '#ef4444' },
          { x: 150, y: 105, n: '8', c: '#eab308' },
          { x: 205, y: 122, n: '9', c: '#10b981' },
          { x: 120, y: 185, n: '4', c: '#3b82f6' },
          { x: 182, y: 185, n: '6', c: '#a855f7' },
        ].map((b) => (
          <g key={b.n} transform={`translate(${b.x} ${b.y})`}>
            <circle r="27" fill={b.c} stroke="#fffbeb" strokeWidth="3" />
            <text y="8" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900">{b.n}</text>
          </g>
        ))}
      </svg>
    );
  }

  // E-Sports / Default Cyber Crest
  return (
    <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`bg-${id}`} cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor="#6d28d9" />
          <stop offset="55%" stopColor="#2e1065" />
          <stop offset="100%" stopColor="#090314" />
        </radialGradient>
        <linearGradient id={`neon-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#23ffc8" />
          <stop offset="50%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#f43f5e" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#bg-${id})`} />
      <polygon points="150,64 232,110 232,202 150,248 68,202 68,110" fill="#1e1b4b" stroke={`url(#neon-${id})`} strokeWidth="4" />
      <polygon points="150,84 214,120 214,192 150,228 86,192 86,120" fill="none" stroke="#fde047" strokeWidth="1.8" opacity="0.7" />
      <path d="M108 194 L192 110 M192 194 L108 110" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
      <circle cx="150" cy="152" r="24" fill="#f59e0b" stroke="#fef08a" strokeWidth="3" />
      <text x="150" y="158" textAnchor="middle" fill="#1e1b4b" fontSize="15" fontWeight="900">PRO</text>
    </svg>
  );
};

const PortraitGameCard: React.FC<{
  game: GameItem;
  isFav: boolean;
  onToggleFavorite: (id: string) => void;
  onLaunch: (g: GameItem) => void;
  isBangla: boolean;
}> = ({ game, isFav, onToggleFavorite, onLaunch, isBangla }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      onClick={() => {
        sound.playClick();
        onLaunch(game);
      }}
      className="group relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-[#11727b] hover:border-[#ffe600] shadow-lg hover:shadow-[0_0_24px_rgba(255,230,0,0.3)] transition-all duration-300 cursor-pointer select-none bg-[#001d24]"
    >
      {/* Background artwork */}
      {game.image && !imgFailed ? (
        <img
          key={game.image}
          src={game.image}
          alt={game.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
      ) : (
        <IllustratedPosterArtwork game={game} />
      )}

      {/* Subtle bottom vignette for crisp title contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/15" />

      {/* Top-left Corner Provider Stamp matching CK44 JL / PG / FC ribbon */}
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

      {/* Clean Bottom Stylized Game Title (no static clutter badges) */}
      <div className="absolute inset-x-0 bottom-0 p-2 z-10 flex flex-col justify-end">
        <h4
          className="text-center text-xs sm:text-[13px] font-black uppercase tracking-tight leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,1)] font-display line-clamp-2"
          style={{ color: '#fff8d6' }}
        >
          {game.title}
        </h4>
      </div>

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
  const [slotSubTab, setSlotSubTab] = useState<'all' | 'favorites'>('all');
  const [publicProviders, setPublicProviders] = useState<NexusPublicProvider[]>([]);
  const [allApiGames, setAllApiGames] = useState<GameItem[]>([]);
  const [loadingAllGames, setLoadingAllGames] = useState(true);
  const [liveProviderGames, setLiveProviderGames] = useState<Record<string, GameItem[]>>({});
  const [loadingProvider, setLoadingProvider] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (externalProviderCode) {
      setSelectedProviderCode(externalProviderCode);
      setBrowseAllMode(false);
      setSearchQuery('');
      setCurrentPage(1);
      onExternalProviderHandled?.();
    }
  }, [externalProviderCode, onExternalProviderHandled]);
  const PAGE_SIZE = 25;
  const fetchedCacheRef = useRef<Set<string>>(new Set());

  // Load all 35 live providers AND all 4,175+ API games from nexusggr.games on mount
  useEffect(() => {
    let active = true;

    fetch('/api/nexus/public-providers')
      .then((res) => res.json())
      .then((json: { ok?: boolean; providers?: NexusPublicProvider[] }) => {
        if (active && json.ok && Array.isArray(json.providers) && json.providers.length > 0) {
          setPublicProviders(json.providers.filter((p) => Number(p.status ?? 1) === 1));
        }
      })
      .catch(() => {
        // Retain static PROVIDERS fallback gracefully
      });

    fetch('/api/nexus/public-all-games')
      .then((res) => res.json())
      .then((json: { ok?: boolean; games?: GameItem[] }) => {
        if (active && json.ok && Array.isArray(json.games) && json.games.length > 0) {
          setAllApiGames(json.games);
        }
      })
      .catch(() => {
        // Retain curated bootstrap games cleanly
      })
      .finally(() => {
        if (active) setLoadingAllGames(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Load single provider list immediately if user clicks a provider before public-all-games resolves
  useEffect(() => {
    if (selectedProviderCode === 'ALL') return;
    setCurrentPage(1);

    if (allApiGames.length > 150 || fetchedCacheRef.current.has(selectedProviderCode)) {
      return;
    }

    let active = true;
    setLoadingProvider(true);
    fetch(`/api/nexus/public-games?providerCode=${encodeURIComponent(selectedProviderCode)}`)
      .then((res) => res.json())
      .then((json: { ok?: boolean; games?: GameItem[] }) => {
        if (active && json.ok && Array.isArray(json.games)) {
          fetchedCacheRef.current.add(selectedProviderCode);
          setLiveProviderGames((prev) => ({
            ...prev,
            [selectedProviderCode]: json.games || [],
          }));
        }
      })
      .catch(() => {
        // Fall back gracefully
      })
      .finally(() => {
        if (active) setLoadingProvider(false);
      });

    return () => {
      active = false;
    };
  }, [selectedProviderCode, allApiGames.length]);

  useEffect(() => {
    setCurrentPage(1);
    if (activeCategory !== 'slots') {
      setSlotSubTab('all');
    }
    if (activeCategory !== 'hot') {
      setBrowseAllMode(false);
    }
  }, [activeCategory, searchQuery]);

  // Unified full catalog: curated/admin games first + all 4,175+ live NexusGGR games
  const fullCatalog = useMemo(() => {
    if (allApiGames.length === 0) return games;
    const seen = new Set<string>();
    const combined: GameItem[] = [];

    for (const g of games) {
      const key = g.gameCode
        ? `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}`
        : g.id;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(g);
      }
    }
    for (const g of allApiGames) {
      const key = g.gameCode
        ? `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}`
        : g.id;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(g);
      }
    }
    return combined;
  }, [games, allApiGames]);

  const providerButtons = useMemo(() => {
    if (publicProviders.length > 0) {
      const totalCount = publicProviders.reduce((acc, p) => acc + (p.games || 0), 0);
      return [
        {
          code: 'ALL',
          label: isBangla
            ? `সব প্রভাইডার (${Math.max(fullCatalog.length, totalCount).toLocaleString()})`
            : `All Providers (${Math.max(fullCatalog.length, totalCount).toLocaleString()})`,
        },
        ...publicProviders.map((p) => ({
          code: p.code,
          label: typeof p.games === 'number' && p.games > 0 ? `${p.name} (${p.games})` : p.name,
        })),
      ];
    }
    return PROVIDERS.map((p) => ({
      code: p.code,
      label: p.code === 'ALL' && isBangla ? 'সব প্রভাইডার' : p.name,
    }));
  }, [publicProviders, fullCatalog.length, isBangla]);

  // Combined game source filtered by selected provider
  const activePool = useMemo(() => {
    if (selectedProviderCode === 'ALL') {
      return fullCatalog;
    }
    const matchingFromFull = fullCatalog.filter(
      (g) => (g.providerCode || g.provider).toUpperCase() === selectedProviderCode
    );
    const liveMatches = liveProviderGames[selectedProviderCode] || [];
    if (liveMatches.length === 0) return matchingFromFull;

    const seenKeys = new Set(
      matchingFromFull.map((g) => `${(g.providerCode || '').toUpperCase()}:${g.gameCode || g.id}`)
    );
    const extras = liveMatches.filter(
      (g) => !seenKeys.has(`${(g.providerCode || '').toUpperCase()}:${g.gameCode || g.id}`)
    );
    return [...matchingFromFull, ...extras];
  }, [fullCatalog, selectedProviderCode, liveProviderGames]);

  const filteredGames = useMemo(() => {
    return activePool.filter((game) => {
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
  }, [activePool, activeCategory, slotSubTab, selectedProviderCode, browseAllMode, searchQuery, favorites]);

  const showSectionedView =
    (activeCategory === 'hot' || activeCategory === 'daily_wheel') &&
    selectedProviderCode === 'ALL' &&
    !browseAllMode &&
    !searchQuery.trim();

  const totalPages = Math.max(1, Math.ceil(filteredGames.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const displayedGridGames = filteredGames.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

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

  const activeProviderLabel =
    providerButtons.find((p) => p.code === selectedProviderCode)?.label || selectedProviderCode;

  return (
    <section className="my-5 space-y-6 max-w-5xl mx-auto">
      {/* Search + All API Games Bar (All 35 studios / 4,175+ games) */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#23ffc8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={
                isBangla
                  ? `${fullCatalog.length.toLocaleString()}+ API গেম বা প্রভাইডার খুঁজুন...`
                  : `Search ${fullCatalog.length.toLocaleString()}+ API games or providers...`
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

          <div className="flex items-center gap-2">
            {loadingAllGames && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#23ffc8]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ffe600]" />
                <span>{isBangla ? 'সব API গেম লোড হচ্ছে...' : 'Loading all API games...'}</span>
              </span>
            )}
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
                  ? `সব API গেম দেখুন (${fullCatalog.length.toLocaleString()}+)`
                  : `Browse All (${fullCatalog.length.toLocaleString()}+)`}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {providerButtons.map((prov) => (
            <button
              key={prov.code}
              onClick={() => {
                sound.playClick();
                setBrowseAllMode(false);
                setSelectedProviderCode(prov.code);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                selectedProviderCode === prov.code
                  ? 'bg-[#ffe600] text-[#421700] shadow-sm'
                  : 'bg-[#013941] border border-[#0b5d66] text-[#e0fff7] hover:border-[#23ffc8]'
              }`}
            >
              {prov.label}
            </button>
          ))}
        </div>
      </div>

      {showSectionedView ? (
        <div className="space-y-7">
          {/* Hot Games row first (matching video হট গেমস) */}
          <GameRowSection
            title={isBangla ? 'হট গেমস' : 'Hot Games'}
            games={fullCatalog.filter((g) => g.isHot)}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            onLaunchGame={onLaunchGame}
            onMoreClick={() => setBrowseAllMode(true)}
            isBangla={isBangla}
          />

          {/* Category rows */}
          {SECTION_CONFIG.filter((s) => s.id !== 'hot').map((sec) => {
            const catGames = fullCatalog.filter((g) =>
              sec.id === 'slots'
                ? g.category === 'slots' || g.category === 'crash'
                : sec.id === 'cricket'
                ? g.category === 'cricket' || g.category === 'sports'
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
                  ? activeProviderLabel
                  : browseAllMode
                  ? isBangla
                    ? 'সকল API গেম (NexusGGR লাইভ ক্যাটালগ)'
                    : 'All NexusGGR API Games'
                  : activeCategory === 'favorites'
                  ? isBangla
                    ? 'প্রিয় স্লট গেম'
                    : 'Favorite Slots'
                  : isBangla
                  ? SECTION_CONFIG.find((s) => s.id === activeCategory)?.titleBn || 'গেম তালিকা'
                  : SECTION_CONFIG.find((s) => s.id === activeCategory)?.titleEn || 'Games'}
              </span>
              <span className="text-xs font-mono text-slate-400">({filteredGames.length.toLocaleString()})</span>
              {(loadingProvider || loadingAllGames) && (
                <Loader2 className="w-4 h-4 text-[#ffe600] animate-spin" />
              )}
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
                  setSelectedProviderCode('ALL');
                  onSelectCategory('hot');
                }}
                className="ck-teal-btn px-3 py-1 text-xs"
              >
                {isBangla ? 'হোম-এ ফিরে যান' : 'Back to Lobby'}
              </button>
            </div>
          </div>

          {loadingProvider && filteredGames.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] w-full rounded-xl bg-[#013941]/70 border border-[#0b5d66] animate-pulse"
                />
              ))}
            </div>
          ) : filteredGames.length === 0 ? (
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

              {/* Numbered Page Pagination (< 1 2 3 ... >) matching 5-col grid */}
              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-3">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      sound.playClick();
                      setCurrentPage((p) => Math.max(1, p - 1));
                    }}
                    className="w-8 h-8 rounded-lg bg-[#013941] border border-[#0b5d66] text-white flex items-center justify-center disabled:opacity-40 hover:border-[#23ffc8]"
                  >
                    <ChevronLeft className="w-4 h-4" />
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
                          setCurrentPage(item);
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
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                    }}
                    className="w-8 h-8 rounded-lg bg-[#013941] border border-[#0b5d66] text-white flex items-center justify-center disabled:opacity-40 hover:border-[#23ffc8]"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};
