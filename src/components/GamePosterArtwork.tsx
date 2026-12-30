import React from 'react';
import type { GameItem } from '../types';

type PosterTheme =
  | 'ocean'
  | 'dragon'
  | 'monkey'
  | 'gothic'
  | 'retro'
  | 'egypt'
  | 'thunder'
  | 'sweet'
  | 'wealth'
  | 'beast'
  | 'warrior'
  | 'space'
  | 'cards'
  | 'wheel'
  | 'dice'
  | 'sports'
  | 'lottery'
  | 'fire'
  | 'magic'
  | 'classic777';

interface ThemePalette {
  top: string;
  mid: string;
  bottom: string;
  glow: string;
  accent: string;
  accent2: string;
  ink: string;
}

const THEME_PALETTES: Record<PosterTheme, ThemePalette[]> = {
  ocean: [
    { top: '#0c4a6e', mid: '#082f49', bottom: '#02131f', glow: '#38bdf8', accent: '#7dd3fc', accent2: '#fbbf24', ink: '#082f49' },
    { top: '#115e59', mid: '#0c3b47', bottom: '#031922', glow: '#2dd4bf', accent: '#5eead4', accent2: '#facc15', ink: '#042f2e' },
    { top: '#1e3a8a', mid: '#0f274c', bottom: '#040f24', glow: '#60a5fa', accent: '#93c5fd', accent2: '#fb923c', ink: '#172554' },
  ],
  dragon: [
    { top: '#7f1d1d', mid: '#3b0a12', bottom: '#120307', glow: '#ef4444', accent: '#fde047', accent2: '#fb7185', ink: '#450a0a' },
    { top: '#065f46', mid: '#14322b', bottom: '#041411', glow: '#10b981', accent: '#fcd34d', accent2: '#34d399', ink: '#022c22' },
    { top: '#7c2d12', mid: '#3d150b', bottom: '#140603', glow: '#f97316', accent: '#fef08a', accent2: '#ef4444', ink: '#431407' },
  ],
  monkey: [
    { top: '#365314', mid: '#1a2e0b', bottom: '#071104', glow: '#84cc16', accent: '#facc15', accent2: '#4ade80', ink: '#1a2e05' },
    { top: '#78350f', mid: '#3b1c0b', bottom: '#140903', glow: '#f59e0b', accent: '#bef264', accent2: '#fde047', ink: '#451a03' },
  ],
  gothic: [
    { top: '#581c4f', mid: '#260b27', bottom: '#0a030f', glow: '#e11d48', accent: '#fda4af', accent2: '#c084fc', ink: '#3b0764' },
    { top: '#4c1d95', mid: '#1e103d', bottom: '#080414', glow: '#a855f7', accent: '#f43f5e', accent2: '#e9d5ff', ink: '#1e1b4b' },
    { top: '#6b1224', mid: '#260812', bottom: '#0b0206', glow: '#f43f5e', accent: '#fde68a', accent2: '#fb7185', ink: '#4c0519' },
  ],
  retro: [
    { top: '#9d174d', mid: '#3b0c46', bottom: '#100422', glow: '#f472b6', accent: '#fde047', accent2: '#22d3ee', ink: '#500724' },
    { top: '#0e7490', mid: '#4c1d95', bottom: '#13072b', glow: '#22d3ee', accent: '#fb7185', accent2: '#fde047', ink: '#164e63' },
    { top: '#c2410c', mid: '#581c4f', bottom: '#16061b', glow: '#fb923c', accent: '#fef08a', accent2: '#f472b6', ink: '#431407' },
  ],
  egypt: [
    { top: '#92400e', mid: '#451f0a', bottom: '#160903', glow: '#f59e0b', accent: '#fef08a', accent2: '#2dd4bf', ink: '#451a03' },
    { top: '#713f12', mid: '#2f1a10', bottom: '#0e0a0c', glow: '#eab308', accent: '#38bdf8', accent2: '#fde047', ink: '#422006' },
  ],
  thunder: [
    { top: '#1d4ed8', mid: '#1e1b4b', bottom: '#07081c', glow: '#60a5fa', accent: '#fde047', accent2: '#38bdf8', ink: '#1e1b4b' },
    { top: '#3730a3', mid: '#172554', bottom: '#050b1d', glow: '#818cf8', accent: '#fef08a', accent2: '#67e8f9', ink: '#172554' },
  ],
  sweet: [
    { top: '#be185d', mid: '#5b1448', bottom: '#1c061d', glow: '#f472b6', accent: '#fde047', accent2: '#67e8f9', ink: '#500724' },
    { top: '#047857', mid: '#134e4a', bottom: '#071b24', glow: '#34d399', accent: '#fb7185', accent2: '#fde047', ink: '#022c22' },
    { top: '#d97706', mid: '#881337', bottom: '#230512', glow: '#fbbf24', accent: '#a7f3d0', accent2: '#fbcfe8', ink: '#4c0519' },
  ],
  wealth: [
    { top: '#065f46', mid: '#093129', bottom: '#02120f', glow: '#10b981', accent: '#fde047', accent2: '#6ee7b7', ink: '#022c22' },
    { top: '#854d0e', mid: '#3b2408', bottom: '#120a02', glow: '#facc15', accent: '#fef08a', accent2: '#fb923c', ink: '#422006' },
    { top: '#1e3a8a', mid: '#1e1b4b', bottom: '#070918', glow: '#38bdf8', accent: '#fde047', accent2: '#f8fafc', ink: '#172554' },
  ],
  beast: [
    { top: '#9a3412', mid: '#42160a', bottom: '#140603', glow: '#f97316', accent: '#fde047', accent2: '#fca5a5', ink: '#431407' },
    { top: '#334155', mid: '#0f172a', bottom: '#020617', glow: '#38bdf8', accent: '#e2e8f0', accent2: '#f59e0b', ink: '#0f172a' },
    { top: '#4d7c0f', mid: '#1f360d', bottom: '#081204', glow: '#a3e635', accent: '#fef08a', accent2: '#fb923c', ink: '#1a2e05' },
  ],
  warrior: [
    { top: '#475569', mid: '#1e293b', bottom: '#080e1a', glow: '#94a3b8', accent: '#f59e0b', accent2: '#f87171', ink: '#0f172a' },
    { top: '#7f1d1d', mid: '#2c1518', bottom: '#0e0708', glow: '#f87171', accent: '#fcd34d', accent2: '#cbd5e1', ink: '#450a0a' },
  ],
  space: [
    { top: '#312e81', mid: '#0f172a', bottom: '#020617', glow: '#22d3ee', accent: '#a78bfa', accent2: '#fde047', ink: '#0f172a' },
    { top: '#0f766e', mid: '#172554', bottom: '#030712', glow: '#2dd4bf', accent: '#f472b6', accent2: '#fef08a', ink: '#042f2e' },
  ],
  cards: [
    { top: '#065f46', mid: '#0a2f26', bottom: '#02120e', glow: '#34d399', accent: '#fde047', accent2: '#f87171', ink: '#022c22' },
    { top: '#881337', mid: '#3b0a1f', bottom: '#11030b', glow: '#fb7185', accent: '#fef08a', accent2: '#ffffff', ink: '#4c0519' },
  ],
  wheel: [
    { top: '#9d174d', mid: '#33122a', bottom: '#0e0611', glow: '#f43f5e', accent: '#fde047', accent2: '#34d399', ink: '#4c0519' },
    { top: '#0f766e', mid: '#0c2c38', bottom: '#041219', glow: '#2dd4bf', accent: '#facc15', accent2: '#fb7185', ink: '#042f2e' },
  ],
  dice: [
    { top: '#b45309', mid: '#3d1c0c', bottom: '#120804', glow: '#fbbf24', accent: '#fef08a', accent2: '#38bdf8', ink: '#451a03' },
    { top: '#1d4ed8', mid: '#12224a', bottom: '#040a1a', glow: '#60a5fa', accent: '#fde047', accent2: '#f472b6', ink: '#172554' },
  ],
  sports: [
    { top: '#047857', mid: '#064e3b', bottom: '#021a14', glow: '#4ade80', accent: '#fde047', accent2: '#e2e8f0', ink: '#022c22' },
    { top: '#0369a1', mid: '#0f2f46', bottom: '#03111c', glow: '#38bdf8', accent: '#a3e635', accent2: '#facc15', ink: '#082f49' },
  ],
  lottery: [
    { top: '#b45309', mid: '#50182b', bottom: '#15060f', glow: '#f59e0b', accent: '#fef08a', accent2: '#38bdf8', ink: '#451a03' },
    { top: '#6d28d9', mid: '#31124f', bottom: '#10041e', glow: '#a78bfa', accent: '#facc15', accent2: '#fb7185', ink: '#2e1065' },
  ],
  fire: [
    { top: '#b91c1c', mid: '#54130b', bottom: '#160402', glow: '#f97316', accent: '#fef08a', accent2: '#fb7185', ink: '#450a0a' },
    { top: '#c2410c', mid: '#451408', bottom: '#140502', glow: '#facc15', accent: '#fdba74', accent2: '#ef4444', ink: '#431407' },
  ],
  magic: [
    { top: '#5b21b6', mid: '#231048', bottom: '#0a0418', glow: '#c084fc', accent: '#fde047', accent2: '#67e8f9', ink: '#2e1065' },
    { top: '#0e7490', mid: '#1e1b4b', bottom: '#070618', glow: '#38bdf8', accent: '#f0abfc', accent2: '#fef08a', ink: '#1e1b4b' },
  ],
  classic777: [
    { top: '#991b1b', mid: '#3b0b12', bottom: '#120307', glow: '#f59e0b', accent: '#fef08a', accent2: '#f87171', ink: '#450a0a' },
    { top: '#1e3a8a', mid: '#151c3d', bottom: '#050816', glow: '#60a5fa', accent: '#fde047', accent2: '#34d399', ink: '#172554' },
    { top: '#0f766e', mid: '#112936', bottom: '#031017', glow: '#2dd4bf', accent: '#fcd34d', accent2: '#fb923c', ink: '#042f2e' },
  ],
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getGameMonogram(title: string): string {
  const words = title
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'NJ';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function detectTheme(game: GameItem, hash: number): PosterTheme {
  const t = `${game.title} ${game.id}`.toLowerCase();
  if (/sea|league|submarine|ocean|aqua|coral|mermaid|kraken|pearl|anchor|wave|shark|whale|octopus|reef|deep|atlantis|poseidon|piranha/.test(t)) return 'ocean';
  if (/dragon|phoenix|jade|dynasty|emperor|lotus|koi|panda|bamboo|china|mahjong|orient|ming|yin|yang|samurai|lantern/.test(t)) return 'dragon';
  if (/monkey|ape|gorilla|kong|jungle|banana|safari|tiki|tribal|aztec|maya|inca|temple|totem|shaman|amazon/.test(t)) return 'monkey';
  if (/blood|vampire|dracula|gothic|witch|horror|haunt|ghost|demon|devil|skull|dark|shadow|curse|undead|zombie|phantom|nightmare|werewolf|fang|grave/.test(t)) return 'gothic';
  if (/girl|lady|queen|princess|glamour|fame|oscar|cinema|hollywood|showtime|vegas|elvis|retro|disco|rock|jazz|guitar|vinyl|music|1960|1950|1970|1980|80s|party|funky|dance|dj|pop|cabaret/.test(t)) return 'retro';
  if (/book of|pharaoh|egypt|cleopatra|anubis|\bra\b|sphinx|pyramid|scarab|mummy|tomb|desert|nile|nefertiti/.test(t)) return 'egypt';
  if (/zeus|olympus|thunder|lightning|thor|storm|titan|athena|medusa|hercules|sparta|greek|valkyrie|odin|hades|apollo/.test(t)) return 'thunder';
  if (/candy|sweet|sugar|fruit|berry|cherry|guava|mango|melon|lemon|honey|cake|donut|jam|bonanza|gummy|peach|apple|orange|grape|strawberry/.test(t)) return 'sweet';
  if (/wolf|tiger|lion|bear|buffalo|bull|eagle|falcon|rhino|leopard|panther|cobra|snake|horse|mustang|dragonfly|fox|owl|dog|cat|kitty|hound|stallion|jaguar|crow|raven|phoenix/.test(t)) return 'beast';
  if (/viking|knight|sword|blade|warrior|ninja|combat|fight|battle|mafia|gangster|bandit|outlaw|cowboy|sheriff|bounty|pirate|gun|revolver|sniper|heist|hero|sinners|war/.test(t)) return 'warrior';
  if (/space|astro|galaxy|cosmic|planet|alien|orbit|rocket|jet|aviator|crash|fly|pilot|comet|meteor|starlight|nova|lunar|solar|mars|nebula|eclipse/.test(t)) return 'space';
  if (/poker|blackjack|baccarat|teen\s*patti|andar|bahar|rummy|hold'?em|spade|heart|bridge|solitaire/.test(t)) return 'cards';
  if (/roulette|wheel|crazy\s*time|monopoly|mega\s*ball|dream\s*catcher|spin/.test(t)) return 'wheel';
  if (/dice|sic\s*bo|craps|ludo|7up|7\s*up|domino/.test(t)) return 'dice';
  if (/cricket|football|soccer|goal|cup|match|tennis|basketball|golf|race|derby|boxer|sport|penalty|wicket|baseball|hockey|kickoff/.test(t)) return 'sports';
  if (/lottery|lotto|keno|bingo|scratch|draw|wingo/.test(t)) return 'lottery';
  if (/fire|flame|blaze|volcano|inferno|magma|chili|pepper|spicy|lava|burn|hot\s*spin|sun/.test(t)) return 'fire';
  if (/magic|wizard|fairy|elf|spell|genie|lamp|aladdin|wonderland|mystic|tarot|unicorn|crystal\s*ball|enchant|sorcer|star/.test(t)) return 'magic';
  if (/777|lucky\s*7|\b7\s+[a-z]|triple|classic|bell|bar|diamond|gem|ruby|emerald/.test(t)) return 'classic777';
  if (/gold|cash|coin|bank|vault|money|rich|million|jackpot|treasure|wealth|fortune|royal|king|prince|crown|jewel|piggy|friend/.test(t)) return 'wealth';

  if (game.category === 'fishing') return 'ocean';
  if (game.category === 'live') return hash % 2 === 0 ? 'cards' : 'wheel';
  if (game.category === 'poker' || game.category === 'my_games') return hash % 2 === 0 ? 'cards' : 'dice';
  if (game.category === 'crash') return 'space';
  if (game.category === 'sports' || game.category === 'cricket') return 'sports';
  if (game.category === 'lottery') return 'lottery';

  const fallbackPool: PosterTheme[] = [
    'wealth', 'dragon', 'thunder', 'magic', 'fire', 'classic777', 'egypt', 'beast', 'sweet', 'space', 'retro', 'warrior',
  ];
  return fallbackPool[hash % fallbackPool.length];
}

const renderBackdropPattern = (patternIdx: number, color: string, safeId: string) => {
  switch (patternIdx) {
    case 0:
      // Sunburst rays
      return (
        <g opacity="0.14" transform="translate(150 155)">
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="0,0 -18,-210 18,-210"
              fill={color}
              transform={`rotate(${i * 30})`}
            />
          ))}
        </g>
      );
    case 1:
      // Concentric arcane rings
      return (
        <g fill="none" stroke={color} opacity="0.2">
          <circle cx="150" cy="155" r="76" strokeWidth="1.5" strokeDasharray="8 6" />
          <circle cx="150" cy="155" r="108" strokeWidth="1" />
          <circle cx="150" cy="155" r="142" strokeWidth="1.2" strokeDasharray="3 9" />
          <line x1="150" y1="22" x2="150" y2="288" strokeWidth="0.8" opacity="0.6" />
          <line x1="18" y1="155" x2="282" y2="155" strokeWidth="0.8" opacity="0.6" />
        </g>
      );
    case 2:
      // Diagonal satin light beams
      return (
        <g opacity="0.12">
          <polygon points="-20,60 110,-20 165,-20 -20,180" fill={color} />
          <polygon points="90,400 320,80 320,155 155,400" fill={color} />
          <polygon points="10,400 220,0 245,0 38,400" fill="#ffffff" opacity="0.35" />
        </g>
      );
    case 3:
      // Diamond lattice frame
      return (
        <g fill="none" stroke={color} opacity="0.18" strokeWidth="1.3">
          <polygon points="150,24 276,155 150,286 24,155" />
          <polygon points="150,52 248,155 150,258 52,155" strokeDasharray="6 6" />
          <rect x="20" y="20" width="260" height="360" rx="16" strokeWidth="1" opacity="0.5" />
        </g>
      );
    case 4:
      // Flowing contour waves
      return (
        <g fill="none" stroke={color} strokeWidth="1.6" opacity="0.18">
          <path d="M-10 95 Q75 55 150 95 T310 95" />
          <path d="M-10 140 Q75 100 150 140 T310 140" />
          <path d="M-10 185 Q75 145 150 185 T310 185" />
          <path d="M-10 230 Q75 190 150 230 T310 230" />
          <path d="M-10 275 Q75 235 150 275 T310 275" />
        </g>
      );
    case 5:
      // Subtle angled perspective grid
      return (
        <g opacity="0.16" stroke={color} strokeWidth="1">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={`h-${i}`} x1="0" y1={60 + i * 52} x2="300" y2={60 + i * 52} />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={`v-${i}`} x1={30 + i * 48} y1="0" x2={30 + i * 48} y2="400" />
          ))}
        </g>
      );
    case 6:
      // Halftone corner dots
      return (
        <g fill={color} opacity="0.2">
          {Array.from({ length: 5 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, c) => (
              <circle
                key={`${safeId}-d-${r}-${c}`}
                cx={44 + c * 53}
                cy={42 + r * 54}
                r={Math.max(1.2, 3.8 - Math.hypot(c - 2, r - 2) * 0.85)}
              />
            ))
          )}
        </g>
      );
    default:
      // Framed arch crest
      return (
        <g fill="none" stroke={color} opacity="0.2" strokeWidth="1.5">
          <path d="M40 315 V135 A110 110 0 0 1 260 135 V315" />
          <path d="M58 300 V142 A92 92 0 0 1 242 142 V300" strokeDasharray="5 5" />
        </g>
      );
  }
};

