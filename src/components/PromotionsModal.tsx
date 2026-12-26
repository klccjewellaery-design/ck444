import React from 'react';
import { X, Gift, ArrowRight } from 'lucide-react';
import { Promotion } from '../types';
import { sound } from '../utils/soundEffects';

interface PromosProps {
  promotions: Promotion[];
  onClose: () => void;
  onSelectPromo: (promo: Promotion) => void;
  isBangla: boolean;
}

export const PromotionsModal: React.FC<PromosProps> = ({
  promotions,
  onClose,
  onSelectPromo,
  isBangla,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Gift className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-display">
                {isBangla ? 'NagodJet (nagodjet.com) স্পেশাল প্রমোশন' : 'NagodJet (nagodjet.com) Promotions'}
              </h3>
              <p className="text-[11px] text-[#23ffc8]">
                {isBangla
                  ? 'প্রতিদিনের সেরা ক্যাশব্যাক এবং ডিপোজিট উপহার'
                  : 'Claim daily reload rewards and high-roller bonuses'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#013941]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {promotions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              {isBangla ? 'বর্তমানে কোনো অফার সক্রিয় নেই' : 'No active promotions right now.'}
            </div>
          ) : (
            promotions.map((promo) => (
              <div
                key={promo.id}
                className="p-5 rounded-2xl bg-[#013941] border border-[#0b5d66] hover:border-[#23ffc8] transition-all shadow-md relative overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[#ffe600] font-bold text-[11px] tracking-wider">
                      {isBangla ? promo.tagBn : promo.tag}
                    </span>
                    <span className="text-sm font-mono font-bold text-[#23ffc8]">
                      Max: ৳{promo.maxAmount.toLocaleString()}
                    </span>
                  </div>

                  <h4 className="text-lg font-bold text-white font-display mb-1">
                    {isBangla ? promo.titleBn : promo.title}
                  </h4>

                  <p className="text-xs text-slate-300 leading-relaxed mb-4">
                    {isBangla ? promo.descriptionBn : promo.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#075a51]">
                  <div className="text-[11px] text-slate-400 font-mono">
                    Code: <span className="text-[#ffe600] font-bold">{promo.code}</span> · Min: ৳
                    {promo.minDeposit}
                  </div>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onSelectPromo(promo);
                    }}
                    className="ck-gold-btn px-4 py-2 text-xs flex items-center gap-1.5"
                  >
                    <span>{isBangla ? 'এখনই ক্লেইম করুন' : 'Claim Bonus'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
