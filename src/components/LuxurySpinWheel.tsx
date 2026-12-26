import React from 'react';
import { LUCKY_SPIN_SECTORS } from '../data/mockData';

interface LuxurySpinWheelProps {
  rotation: number;
  isSpinning: boolean;
  size?: 'md' | 'lg';
  onCenterClick?: () => void;
  disabled?: boolean;
  centerLabel?: string;
}

const SLICE_THEMES = [
  { fill: 'url(#wSliceEmerald)', stroke: '#f5d061', text: '#fff7d6', sub: '#6ee7b7' },
  { fill: 'url(#wSliceGold)', stroke: '#7c2d12', text: '#2e1000', sub: '#78350f' },
  { fill: 'url(#wSliceRuby)', stroke: '#fde047', text: '#fff7ed', sub: '#fda4af' },
  { fill: 'url(#wSliceTeal)', stroke: '#f5d061', text: '#ecfeff', sub: '#23ffc8' },
  { fill: 'url(#wSliceRoyal)', stroke: '#fde047', text: '#faf5ff', sub: '#d8b4fe' },
  { fill: 'url(#wSliceGold)', stroke: '#7c2d12', text: '#2e1000', sub: '#78350f' },
  { fill: 'url(#wSliceCrimson)', stroke: '#fde047', text: '#fff1f2', sub: '#fde68a' },
  { fill: 'url(#wSliceSapphire)', stroke: '#f5d061', text: '#eff6ff', sub: '#7dd3fc' },
];

