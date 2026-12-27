import React from 'react';

export interface ProviderBannerItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  accent: string;
  bgGradient: string;
  borderColor: string;
  logo: React.ReactNode;
}

/**
 * Authentic, high-contrast vector wordmark & emblem lockups styled after each
 * real iGaming studio's signature identity (JILI, PG Soft, Pragmatic Play,
 * Evolution, Spribe, Fa Chai, JDB, AE Sexy, Hacksaw Gaming, CQ9, Joker, Red Tiger).
 */
export const LICENSED_PROVIDERS: ProviderBannerItem[] = [
  {
    id: 'jili',
    code: 'JILI',
    name: 'JILI',
    subtitle: 'GAMING',
    accent: '#FFD54F',
    bgGradient: 'linear-gradient(145deg, #1e1604 0%, #120f08 60%, #051c22 100%)',
    borderColor: '#f59e0b',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="JILI Games">
        <defs>
          <linearGradient id="jiliGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF6A9" />
            <stop offset="48%" stopColor="#FFC700" />
            <stop offset="100%" stopColor="#E67E00" />
          </linearGradient>
          <linearGradient id="jiliSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF9800" />
            <stop offset="100%" stopColor="#FF3D00" />
          </linearGradient>
        </defs>
        {/* Iconic tilted JILI spark mark */}
        <g transform="translate(10, 7)">
          <circle cx="20" cy="20" r="18" fill="url(#jiliSheen)" opacity="0.18" />
          <path
            d="M27 6L24 27C23.4 31.8 19.6 35 14 35C8.8 35 5.6 32.1 6.2 27.6H12.2C11.9 29.3 12.9 30.2 14.6 30.2C16.7 30.2 17.8 29 18.2 26.4L21.1 6H27Z"
            fill="url(#jiliGold)"
          />
          <polygon points="14,7 17,12 22,12 18,15.5 19.5,20.5 14,17.3 8.5,20.5 10,15.5 6,12 11,12" fill="#FFE600" />
        </g>
        {/* Real slanted bold JILI wordmark */}
        <text
          x="53"
          y="33"
          fill="url(#jiliGold)"
          fontSize="31"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="1.5"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          JILI
        </text>
        <text
          x="55"
          y="45"
          fill="#FDE68A"
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="3.8"
          opacity="0.88"
          fontFamily="Outfit, sans-serif"
        >
          GAMES
        </text>
      </svg>
    ),
  },
  {
    id: 'pgsoft',
    code: 'PGSOFT',
    name: 'PG SOFT',
    subtitle: 'POCKET GAMES SOFT',
    accent: '#38BDF8',
    bgGradient: 'linear-gradient(145deg, #091d36 0%, #0d1626 60%, #041d24 100%)',
    borderColor: '#38bdf8',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="PG Soft Pocket Games Soft">
        <defs>
          <linearGradient id="pgMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="pgRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        {/* Authentic geometric interlocking PG monogram */}
        <g transform="translate(8, 8)">
          <path
            d="M4 10C4 6.5 6.8 4 10.2 4H19C23.5 4 26.5 7 26.5 11.5C26.5 16 23.5 19 19 19H12V34H4V10ZM12 10.5V13H17.6C18.9 13 19.8 12.3 19.8 11.75C19.8 11.1 18.9 10.5 17.6 10.5H12Z"
            fill="url(#pgMetal)"
          />
          <path
            d="M36 19.5C36 27.8 30.8 34.5 23 34.5C18.2 34.5 15 32.1 13.7 29.2L18.4 25.8C19.2 27.5 20.8 28.6 23 28.6C26.8 28.6 29.2 25.9 29.5 22.8H22.2V17.4H35.8C35.9 18.1 36 18.8 36 19.5Z"
            fill="url(#pgRibbon)"
          />
        </g>
        <text
          x="52"
          y="30"
          fill="#FFFFFF"
          fontSize="21"
          fontWeight="900"
          letterSpacing="0.8"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          PG <tspan fill="#38BDF8">SOFT</tspan>
        </text>
        <rect x="52" y="34" width="114" height="1.5" rx="0.75" fill="url(#pgRibbon)" opacity="0.75" />
        <text
          x="52"
          y="45"
          fill="#CBD5E1"
          fontSize="7.4"
          fontWeight="700"
          letterSpacing="1.6"
          fontFamily="Outfit, sans-serif"
        >
          POCKET GAMES SOFT
        </text>
      </svg>
    ),
  },
  {
    id: 'pragmatic',
    code: 'PRAGMATIC',
    name: 'PRAGMATIC PLAY',
    subtitle: 'PLAY',
    accent: '#FF9D00',
    bgGradient: 'linear-gradient(145deg, #271204 0%, #16100b 60%, #051c22 100%)',
    borderColor: '#f97316',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Pragmatic Play">
        <defs>
          <linearGradient id="ppOrange" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD166" />
            <stop offset="55%" stopColor="#FF8A00" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>
        {/* Signature Pragmatic Play crowned orange ring emblem */}
        <g transform="translate(8, 5)">
          <path
            d="M21 15C13.8 15 8 20.8 8 28C8 35.2 13.8 41 21 41C27.5 41 33 36.2 33.9 29.9L28.5 29.1C27.9 32.8 24.8 35.6 21 35.6C16.8 35.6 13.4 32.2 13.4 28C13.4 23.8 16.8 20.4 21 20.4C23.5 20.4 25.8 21.6 27.2 23.6L31.4 20.2C29 17 25.2 15 21 15Z"
            fill="url(#ppOrange)"
          />
          <circle cx="21" cy="28" r="4.2" fill="#FFFFFF" />
          {/* Tilted crown above the orb */}
          <path
            d="M17 12L21 5L26 9.5L32 5.5L30.5 14.5L17 12Z"
            fill="#FFD166"
            stroke="#EA580C"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        </g>
        <text
          x="48"
          y="25"
          fill="#FFFFFF"
          fontSize="16.5"
          fontWeight="900"
          letterSpacing="0.9"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          PRAGMATIC
        </text>
        <text
          x="48"
          y="42"
          fill="url(#ppOrange)"
          fontSize="17"
          fontWeight="900"
          letterSpacing="4.5"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          PLAY
        </text>
      </svg>
    ),
  },
  {
    id: 'evolution',
    code: 'EVOLUTION',
    name: 'Evolution',
    subtitle: 'LIVE CASINO',
    accent: '#2DD4BF',
    bgGradient: 'linear-gradient(145deg, #062a23 0%, #091819 60%, #041d24 100%)',
    borderColor: '#10b981',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Evolution Live Casino">
        <defs>
          <linearGradient id="evoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        {/* Signature Evolution circular curved E mark */}
        <g transform="translate(8, 8)">
          <circle cx="19" cy="19" r="17" fill="none" stroke="url(#evoGrad)" strokeWidth="2.8" />
          <path
            d="M11 20C11.5 14 15.8 10.5 21.5 10.5C24.4 10.5 26.8 11.4 28.4 12.9M11.2 20H26.8M11.8 20C12.2 25 16 28 21.2 28C24.4 28 27 26.9 28.8 25.1"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <circle cx="29.5" cy="19" r="2.2" fill="#34D399" />
        </g>
        <text
          x="49"
          y="30"
          fill="#FFFFFF"
          fontSize="21.5"
          fontWeight="800"
          fontStyle="italic"
          letterSpacing="0.3"
          fontFamily="Outfit, sans-serif"
        >
          Evolution
        </text>
        <circle cx="151" cy="26" r="2.8" fill="#34D399" />
        <text
          x="50"
          y="43"
          fill="#6EE7B7"
          fontSize="8.2"
          fontWeight="700"
          letterSpacing="2.8"
          fontFamily="Outfit, sans-serif"
        >
          LIVE CASINO
        </text>
      </svg>
    ),
  },
  {
    id: 'spribe',
    code: 'SPRIBE',
    name: 'SPRIBE',
    subtitle: 'AVIATOR STUDIO',
    accent: '#FF4757',
    bgGradient: 'linear-gradient(145deg, #2d0911 0%, #170a0f 60%, #051c22 100%)',
    borderColor: '#ef4444',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Spribe Aviator">
        <defs>
          <linearGradient id="spribeRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF6B81" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
        </defs>
        {/* Sharp Aviator red plane chevron emblem */}
        <g transform="translate(8, 9)">
          <rect x="0" y="0" width="36" height="36" rx="9" fill="url(#spribeRed)" />
          <path d="M7 25L29 10L20.5 29L16.8 21.6L7 25Z" fill="#FFFFFF" />
          <path d="M16.8 21.6L29 10L19 23.2L16.8 21.6Z" fill="#FECACA" />
        </g>
        <text
          x="52"
          y="31"
          fill="#FFFFFF"
          fontSize="24"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="1.6"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          SPRIBE
        </text>
        <text
          x="53"
          y="43"
          fill="#FCA5A5"
          fontSize="8"
          fontWeight="700"
          letterSpacing="2.4"
          fontFamily="Outfit, sans-serif"
        >
          AVIATOR STUDIO
        </text>
      </svg>
    ),
  },
  {
    id: 'fachai',
    code: 'FACHAI',
    name: 'FA CHAI',
    subtitle: 'FC GAMING',
    accent: '#FFD54F',
    bgGradient: 'linear-gradient(145deg, #330c0a 0%, #1d1007 60%, #051c22 100%)',
    borderColor: '#eab308',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Fa Chai Gaming FC">
        <defs>
          <linearGradient id="fcGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF6B3" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id="fcCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
        </defs>
        {/* Metallic crimson & gold octagonal FC seal */}
        <g transform="translate(8, 8)">
          <polygon points="11,2 27,2 36,11 36,27 27,36 11,36 2,27 2,11" fill="url(#fcCrimson)" stroke="url(#fcGold)" strokeWidth="2.2" />
          <text
            x="19"
            y="25.5"
            textAnchor="middle"
            fill="url(#fcGold)"
            fontSize="16"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="Outfit, 'Arial Black', sans-serif"
          >
            FC
          </text>
        </g>
        <text
          x="52"
          y="31"
          fill="url(#fcGold)"
          fontSize="22"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="0.8"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          FA CHAI
        </text>
        <text
          x="53"
          y="44"
          fill="#FCA5A5"
          fontSize="8.2"
          fontWeight="800"
          letterSpacing="2.8"
          fontFamily="Outfit, sans-serif"
        >
          FC GAMING
        </text>
      </svg>
    ),
  },
  {
    id: 'jdb',
    code: 'JDB',
    name: 'JDB',
    subtitle: 'GAMING',
    accent: '#FFB703',
    bgGradient: 'linear-gradient(145deg, #22103d 0%, #121024 60%, #051c22 100%)',
    borderColor: '#f59e0b',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="JDB Gaming">
        <defs>
          <linearGradient id="jdbEmblem" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFE600" />
            <stop offset="60%" stopColor="#FF8800" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>
        {/* JDB slanted winged diamond badge */}
        <g transform="translate(8, 8)">
          <polygon points="19,1 37,19 19,37 1,19" fill="url(#jdbEmblem)" />
          <polygon points="19,6 32,19 19,32 6,19" fill="#1E1035" />
          <path d="M12 20L19 11L26 20L19 27Z" fill="url(#jdbEmblem)" />
        </g>
        <text
          x="53"
          y="33"
          fill="url(#jdbEmblem)"
          fontSize="30"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="1.8"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          JDB
        </text>
        <text
          x="55"
          y="45"
          fill="#E9D5FF"
          fontSize="8.3"
          fontWeight="700"
          letterSpacing="3.4"
          fontFamily="Outfit, sans-serif"
        >
          GAMING
        </text>
      </svg>
    ),
  },
  {
    id: 'sexy',
    code: 'SEXY',
    name: 'AE SEXY',
    subtitle: 'BACCARAT',
    accent: '#F472B6',
    bgGradient: 'linear-gradient(145deg, #360b26 0%, #1d0c1b 60%, #051c22 100%)',
    borderColor: '#ec4899',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="AE Sexy Baccarat">
        <defs>
          <linearGradient id="sexyPink" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="35%" stopColor="#F472B6" />
            <stop offset="100%" stopColor="#DB2777" />
          </linearGradient>
        </defs>
        {/* AE Sexy glossy kiss/heart crown mark */}
        <g transform="translate(8, 8)">
          <circle cx="19" cy="19" r="17" fill="#4A0A2E" stroke="url(#sexyPink)" strokeWidth="2.2" />
          <path
            d="M19 30C19 30 8.5 23.2 8.5 16.5C8.5 12.8 11.4 10.5 14.5 10.5C16.6 10.5 18.2 11.8 19 13.4C19.8 11.8 21.4 10.5 23.5 10.5C26.6 10.5 29.5 12.8 29.5 16.5C29.5 23.2 19 30 19 30Z"
            fill="url(#sexyPink)"
          />
          <polygon points="15,10 19,5 23,10" fill="#FFE600" />
        </g>
        <text
          x="52"
          y="31"
          fill="#FFFFFF"
          fontSize="21"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="0.8"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          AE <tspan fill="#F472B6">SEXY</tspan>
        </text>
        <text
          x="53"
          y="44"
          fill="#FBCFE8"
          fontSize="8.2"
          fontWeight="700"
          letterSpacing="2.8"
          fontFamily="Outfit, sans-serif"
        >
          BACCARAT
        </text>
      </svg>
    ),
  },
  {
    id: 'hacksaw',
    code: 'HACKSAW',
    name: 'HACKSAW',
    subtitle: 'GAMING',
    accent: '#23FFC8',
    bgGradient: 'linear-gradient(145deg, #0b2428 0%, #0d1619 60%, #041d24 100%)',
    borderColor: '#14b8a6',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Hacksaw Gaming">
        {/* Industrial saw-blade bar emblem */}
        <g transform="translate(8, 13)">
          <path
            d="M0 10L6 2L11 10L17 2L22 10L28 2L33 10V24H0V10Z"
            fill="#23FFC8"
          />
          <rect x="0" y="18" width="33" height="6" fill="#0B2428" />
          <line x1="2" y1="21" x2="31" y2="21" stroke="#23FFC8" strokeWidth="2" strokeDasharray="3 2" />
        </g>
        <text
          x="47"
          y="31"
          fill="#FFFFFF"
          fontSize="20.5"
          fontWeight="900"
          letterSpacing="0.8"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          HACK<tspan fill="#23FFC8">SAW</tspan>
        </text>
        <text
          x="48"
          y="43"
          fill="#99F6E4"
          fontSize="8.2"
          fontWeight="700"
          letterSpacing="3.5"
          fontFamily="Outfit, sans-serif"
        >
          GAMING
        </text>
      </svg>
    ),
  },
  {
    id: 'cq9',
    code: 'CQ9',
    name: 'CQ9',
    subtitle: 'GAMING',
    accent: '#FBBF24',
    bgGradient: 'linear-gradient(145deg, #2d1804 0%, #171109 60%, #051c22 100%)',
    borderColor: '#f59e0b',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="CQ9 Gaming">
        <defs>
          <linearGradient id="cq9Grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
        </defs>
        {/* CQ9 iconic angled ribbon & spark crest */}
        <g transform="translate(8, 9)">
          <rect x="0" y="0" width="36" height="36" rx="10" fill="url(#cq9Grad)" />
          <path
            d="M25.5 13C23.6 10.6 20.6 9.5 17.5 10C12.9 10.7 9.6 14.8 10 19.4C10.4 24 14.3 27.3 18.8 27C21.8 26.8 24.3 25.1 25.7 22.6"
            fill="none"
            stroke="#1C1917"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="19" cy="18.5" r="3.4" fill="#1C1917" />
          <line x1="21.2" y1="20.7" x2="27" y2="26.5" stroke="#1C1917" strokeWidth="3.6" strokeLinecap="round" />
        </g>
        <text
          x="52"
          y="32"
          fill="url(#cq9Grad)"
          fontSize="27"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="1"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          CQ9
        </text>
        <text
          x="53"
          y="44"
          fill="#FDE68A"
          fontSize="8.2"
          fontWeight="700"
          letterSpacing="2.8"
          fontFamily="Outfit, sans-serif"
        >
          GAMING
        </text>
      </svg>
    ),
  },
  {
    id: 'joker',
    code: 'JOKERGAMING',
    name: 'JOKER',
    subtitle: 'GAMING',
    accent: '#C084FC',
    bgGradient: 'linear-gradient(145deg, #270e3f 0%, #150b21 60%, #051c22 100%)',
    borderColor: '#9333ea',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Joker Gaming">
        <defs>
          <linearGradient id="jokerGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {/* Signature Joker 3-point jester hat crown */}
        <g transform="translate(8, 8)">
          <rect x="0" y="0" width="36" height="36" rx="10" fill="#4C1D95" stroke="#A855F7" strokeWidth="1.5" />
          <path d="M6 27L10 12L18 20L26 12L30 27Z" fill="url(#jokerGold)" />
          <circle cx="10" cy="10" r="2.8" fill="#F472B6" />
          <circle cx="18" cy="12" r="2.4" fill="#FFFFFF" />
          <circle cx="26" cy="10" r="2.8" fill="#F472B6" />
          <rect x="6" y="27" width="24" height="3.2" rx="1.6" fill="#C084FC" />
        </g>
        <text
          x="52"
          y="31"
          fill="#FFFFFF"
          fontSize="23"
          fontWeight="900"
          letterSpacing="1.2"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          JOK<tspan fill="#FACC15">ER</tspan>
        </text>
        <text
          x="53"
          y="44"
          fill="#D8B4FE"
          fontSize="8.2"
          fontWeight="700"
          letterSpacing="3.4"
          fontFamily="Outfit, sans-serif"
        >
          GAMING
        </text>
      </svg>
    ),
  },
  {
    id: 'redtiger',
    code: 'REDTIGER',
    name: 'RED TIGER',
    subtitle: 'GAMING',
    accent: '#F87171',
    bgGradient: 'linear-gradient(145deg, #320909 0%, #190a0a 60%, #051c22 100%)',
    borderColor: '#dc2626',
    logo: (
      <svg viewBox="0 0 180 54" className="w-full h-11" role="img" aria-label="Red Tiger Gaming">
        <defs>
          <linearGradient id="rtRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
          <linearGradient id="rtGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {/* Fierce angular Red Tiger shield crest */}
        <g transform="translate(8, 7)">
          <polygon points="18,1 35,8 30,29 18,38 6,29 1,8" fill="url(#rtRed)" stroke="url(#rtGold)" strokeWidth="1.6" />
          {/* Stylized tiger ears & eyes */}
          <path d="M8 10L13 15L9 19M28 10L23 15L27 19" stroke="url(#rtGold)" strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="11,20 16,22 12,24" fill="#FFE600" />
          <polygon points="25,20 20,22 24,24" fill="#FFE600" />
          <path d="M18 24L15 29L18 32L21 29Z" fill="url(#rtGold)" />
        </g>
        <text
          x="50"
          y="25"
          fill="#EF4444"
          fontSize="16"
          fontWeight="900"
          letterSpacing="2.2"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          RED
        </text>
        <text
          x="50"
          y="41"
          fill="#FFFFFF"
          fontSize="19.5"
          fontWeight="900"
          letterSpacing="1.6"
          fontFamily="Outfit, 'Arial Black', sans-serif"
        >
          TIGER
        </text>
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
      className="group relative flex items-center justify-center px-2.5 py-2 rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(0,0,0,0.45)] overflow-hidden cursor-pointer w-full h-[60px]"
      style={{
        background: provider.bgGradient,
        borderColor: `${provider.borderColor}70`,
      }}
      title={`${provider.name} — ${provider.subtitle}`}
    >
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 30% 50%, ${provider.borderColor}30, transparent 72%)`,
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
      <div className="relative z-10 w-full flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.03]">
        {provider.logo}
      </div>
    </button>
  );
};
