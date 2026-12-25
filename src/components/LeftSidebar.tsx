import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { CategoryId } from '../types';
import { sound } from '../utils/soundEffects';
import {
  HotGamesIcon,
  Slots777Icon,
  FavSlotsIcon,
  LiveCasinoIcon,
  CricketRealIcon,
  FishingRealIcon,
  MyGamesRealIcon,
  DailyWheelRealIcon,
  InviteFriendsRealIcon,
  OffersGiftRealIcon,
  RewardsRealIcon,
  RebateCoinsRealIcon,
  VipDiamondRealIcon,
  MissionsRealIcon,
  BDFlagRealIcon,
  AppDownloadRealIcon,
} from './RealIcons';

interface LeftSidebarProps {
  isOpenDesktop: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  onOpenInvite: () => void;
  onOpenPromos: () => void;
  onOpenRewards: (tab: 'rewards' | 'rebate' | 'missions' | 'history') => void;
  onOpenVip: () => void;
  onToggleLanguage: () => void;
  onOpenAppDownload: () => void;
  onOpenAdmin: () => void;
  isBangla: boolean;
  favoritesCount: number;
  rebateClaimable: number;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  isOpenDesktop,
  isOpenMobile,
  onCloseMobile,
  activeCategory,
  onSelectCategory,
  onOpenInvite,
  onOpenPromos,
  onOpenRewards,
  onOpenVip,
  onToggleLanguage,
  onOpenAppDownload,
  onOpenAdmin,
  isBangla,
  favoritesCount,
  rebateClaimable,
}) => {
  const handleCatClick = (cat: CategoryId) => {
    sound.playClick();
    onSelectCategory(cat);
    onCloseMobile();
  };

  const handleAction = (fn: () => void) => {
    sound.playClick();
    fn();
    onCloseMobile();
  };

  const rows: Array<{
    left: {
      id: CategoryId;
      labelBn: string;
      labelEn: string;
      icon: React.ReactNode;
      badge?: number;
      spinIcon?: boolean;
    };
    right: {
      key: string;
      labelBn: string;
      labelEn: string;
      icon: React.ReactNode;
      onClick: () => void;
      badge?: string;
    };
  }> = [
    {
      left: {
        id: 'hot',
        labelBn: 'হট গেমস',
        labelEn: 'Hot Games',
        icon: <HotGamesIcon className="w-7 h-7" />,
      },
      right: {
        key: 'invite',
        labelBn: 'বন্ধুদের আমন্ত্রণ',
        labelEn: 'Invite Friends',
        icon: <InviteFriendsRealIcon className="w-7 h-7" />,
        onClick: onOpenInvite,
      },
    },
    {
      left: {
        id: 'slots',
        labelBn: 'স্লট',
        labelEn: 'Slots',
        icon: <Slots777Icon className="w-7 h-7" />,
      },
      right: {
        key: 'offers',
        labelBn: 'অফার',
        labelEn: 'Offers',
        icon: <OffersGiftRealIcon className="w-7 h-7" />,
        onClick: onOpenPromos,
      },
    },
    {
      left: {
        id: 'favorites',
        labelBn: 'প্রিয় স্লট',
        labelEn: 'Fav Slots',
        icon: <FavSlotsIcon className="w-7 h-7" />,
        badge: favoritesCount > 0 ? favoritesCount : undefined,
      },
      right: {
        key: 'rewards',
        labelBn: 'আমার পুরস্কার',
        labelEn: 'My Rewards',
        icon: <RewardsRealIcon className="w-7 h-7" />,
        onClick: () => onOpenRewards('rewards'),
      },
    },
    {
      left: {
        id: 'live',
        labelBn: 'লাইভ ক্যাসিনো',
        labelEn: 'Live Casino',
        icon: <LiveCasinoIcon className="w-7 h-7" />,
      },
      right: {
        key: 'rebate',
        labelBn: 'বেট রিবেট',
        labelEn: 'Bet Rebate',
        icon: <RebateCoinsRealIcon className="w-7 h-7" />,
        onClick: () => onOpenRewards('rebate'),
        badge: rebateClaimable >= 1 ? `৳${Math.floor(rebateClaimable)}` : undefined,
      },
    },
    {
      left: {
        id: 'cricket',
        labelBn: 'ক্রিকেট গেম',
        labelEn: 'Cricket Games',
        icon: <CricketRealIcon className="w-7 h-7" />,
      },
      right: {
        key: 'vip',
        labelBn: 'ভিআইপি',
        labelEn: 'VIP',
        icon: <VipDiamondRealIcon className="w-7 h-7" />,
        onClick: onOpenVip,
      },
    },
    {
      left: {
        id: 'fishing',
        labelBn: 'ফিশিং',
        labelEn: 'Fishing',
        icon: <FishingRealIcon className="w-7 h-7" />,
      },
      right: {
        key: 'mission',
        labelBn: 'মিশন',
        labelEn: 'Missions',
        icon: <MissionsRealIcon className="w-7 h-7" />,
        onClick: () => onOpenRewards('missions'),
      },
    },
    {
      left: {
        id: 'my_games',
        labelBn: 'মাই গেমস',
        labelEn: 'My Games',
        icon: <MyGamesRealIcon className="w-7 h-7" />,
      },
      right: {
        key: 'lang',
        labelBn: 'বাংলা',
        labelEn: 'English',
        icon: <BDFlagRealIcon className="w-7 h-7" />,
        onClick: onToggleLanguage,
      },
    },
    {
      left: {
        id: 'daily_wheel',
        labelBn: 'ডেইলি হুইল',
        labelEn: 'Daily Wheel',
        icon: <DailyWheelRealIcon className="w-7 h-7 animate-ck-slow-spin" />,
        spinIcon: true,
      },
      right: {
        key: 'download',
        labelBn: 'অ্যাপ ডাউনলোড',
        labelEn: 'App Download',
        icon: <AppDownloadRealIcon className="w-7 h-7" />,
        onClick: onOpenAppDownload,
      },
    },
  ];

  const renderGridContent = () => (
    <div className="p-2.5 space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        {rows.map((row) => (
          <React.Fragment key={row.left.id}>
            {/* Left Category Tile with glossy 3D RealIcon */}
            <button
              onClick={() => handleCatClick(row.left.id)}
              className={`ck-tile-btn relative h-[78px] px-1.5 py-2 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer ${
                activeCategory === row.left.id ? 'active' : ''
              }`}
            >
              {row.left.badge !== undefined && (
                <span className="absolute top-1 right-1 z-10 px-1.5 rounded-full bg-rose-500 text-white text-[9px] font-mono font-black shadow">
                  {row.left.badge}
                </span>
              )}
              <div className="ck-tile-icon">{row.left.icon}</div>
              <span className="text-[11px] font-bold leading-tight line-clamp-2 drop-shadow-sm">
                {isBangla ? row.left.labelBn : row.left.labelEn}
              </span>
            </button>

            {/* Right Feature/Member Tile with glossy 3D RealIcon */}
            <button
              onClick={() => handleAction(row.right.onClick)}
              className="ck-tile-btn relative h-[78px] px-1.5 py-2 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer"
            >
              {row.right.badge && (
                <span className="absolute top-1 right-1 z-10 px-1.5 rounded bg-[#ffe600] text-[#002632] text-[9px] font-mono font-black shadow">
                  {row.right.badge}
                </span>
              )}
              <div className="ck-tile-icon">{row.right.icon}</div>
              <span className="text-[11px] font-bold leading-tight line-clamp-2 drop-shadow-sm">
                {isBangla ? row.right.labelBn : row.right.labelEn}
              </span>
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Admin Control Panel Tile */}
      <button
        onClick={() => handleAction(onOpenAdmin)}
        className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-800 via-rose-700 to-rose-800 hover:brightness-110 border border-rose-400/60 text-white text-xs font-black flex items-center justify-center gap-2 shadow-[0_3px_0_0_#590922] hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
      >
        <ShieldCheck className="w-4 h-4 text-[#ffe600]" />
        <span>{isBangla ? 'অ্যাডমিন কন্ট্রোল (A-Z)' : 'Admin Control Panel'}</span>
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky 2-Column Sidebar */}
      {isOpenDesktop && (
        <aside className="hidden lg:block w-[208px] shrink-0 bg-gradient-to-b from-[#002e35]/95 to-[#001d24]/98 border-r border-[#0b5d66] sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto no-scrollbar">
          {renderGridContent()}
        </aside>
      )}

      {/* Mobile / Tablet Slide-out Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[240px] max-w-[85vw] h-full bg-gradient-to-b from-[#002e35] to-[#001d24] border-r-2 border-[#0e747e] overflow-y-auto shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="px-3.5 py-3 bg-[#003a38] border-b border-[#0e747e] flex items-center justify-between">
              <span className="text-sm font-black text-[#ffe600] font-display">
                CK44 | PRO
              </span>
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#05444d]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderGridContent()}
          </aside>
        </div>
      )}
    </>
  );
};
