import React, { useState, useEffect } from 'react';
import {
  Menu,
  Eye,
  EyeOff,
  RotateCw,
  Plus,
  ArrowUpRight,
  User,
} from 'lucide-react';
import { BroadcastNotification, SiteSettings, UserAccount, UserNotification } from '../types';
import { sound } from '../utils/soundEffects';
import { NagodJetLogo } from './NagodJetLogo';
import { NotificationBell } from './NotificationBell';
import { resolveHeaderLogoUrl } from '../config/brandLogo';

interface HeaderProps {
  user: UserAccount | null;
  settings: SiteSettings;
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  onOpenAdmin: () => void;
  onRefreshUser: () => void;
  notifications?: BroadcastNotification[];
  userNotifications?: UserNotification[];
  onMarkUserNotificationsRead?: () => void;
  isBangla: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  settings,
  onToggleSidebar,
  onGoHome,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenAuth,
  onOpenDashboard,
  onOpenAdmin,
  onRefreshUser,
  notifications = [],
  userNotifications = [],
  onMarkUserNotificationsRead,
  isBangla,
}) => {
  const [showBalance, setShowBalance] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const resolvedHeaderLogo = resolveHeaderLogoUrl(settings.siteLogoUrl);

  useEffect(() => {
    setLogoFailed(false);
  }, [resolvedHeaderLogo]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    sound.playClick();
    onRefreshUser();
    setTimeout(() => setIsRefreshing(false), 700);
  };

  const showCustomLogo = Boolean(resolvedHeaderLogo) && !logoFailed;

  return (
    <header className="sticky top-0 z-40 w-full h-14 sm:h-16 bg-[#00352f] border-b border-[#0a5b63] shadow-lg px-2 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-3 overflow-x-clip">
      {/* Left: Hamburger toggle + Brand Logo */}
      <div className="flex items-center gap-1 sm:gap-3 min-w-0 shrink-0">
        <button
          onClick={() => {
            sound.playClick();
            onToggleSidebar();
          }}
          className="p-1.5 sm:p-2 rounded-lg text-[#a4e8df] hover:text-white hover:bg-[#014a4f] transition-colors shrink-0"
          title="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onGoHome();
          }}
          className="flex items-center gap-0.5 sm:gap-1 select-none group cursor-pointer shrink-0"
        >
          {showCustomLogo ? (
            <img
              src={resolvedHeaderLogo}
              alt={`${settings.brandLeft} ${settings.brandRight}`}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-7 sm:h-10 max-w-[100px] sm:max-w-[160px] object-contain"
            />
          ) : (
            <NagodJetLogo
              brandLeft={settings.brandLeft || 'NAGOD'}
              brandRight={settings.brandRight || 'JET'}
              showDomain
            />
          )}
        </button>
      </div>

      {/* Right: Notifications / Auth / Wallet / Admin Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <NotificationBell
          notifications={notifications}
          userNotifications={userNotifications}
          onMarkUserNotificationsRead={onMarkUserNotificationsRead}
          isBangla={isBangla}
        />
        {user ? (
          <>
            {/* Balance Pill */}
            <div className="flex items-center bg-[#002229] border border-[#0b5d66] rounded-lg px-2 sm:px-2.5 py-0.5 sm:py-1 shadow-inner min-w-0">
              <div className="flex flex-col mr-1 sm:mr-2 leading-tight min-w-0">
                <span className="hidden xs:block sm:block text-[8px] sm:text-[9px] text-[#23ffc8] font-bold uppercase tracking-wider">
                  {isBangla ? 'ব্যালেন্স' : 'Balance'}
                </span>
                <span className="text-[11px] sm:text-sm font-mono font-black text-[#ffe600] whitespace-nowrap">
                  {showBalance ? `৳${user.balance.toLocaleString()}` : '••••'}
                </span>
              </div>
              <button
                onClick={() => setShowBalance(!showBalance)}
                className="p-0.5 sm:p-1 text-slate-400 hover:text-white shrink-0"
                title="Hide/Show Balance"
              >
                {showBalance ? <EyeOff className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              </button>
              <button
                onClick={handleRefresh}
                className={`p-0.5 sm:p-1 text-slate-400 hover:text-white shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
                title="Refresh Balance"
              >
                <RotateCw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

            {/* Deposit Button */}
            <button
              onClick={() => {
                sound.playClick();
                onOpenDeposit();
              }}
              className="ck-gold-btn px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs flex items-center gap-0.5 sm:gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
              <span>{isBangla ? 'ডিপোজিট' : 'Deposit'}</span>
            </button>

            {/* Withdraw Button */}
            <button
              onClick={() => {
                sound.playClick();
                onOpenWithdraw();
              }}
              className="ck-teal-btn px-3 py-1.5 sm:py-2 text-xs hidden sm:flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-[#ffe600]" />
              <span>{isBangla ? 'উত্তোলন' : 'Withdraw'}</span>
            </button>

            {/* Profile Dashboard Button */}
            <button
              onClick={() => {
                sound.playClick();
                onOpenDashboard();
              }}
              className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#064e57] to-[#02323a] border border-[#148a94] hover:border-[#ffe600] flex items-center justify-center text-[#23ffc8] hover:text-[#ffe600] shadow-md transition-all cursor-pointer shrink-0"
              title={isBangla ? `${user.username} — ড্যাশবোর্ড` : `${user.username} — Dashboard`}
            >
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#ffe600] text-[#421700] text-[8px] font-black flex items-center justify-center shadow">
                {user.vipLevel}
              </span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => {
                sound.playClick();
                onOpenAuth('login');
              }}
              className="ck-teal-btn px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm whitespace-nowrap shrink-0"
            >
              {isBangla ? 'লগইন' : 'Login'}
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onOpenAuth('register');
              }}
              className="ck-gold-btn px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm whitespace-nowrap shrink-0"
            >
              {isBangla ? 'নিবন্ধন' : 'Register'}
            </button>
          </>
        )}
      </div>
    </header>
  );
};
