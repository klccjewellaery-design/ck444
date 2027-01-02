import React from 'react';
import { Award, CheckCircle2, Sparkles, TrendingUp } from 'lucide-react';

export interface ReferralTierInfo {
  id: string;
  level: number;
  name: string;
  nameBn: string;
  minActive: number;
  commissionBonus: number;
  perks: string[];
  perksBn: string[];
  accentFrom: string;
  accentTo: string;
  badgeColor: string;
  ringColor: string;
  crestPrimary: string;
  crestSecondary: string;
}

export function getReferralTiers(baseCommissionPercent = 35): ReferralTierInfo[] {
  const base = Math.max(15, Math.min(55, Math.round(baseCommissionPercent)));
  return [
    {
      id: 'bronze',
      level: 1,
      name: 'Bronze Scout',
      nameBn: 'ব্রোঞ্জ স্কাউট',
      minActive: 0,
      commissionBonus: Math.max(15, base - 10),
      perks: [
        'Instant referral link & QR code',
        'Per-friend signup bonus payout',
        `${Math.max(15, base - 10)}% net revenue share`,
      ],
      perksBn: [
        'তাৎক্ষণিক রেফারেল লিংক ও QR কোড',
        'প্রতি বন্ধুর সাইনআপে বোনাস',
        `${Math.max(15, base - 10)}% নেট রেভিনিউ কমিশন`,
      ],
      accentFrom: '#92400e',
      accentTo: '#d97706',
      badgeColor: '#fbbf24',
      ringColor: 'rgba(217, 119, 6, 0.45)',
      crestPrimary: '#f59e0b',
      crestSecondary: '#78350f',
    },
    {
      id: 'silver',
      level: 2,
      name: 'Silver Agent',
      nameBn: 'সিলভার এজেন্ট',
      minActive: 3,
      commissionBonus: Math.max(20, base - 5),
      perks: [
        'Daily auto-settlement to wallet',
        'Priority referral tracking stats',
        `${Math.max(20, base - 5)}% net revenue share`,
      ],
      perksBn: [
        'দৈনিক অটো কমিশন সেটেলমেন্ট',
        'অগ্রাধিকার রেফারেল ট্র্যাকিং',
        `${Math.max(20, base - 5)}% নেট রেভিনিউ কমিশন`,
      ],
      accentFrom: '#475569',
      accentTo: '#cbd5e1',
      badgeColor: '#e2e8f0',
      ringColor: 'rgba(203, 213, 225, 0.4)',
      crestPrimary: '#e2e8f0',
      crestSecondary: '#475569',
    },
    {
      id: 'gold',
      level: 3,
      name: 'Gold Ambassador',
      nameBn: 'গোল্ড অ্যাম্বাসেডর',
      minActive: 8,
      commissionBonus: base,
      perks: [
        'Zero-fee instant cashout priority',
        'Featured promo banner sharing',
        `${base}% net revenue share`,
      ],
      perksBn: [
        '০% ফি-তে দ্রুত ক্যাশআউট',
        'প্রোমো ব্যানার শেয়ার কিট',
        `${base}% নেট রেভিনিউ কমিশন`,
      ],
      accentFrom: '#b45309',
      accentTo: '#ffe600',
      badgeColor: '#ffe600',
      ringColor: 'rgba(255, 230, 0, 0.45)',
      crestPrimary: '#ffe600',
      crestSecondary: '#b45309',
    },
    {
      id: 'platinum',
      level: 4,
      name: 'Platinum Master',
      nameBn: 'প্লাটিনাম মাস্টার',
      minActive: 20,
      commissionBonus: Math.min(55, base + 5),
      perks: [
        'Dedicated VIP affiliate manager',
        'Weekly bonus boost campaigns',
        `${Math.min(55, base + 5)}% net revenue share`,
      ],
      perksBn: [
        'ডেডিকেটেড ভিআইপি ম্যানেজার',
        'সাপ্তাহিক বোনাস বুস্ট অফার',
        `${Math.min(55, base + 5)}% নেট রেভিনিউ কমিশন`,
      ],
      accentFrom: '#0e7490',
      accentTo: '#23ffc8',
      badgeColor: '#23ffc8',
      ringColor: 'rgba(35, 255, 200, 0.45)',
      crestPrimary: '#23ffc8',
      crestSecondary: '#0f766e',
    },
    {
      id: 'diamond',
      level: 5,
      name: 'Diamond Partner',
      nameBn: 'ডায়মন্ড পার্টনার',
      minActive: 50,
      commissionBonus: Math.min(60, base + 10),
      perks: [
        'Custom campaign landing perks',
        'Highest lifetime revenue tier',
        `${Math.min(60, base + 10)}% net revenue share`,
      ],
      perksBn: [
        'কাস্টম ক্যাম্পেইন সুবিধা',
        'সর্বোচ্চ আজীবন রেভিনিউ টিয়ার',
        `${Math.min(60, base + 10)}% নেট রেভিনিউ কমিশন`,
      ],
      accentFrom: '#4f46e5',
      accentTo: '#38bdf8',
      badgeColor: '#7dd3fc',
      ringColor: 'rgba(56, 189, 248, 0.5)',
      crestPrimary: '#7dd3fc',
      crestSecondary: '#4338ca',
    },
  ];
}

