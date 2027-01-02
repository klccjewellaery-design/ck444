import React, { useEffect, useState } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  RotateCw,
  RefreshCw,
  PlusCircle,
  ExternalLink,
  Wallet,
} from 'lucide-react';
import { GameItem } from '../types';

interface LiveGamePlayerProps {
  game: GameItem;
  launchUrl: string;
  userBalance: number;
  onRefreshBalance?: () => Promise<void> | void;
  onOpenDeposit?: () => void;
  onSwitchToLocalWallet?: () => void;
  onClose: () => void;
  isBangla: boolean;
}

export const LiveGamePlayerModal: React.FC<LiveGamePlayerProps> = ({
  game,
  launchUrl,
  userBalance,
  onRefreshBalance,
  onOpenDeposit,
  onSwitchToLocalWallet,
  onClose,
  isBangla,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [syncingBal, setSyncingBal] = useState(false);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);

  // Security check: only allow https/http game launch URLs in iframe
  const isSafeUrl = /^https?:\/\//i.test(launchUrl);

  useEffect(() => {
    if (frameLoaded) {
      setSlowLoad(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowLoad(true), 6000);
    return () => window.clearTimeout(timer);
  }, [frameLoaded, launchUrl, reloadNonce]);

  // Sync account balance immediately on mount, every 3s while playing, and on window focus
  useEffect(() => {
    if (!onRefreshBalance) return;
    void onRefreshBalance();
    const id = window.setInterval(() => {
      void onRefreshBalance();
    }, 3000);
    const onFocus = () => {
      void onRefreshBalance();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [onRefreshBalance]);

  const handleManualBalanceSync = async () => {
    if (!onRefreshBalance || syncingBal) return;
    setSyncingBal(true);
    try {
      await onRefreshBalance();
    } finally {
      setSyncingBal(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-0 sm:p-2">
      <div
        className={`relative bg-[#001d24] border-2 border-[#0b5d66] overflow-hidden shadow-2xl flex flex-col transition-all ${
          isExpanded
            ? 'w-full h-full rounded-none'
            : 'w-full max-w-6xl h-[94vh] sm:rounded-2xl'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between px-3 sm:px-4 py-2 bg-[#00352f] border-b border-[#0b5d66] shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#ffe600] text-[#2a1200] font-black text-[10px] shrink-0">
              {game.providerCode || game.providerShort}
            </span>
            <h3 className="text-xs sm:text-sm font-bold text-white truncate max-w-[130px] sm:max-w-xs">
              {isBangla ? game.titleBn || game.title : game.title}
            </h3>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {isBangla ? 'লাইভ অ্যাকাউন্ট ওয়ালেট' : 'Live Account Wallet'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleManualBalanceSync()}
              className="px-2.5 py-1 rounded-lg bg-[#001c25] border border-[#23ffc8]/50 hover:border-[#ffe600] text-xs font-mono font-bold text-[#ffe600] flex items-center gap-1.5 cursor-pointer"
              title={isBangla ? 'অ্যাকাউন্ট ব্যালেন্স রিফ্রেশ করুন' : 'Sync Account Balance'}
            >
              <Wallet className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
              <span className="text-[10px] text-slate-300 font-sans hidden sm:inline">
                {isBangla ? 'ব্যালেন্স:' : 'Bal:'}
              </span>
              <span>
                ৳{userBalance.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
              </span>
              <RefreshCw className={`w-3 h-3 text-[#23ffc8] ${syncingBal ? 'animate-spin' : ''}`} />
            </button>

            {onOpenDeposit && (
              <button
                type="button"
                onClick={onOpenDeposit}
                className="px-2.5 py-1 rounded-lg bg-[#ffe600] hover:bg-[#fff04d] text-[#2a1200] text-[11px] font-black flex items-center gap-1 cursor-pointer"
                title={isBangla ? 'ডিপোজিট করুন' : 'Deposit Funds'}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">
                  {isBangla ? 'ডিপোজিট' : 'Deposit'}
                </span>
              </button>
            )}

            {onSwitchToLocalWallet && (
              <button
                type="button"
                onClick={onSwitchToLocalWallet}
                className="px-2.5 py-1 rounded-lg bg-[#014952] hover:bg-[#08616c] border border-[#23ffc8]/50 text-[#23ffc8] text-[10px] sm:text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                title={isBangla ? 'সরাসরি ওয়েবসাইট ওয়ালেট ব্যালেন্স দিয়ে খেলুন' : 'Play directly with Website Wallet balance'}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {isBangla ? 'ওয়েবসাইট ওয়ালেট মোড' : 'Wallet Mode'}
                </span>
              </button>
            )}

            {isSafeUrl && (
              <a
                href={launchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 rounded-lg bg-[#013941] text-slate-200 hover:text-white text-[11px] font-bold flex items-center gap-1"
                title={isBangla ? 'গেম ফুল-ভিউ / নতুন ট্যাবে খুলুন' : 'Open Game in New Tab'}
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#23ffc8]" />
                <span className="hidden lg:inline">{isBangla ? 'নতুন ট্যাব' : 'Full Tab'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setFrameLoaded(false);
                setSlowLoad(false);
                setReloadNonce((n) => n + 1);
              }}
              className="p-1.5 rounded-lg bg-[#013941] text-[#23ffc8] hover:text-white cursor-pointer"
              title={isBangla ? 'রিলোড' : 'Reload'}
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="p-1.5 rounded-lg bg-[#013941] text-slate-300 hover:text-white cursor-pointer"
              title={isBangla ? 'ফুলস্ক্রিন' : 'Toggle Fullscreen'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title={isBangla ? 'লবিতে ফিরুন' : 'Exit Game'}
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">{isBangla ? 'বের হন' : 'Exit'}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 bg-black relative">
          {isSafeUrl ? (
            <>
              {!frameLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#00141a]/95 z-10 gap-3 text-center px-4">
                  <div className="w-9 h-9 rounded-full border-2 border-[#23ffc8] border-t-transparent animate-spin" />
                  <p className="text-xs font-bold text-[#23ffc8]">
                    {isBangla
                      ? `${game.title} লোড হচ্ছে — আপনার অ্যাকাউন্ট ব্যালেন্স (৳${userBalance.toLocaleString()}) যুক্ত করা হয়েছে`
                      : `Loading ${game.title} with your live wallet balance (৳${userBalance.toLocaleString()})...`}
                  </p>
                  {slowLoad && (
                    <div className="mt-2 p-3 rounded-xl bg-[#013941] border border-[#0b5d66] max-w-sm space-y-2.5">
                      <p className="text-[11px] text-amber-200 leading-relaxed">
                        {isBangla
                          ? 'গেম লোড হতে সময় নিচ্ছে অথবা ব্রাউজার ইন-ফ্রেম আটকাচ্ছে? নিচের বাটনে চাপ দিয়ে সরাসরি নতুন ট্যাবে খেলুন অথবা রিলোড করুন।'
                          : 'Taking longer than usual or blocked inside iframe? Reload below or launch directly in a full browser tab.'}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {onSwitchToLocalWallet && (
                          <button
                            type="button"
                            onClick={onSwitchToLocalWallet}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>{isBangla ? 'ওয়েবসাইট ব্যালেন্স দিয়ে খেলুন' : 'Play with Website Wallet'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setFrameLoaded(false);
                            setSlowLoad(false);
                            setReloadNonce((n) => n + 1);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#002632] hover:bg-[#05444d] border border-[#23ffc8]/50 text-[#23ffc8] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>{isBangla ? 'আবার লোড করুন' : 'Reload Game'}</span>
                        </button>
                        <a
                          href={launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#ffe600] hover:bg-[#fff04d] text-[#2a1200] text-[11px] font-black flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{isBangla ? 'নতুন ট্যাবে খুলুন' : 'Open Full Tab'}</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <iframe
                key={`${launchUrl}-${reloadNonce}`}
                src={launchUrl}
                title={game.title}
                onLoad={() => setFrameLoaded(true)}
                className="w-full h-full border-0"
                allow="autoplay; fullscreen; clipboard-write"
              />
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-rose-300 text-sm">
              Invalid provider launch URL protocol
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
