import React, { useState } from 'react';
import { X, Maximize2, Minimize2, RotateCw } from 'lucide-react';
import { GameItem } from '../types';

interface NexusGamePlayerProps {
  game: GameItem;
  launchUrl: string;
  userBalance: number;
  onClose: () => void;
  isBangla: boolean;
}

export const NexusGamePlayerModal: React.FC<NexusGamePlayerProps> = ({
  game,
  launchUrl,
  userBalance,
  onClose,
  isBangla,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Security check: only allow https/http game launch URLs in iframe
  const isSafeUrl = /^https?:\/\//i.test(launchUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-0 sm:p-3">
      <div
        className={`relative bg-[#001d24] border-2 border-[#0b5d66] overflow-hidden shadow-2xl flex flex-col transition-all ${
          isExpanded
            ? 'w-full h-full rounded-none'
            : 'w-full max-w-6xl h-[92vh] sm:rounded-2xl'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#00352f] border-b border-[#0b5d66] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#ffe600] text-[#2a1200] font-black text-[10px]">
              {game.providerCode || game.providerShort}
            </span>
            <h3 className="text-sm font-bold text-white truncate">
              {game.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#001c25] border border-[#075a51] text-xs font-mono font-bold text-[#ffe600]">
              ৳{userBalance.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="p-1.5 rounded-lg bg-[#013941] text-[#23ffc8] hover:text-white"
              title={isBangla ? 'রিলোড' : 'Reload'}
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="p-1.5 rounded-lg bg-[#013941] text-slate-300 hover:text-white"
              title={isBangla ? 'ফুলস্ক্রিন' : 'Toggle Fullscreen'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white"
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
