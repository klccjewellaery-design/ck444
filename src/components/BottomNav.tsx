import React from 'react';
import { Home, PlusCircle, Gift, Sparkles, User } from 'lucide-react';
import { CategoryId } from '../types';
import { sound } from '../utils/soundEffects';

interface BottomNavProps {
  activeCategory: CategoryId;
  onSelectHome: () => void;
  onOpenDeposit: () => void;
  onOpenPromos: () => void;
  onOpenLuckySpin: () => void;
  onOpenAccount: () => void;
  isBangla: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeCategory,
  onSelectHome,
  onOpenDeposit,
  onOpenPromos,
  onOpenLuckySpin,
  onOpenAccount,
  isBangla,
}) => {
  return (
    <nav
      aria-label={isBangla ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#002632]/98 backdrop-blur-lg border-t-2 border-[#0b5d66] px-2 py-1.5 shadow-[0_-5px_20px_rgba(0,0,0,0.7)]"
    >
      <div className="grid grid-cols-5 items-center justify-items-center gap-1">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onSelectHome();
          }}
          aria-current={activeCategory === 'hot' ? 'page' : undefined}
          className={`nj-bottom-nav-item relative min-h-[44px] w-full flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer ${
            activeCategory === 'hot'
              ? 'text-[#ffe600] font-black bg-[#013941]/70'
              : 'text-[#e0fff7]/75 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] leading-tight">{isBangla ? 'হোম' : 'Home'}</span>
          {activeCategory === 'hot' && (
            <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-[#ffe600]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenPromos();
          }}
          className="nj-bottom-nav-item min-h-[44px] w-full flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-xl text-[#e0fff7]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
        >
          <Gift className="w-5 h-5 text-amber-400" />
          <span className="text-[10px] leading-tight">{isBangla ? 'অফার' : 'Offers'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenDeposit();
          }}
          className="nj-bottom-nav-item flex flex-col items-center -mt-5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] rounded-full cursor-pointer"
        >
          <div className="w-13 h-13 rounded-full bg-gradient-to-b from-[#ffe600] to-[#ffb800] p-1 shadow-[0_0_20px_rgba(255,184,0,0.6)] border-2 border-white flex items-center justify-center text-[#b64100] group-active:scale-95 transition-transform">
            <PlusCircle className="w-8 h-8 stroke-[2.8]" />
          </div>
          <span className="text-[10px] font-black text-[#ffe600] mt-0.5 drop-shadow">
            {isBangla ? 'ডিপোজিট' : 'Deposit'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenLuckySpin();
          }}
          className="nj-bottom-nav-item min-h-[44px] w-full flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-xl text-[#e0fff7]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
        >
          <Sparkles className="w-5 h-5 text-yellow-400" />
          <span className="text-[10px] leading-tight">{isBangla ? 'স্পিন' : 'Spin'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenAccount();
          }}
          className="nj-bottom-nav-item min-h-[44px] w-full flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-xl text-[#e0fff7]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
        >
          <User className="w-5 h-5 text-[#23ffc8]" />
          <span className="text-[10px] leading-tight">{isBangla ? 'পুরস্কার' : 'Rewards'}</span>
        </button>
      </div>
    </nav>
  );
};
