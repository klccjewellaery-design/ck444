import React from 'react';
import {
  Home,
  Gift,
  PlusCircle,
  Sparkles,
  Award,
  Headphones,
  ShieldCheck,
  FileText,
  Scale,
} from 'lucide-react';
import { sound } from '../utils/soundEffects';

export type FooterNavKey = 'home' | 'offers' | 'deposit' | 'spin' | 'rewards';

interface AnimatedFooterNavProps {
  activeKey?: FooterNavKey;
  isBangla: boolean;
  onSelectHome: () => void;
  onOpenOffers: () => void;
  onOpenDeposit: () => void;
  onOpenSpin: () => void;
  onOpenRewards: () => void;
  onOpenSupport: () => void;
}

export const AnimatedFooterNav: React.FC<AnimatedFooterNavProps> = ({
  activeKey = 'home',
  isBangla,
  onSelectHome,
  onOpenOffers,
  onOpenDeposit,
  onOpenSpin,
  onOpenRewards,
  onOpenSupport,
}) => {
  const items: Array<{
    key: FooterNavKey;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    accentClass: string;
    featured?: boolean;
    onClick: () => void;
  }> = [
    {
      key: 'home',
      label: isBangla ? 'হোম' : 'Home',
      subtitle: isBangla ? 'গেম লবি' : 'Game Lobby',
      icon: <Home className="w-5 h-5" />,
      accentClass: 'text-[#23ffc8]',
      onClick: onSelectHome,
    },
    {
      key: 'offers',
      label: isBangla ? 'অফার' : 'Offers',
      subtitle: isBangla ? 'চলমান বোনাস' : 'Bonus Deals',
      icon: <Gift className="w-5 h-5" />,
      accentClass: 'text-amber-300',
      onClick: onOpenOffers,
    },
    {
      key: 'deposit',
      label: isBangla ? 'ডিপোজিট' : 'Deposit',
      subtitle: isBangla ? 'তাৎক্ষণিক পে' : 'Instant Pay',
      icon: <PlusCircle className="w-6 h-6 stroke-[2.4]" />,
      accentClass: 'text-[#ffe600]',
      featured: true,
      onClick: onOpenDeposit,
    },
    {
      key: 'spin',
      label: isBangla ? 'স্পিন' : 'Spin',
      subtitle: isBangla ? 'লাকি হুইল' : 'Lucky Wheel',
      icon: <Sparkles className="w-5 h-5" />,
      accentClass: 'text-yellow-300',
      onClick: onOpenSpin,
    },
    {
      key: 'rewards',
      label: isBangla ? 'পুরস্কার' : 'Rewards',
      subtitle: isBangla ? 'রিবেট ও মিশন' : 'Rebate & VIP',
      icon: <Award className="w-5 h-5" />,
      accentClass: 'text-emerald-300',
      onClick: onOpenRewards,
    },
  ];

  return (
    <nav
      aria-label={isBangla ? 'ফুটার প্রধান নেভিগেশন' : 'Footer primary navigation'}
      className="rounded-2xl bg-[#00232b]/90 border border-[#0e636c] p-3 sm:p-4 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
    >
      <div className="nj-footer-nav-grid grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
        {items.map((item) => {
          const isActive = activeKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                sound.playClick();
                item.onClick();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`nj-footer-nav-item relative min-h-[60px] rounded-xl border px-3 py-2.5 flex items-center sm:flex-col justify-start sm:justify-center gap-2.5 sm:gap-1.5 text-left sm:text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer ${
                isActive ? 'is-active' : 'border-[#0c5660] bg-[#002d36]/80 hover:border-[#23ffc8]/70'
              } ${
                item.featured
                  ? 'col-span-2 sm:col-span-1 bg-gradient-to-b from-[#0b4d54] to-[#022a32] border-[#ffe600]/45'
                  : ''
              }`}
            >
              <span
                className={`nj-nav-icon w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  item.featured
                    ? 'bg-gradient-to-b from-[#ffe600] to-[#ffb800] text-[#421700] shadow-[0_4px_14px_rgba(255,200,0,0.35)]'
                    : `bg-[#001a21] border border-[#0f5e67] ${item.accentClass}`
                }`}
              >
                {item.icon}
              </span>
              <span className="min-w-0 flex flex-col">
                <span
                  className={`text-xs sm:text-[13px] font-black leading-tight ${
                    isActive || item.featured ? 'text-[#ffe600]' : 'text-white'
                  }`}
                >
                  {item.label}
                </span>
                <span className="text-[10px] text-[#9ad8d0] leading-tight truncate">
                  {item.subtitle}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="nj-footer-nav-indicator absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-gradient-to-r from-[#23ffc8] via-[#ffe600] to-[#23ffc8] origin-center"
              />
            </button>
          );
        })}
      </div>

      {/* Legal & Support Strip */}
      <div className="mt-3 pt-3 border-t border-[#094a52] flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-2 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5">
          <a
            href="#terms"
            className="inline-flex items-center gap-1 min-h-[32px] hover:text-[#ffe600] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded px-1 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#23ffc8]" />
            <span>{isBangla ? 'শর্তাবলী' : 'Terms'}</span>
          </a>
          <a
            href="#privacy"
            className="inline-flex items-center gap-1 min-h-[32px] hover:text-[#ffe600] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded px-1 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#23ffc8]" />
            <span>{isBangla ? 'গোপনীয়তা' : 'Privacy'}</span>
          </a>
          <a
            href="#responsible-gaming"
            className="inline-flex items-center gap-1 min-h-[32px] hover:text-[#ffe600] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded px-1 transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-[#23ffc8]" />
            <span>{isBangla ? 'দায়িত্বশীল গেমিং' : 'Responsible Gaming'}</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenSupport();
          }}
          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#00343d] hover:bg-[#054a56] border border-[#23ffc8]/40 text-[#23ffc8] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] transition-colors cursor-pointer"
        >
          <Headphones className="w-3.5 h-3.5" />
          <span>{isBangla ? '২৪/৭ লাইভ সাপোর্ট' : '24/7 Live Support'}</span>
        </button>
      </div>
    </nav>
  );
};
