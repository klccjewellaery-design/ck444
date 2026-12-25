import React, { useId } from 'react';

const safeId = (raw: string) => `ck${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;

/** Official-style vibrant WhatsApp logo SVG */
export const WhatsAppRealIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const bgId = safeId(useId());
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5CF77E" />
          <stop offset="55%" stopColor="#25D366" />
          <stop offset="100%" stopColor="#128C7E" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${bgId})`} />
      <path
        d="M24 11C16.8 11 11 16.7 11 23.7C11 26.2 11.7 28.5 13 30.5L11.2 37L17.9 35.2C19.8 36.2 21.8 36.7 24 36.7C31.2 36.7 37 31 37 23.9C37 16.8 31.2 11 24 11Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M19.3 18.2C19 17.6 18.7 17.6 18.4 17.6H17.6C17.3 17.6 16.8 17.7 16.4 18.2C16 18.7 15 19.6 15 21.6C15 23.6 16.4 25.5 16.6 25.8C16.8 26.1 19.4 30.2 23.5 31.8C26.9 33.1 27.6 32.8 28.3 32.7C29 32.6 30.7 31.7 31 30.7C31.4 29.7 31.4 28.9 31.3 28.7C31.2 28.5 30.9 28.4 30.4 28.2C29.9 28 27.6 26.8 27.2 26.7C26.8 26.5 26.5 26.5 26.2 26.9C25.9 27.3 25 28.4 24.8 28.7C24.5 29 24.3 29 23.8 28.8C23.3 28.6 21.8 28 20 26.4C18.6 25.1 17.7 23.5 17.4 23C17.1 22.5 17.4 22.3 17.6 22C17.8 21.8 18.1 21.4 18.3 21.1C18.5 20.8 18.6 20.6 18.7 20.3C18.8 20 18.8 19.7 18.7 19.5C18.6 19.3 19.5 18.7 19.3 18.2Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

/** Official-style vibrant Telegram paper-plane logo SVG */
export const TelegramRealIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const bgId = safeId(useId());
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#37AEE2" />
          <stop offset="100%" stopColor="#1E96C8" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${bgId})`} />
      <path
        d="M11 23.6L34.5 14.5C35.6 14.1 36.5 14.8 36.1 16.4L32.1 35.1C31.8 36.5 31 36.8 29.8 36.2L23.5 31.5L20.5 34.4C20.2 34.7 19.9 35 19.2 35L19.7 28.5L31.4 17.9C31.9 17.4 31.3 17.2 30.6 17.6L16.1 26.8L9.9 24.8C8.6 24.4 8.6 23.5 11 23.6Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

/** Glossy 3D 24/7 Live Customer Support Headset Icon */
export const SupportHeadsetIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const bgId = safeId(useId());
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${bgId})`} />
      <path
        d="M14 25V22C14 16.5 18.5 12 24 12C29.5 12 34 16.5 34 22V25"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect x="11" y="23" width="6.5" height="10" rx="3" fill="#FFFFFF" />
      <rect x="30.5" y="23" width="6.5" height="10" rx="3" fill="#FFFFFF" />
      <path
        d="M33.5 32C33.5 35 30.5 36.5 26 36.5H24"
        fill="none"
        stroke="#FDE047"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="21" y="34.5" width="5" height="3.8" rx="1.9" fill="#FDE047" />
    </svg>
  );
};

/** Glossy 3D Fiery Flame (Hot Games) — Animated live flicker */
export const HotGamesIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const outId = safeId(useId());
  const inId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={outId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE600" />
          <stop offset="48%" stopColor="#FF6B00" />
          <stop offset="100%" stopColor="#D91B1B" />
        </linearGradient>
        <linearGradient id={inId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDE4" />
          <stop offset="100%" stopColor="#FFB800" />
        </linearGradient>
      </defs>
      <path
        className="anim-flame-outer"
        d="M21 4C22 10 28 13 30 20C31.5 25.5 29 33 21 35C13 36.5 8 30 9.5 22.5C10.5 17.5 14 14 15.5 11.5C16.2 14.5 17.5 16 18.5 16C19.5 12 20 8 21 4Z"
        fill={`url(#${outId})`}
        style={{ filter: 'drop-shadow(0 0 4px rgba(255, 115, 0, 0.75))' }}
      />
      <path
        className="anim-flame-inner"
        d="M20.5 17C22.5 21 26 23 25.5 28C25 31.8 22 33.5 19.5 33.2C16.5 33 14.5 30.2 15.2 26.8C15.8 23.8 18.5 21 20.5 17Z"
        fill={`url(#${inId})`}
      />
    </svg>
  );
};

