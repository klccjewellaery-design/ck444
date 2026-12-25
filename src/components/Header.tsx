import React, { useState, useEffect } from 'react';
import {
  Menu,
  Eye,
  EyeOff,
  RotateCw,
  Plus,
  ArrowUpRight,
  User,
  ShieldCheck,
} from 'lucide-react';
import { SiteSettings, UserAccount } from '../types';
import { sound } from '../utils/soundEffects';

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
  isBangla,
}) => {
  const [showBalance, setShowBalance] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.siteLogoUrl]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    sound.playClick();
    onRefreshUser();
    setTimeout(() => setIsRefreshing(false), 700);
  };

  const showCustomLogo = Boolean(settings.siteLogoUrl?.trim()) && !logoFailed;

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
              src={settings.siteLogoUrl}
              alt={`${settings.brandLeft} ${settings.brandRight}`}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-7 sm:h-10 max-w-[100px] sm:max-w-[160px] object-contain"
            />
          ) : (
            <>
              <span className="text-lg sm:text-[26px] font-black tracking-tight bg-gradient-to-b from-[#ff9852] via-[#ff5e2b] to-[#d42c00] bg-clip-text text-transparent drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] font-display">
                {settings.brandLeft}
              </span>
              <span className="text-slate-400/70 text-sm sm:text-xl font-light mx-0.5">|</span>
              <span className="text-lg sm:text-[26px] font-black tracking-tight text-[#1fd655] drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] font-display">
                {settings.brandRight}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Right: Auth / Wallet / Admin Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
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

            {/* Admin Control Panel Button */}
            <button
              onClick={() => {
                sound.playClick();
                onOpenAdmin();
              }}
              className="px-2.5 py-1.5 sm:py-2 rounded-lg bg-rose-600/90 hover:bg-rose-500 border border-rose-400/50 text-white font-bold text-xs hidden md:flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0 transition-colors"
              title="Open A-to-Z Admin Control Panel"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isBangla ? 'অ্যাডমিন' : 'Admin'}</span>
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
                onOpenAdmin();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#05444d] border border-[#0b5d66] text-[#23ffc8] hover:text-white text-xs font-semibold hidden sm:flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Open Admin Control Panel"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
              <span>Admin</span>
            </button>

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
