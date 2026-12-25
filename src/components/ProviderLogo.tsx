import React from 'react';

export interface ProviderBannerItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  accent: string;
  bgGradient: string;
  borderColor: string;
  emblem: React.ReactNode;
}

export const LICENSED_PROVIDERS: ProviderBannerItem[] = [
  {
    id: 'jili',
    code: 'JILI',
    name: 'JILI',
    subtitle: 'GAMES',
    accent: '#FFD54F',
    bgGradient: 'linear-gradient(135deg, #2b1e00 0%, #171207 55%, #00232b 100%)',
    borderColor: '#f59e0b',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="jiliG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff3b0" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#jiliG)" />
        <path d="M24 8H29V24C29 29 25 32 19 32C14 32 10 29 10 24H15C15 26 16.7 27.5 19.2 27.5C22 27.5 24 26 24 23.5V8Z" fill="#451a03" />
        <circle cx="14" cy="13" r="3" fill="#b45309" />
      </svg>
    ),
  },
  {
    id: 'pgsoft',
    code: 'PGSOFT',
    name: 'PG SOFT',
    subtitle: 'POCKET GAMES',
    accent: '#38BDF8',
    bgGradient: 'linear-gradient(135deg, #0b2447 0%, #131c31 55%, #00232b 100%)',
    borderColor: '#0ea5e9',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="pgG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#pgG)" />
        <polygon points="20,6 32,14 28,31 12,31 8,14" fill="#0f172a" />
        <text x="20" y="25" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900" fontFamily="Outfit, sans-serif">PG</text>
      </svg>
    ),
  },
  {
    id: 'pragmatic',
    code: 'PRAGMATIC',
    name: 'PRAGMATIC',
    subtitle: 'PLAY',
    accent: '#FB923C',
    bgGradient: 'linear-gradient(135deg, #3b1700 0%, #1b110b 55%, #00232b 100%)',
    borderColor: '#f97316',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#1e293b" />
        <path d="M12 28C10 21 13 13 21 13C27 13 30 16 30 20C30 24 26 26 22 25" stroke="#fb923c" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M20 7L22 11L26 11L23 14L24 18L20 15.5L16 18L17 14L14 11L18 11Z" fill="#ffd54f" />
      </svg>
    ),
  },
  {
    id: 'evolution',
    code: 'EVOLUTION',
    name: 'EVOLUTION',
    subtitle: 'LIVE GAMING',
    accent: '#34D399',
    bgGradient: 'linear-gradient(135deg, #063829 0%, #0a1f1c 55%, #00232b 100%)',
    borderColor: '#10b981',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#064e3b" />
        <circle cx="20" cy="20" r="12" fill="none" stroke="#34d399" strokeWidth="2.5" strokeDasharray="5 3" />
        <path d="M13 20C13 15.8 16 13 20 13C23 13 25.5 14.8 26.5 17.5M27 20C27 24.2 24 27 20 27C17 27 14.5 25.2 13.5 22.5" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'spribe',
    code: 'SPRIBE',
    name: 'SPRIBE',
    subtitle: 'AVIATOR STUDIO',
    accent: '#F87171',
    bgGradient: 'linear-gradient(135deg, #3b0a14 0%, #1d0c12 55%, #00232b 100%)',
    borderColor: '#ef4444',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#dc2626" />
        <path d="M9 26L20 10L31 26L20 21Z" fill="#ffffff" />
        <circle cx="20" cy="19" r="2.2" fill="#dc2626" />
      </svg>
    ),
  },
  {
    id: 'fachai',
    code: 'FACHAI',
    name: 'FA CHAI',
    subtitle: 'FC GAMING',
    accent: '#FBBF24',
    bgGradient: 'linear-gradient(135deg, #3f0e0e 0%, #261408 55%, #00232b 100%)',
    borderColor: '#eab308',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#b91c1c" />
        <circle cx="20" cy="20" r="13" fill="none" stroke="#fde047" strokeWidth="2" />
        <text x="20" y="25" textAnchor="middle" fill="#fde047" fontSize="14" fontWeight="900" fontFamily="Outfit, sans-serif">FC</text>
      </svg>
    ),
  },
  {
    id: 'jdb',
    code: 'JDB',
    name: 'JDB',
    subtitle: 'GAMING',
    accent: '#FCD34D',
    bgGradient: 'linear-gradient(135deg, #2d144a 0%, #16142e 55%, #00232b 100%)',
    borderColor: '#a855f7',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="jdbG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#jdbG)" />
        <text x="20" y="25" textAnchor="middle" fill="#3b0764" fontSize="13" fontWeight="900" fontFamily="Outfit, sans-serif">JDB</text>
      </svg>
    ),
  },
  {
    id: 'sexy',
    code: 'SEXY',
    name: 'SEXY',
    subtitle: 'BACCARAT',
    accent: '#F472B6',
    bgGradient: 'linear-gradient(135deg, #420c2c 0%, #240c1f 55%, #00232b 100%)',
    borderColor: '#ec4899',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#be185d" />
        <path d="M20 30C20 30 9 23 9 15.5C9 11.8 11.8 9.5 15 9.5C17.3 9.5 19.2 10.8 20 12.6C20.8 10.8 22.7 9.5 25 9.5C28.2 9.5 31 11.8 31 15.5C31 23 20 30 20 30Z" fill="#fce7f3" />
      </svg>
    ),
  },
  {
    id: 'hacksaw',
    code: 'HACKSAW',
    name: 'HACKSAW',
    subtitle: 'GAMING',
    accent: '#23FFC8',
    bgGradient: 'linear-gradient(135deg, #0b2e33 0%, #0d1d22 55%, #00232b 100%)',
    borderColor: '#14b8a6',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#134e4a" />
        <path d="M11 28V12M29 28V12M11 20H29" stroke="#23ffc8" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'cq9',
    code: 'CQ9',
    name: 'CQ9',
    subtitle: 'ARCADE & SLOTS',
    accent: '#FB923C',
    bgGradient: 'linear-gradient(135deg, #2e1d06 0%, #17130b 55%, #00232b 100%)',
    borderColor: '#f59e0b',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#c2410c" />
        <text x="20" y="25" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="900" fontFamily="Outfit, sans-serif">CQ9</text>
      </svg>
    ),
  },
  {
    id: 'joker',
    code: 'JOKERGAMING',
    name: 'JOKER',
    subtitle: 'GAMING',
    accent: '#C084FC',
    bgGradient: 'linear-gradient(135deg, #281140 0%, #160c24 55%, #00232b 100%)',
    borderColor: '#9333ea',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#6b21a8" />
        <path d="M10 26L14 14L20 20L26 14L30 26Z" fill="#fde047" />
        <circle cx="14" cy="12" r="2.2" fill="#f472b6" />
        <circle cx="26" cy="12" r="2.2" fill="#f472b6" />
      </svg>
    ),
  },
  {
    id: 'redtiger',
    code: 'REDTIGER',
    name: 'RED TIGER',
    subtitle: 'JACKPOTS',
    accent: '#F87171',
    bgGradient: 'linear-gradient(135deg, #3b0d0c 0%, #1f0d0c 55%, #00232b 100%)',
    borderColor: '#dc2626',
    emblem: (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#991b1b" />
        <polygon points="20,8 31,20 20,32 9,20" fill="#fca5a5" opacity="0.25" />
        <text x="20" y="25" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="900" fontFamily="Outfit, sans-serif">RT</text>
      </svg>
    ),
  },
];

interface ProviderLogoCardProps {
  provider: ProviderBannerItem;
  onClick?: (code: string) => void;
}

export const ProviderLogoCard: React.FC<ProviderLogoCardProps> = ({ provider, onClick }) => {
  return (
    <button
      type="button"
      onClick={() => onClick?.(provider.code)}
      className="group relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg overflow-hidden cursor-pointer w-full"
      style={{
        background: provider.bgGradient,
        borderColor: `${provider.borderColor}66`,
      }}
      title={provider.name}
    >
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 20% 50%, ${provider.borderColor}28, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{provider.emblem}</div>
      <div className="relative z-10 min-w-0 leading-none">
        <span
          className="text-xs font-black tracking-wide block truncate font-display"
          style={{ color: provider.accent }}
        >
          {provider.name}
        </span>
        <span className="text-[9px] font-semibold tracking-widest text-slate-300/80 block truncate mt-0.5">
          {provider.subtitle}
        </span>
      </div>
    </button>
  );
};