/** Glossy 3D 777 Slot Machine Badge — Animated jackpot bounce & light glint */
export const Slots777Icon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const boxId = safeId(useId());
  const goldId = safeId(useId());
  const clipId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={boxId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF4B6E" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id={goldId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF7B2" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="7" y="12" width="26" height="16" rx="3" />
        </clipPath>
      </defs>
      <rect x="4" y="8" width="32" height="24" rx="6" fill={`url(#${boxId})`} stroke={`url(#${goldId})`} strokeWidth="2.5" />
      <rect x="7" y="12" width="26" height="16" rx="3" fill="#FFFBEB" />
      <g clipPath={`url(#${clipId})`}>
        <text className="anim-slot-reel" x="20" y="24.5" textAnchor="middle" fill="#DC2626" fontSize="13.5" fontWeight="900" fontFamily="Outfit, sans-serif" letterSpacing="-0.5">
          777
        </text>
        <rect className="anim-slot-glint" x="8" y="10" width="7" height="20" fill="#FFFFFF" opacity="0.5" />
      </g>
    </svg>
  );
};

/** Glossy 3D Favorite Heart Folder */
export const FavSlotsIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const pinkId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={pinkId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF7EB6" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <path
        d="M20 34C20 34 6 25.5 6 15.5C6 10.5 9.8 7 14.2 7C17 7 19 8.5 20 10.5C21 8.5 23 7 25.8 7C30.2 7 34 10.5 34 15.5C34 25.5 20 34 20 34Z"
        fill={`url(#${pinkId})`}
        stroke="#FFE4E6"
        strokeWidth="1.8"
      />
      <ellipse cx="14" cy="13.5" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.55" transform="rotate(-25 14 13.5)" />
    </svg>
  );
};

/** Glossy 3D Live Casino Poker Chip & Roulette — Animated rotating rim & glowing gem */
export const LiveCasinoIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const chipId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={chipId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>
      <g className="anim-chip-rim">
        <circle cx="20" cy="20" r="15" fill={`url(#${chipId})`} stroke="#FFE600" strokeWidth="2.5" strokeDasharray="6 3" />
      </g>
      <circle cx="20" cy="20" r="9.5" fill="#002B32" stroke="#FFFFFF" strokeWidth="1.6" />
      <polygon className="anim-gem-pulse" points="20,13 24,20 20,27 16,20" fill="#FFE600" />
    </svg>
  );
};

/** Glossy 3D Cricket Wickets & Red Ball — Animated bouncing spinning ball */
export const CricketRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <rect x="8" y="8" width="4" height="26" rx="2" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
    <rect x="15" y="8" width="4" height="26" rx="2" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
    <rect x="22" y="8" width="4" height="26" rx="2" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
    <rect x="7" y="6" width="10" height="3" rx="1.5" fill="#F59E0B" />
    <rect x="18" y="6" width="9" height="3" rx="1.5" fill="#F59E0B" />
    <g className="anim-ball-bounce">
      <circle cx="29" cy="27" r="7.5" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.5" />
      <path d="M24 22.5C27 25.5 29 29 33 31.5" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="2 1.5" fill="none" />
    </g>
  </svg>
);

/** Glossy 3D Tropical Goldfish (Fishing) — Animated swimming, tail wag & bubbles */
export const FishingRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const fishId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={fishId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
      <g className="anim-fish-body">
        <path className="anim-fish-tail" d="M30 20L38 11V29L30 20Z" fill="#FB923C" />
        <ellipse cx="19" cy="20" rx="13" ry="9.5" fill={`url(#${fishId})`} stroke="#FEF08A" strokeWidth="1.3" />
        <path d="M16 11L21 5L24 12Z" fill="#38BDF8" />
        <circle cx="12" cy="18" r="2.6" fill="#FFFFFF" />
        <circle cx="11.5" cy="18" r="1.4" fill="#0F172A" />
      </g>
      <circle className="anim-bubble-1" cx="7" cy="12" r="1.8" fill="#7DD3FC" />
      <circle className="anim-bubble-2" cx="4.5" cy="17" r="1.3" fill="#BAE6FD" />
    </svg>
  );
};

