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
    <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#002632]/98 backdrop-blur-lg border-t-2 border-[#0b5d66] px-2 py-1.5 shadow-[0_-5px_20px_rgba(0,0,0,0.7)]">
      <div className="grid grid-cols-5 items-center justify-items-center">
        <button
          onClick={() => {
            sound.playClick();
            onSelectHome();
          }}
          className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-lg transition-colors ${
            activeCategory === 'hot'
              ? 'text-[#ffe600] font-black'
              : 'text-[#e0fff7]/70 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">{isBangla ? 'হোম' : 'Home'}</span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onOpenPromos();
          }}
          className="flex flex-col items-center gap-0.5 py-1 px-2 rounded-lg text-[#e0fff7]/70 hover:text-white transition-colors"
        >
          <Gift className="w-5 h-5 text-amber-400" />
          <span className="text-[10px]">{isBangla ? 'অফার' : 'Promos'}</span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onOpenDeposit();
          }}
          className="flex flex-col items-center -mt-5 group"
        >
          <div className="w-13 h-13 rounded-full bg-gradient-to-b from-[#ffe600] to-[#ffb800] p-1 shadow-[0_0_20px_rgba(255,184,0,0.6)] border-2 border-white flex items-center justify-center text-[#b64100] group-active:scale-95 transition-transform">
            <PlusCircle className="w-8 h-8 stroke-[2.8]" />
          </div>
          <span className="text-[10px] font-black text-[#ffe600] mt-0.5 drop-shadow">
            {isBangla ? 'ডিপোজিট' : 'Deposit'}
          </span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onOpenLuckySpin();
          }}
          className="flex flex-col items-center gap-0.5 py-1 px-2 rounded-lg text-[#e0fff7]/70 hover:text-white transition-colors"
        >
          <Sparkles className="w-5 h-5 text-yellow-400" />
          <span className="text-[10px]">{isBangla ? 'স্পিন' : 'Spin'}</span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            onOpenAccount();
          }}
          className="flex flex-col items-center gap-0.5 py-1 px-2 rounded-lg text-[#e0fff7]/70 hover:text-white transition-colors"
        >
          <User className="w-5 h-5 text-[#23ffc8]" />
          <span className="text-[10px]">{isBangla ? 'পুরস্কার' : 'Rewards'}</span>
        </button>
      </div>
    </div>
  );
};