const renderThemeCenterEmblem = (
  theme: PosterTheme,
  palette: ThemePalette,
  monogram: string,
  hash: number
) => {
  const { accent, accent2, ink } = palette;
  const variant = (hash >>> 7) % 3;
  switch (theme) {
    case 'ocean':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <circle r="64" fill="#041e30" stroke={accent} strokeWidth="3.5" />
            <path d="M0 -48 V40 M-26 -28 V-4 C-26 8 -14 14 0 14 C14 14 26 8 26 -4 V-28" fill="none" stroke={accent2} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="0,-58 -8,-40 8,-40" fill={accent} />
            <polygon points="-26,-42 -33,-24 -19,-24" fill={accent2} />
            <polygon points="26,-42 19,-24 33,-24" fill={accent2} />
            <circle cx="0" cy="40" r="7" fill={accent} />
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <circle r="66" fill="#06283d" stroke={accent} strokeWidth="5" />
          <circle r="54" fill="none" stroke={accent2} strokeWidth="2" strokeDasharray="6 6" opacity="0.7" />
          <path d="M-40 16 Q-20 0 0 16 T40 16 V42 Q0 58 -40 42 Z" fill={accent} opacity="0.3" />
          <path d="M0 -34 V26 M-22 -12 H22 M-28 8 C-28 28 -14 34 0 34 C14 34 28 28 28 8" fill="none" stroke={accent2} strokeWidth="6" strokeLinecap="round" />
          <circle cx="0" cy="-38" r="7" fill="none" stroke={accent2} strokeWidth="4" />
          <circle cx="-30" cy="-24" r="4" fill="#e0f2fe" opacity="0.8" />
          <circle cx="32" cy="-14" r="6" fill="#e0f2fe" opacity="0.55" />
        </g>
      );
    case 'dragon':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <circle r="64" fill="#1b0709" stroke={accent} strokeWidth="4" />
            <path d="M-48 -24 H48 M-38 -24 L-48 -40 H48 L38 -24 M-28 -24 V42 M28 -24 V42 M-42 6 H42" fill="none" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="0" cy="-4" r="14" fill={accent2} stroke="#fffbeb" strokeWidth="2" />
            <text y="34" textAnchor="middle" fill={accent} fontSize="18" fontWeight="900" fontFamily="Outfit, sans-serif">{monogram}</text>
          </g>
        );
      }
      if (variant === 2) {
        return (
          <g transform="translate(150 156)">
            <rect x="-56" y="-56" width="112" height="112" rx="26" transform="rotate(45)" fill="#1c0b0e" stroke={accent} strokeWidth="3.5" />
            <path d="M0 -46 C18 -20 44 -6 36 22 C28 40 8 44 0 28 C-8 44 -28 40 -36 22 C-44 -6 -18 -20 0 -46 Z" fill={accent2} opacity="0.92" stroke="#fffbeb" strokeWidth="2.5" />
            <circle cx="0" cy="4" r="11" fill={accent} />
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <polygon points="0,-72 62,-36 62,36 0,72 -62,36 -62,-36" fill="#1c0d0d" stroke={accent} strokeWidth="4" />
          <path d="M-40 14 C-38 -26, 2 -48, 36 -28 C48 -20, 46 2, 24 8 C6 12, -10 -4, -22 10 C-30 20, -14 42, 16 36" fill="none" stroke={accent} strokeWidth="9" strokeLinecap="round" />
          <path d="M-38 14 C-36 -24, 2 -44, 34 -26" fill="none" stroke={accent2} strokeWidth="3" strokeLinecap="round" />
          <circle cx="14" cy="-12" r="14" fill={accent2} stroke="#fffbeb" strokeWidth="2.5" />
          <circle cx="10" cy="-16" r="4" fill="#ffffff" opacity="0.85" />
        </g>
      );
    case 'monkey':
      return (
        <g transform="translate(150 156)">
          <rect x="-54" y="-62" width="108" height="124" rx="22" fill="#1c2a10" stroke={accent} strokeWidth="4" />
          <path d="M-36 -26 L-10 -42 L10 -42 L36 -26 L28 24 L0 44 L-28 24 Z" fill={accent2} opacity="0.92" />
          <circle cx="-14" cy="-8" r="8" fill={ink} />
          <circle cx="14" cy="-8" r="8" fill={ink} />
          <circle cx="-14" cy="-8" r="3" fill={accent} />
          <circle cx="14" cy="-8" r="3" fill={accent} />
          <path d="M-18 18 Q0 30 18 18" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M-44 -48 Q0 -76 44 -48" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'gothic':
      return (
        <g transform="translate(150 156)">
          <circle r="66" fill="#180719" stroke={accent2} strokeWidth="3" opacity="0.95" />
          <path d="M12 -46 A48 48 0 1 0 38 36 A36 36 0 1 1 12 -46 Z" fill={accent} />
          <polygon points="0,-24 10,-6 28,-6 14,6 20,24 0,14 -20,24 -14,6 -28,-6 -10,-6" fill={accent2} opacity="0.9" transform="translate(18 6) scale(0.7)" />
          <path d="M-42 36 Q-12 20 0 42 Q12 20 42 36" fill="none" stroke={accent} strokeWidth="3" opacity="0.7" />
        </g>
      );
    case 'retro':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <polygon points="0,-68 58,-18 36,54 -36,54 -58,-18" fill="#18122b" stroke={accent} strokeWidth="4" strokeLinejoin="round" />
            <polygon points="0,-46 38,-12 22,36 -22,36 -38,-12" fill={accent2} opacity="0.88" />
            <polygon points="0,-24 18,-6 10,18 -10,18 -18,-6" fill="#ffffff" opacity="0.35" />
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <circle r="66" fill="#111827" stroke={accent} strokeWidth="4" />
          <circle r="50" fill="none" stroke="#475569" strokeWidth="1.8" />
          <circle r="40" fill="none" stroke={accent2} strokeWidth="1.6" strokeDasharray="18 8" />
          <circle r="28" fill="none" stroke="#64748b" strokeWidth="1.4" />
          <circle r="22" fill={accent} />
          <circle r="6" fill="#111827" />
          <polygon points="48,-62 54,-46 70,-46 57,-36 62,-20 48,-30 34,-20 39,-36 26,-46 42,-46" fill={accent2} />
        </g>
      );
    case 'egypt':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <circle r="64" fill="#2c1608" stroke={accent} strokeWidth="4" />
            <ellipse cx="0" cy="4" rx="34" ry="42" fill={accent2} stroke="#fffbeb" strokeWidth="2.5" />
            <path d="M-46 -10 Q-20 -36 0 -22 Q20 -36 46 -10" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <circle cx="0" cy="-26" r="10" fill={accent} />
          </g>
        );
      }
      return (
        <g transform="translate(150 158)">
          <polygon points="0,-64 70,50 -70,50" fill="#2c1608" stroke={accent} strokeWidth="4.5" strokeLinejoin="round" />
          <polygon points="0,-42 42,36 -42,36" fill={accent} opacity="0.22" />
          <path d="M-32 4 Q0 -22 32 4 Q0 30 -32 4 Z" fill="none" stroke={accent} strokeWidth="4" />
          <circle cx="0" cy="4" r="10" fill={accent2} stroke="#fffbeb" strokeWidth="2" />
          <circle cx="0" cy="4" r="4" fill={ink} />
        </g>
      );
    case 'thunder':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <polygon points="0,-68 60,-34 60,34 0,68 -60,34 -60,-34" fill="#172554" stroke={accent} strokeWidth="4" />
            <path d="M-24 -30 H24 L-12 6 H22 L-18 46" fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="50" fill="none" stroke={accent2} strokeWidth="2" strokeDasharray="6 8" opacity="0.6" />
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <circle r="64" fill="#172554" stroke={accent2} strokeWidth="3.5" opacity="0.9" />
          <polygon points="10,-62 -30,6 -2,6 -16,64 36,-10 6,-10" fill={accent} stroke="#fffbeb" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M-54 -20 L-38 -12 M40 -26 L56 -16 M-48 34 L-32 28" stroke={accent2} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'sweet':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <circle r="60" fill={accent2} stroke="#fffbeb" strokeWidth="4" />
            <circle r="44" fill={accent} />
            <circle r="28" fill="#fb7185" />
            <circle r="12" fill="#fffbeb" />
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <circle cx="-26" cy="14" r="28" fill={accent2} stroke="#fffbeb" strokeWidth="3" />
          <circle cx="28" cy="10" r="26" fill={accent} stroke="#fffbeb" strokeWidth="3" />
          <circle cx="0" cy="-22" r="30" fill="#fb7185" stroke="#fffbeb" strokeWidth="3.5" />
          <circle cx="-10" cy="-32" r="8" fill="#ffffff" opacity="0.45" />
          <circle cx="-34" cy="4" r="6" fill="#ffffff" opacity="0.4" />
          <circle cx="20" cy="0" r="6" fill="#ffffff" opacity="0.4" />
          <path d="M0 -52 C8 -68 24 -70 28 -58 C18 -54 10 -48 0 -52 Z" fill="#4ade80" />
        </g>
      );
    case 'beast':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <circle r="64" fill="#1c1917" stroke={accent} strokeWidth="4.5" />
            <path d="M-42 -26 L-18 -50 L0 -28 L18 -50 L42 -26 L34 32 L0 52 L-34 32 Z" fill={accent2} stroke="#fffbeb" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="-16" cy="-4" r="6.5" fill={ink} />
            <circle cx="16" cy="-4" r="6.5" fill={ink} />
            <polygon points="0,8 -8,20 8,20" fill={ink} />
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <polygon points="0,-68 58,-28 46,48 0,72 -46,48 -58,-28" fill="#1c1917" stroke={accent} strokeWidth="4" />
          <path d="M-32 -28 L-10 38 M0 -38 L2 42 M32 -28 L14 38" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <path d="M-34 -18 L-14 32 M30 -18 L12 32" stroke={accent2} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'warrior':
      return (
        <g transform="translate(150 156)">
          <path d="M-54 -48 L54 48 M54 -48 L-54 48" stroke="#e2e8f0" strokeWidth="10" strokeLinecap="round" />
          <path d="M-54 -48 L54 48 M54 -48 L-54 48" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <polygon points="0,-54 42,-28 34,26 0,54 -34,26 -42,-28" fill="#1e293b" stroke={accent} strokeWidth="4" />
          <text y="12" textAnchor="middle" fill={accent} fontSize="34" fontWeight="900" fontFamily="Outfit, sans-serif">
            {monogram}
          </text>
        </g>
      );
    case 'space':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <circle r="38" fill={accent2} stroke="#fffbeb" strokeWidth="3" />
            <ellipse cx="0" cy="0" rx="76" ry="20" fill="none" stroke={accent} strokeWidth="5" transform="rotate(-18)" />
            <circle cx="-38" cy="-38" r="5" fill="#fffbeb" />
            <circle cx="46" cy="-24" r="3.5" fill={accent} />
            <text y="10" textAnchor="middle" fill={ink} fontSize="22" fontWeight="900" fontFamily="Outfit, sans-serif">{monogram}</text>
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <circle r="50" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="8 6" opacity="0.65" />
          <ellipse cx="0" cy="0" rx="74" ry="22" fill="none" stroke={accent2} strokeWidth="3.5" transform="rotate(-22)" />
          <path d="M-24 22 L28 -30 L12 24 L-2 8 Z" fill={accent2} stroke="#fffbeb" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="-38" cy="-34" r="5" fill="#fffbeb" />
          <circle cx="48" cy="24" r="4" fill={accent} />
        </g>
      );
    case 'cards':
      return (
        <g transform="translate(150 156)">
          <g transform="translate(-28 -44) rotate(-14)">
            <rect width="62" height="90" rx="9" fill="#fffdf7" stroke={accent} strokeWidth="2.5" />
            <text x="10" y="25" fill="#e11d48" fontSize="20" fontWeight="900">A</text>
            <path d="M31 38 C31 32 21 32 21 40 C21 49 31 55 31 60 C31 55 41 49 41 40 C41 32 31 32 31 38Z" fill="#e11d48" />
          </g>
          <g transform="translate(-14 -50) rotate(12)">
            <rect width="64" height="92" rx="9" fill="#fffdf7" stroke={accent} strokeWidth="2.5" />
            <text x="10" y="26" fill="#0f172a" fontSize="20" fontWeight="900">K</text>
            <polygon points="32,38 45,54 32,70 19,54" fill="#0f172a" />
          </g>
        </g>
      );
    case 'wheel':
      return (
        <g transform="translate(150 156)">
          <circle r="64" fill="#111827" stroke={accent} strokeWidth="6" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path
              key={i}
              d="M0 0 L0 -58 A58 58 0 0 1 41 -41 Z"
              fill={i % 2 === 0 ? accent2 : '#1e293b'}
              opacity={i % 2 === 0 ? 0.9 : 0.95}
              transform={`rotate(${i * 45})`}
            />
          ))}
          <circle r="18" fill={accent} stroke="#fffbeb" strokeWidth="3" />
          <polygon points="0,-72 -9,-54 9,-54" fill="#fffbeb" />
        </g>
      );
    case 'dice':
      return (
        <g transform="translate(150 156)">
          <g transform="translate(-44 -22) rotate(-14)">
            <rect width="54" height="54" rx="12" fill="#fffbeb" stroke={accent} strokeWidth="3" />
            <circle cx="16" cy="16" r="5" fill="#dc2626" />
            <circle cx="38" cy="38" r="5" fill="#dc2626" />
            <circle cx="27" cy="27" r="5" fill="#dc2626" />
          </g>
          <g transform="translate(0 -32) rotate(14)">
            <rect width="54" height="54" rx="12" fill={accent} stroke="#fffbeb" strokeWidth="3" />
            <circle cx="16" cy="16" r="4.5" fill={ink} />
            <circle cx="38" cy="16" r="4.5" fill={ink} />
            <circle cx="16" cy="38" r="4.5" fill={ink} />
            <circle cx="38" cy="38" r="4.5" fill={ink} />
          </g>
        </g>
      );
    case 'sports':
      return (
        <g transform="translate(150 156)">
          <ellipse rx="72" ry="48" fill="none" stroke={accent2} strokeWidth="2.5" opacity="0.55" />
          <circle r="44" fill="#fffbeb" stroke={accent} strokeWidth="5" />
          <polygon points="0,-20 18,-6 11,16 -11,16 -18,-6" fill={ink} />
          <path d="M0 -20 V-42 M18 -6 L40 -14 M11 16 L24 36 M-11 16 L-24 36 M-18 -6 L-40 -14" stroke={ink} strokeWidth="3.2" />
        </g>
      );
    case 'lottery':
      return (
        <g transform="translate(150 156)">
          <circle cx="-32" cy="-18" r="24" fill="#ef4444" stroke="#fffbeb" strokeWidth="3" />
          <text x="-32" y="-10" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900">{(hash % 9) + 1}</text>
          <circle cx="30" cy="-24" r="24" fill={accent} stroke="#fffbeb" strokeWidth="3" />
          <text x="30" y="-16" textAnchor="middle" fill={ink} fontSize="22" fontWeight="900">{((hash >> 3) % 9) + 1}</text>
          <circle cx="0" cy="24" r="28" fill="#10b981" stroke="#fffbeb" strokeWidth="3.5" />
          <text x="0" y="33" textAnchor="middle" fill="#ffffff" fontSize="25" fontWeight="900">{((hash >> 6) % 9) + 1}</text>
        </g>
      );
    case 'fire':
      return (
        <g transform="translate(150 158)">
          <path d="M0 -68 C22 -36 52 -16 46 24 C42 52 22 66 0 66 C-22 66 -42 52 -46 24 C-52 -12 -22 -24 -12 -46 C-8 -30 4 -24 0 -68 Z" fill={accent2} stroke={accent} strokeWidth="3.5" />
          <path d="M0 -24 C12 -6 24 6 20 26 C18 40 10 48 0 48 C-10 48 -18 40 -20 26 C-24 10 -8 0 0 -24 Z" fill={accent} />
        </g>
      );
    case 'magic':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <polygon points="0,-64 48,-24 30,52 -30,52 -48,-24" fill="#1e1b4b" stroke={accent} strokeWidth="3.5" />
            <circle cx="0" cy="-6" r="24" fill={accent2} stroke="#fffbeb" strokeWidth="2.5" />
            <text y="2" textAnchor="middle" fill={ink} fontSize="20" fontWeight="900" fontFamily="Outfit, sans-serif">{monogram}</text>
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <circle r="56" fill="#1e1b4b" stroke={accent} strokeWidth="3.5" />
          <polygon points="0,-48 12,-12 48,0 12,12 0,48 -12,12 -48,0 -12,-12" fill={accent2} stroke="#fffbeb" strokeWidth="2" />
          <circle r="14" fill={accent} />
        </g>
      );
    case 'classic777':
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <polygon points="0,-68 18,-20 68,-20 28,12 44,62 0,32 -44,62 -28,12 -68,-20 -18,-20" fill={accent} stroke="#fffbeb" strokeWidth="3.5" strokeLinejoin="round" />
            <text y="16" textAnchor="middle" fill={ink} fontSize="42" fontWeight="900" fontFamily="Outfit, sans-serif">7</text>
          </g>
        );
      }
      return (
        <g transform="translate(150 158)">
          <rect x="-66" y="-44" width="132" height="88" rx="16" fill="#111827" stroke={accent} strokeWidth="4" />
          <line x1="-22" y1="-40" x2="-22" y2="40" stroke="#334155" strokeWidth="2" />
          <line x1="22" y1="-40" x2="22" y2="40" stroke="#334155" strokeWidth="2" />
          <text x="-44" y="18" textAnchor="middle" fill={accent} fontSize="48" fontWeight="900" fontFamily="Outfit, sans-serif">7</text>
          <text x="0" y="20" textAnchor="middle" fill={accent2} fontSize="54" fontWeight="900" fontFamily="Outfit, sans-serif">7</text>
          <text x="44" y="18" textAnchor="middle" fill={accent} fontSize="48" fontWeight="900" fontFamily="Outfit, sans-serif">7</text>
        </g>
      );
    case 'wealth':
    default:
      if (variant === 1) {
        return (
          <g transform="translate(150 156)">
            <path d="M-56 26 L-44 -34 L-16 -4 L0 -46 L16 -4 L44 -34 L56 26 Z" fill={accent} stroke="#fffbeb" strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="-56" y="28" width="112" height="20" rx="8" fill={accent2} stroke="#fffbeb" strokeWidth="2.5" />
            <text y="14" textAnchor="middle" fill={ink} fontSize="22" fontWeight="900" fontFamily="Outfit, sans-serif">{monogram}</text>
          </g>
        );
      }
      if (variant === 2) {
        return (
          <g transform="translate(150 156)">
            <circle r="58" fill="#111827" stroke={accent} strokeWidth="5" />
            <circle r="44" fill={accent2} stroke={accent} strokeWidth="2.5" />
            <text y="14" textAnchor="middle" fill={ink} fontSize="36" fontWeight="900" fontFamily="Outfit, sans-serif">৳</text>
          </g>
        );
      }
      return (
        <g transform="translate(150 156)">
          <polygon points="0,-64 58,-18 36,52 -36,52 -58,-18" fill={accent} stroke="#fffbeb" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="0,-44 38,-12 22,36 -22,36 -38,-12" fill="#ffffff" opacity="0.22" />
          <text y="12" textAnchor="middle" fill={ink} fontSize="30" fontWeight="900" fontFamily="Outfit, sans-serif">
            {monogram}
          </text>
        </g>
      );
  }
};