/** Clean crisp inline artwork badge drawn inside each wheel wedge */
const WedgePrizeIcon: React.FC<{
  sector: (typeof LUCKY_SPIN_SECTORS)[number];
  cx: number;
  cy: number;
  angle: number;
}> = ({ sector, cx, cy, angle }) => {
  const isVip = sector.type === 'vip';
  const isJackpot = sector.type === 'cash' && sector.value >= 500;
  const isBigCash = sector.type === 'cash' && sector.value >= 100 && sector.value < 500;

  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${angle})`}>
      {isVip ? (
        /* Crown + Diamond emblem for VIP points */
        <g transform="scale(0.85)">
          <path
            d="M -6 3 L -7 -3 L -3 0 L 0 -5 L 3 0 L 7 -3 L 6 3 Z"
            fill="#fde047"
            stroke="#78350f"
            strokeWidth="0.7"
          />
          <rect x="-5.5" y="3.5" width="11" height="2" rx="0.8" fill="#f59e0b" />
          <circle cx="0" cy="-1.2" r="1.2" fill="#23ffc8" />
        </g>
      ) : isJackpot ? (
        /* Glowing Treasure Stack + Starburst for Mega Jackpot Cash */
        <g transform="scale(0.95)">
          <circle cx="0" cy="0" r="7" fill="#fef08a" opacity="0.28" />
          <rect x="-7" y="-2.5" width="14" height="7" rx="1.2" fill="#16a34a" stroke="#fef08a" strokeWidth="0.8" />
          <rect x="-5.5" y="-4" width="11" height="5" rx="1" fill="#22c55e" stroke="#dcfce7" strokeWidth="0.5" />
          <circle cx="0" cy="0.5" r="2.2" fill="#facc15" stroke="#713f12" strokeWidth="0.5" />
          <text x="0" y="1.7" fontSize="3.2" fontWeight="900" fill="#422006" textAnchor="middle">৳</text>
          <path d="M 0 -7 L 1 -5 L 3 -5 L 1.4 -3.8 L 2 -2 L 0 -3 L -2 -2 L -1.4 -3.8 L -3 -5 L -1 -5 Z" fill="#fef08a" />
        </g>
      ) : isBigCash ? (
        /* Crisp Green Cash Bundle + Coin */
        <g transform="scale(0.88)">
          <rect x="-6.5" y="-3.5" width="13" height="7" rx="1.2" fill="#15803d" stroke="#fde047" strokeWidth="0.7" />
          <rect x="-2" y="-3.5" width="4" height="7" fill="#fde047" opacity="0.85" />
          <circle cx="0" cy="0" r="1.9" fill="#f59e0b" />
          <text x="0" y="1.2" fontSize="2.8" fontWeight="900" fill="#fffbeb" textAnchor="middle">৳</text>
        </g>
      ) : (
        /* Stacked Shiny Gold Coins */
        <g transform="scale(0.88)">
          <ellipse cx="0" cy="3.2" rx="4.8" ry="1.8" fill="#b45309" />
          <ellipse cx="0" cy="1.6" rx="4.8" ry="1.8" fill="#f59e0b" stroke="#fef08a" strokeWidth="0.45" />
          <ellipse cx="0" cy="0" rx="4.8" ry="1.8" fill="#facc15" stroke="#fef9c3" strokeWidth="0.45" />
          <ellipse cx="0" cy="-1.6" rx="4.8" ry="1.8" fill="#fde047" stroke="#b45309" strokeWidth="0.45" />
          <text x="0" y="-0.6" fontSize="3.4" fontWeight="900" fill="#78350f" textAnchor="middle">৳</text>
        </g>
      )}
    </g>
  );
};

export const LuxurySpinWheel: React.FC<LuxurySpinWheelProps> = ({
  rotation,
  isSpinning,
  size = 'lg',
  onCenterClick,
  disabled = false,
  centerLabel = 'SPIN',
}) => {
  const dimClass =
    size === 'lg'
      ? 'w-[276px] h-[276px] sm:w-[328px] sm:h-[328px]'
      : 'w-[244px] h-[244px] sm:w-[276px] sm:h-[276px]';

  const count = LUCKY_SPIN_SECTORS.length;
  const angle = 360 / count;
  const bulbCount = 24;

  return (
    <div className={`relative ${dimClass} flex items-center justify-center select-none`}>
      {/* Ambient golden stage glow */}
      <div
        className={`pointer-events-none absolute -inset-4 rounded-full blur-2xl transition-opacity duration-500 ${
          isSpinning ? 'opacity-90' : 'opacity-50'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(255,214,68,0.38) 0%, rgba(35,255,200,0.18) 48%, transparent 72%)',
        }}
      />

      {/* Sculpted Golden Flapper Pointer at 12 o'clock */}
      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]">
        <svg viewBox="0 0 44 48" className="w-10 h-11 sm:w-11 sm:h-12" aria-hidden="true">
          <defs>
            <linearGradient id="pointerGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff7c2" />
              <stop offset="45%" stopColor="#f5b800" />
              <stop offset="100%" stopColor="#a14b00" />
            </linearGradient>
          </defs>
          <path
            d="M 22 45 L 7 15 C 5 8 11 2 22 2 C 33 2 39 8 37 15 Z"
            fill="url(#pointerGold)"
            stroke="#5e2a00"
            strokeWidth="2.4"
          />
          <circle cx="22" cy="14" r="6.5" fill="#e11d48" stroke="#fef08a" strokeWidth="2" />
          <circle cx="20" cy="12" r="2" fill="#fff1f2" opacity="0.85" />
        </svg>
      </div>

      {/* Outer Metallic Gold Marquee Bezel with LED bulbs */}
      <div
        className="relative w-full h-full rounded-full p-[11px] sm:p-[13px] shadow-[0_14px_45px_rgba(0,0,0,0.85),inset_0_2px_8px_rgba(255,244,180,0.65)]"
        style={{
          background:
            'conic-gradient(from 0deg, #9a5b00, #ffd859, #c47600, #fff0a8, #8c4f00, #ffcb3d, #9a5b00)',
        }}
      >
        {/* 24 Glowing LED Bezel Bulbs */}
        {Array.from({ length: bulbCount }).map((_, idx) => {
          const deg = (idx * 360) / bulbCount;
          const rad = ((deg - 90) * Math.PI) / 180;
          const left = 50 + 47.4 * Math.cos(rad);
          const top = 50 + 47.4 * Math.sin(rad);
          const isGoldBulb = idx % 2 === 0;
          return (
            <span
              key={idx}
              className={`absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none ${
                isSpinning ? 'animate-ping' : 'animate-pulse'
              }`}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                animationDuration: isSpinning ? '0.65s' : '1.6s',
                animationDelay: `${(idx % 4) * 0.18}s`,
                background: isGoldBulb ? '#fff9c4' : '#23ffc8',
                boxShadow: isGoldBulb
                  ? '0 0 8px #ffe600, 0 0 14px #f59e0b'
                  : '0 0 8px #23ffc8, 0 0 12px #10b981',
              }}
            />
          );
        })}

        {/* Rotating Inner Wheel Disc */}
        <div
          className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-[#592b00] shadow-inner transition-transform duration-[4500ms] ease-[cubic-bezier(0.12,0.92,0.22,1)]"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <defs>
              <radialGradient id="wSliceGold" cx="50%" cy="50%" r="55%">
                <stop offset="25%" stopColor="#f59e0b" />
                <stop offset="70%" stopColor="#ffd84d" />
                <stop offset="100%" stopColor="#b45309" />
              </radialGradient>
              <radialGradient id="wSliceEmerald" cx="50%" cy="50%" r="55%">
                <stop offset="20%" stopColor="#059669" />
                <stop offset="75%" stopColor="#065f46" />
                <stop offset="100%" stopColor="#022c22" />
              </radialGradient>
              <radialGradient id="wSliceRuby" cx="50%" cy="50%" r="55%">
                <stop offset="20%" stopColor="#e11d48" />
                <stop offset="75%" stopColor="#9f1239" />
                <stop offset="100%" stopColor="#4c0519" />
              </radialGradient>
              <radialGradient id="wSliceTeal" cx="50%" cy="50%" r="55%">
                <stop offset="20%" stopColor="#0d9488" />
                <stop offset="75%" stopColor="#115e59" />
                <stop offset="100%" stopColor="#042f2e" />
              </radialGradient>
              <radialGradient id="wSliceRoyal" cx="50%" cy="50%" r="55%">
                <stop offset="20%" stopColor="#7c3aed" />
                <stop offset="75%" stopColor="#5b21b6" />
                <stop offset="100%" stopColor="#2e1065" />
              </radialGradient>
              <radialGradient id="wSliceCrimson" cx="50%" cy="50%" r="55%">
                <stop offset="20%" stopColor="#dc2626" />
                <stop offset="75%" stopColor="#991b1b" />
                <stop offset="100%" stopColor="#450a0a" />
              </radialGradient>
              <radialGradient id="wSliceSapphire" cx="50%" cy="50%" r="55%">
                <stop offset="20%" stopColor="#0284c7" />
                <stop offset="75%" stopColor="#075985" />
                <stop offset="100%" stopColor="#082f49" />
              </radialGradient>
            </defs>

            {LUCKY_SPIN_SECTORS.map((sector, i) => {
              const startAngle = i * angle;
              const endAngle = (i + 1) * angle;
              const theme = SLICE_THEMES[i % SLICE_THEMES.length];

              const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
              const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
              const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
              const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);

              const midAngle = startAngle + angle / 2;
              const textRadius = 38;
              const iconRadius = 24.5;

              const tx = 50 + textRadius * Math.cos((Math.PI * (midAngle - 90)) / 180);
              const ty = 50 + textRadius * Math.sin((Math.PI * (midAngle - 90)) / 180);
              const ix = 50 + iconRadius * Math.cos((Math.PI * (midAngle - 90)) / 180);
              const iy = 50 + iconRadius * Math.sin((Math.PI * (midAngle - 90)) / 180);

              return (
                <g key={i}>
                  <path
                    d={`M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`}
                    fill={theme.fill}
                    stroke={theme.stroke}
                    strokeWidth="0.65"
                  />
                  {/* Metallic divider peg */}
                  <circle cx={x1} cy={y1} r="1" fill="#fff7c2" />

                  {/* Prize Artwork Icon */}
                  <WedgePrizeIcon sector={sector} cx={ix} cy={iy} angle={midAngle} />

                  {/* Bold Amount Label */}
                  <text
                    x={tx}
                    y={ty}
                    fill={theme.text}
                    fontSize={sector.label.length > 5 ? '4.4' : '5.2'}
                    fontWeight="900"
                    fontFamily="Outfit, sans-serif"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                  >
                    {sector.label}
                  </text>
                </g>
              );
            })}

            {/* Inner crisp ring */}
            <circle cx="50" cy="50" r="14.5" fill="none" stroke="#fef08a" strokeWidth="1" opacity="0.9" />
          </svg>
        </div>

        {/* Center 3D Metallic SPIN Hub Medallion */}
        <button
          type="button"
          onClick={onCenterClick}
          disabled={disabled || isSpinning}
          className="absolute inset-0 m-auto w-[72px] h-[72px] sm:w-[82px] sm:h-[82px] rounded-full border-[3px] border-[#fff7c2] shadow-[0_6px_22px_rgba(0,0,0,0.8),0_0_24px_rgba(255,214,68,0.55)] flex flex-col items-center justify-center transition-transform active:scale-95 disabled:cursor-default cursor-pointer z-20"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #fff7b2 0%, #fbbf24 38%, #c2410c 85%, #7c2d12 100%)',
          }}
        >
          <span className="text-[11px] sm:text-xs font-black text-[#3b0f00] tracking-wider leading-none font-display drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
            {isSpinning ? '•••' : centerLabel}
          </span>
          <span className="text-[8px] font-black text-[#7c2d12] tracking-widest mt-0.5 leading-none">
            NAGODJET
          </span>
        </button>
      </div>
    </div>
  );
};
