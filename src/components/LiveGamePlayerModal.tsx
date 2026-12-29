import React, { useEffect, useState } from 'react';
import { X, Maximize2, Minimize2, RotateCw, RefreshCw, PlusCircle, ExternalLink } from 'lucide-react';
import { GameItem } from '../types';

interface LiveGamePlayerProps {
  game: GameItem;
  launchUrl: string;
  userBalance: number;
  onRefreshBalance?: () => Promise<void> | void;
  onOpenDeposit?: () => void;
  onClose: () => void;
  isBangla: boolean;
}

export const LiveGamePlayerModal: React.FC<LiveGamePlayerProps> = ({
  game,
  launchUrl,
  userBalance,
  onRefreshBalance,
  onOpenDeposit,
  onClose,
  isBangla,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [syncingBal, setSyncingBal] = useState(false);

  // Security check: only allow https/http game launch URLs in iframe
  const isSafeUrl = /^https?:\/\//i.test(launchUrl);

  // Poll live wallet balance periodically while playing live GameCloud games
  useEffect(() => {
    if (!onRefreshBalance) return;
    const id = window.setInterval(() => {
      void onRefreshBalance();
    }, 6000);
    return () => window.clearInterval(id);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-0 sm:p-3">
      <div
        className={`relative bg-[#001d24] border-2 border-[#0b5d66] overflow-hidden shadow-2xl flex flex-col transition-all ${
          isExpanded
            ? 'w-full h-full rounded-none'
            : 'w-full max-w-6xl h-[92vh] sm:rounded-2xl'
        }`}
      >
        <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 bg-[#00352f] border-b border-[#0b5d66] shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#ffe600] text-[#2a1200] font-black text-[10px] shrink-0">
              {game.providerCode || game.providerShort}
            </span>
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              {isBangla ? game.titleBn || game.title : game.title}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleManualBalanceSync()}
              className="px-2.5 py-1 rounded-lg bg-[#001c25] border border-[#075a51] hover:border-[#23ffc8] text-xs font-mono font-bold text-[#ffe600] flex items-center gap-1.5 cursor-pointer"
              title={isBangla ? 'ব্যালেন্স রিফ্রেশ করুন' : 'Refresh Balance'}
            >
              <span>৳{userBalance.toLocaleString()}</span>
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
            {isSafeUrl && (
              <a
                href={launchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg bg-[#013941] text-slate-300 hover:text-white"
                title={isBangla ? 'নতুন ট্যাবে খুলুন' : 'Open in New Tab'}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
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
              className="p-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white cursor-pointer"
              title={isBangla ? 'লবিতে ফিরুন' : 'Exit Game'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-black relative">
          {isSafeUrl ? (
            <iframe
              key={`${launchUrl}-${reloadNonce}`}
              src={launchUrl}
              title={game.title}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
            />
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