function wrapTitleLines(raw: string): string[] {
  const words = String(raw || 'CASINO GAME')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) return ['NAGODJET'];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= 13) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w.length > 14 ? `${w.slice(0, 13)}…` : w;
      if (lines.length >= 2) break;
    }
  }
  if (current && lines.length < 3) lines.push(current);
  return lines.slice(0, 3);
}

export const GamePosterArtwork: React.FC<{ game: GameItem }> = ({ game }) => {
  const seed = `${game.gameCode || game.id}-${game.title}`;
  const hash = hashString(seed);
  const safeId = `gp-${hash.toString(36)}`;
  const theme = detectTheme(game, hash);
  const palettes = THEME_PALETTES[theme];
  const palette = palettes[hash % palettes.length];
  const patternIdx = (hash >>> 4) % 8;
  const monogram = getGameMonogram(game.title);
  const titleLines = wrapTitleLines(game.title);
  const providerLabel = String(game.provider || game.providerCode || 'STUDIO')
    .trim()
    .toUpperCase()
    .slice(0, 18);

  const cx = 36 + ((hash >>> 8) % 28);
  const cy = 24 + ((hash >>> 12) % 20);
  const longestLen = Math.max(...titleLines.map((l) => l.length), 6);
  const fontSize = longestLen >= 12 ? 23 : longestLen >= 9 ? 26 : 30;
  const lineGap = fontSize + 5;
  const blockStartY = titleLines.length === 1 ? 286 : titleLines.length === 2 ? 270 : 254;

  return (
    <svg
      viewBox="0 0 300 400"
      className="absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-500"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${safeId}-bg`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="48%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.bottom} />
        </linearGradient>
        <radialGradient id={`${safeId}-glow`} cx={`${cx}%`} cy={`${cy}%`} r="66%">
          <stop offset="0%" stopColor={palette.glow} stopOpacity="0.52" />
          <stop offset="55%" stopColor={palette.glow} stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${safeId}-plaque`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#040b14" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#02060d" stopOpacity="0.96" />
        </linearGradient>
      </defs>

      <rect width="300" height="400" fill={`url(#${safeId}-bg)`} />
      <rect width="300" height="400" fill={`url(#${safeId}-glow)`} />

      {renderBackdropPattern(patternIdx, palette.accent, safeId)}

      {/* Subtle metallic poster border */}
      <rect
        x="10"
        y="10"
        width="280"
        height="380"
        rx="14"
        fill="none"
        stroke={palette.accent}
        strokeWidth="1.2"
        strokeOpacity="0.32"
      />

      {/* Atmospheric upper studio emblem crest */}
      <g transform="translate(150 128) scale(0.9) translate(-150 -156)">
        <circle cx="150" cy="156" r="80" fill={palette.glow} opacity="0.18" />
        <circle cx="150" cy="156" r="70" fill="none" stroke={palette.accent} strokeWidth="1.3" opacity="0.35" />
        <g opacity="0.88">
          {renderThemeCenterEmblem(theme, palette, monogram, hash)}
        </g>
      </g>

      {/* Lower casino marquee title plaque */}
      <path
        d="M16 218 L284 218 L284 374 Q284 384 274 384 L26 384 Q16 384 16 374 Z"
        fill={`url(#${safeId}-plaque)`}
      />
      <line x1="28" y1="224" x2="272" y2="224" stroke={palette.accent} strokeWidth="1.5" strokeOpacity="0.65" />
      <circle cx="150" cy="224" r="4" fill={palette.accent} />

      {/* Studio name pill */}
      <text
        x="150"
        y="246"
        textAnchor="middle"
        fill={palette.accent2}
        fontSize="11"
        fontWeight="800"
        letterSpacing="2.2"
        fontFamily="Outfit, sans-serif"
      >
        {providerLabel}
      </text>

      {/* Bold multi-line game marquee title */}
      {titleLines.map((line, i) => (
        <text
          key={i}
          x="150"
          y={blockStartY + i * lineGap}
          textAnchor="middle"
          fill="#fffbeb"
          stroke="#020617"
          strokeWidth="3.2"
          paintOrder="stroke"
          fontSize={fontSize}
          fontWeight="900"
          letterSpacing="0.4"
          fontFamily="Outfit, sans-serif"
        >
          {line}
        </text>
      ))}

      <line x1="68" y1="364" x2="232" y2="364" stroke={palette.accent} strokeWidth="1" strokeOpacity="0.45" />
    </svg>
  );
};

