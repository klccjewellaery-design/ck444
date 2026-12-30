import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { CategoryId, SiteSettings } from '../types';
import { DEFAULT_CATEGORY_MENU } from '../data/mockData';
import { sound } from '../utils/soundEffects';
import {
  HotGamesIcon,
  Slots777Icon,
  FavSlotsIcon,
  LiveCasinoIcon,
  CricketRealIcon,
  FishingRealIcon,
  LotteryRealIcon,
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
  settings?: SiteSettings;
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
  settings,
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

  const sidebarIconMap: Record<string, React.ReactNode> = {
    hot: <HotGamesIcon className="w-7 h-7" />,
    slots: <Slots777Icon className="w-7 h-7" />,
    live: <LiveCasinoIcon className="w-7 h-7" />,
    cricket: <CricketRealIcon className="w-7 h-7" />,
    fishing: <FishingRealIcon className="w-7 h-7" />,
    lottery: <LotteryRealIcon className="w-7 h-7" />,
    my_games: <MyGamesRealIcon className="w-7 h-7" />,
    daily_wheel: <DailyWheelRealIcon className="w-7 h-7 animate-ck-slow-spin" />,
  };

  const activeMenu =
    Array.isArray(settings?.categoryMenu) && settings.categoryMenu.length > 0
      ? settings.categoryMenu.filter((c) => c.enabled !== false)
      : DEFAULT_CATEGORY_MENU;

  const leftTiles: Array<{
    id: CategoryId;
    labelBn: string;
    labelEn: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    ...activeMenu.slice(0, 2).map((m) => ({
      id: m.id,
      labelBn: m.labelBn,
      labelEn: m.labelEn,
      icon: sidebarIconMap[m.id] || <HotGamesIcon className="w-7 h-7" />,
    })),
    {
      id: 'favorites',
      labelBn: 'প্রিয় স্লট',
      labelEn: 'Fav Slots',
      icon: <FavSlotsIcon className="w-7 h-7" />,
      badge: favoritesCount > 0 ? favoritesCount : undefined,
    },
    ...activeMenu.slice(2).map((m) => ({
      id: m.id,
      labelBn: m.labelBn,
      labelEn: m.labelEn,
      icon: sidebarIconMap[m.id] || <HotGamesIcon className="w-7 h-7" />,
    })),
  ];

  const rightTiles = [
    {
      key: 'invite',
      labelBn: 'বন্ধুদের আমন্ত্রণ',
      labelEn: 'Invite Friends',
      icon: <InviteFriendsRealIcon className="w-7 h-7" />,
      onClick: onOpenInvite,
    },
    {
      key: 'offers',
      labelBn: 'অফার',
      labelEn: 'Offers',
      icon: <OffersGiftRealIcon className="w-7 h-7" />,
      onClick: onOpenPromos,
    },
    {
      key: 'rewards',
      labelBn: 'আমার পুরস্কার',
      labelEn: 'My Rewards',
      icon: <RewardsRealIcon className="w-7 h-7" />,
      onClick: () => onOpenRewards('rewards'),
    },
    {
      key: 'rebate',
      labelBn: 'বেট রিবেট',
      labelEn: 'Bet Rebate',
      icon: <RebateCoinsRealIcon className="w-7 h-7" />,
      onClick: () => onOpenRewards('rebate'),
      badge: rebateClaimable >= 1 ? `৳${Math.floor(rebateClaimable)}` : undefined,
    },
    {
      key: 'vip',
      labelBn: 'ভিআইপি',
      labelEn: 'VIP',
      icon: <VipDiamondRealIcon className="w-7 h-7" />,
      onClick: onOpenVip,
    },
    {
      key: 'mission',
      labelBn: 'মিশন',
      labelEn: 'Missions',
      icon: <MissionsRealIcon className="w-7 h-7" />,
      onClick: () => onOpenRewards('missions'),
    },
    {
      key: 'lang',
      labelBn: 'বাংলা',
      labelEn: 'English',
      icon: <BDFlagRealIcon className="w-7 h-7" />,
      onClick: onToggleLanguage,
    },
    {
      key: 'download',
      labelBn: 'অ্যাপ ডাউনলোড',
      labelEn: 'App Download',
      icon: <AppDownloadRealIcon className="w-7 h-7" />,
      onClick: onOpenAppDownload,
    },
  ];

  const rowCount = Math.max(leftTiles.length, rightTiles.length);
  const rows = Array.from({ length: rowCount }, (_, i) => ({
    left: leftTiles[i],
    right: rightTiles[i],
  }));

  const renderGridContent = () => (
    <div className="p-2.5 space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        {rows.map((row, idx) => (
          <React.Fragment key={row.left?.id || row.right?.key || idx}>
            {row.left ? (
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
            ) : (
              <div />
            )}

            {row.right ? (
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
            ) : (
              <div />
            )}
          </React.Fragment>
        ))}
      </div>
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
              <a
                href="https://nagodjet.com/"
                target="_blank"
                rel="noreferrer"
                className="flex flex-col leading-tight"
              >
                <span className="text-sm font-black text-[#ffe600] font-display">
                  NAGOD | JET
                </span>
                <span className="text-[9px] font-mono text-[#23ffc8]">
                  nagodjet.com
                </span>
              </a>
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