/** Glossy 3D Golden Lottery Ticket — Animated float & sparkling star */
export const LotteryRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const lotId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={lotId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <g className="anim-ticket-float">
        <path
          d="M5 12H35V17C33 17 31.5 18.3 31.5 20C31.5 21.7 33 23 35 23V28H5V23C7 23 8.5 21.7 8.5 20C8.5 18.3 7 17 5 17V12Z"
          fill={`url(#${lotId})`}
          stroke="#FDE047"
          strokeWidth="1.8"
        />
        <polygon className="anim-star-sparkle" points="20,14 21.8,18.2 26.2,18.5 22.8,21.4 23.9,25.6 20,23.2 16.1,25.6 17.2,21.4 13.8,18.5 18.2,18.2" fill="#FFE600" />
      </g>
    </svg>
  );
};

/** Glossy 3D Neon Game Controller (My Games) — Animated tilt & glowing buttons */
export const MyGamesRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const padId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={padId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#23FFC8" />
          <stop offset="55%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <g className="anim-pad-hover">
        <path
          d="M11 14H29C33 14 36 18 35.5 23L34.5 28C34 31 31 32 28.5 30L25 27H15L11.5 30C9 32 6 31 5.5 28L4.5 23C4 18 7 14 11 14Z"
          fill={`url(#${padId})`}
          stroke="#E0FFF7"
          strokeWidth="1.5"
        />
        <path d="M12.5 19V25M9.5 22H15.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <circle className="anim-btn-blink-a" cx="26" cy="20" r="1.9" fill="#FFE600" />
        <circle className="anim-btn-blink-b" cx="29.5" cy="23" r="1.9" fill="#FB7185" />
      </g>
    </svg>
  );
};

/** Glossy 3D Spinning Fortune Wheel (Daily Wheel) — Inner wheel spins, pointer ticks */
export const DailyWheelRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <g className="anim-wheel-spin">
      <circle cx="20" cy="21" r="14.5" fill="#F59E0B" stroke="#FFF7B2" strokeWidth="2" />
      <path d="M20 21L20 8A13 13 0 0 1 31.2 14.5Z" fill="#EF4444" />
      <path d="M20 21L31.2 14.5A13 13 0 0 1 31.2 27.5Z" fill="#10B981" />
      <path d="M20 21L31.2 27.5A13 13 0 0 1 20 34Z" fill="#3B82F6" />
      <path d="M20 21L20 34A13 13 0 0 1 8.8 27.5Z" fill="#A855F7" />
      <path d="M20 21L8.8 27.5A13 13 0 0 1 8.8 14.5Z" fill="#FFE600" />
      <path d="M20 21L8.8 14.5A13 13 0 0 1 20 8Z" fill="#06B6D4" />
      <circle cx="20" cy="21" r="4.5" fill="#FFF7B2" stroke="#78350F" strokeWidth="1.5" />
    </g>
    <polygon className="anim-wheel-flapper" points="20,10.5 16.5,4 23.5,4" fill="#FFE600" stroke="#78350F" strokeWidth="1" />
  </svg>
);

/** Glossy 3D Invite Friends Icon */
export const InviteFriendsRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="15" cy="14" r="5.5" fill="#23FFC8" />
    <path d="M6 31C6 25.5 10 22 15 22C20 22 24 25.5 24 31" fill="#10B981" />
    <circle cx="27" cy="16" r="4.2" fill="#7DD3FC" />
    <path d="M22.5 31C22.5 26.5 25 23.5 29 23.5C32.5 23.5 35 26.5 35 31" fill="#0EA5E9" />
    <circle cx="31" cy="10" r="4.2" fill="#FFE600" />
    <path d="M31 8V12M29 10H33" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Glossy 3D Offers Gift Box */
