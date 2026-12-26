import React from 'react';

interface NagodJetLogoProps {
  brandLeft?: string;
  brandRight?: string;
  showDomain?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const NagodJetLogo: React.FC<NagodJetLogoProps> = ({
  brandLeft = 'NAGOD',
  brandRight = 'JET',
  showDomain = true,
  size = 'md',
}) => {
  const iconCls =
    size === 'sm'
      ? 'w-7 h-7'
      : size === 'lg'
        ? 'w-11 h-11'
        : 'w-7 h-7 sm:w-9 sm:h-9';
  const wordCls =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-2xl sm:text-3xl'
        : 'text-base sm:text-[22px]';
  const domainCls =
    size === 'sm'
      ? 'text-[8px]'
      : size === 'lg'
        ? 'text-[10px]'
        : 'text-[8px] sm:text-[9px]';

  return (
    <span className="inline-flex items-center gap-1.5 sm:gap-2 select-none">
      <svg
        viewBox="0 0 64 64"
        className={`${iconCls} shrink-0 drop-shadow-[0_2px_6px_rgba(255,166,0,0.35)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="njMarkBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00525a" />
            <stop offset="100%" stopColor="#001a22" />
          </linearGradient>
          <linearGradient id="njMarkGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff3a1" />
            <stop offset="50%" stopColor="#ffae00" />
            <stop offset="100%" stopColor="#e53d00" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#njMarkBg)" stroke="url(#njMarkGold)" strokeWidth="2.5" />
        <path
          d="M14 39 L34 19 L50 16 L43 32 L34 31 L27 42 L24 34 L14 39 Z"
          fill="url(#njMarkGold)"
        />
        <path d="M13 48 L27 38 L22 45 L13 48 Z" fill="#23ffc8" />
        <circle cx="44" cy="21" r="2.2" fill="#23ffc8" />
      </svg>

      <span className="flex flex-col leading-none text-left">
        <span className="inline-flex items-baseline gap-0.5">
          <span
            className={`${wordCls} font-black tracking-tight bg-gradient-to-b from-[#ffb647] via-[#ff6a1a] to-[#d42c00] bg-clip-text text-transparent drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] font-display`}
          >
            {brandLeft}
          </span>
          <span
            className={`${wordCls} font-black tracking-tight text-[#23ffc8] drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] font-display`}
          >
            {brandRight}
          </span>
        </span>
        {showDomain && (
          <span
            className={`${domainCls} font-mono font-bold tracking-[0.08em] text-[#ffe600]/90 lowercase`}
          >
            nagodjet.com
          </span>
        )}
      </span>
    </span>
  );
};
