import React from 'react';

interface PaymentLogoProps {
  id: 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'USDT' | string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  variant?: 'inline' | 'banner' | 'square';
}

const BkashIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <circle cx="50" cy="50" r="49" fill="#E2136E" />
    {/* Exact origami bird silhouette matching official bKash emblem */}
    <polygon points="18,22 46,27 36,52" fill="#FFFFFF" />
    <polygon points="46,27 69,48 36,52" fill="#FCE7F3" />
    <polygon points="18,28 33,48 25,35" fill="#FFFFFF" />
    <polygon points="46,27 72,22 69,48" fill="#FFFFFF" opacity="0.92" />
    <polygon points="36,52 69,48 53,71" fill="#FFFFFF" />
    <polygon points="36,52 53,71 36,81" fill="#FCE7F3" />
    <polygon points="69,48 80,45 77,58" fill="#FFFFFF" />
    <polygon points="53,71 77,58 64,67" fill="#FFFFFF" opacity="0.9" />
    {/* Subtle crisp pink fold cuts */}
    <path
      d="M46 27L36 52M46 27L69 48M36 52L69 48M36 52L53 71M69 48L53 71"
      stroke="#E2136E"
      strokeWidth="1.6"
      fill="none"
    />
  </svg>
);

const NagadIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="nagadTileGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FF6B1A" />
        <stop offset="55%" stopColor="#F14712" />
        <stop offset="100%" stopColor="#D91B1B" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="96" height="96" rx="22" fill="url(#nagadTileGrad)" />
    {/* White curved flame/swoosh crest */}
    <path
      d="M36 16C24 22 18 35 20 49C22 65 36 74 52 72C66 70 76 58 76 44C76 32 68 24 58 20L52 29C60 31 66 37 66 45C66 55 58 62 49 62C39 62 31 54 31 44C31 35 36 27 44 22L36 16Z"
      fill="#FFFFFF"
    />
    <path d="M41 18L51 11L56 22L44 25Z" fill="#FFFFFF" />
    <path d="M54 20L66 13L69 25L57 27Z" fill="#FFFFFF" />
    <path d="M65 24L77 19L78 32L67 32Z" fill="#FFFFFF" />
    {/* Stylized runner mark inside ring */}
    <circle cx="48" cy="36" r="3.6" fill="#FFFFFF" />
    <path
      d="M42 42L50 40L56 46L61 45L61 48L54 49L50 45L47 52L53 56L51 60L45 55L42 60L39 58L43 51L43 44L38 45L37 42Z"
      fill="#FFFFFF"
    />
    <text
      x="50"
      y="88"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="21"
      fontWeight="900"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      নগদ
    </text>
  </svg>
);

const RocketIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <rect x="2" y="2" width="96" height="96" rx="18" fill="#8C248F" />
    {/* Diagonal crisp white paper plane rocket */}
    <polygon points="44,30 78,10 56,50 51,38" fill="#FFFFFF" />
    <polygon points="51,38 78,10 49,33" fill="#F3D9F7" />
    <polygon points="51,38 56,50 47,43" fill="#E9C2F0" />
    <text
      x="33"
      y="43"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="12"
      fontWeight="900"
      fontFamily="'Outfit', sans-serif"
      letterSpacing="0.4"
    >
      ROCKET
    </text>
    <text
      x="50"
      y="74"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="31"
      fontWeight="900"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      রকেট
    </text>
    <text
      x="50"
      y="87"
      textAnchor="middle"
      fill="#F5DDF7"
      fontSize="6.7"
      fontWeight="700"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      ডাচ্-বাংলা ব্যাংক মোবাইল ব্যাংকিং
    </text>
  </svg>
);

const UpayIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <rect x="2" y="2" width="96" height="96" rx="22" fill="#FFFFFF" />
    {/* Two interlocked U-shape yellow & blue figures matching official upay mark */}
    <circle cx="38" cy="20" r="7.5" fill="#FFD100" />
    <circle cx="62" cy="20" r="7.5" fill="#0052A5" />
    <path
      d="M31 30C31 44 37 51 50 51C63 51 69 44 69 30H56C56 36 53.5 39 50 39C46.5 39 44 36 44 30Z"
      fill="#0052A5"
    />
    <path
      d="M31 30C31 44 37 51 50 51L53 40C47 40 44 37 44 30Z"
      fill="#FFD100"
    />
    <circle cx="49.5" cy="44.5" r="5" fill="#FFD100" />
    <text
      x="50"
      y="67"
      textAnchor="middle"
      fill="#0F172A"
      fontSize="16.5"
      fontWeight="900"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      উপায়
    </text>
    <text
      x="35"
      y="76.5"
      textAnchor="middle"
      fill="#1E293B"
      fontSize="6.4"
      fontWeight="700"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      একটি UCB
    </text>
    <circle cx="52" cy="74" r="2.6" fill="#E11D48" />
    <circle cx="54.2" cy="76.2" r="2.1" fill="#94A3B8" />
    <text
      x="68"
      y="76.5"
      textAnchor="middle"
      fill="#1E293B"
      fontSize="6.4"
      fontWeight="700"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      প্রতিষ্ঠান
    </text>
    <rect x="14" y="81" width="72" height="12" rx="3" fill="#FFD100" />
    <text
      x="50"
      y="90.5"
      textAnchor="middle"
      fill="#0052A5"
      fontSize="10"
      fontWeight="900"
      fontFamily="'Noto Sans Bengali', sans-serif"
    >
      ভরসা
    </text>
  </svg>
);

const UsdtIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <rect x="2" y="2" width="96" height="96" rx="22" fill="#26A17B" />
    <path
      d="M27 25H73V36H56V44C69 44.6 78 47.4 78 51C78 54.6 69 57.4 56 58V78H44V58C31 57.4 22 54.6 22 51C22 47.4 31 44.6 44 44V36H27V25ZM50 55C62.5 55 71 53.1 71 50.8C71 48.5 62.5 46.6 50 46.6C37.5 46.6 29 48.5 29 50.8C29 53.1 37.5 55 50 55Z"
      fill="#FFFFFF"
    />
  </svg>
);

function getBrandMeta(normalized: string) {
  if (normalized.includes('bkash')) {
    return {
      key: 'bkash',
      name: 'bKash',
      bn: 'বিকাশ',
      accentText: 'text-[#ff7ab6]',
      borderCls: 'border-[#E2136E]/55 hover:border-[#ff5da2]',
      bgCls: 'from-[#3a0821] via-[#220718] to-[#00242c]',
      glowCls: 'hover:shadow-[0_0_20px_rgba(226,19,110,0.4)]',
      tag: 'Instant Pay',
      Icon: BkashIcon,
    };
  }
  if (normalized.includes('nagad')) {
    return {
      key: 'nagad',
      name: 'Nagad',
      bn: 'নগদ',
      accentText: 'text-[#ffb156]',
      borderCls: 'border-[#F14712]/55 hover:border-[#ff8c42]',
      bgCls: 'from-[#3d1706] via-[#241008] to-[#00242c]',
      glowCls: 'hover:shadow-[0_0_20px_rgba(241,71,18,0.4)]',
      tag: '0% Cashout',
      Icon: NagadIcon,
    };
  }
  if (normalized.includes('rocket')) {
    return {
      key: 'rocket',
      name: 'Rocket',
      bn: 'রকেট',
      accentText: 'text-[#e297ff]',
      borderCls: 'border-[#8C248F]/60 hover:border-[#c86dd7]',
      bgCls: 'from-[#2e0b31] via-[#1c0920] to-[#00242c]',
      glowCls: 'hover:shadow-[0_0_20px_rgba(140,36,143,0.45)]',
      tag: 'DBBL Mobile',
      Icon: RocketIcon,
    };
  }
  if (normalized.includes('upay')) {
    return {
      key: 'upay',
      name: 'upay',
      bn: 'উপায়',
      accentText: 'text-[#ffd100]',
      borderCls: 'border-[#0052A5]/65 hover:border-[#ffd100]',
      bgCls: 'from-[#062a50] via-[#041d36] to-[#00242c]',
      glowCls: 'hover:shadow-[0_0_20px_rgba(255,209,0,0.3)]',
      tag: 'UCB ভরসা',
      Icon: UpayIcon,
    };
  }
  return {
    key: 'usdt',
    name: 'USDT',
    bn: 'TRC-20',
    accentText: 'text-[#6df0c6]',
    borderCls: 'border-[#26A17B]/55 hover:border-[#4be0b1]',
    bgCls: 'from-[#06382b] via-[#03261d] to-[#00242c]',
    glowCls: 'hover:shadow-[0_0_20px_rgba(38,161,123,0.4)]',
    tag: 'Crypto Pay',
    Icon: UsdtIcon,
  };
}

export const PaymentLogo: React.FC<PaymentLogoProps> = ({
  id,
  size = 'md',
  showLabel = true,
  variant = 'inline',
}) => {
  const normalized = (id || '').toLowerCase();
  const brand = getBrandMeta(normalized);
  const { Icon } = brand;

  if (variant === 'square') {
    const dim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';
    return (
      <div className="inline-flex flex-col items-center gap-1 select-none">
        <Icon className={`${dim} rounded-xl shadow-md shrink-0`} />
        {showLabel && (
          <span className="text-[11px] font-black text-white leading-none">{brand.bn}</span>
        )}
      </div>
    );
  }

  if (variant === 'banner') {
    const iconDim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
    return (
      <div
        className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r ${brand.bgCls} border ${brand.borderCls} ${brand.glowCls} transition-all duration-200 select-none w-full`}
      >
        <Icon className={`${iconDim} shrink-0 drop-shadow-md`} />
        <div className="min-w-0 flex-1 text-left leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-black tracking-tight text-white truncate">
              {brand.name}
            </span>
            <span className={`text-[11px] font-bold ${brand.accentText} truncate`}>
              {brand.bn}
            </span>
          </div>
          <span className="text-[10px] font-medium text-slate-300 block truncate mt-0.5">
            {brand.tag}
          </span>
        </div>
      </div>
    );
  }

  const iconDim = size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textCls = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-sm' : 'text-[13px]';

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <Icon className={`${iconDim} shrink-0 drop-shadow-sm`} />
      {showLabel && (
        <div className="leading-none text-left">
          <span className={`${textCls} font-black tracking-tight text-white block`}>
            {brand.name}
          </span>
          <span className={`text-[10px] font-bold ${brand.accentText} block mt-0.5`}>
            {brand.bn}
          </span>
        </div>
      )}
    </div>
  );
};