export const OffersGiftRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <rect x="7" y="17" width="26" height="17" rx="3" fill="#E11D48" />
    <rect x="5" y="12" width="30" height="6" rx="2" fill="#FB7185" />
    <rect x="17.5" y="12" width="5" height="22" fill="#FFE600" />
    <path d="M20 12C15 12 11 10 12.5 7C14 4.5 18 7 20 12Z" fill="#FFE600" />
    <path d="M20 12C25 12 29 10 27.5 7C26 4.5 22 7 20 12Z" fill="#FBBF24" />
  </svg>
);

/** Glossy 3D Golden Trophy Medal (My Rewards) */
export const RewardsRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <path d="M13 24L10 36L20 31L30 36L27 24Z" fill="#E11D48" />
    <circle cx="20" cy="16" r="10.5" fill="#F59E0B" stroke="#FFF7B2" strokeWidth="2" />
    <circle cx="20" cy="16" r="7.5" fill="#FACC15" />
    <polygon points="20,10.5 21.8,14.2 25.8,14.6 22.8,17.2 23.6,21.2 20,19.1 16.4,21.2 17.2,17.2 14.2,14.6 18.2,14.2" fill="#92400E" />
  </svg>
);

/** Glossy 3D Stacked Cash Rebate Coins */
export const RebateCoinsRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <ellipse cx="15" cy="29" rx="9" ry="4" fill="#B45309" />
    <ellipse cx="15" cy="25" rx="9" ry="4" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
    <ellipse cx="15" cy="21" rx="9" ry="4" fill="#FFE600" stroke="#B45309" strokeWidth="1" />
    <ellipse cx="26" cy="24" rx="8.5" ry="3.8" fill="#B45309" />
    <ellipse cx="26" cy="20" rx="8.5" ry="3.8" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
    <ellipse cx="26" cy="16" rx="8.5" ry="3.8" fill="#FFE600" stroke="#B45309" strokeWidth="1" />
    <ellipse cx="26" cy="12" rx="8.5" ry="3.8" fill="#FFF7B2" stroke="#D97706" strokeWidth="1" />
    <text x="26" y="13.5" textAnchor="middle" fill="#92400E" fontSize="6" fontWeight="900">৳</text>
  </svg>
);

/** Glossy 3D VIP Sapphire-Gold Diamond */
export const VipDiamondRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const diaId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={diaId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="40%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <polygon points="11,9 29,9 36,18 20,34 4,18" fill={`url(#${diaId})`} stroke="#FFE600" strokeWidth="1.8" />
      <polygon points="11,9 20,18 4,18" fill="#FFFFFF" opacity="0.35" />
      <polygon points="29,9 36,18 20,18" fill="#0EA5E9" opacity="0.35" />
      <polygon points="20,18 11,9 29,9" fill="#FFF7B2" opacity="0.4" />
    </svg>
  );
};

/** Glossy 3D Target Dartboard (Missions) */
export const MissionsRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="20" cy="21" r="14" fill="#EF4444" stroke="#FFF" strokeWidth="2" />
    <circle cx="20" cy="21" r="9.5" fill="#FFFFFF" />
    <circle cx="20" cy="21" r="5.5" fill="#EF4444" />
    <circle cx="20" cy="21" r="2.5" fill="#FFE600" />
    <path d="M21 20L34 7M34 7L31 12M34 7L29 10" stroke="#23FFC8" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/** Crisp Bangladesh Circular Flag */
export const BDFlagRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="16" fill="#006A4E" stroke="#23FFC8" strokeWidth="1.8" />
    <circle cx="18.5" cy="20" r="7.5" fill="#F42A41" />
    <ellipse cx="15" cy="13" rx="6" ry="3" fill="#FFFFFF" opacity="0.18" transform="rotate(-25 15 13)" />
  </svg>
);

/** Glossy 3D App Download Smartphone Icon */
export const AppDownloadRealIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const appId = safeId(useId());
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={appId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect x="9" y="4" width="22" height="32" rx="5" fill="#0F172A" stroke={`url(#${appId})`} strokeWidth="2.5" />
      <rect x="12" y="8" width="16" height="22" rx="2" fill={`url(#${appId})`} />
      <path d="M20 13V23M15.5 19.5L20 24L24.5 19.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="20" cy="33" r="1.5" fill="#23FFC8" />
    </svg>
  );
};