export function resolveReferralTier(activeCount: number, baseCommissionPercent = 35) {
  const tiers = getReferralTiers(baseCommissionPercent);
  let currentIndex = 0;
  for (let i = 0; i < tiers.length; i += 1) {
    if (activeCount >= tiers[i].minActive) {
      currentIndex = i;
    }
  }
  const current = tiers[currentIndex];
  const next = tiers[currentIndex + 1] || null;
  const progress = next
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            ((activeCount - current.minActive) / Math.max(1, next.minActive - current.minActive)) * 100
          )
        )
      )
    : 100;
  const remaining = next ? Math.max(0, next.minActive - activeCount) : 0;
  return { current, next, progress, remaining, tiers };
}

interface ReferralTierCardProps {
  activeReferrals: number;
  totalInvites: number;
  affiliateCommissionPercent?: number;
  compact?: boolean;
  isBangla: boolean;
}

export const ReferralTierCard: React.FC<ReferralTierCardProps> = ({
  activeReferrals,
  totalInvites,
  affiliateCommissionPercent = 35,
  compact = false,
  isBangla,
}) => {
  const { current, next, progress, remaining } = resolveReferralTier(
    activeReferrals,
    affiliateCommissionPercent
  );

  const progressScale = Math.max(0.02, Math.min(1, progress / 100));

  return (
    <div
      className="nj-tier-card relative overflow-hidden rounded-2xl border border-[#12737c] bg-gradient-to-br from-[#023841] via-[#012932] to-[#001d24] p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
      style={{ borderColor: current.ringColor }}
    >
      {/* Lightweight compositor-only shimmer sweep */}
      <div className="nj-tier-shimmer pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Lightweight 2D/3D inline SVG tier crest */}
          <div className="nj-tier-crest relative w-12 h-12 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]" aria-hidden="true">
              <defs>
                <linearGradient id={`crest-${current.id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={current.crestPrimary} />
                  <stop offset="100%" stopColor={current.crestSecondary} />
                </linearGradient>
              </defs>
              <path
                d="M32 4 L54 14 V31 C54 45.5 44.5 55.5 32 60 C19.5 55.5 10 45.5 10 31 V14 Z"
                fill={`url(#crest-${current.id})`}
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="2"
              />
              <path
                d="M32 11 L47 18 V30 C47 40.5 40.5 47.8 32 51.4 C23.5 47.8 17 40.5 17 30 V18 Z"
                fill="#00222a"
                fillOpacity="0.82"
              />
              <path
                d="M32 19 L35.2 26.8 L43.5 27.4 L37.1 32.8 L39.1 41 L32 36.4 L24.9 41 L26.9 32.8 L20.5 27.4 L28.8 26.8 Z"
                fill={current.crestPrimary}
              />
            </svg>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#23ffc8]">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isBangla ? `রেফারেল টিয়ার · লেভেল ${current.level}` : `Referral Tier · Level ${current.level}`}
              </span>
            </div>
            <h4
              className="text-base sm:text-lg font-black font-display leading-tight truncate"
              style={{ color: current.badgeColor }}
            >
              {isBangla ? current.nameBn : current.name}
            </h4>
            <p className="text-[11px] text-[#a4e8df] mt-0.5 tabular-nums">
              {isBangla
                ? `${activeReferrals} সক্রিয় · ${totalInvites} মোট আমন্ত্রণ`
                : `${activeReferrals} active · ${totalInvites} total invites`}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[10px] text-slate-300 block">
            {isBangla ? 'কমিশন রেট' : 'Rate'}
          </span>
          <span className="text-xl font-black font-mono text-[#ffe600] tabular-nums leading-none">
            {current.commissionBonus}%
          </span>
        </div>
      </div>

      {/* Compositor-only scaleX progress bar */}
      <div className="relative z-10 mt-3.5">
        <div className="flex items-center justify-between text-[11px] mb-1.5 gap-2">
          <span className="flex items-center gap-1 text-slate-200 font-semibold truncate">
            <TrendingUp className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
            {next
              ? isBangla
                ? `পরবর্তী স্তর: ${next.nameBn}`
                : `Next: ${next.name}`
              : isBangla
              ? 'সর্বোচ্চ স্তর অর্জিত!'
              : 'Max Tier Reached!'}
          </span>
          <span className="font-mono font-bold text-[#ffe600] tabular-nums shrink-0">
            {next
              ? `${activeReferrals}/${next.minActive} (${progress}%)`
              : `${progress}%`}
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[#00181f] border border-[#0c5d66] overflow-hidden">
          <div
            className="nj-tier-progress-fill h-full w-full rounded-full origin-left"
            style={{
              transform: `scaleX(${progressScale})`,
              background: `linear-gradient(90deg, ${current.accentFrom}, ${current.accentTo})`,
            }}
          />
        </div>
        {next && (
          <p className="mt-1.5 text-[10px] text-[#9bd8d0] tabular-nums">
            {isBangla
              ? `${next.nameBn} আনলক করতে আরও ${remaining} জন সক্রিয় বন্ধু প্রয়োজন।`
              : `${remaining} more active referral${remaining === 1 ? '' : 's'} to unlock ${next.name} (${next.commissionBonus}% share).`}
          </p>
        )}
      </div>

      {/* Perks list */}
      {!compact && (
        <div className="relative z-10 mt-3.5 pt-3 border-t border-[#0c5d66]/70">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#ffe600]" />
            <span>{isBangla ? 'বর্তমান টিয়ার সুবিধা' : 'Active Tier Perks'}</span>
          </div>
          <ul className="space-y-1.5">
            {(isBangla ? current.perksBn : current.perks).map((perk, idx) => (
              <li key={idx} className="flex items-center gap-2 text-xs text-[#e0fff7]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
