import { authFetch } from '../utils/authSession';
import React, { useState, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, ArrowUpRight, Clock } from 'lucide-react';
import { PaymentGateway, Transaction, UserAccount } from '../types';
import { sound } from '../utils/soundEffects';
import { PaymentLogo } from './PaymentLogo';

interface WithdrawProps {
  userId: string;
  userPhone: string;
  boundWallet?: string;
  userBalance: number;
  requiredTurnover?: number;
  gateways: PaymentGateway[];
  onClose: () => void;
  onSuccess: (res: {
    user: UserAccount;
    transaction: Transaction;
    autoApproved: boolean;
  }) => void;
  isBangla: boolean;
}

export const WithdrawModal: React.FC<WithdrawProps> = ({
  userId,
  userPhone,
  boundWallet,
  userBalance,
  requiredTurnover = 0,
  gateways,
  onClose,
  onSuccess,
  isBangla,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentGateway | null>(
    gateways[0] || null
  );
  const [accountNumber, setAccountNumber] = useState(boundWallet || userPhone || '');
  const [amountStr, setAmountStr] = useState<string>('500');
  const amount = parseInt(amountStr, 10) || 0;
  const setAmountValue = (val: number) => setAmountStr(String(val));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultState, setResultState] = useState<{
    autoApproved: boolean;
    tx: Transaction;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedMethod && gateways.length > 0) {
      setSelectedMethod(gateways[0]);
    }
  }, [gateways, selectedMethod]);

  const minWithdraw = selectedMethod?.minWithdraw ?? 500;
  const maxWithdraw = selectedMethod?.maxWithdraw ?? 50000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) {
      setError(isBangla ? 'উইথড্র গেটওয়ে বন্ধ আছে' : 'No active withdrawal gateway');
      return;
    }
    if (requiredTurnover > 0) {
      setError(
        isBangla
          ? `উত্তোলনের জন্য আরও ৳${Math.ceil(requiredTurnover).toLocaleString()} টার্নওভার বাকি আছে!`
          : `You still need ৳${Math.ceil(requiredTurnover).toLocaleString()} turnover before withdrawing!`
      );
      return;
    }
    if (amount < minWithdraw || amount > maxWithdraw) {
      setError(
        isBangla
          ? `উত্তোলন পরিমাণ ৳${minWithdraw} থেকে ৳${maxWithdraw.toLocaleString()} এর মধ্যে হতে হবে`
          : `Withdrawal must be between ৳${minWithdraw} and ৳${maxWithdraw.toLocaleString()}`
      );
      return;
    }
    if (amount > userBalance) {
      setError(isBangla ? 'অপর্যাপ্ত ব্যালেন্স!' : 'Insufficient wallet balance!');
      return;
    }
    if (!accountNumber || accountNumber.length < 8) {
      setError(isBangla ? 'সঠিক অ্যাকাউন্ট নম্বর দিন' : 'Please provide a valid account number');
      return;
    }

    setError('');
    setIsSubmitting(true);
    sound.playClick();

    try {
      const res = await authFetch('/api/payments/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          method: selectedMethod.id,
          amount,
          accountNumber,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Withdrawal failed');
        return;
      }
      sound.playWin();
      setResultState({ autoApproved: json.autoApproved, tx: json.transaction });
      onSuccess(json);
    } catch {
      setError('Server error while requesting withdrawal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl my-auto">
        <div className="flex items-center justify-between px-5 py-4 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-display">
                {isBangla ? 'উত্তোলন (ক্যাশ আউট)' : 'Withdrawal Request'}
              </h3>
              <p className="text-[11px] text-[#23ffc8]">
                {isBangla
                  ? 'তাৎক্ষণিক অটো পেআউট (০% চার্জ)'
                  : 'Instant Auto Payout · 0% Fee'}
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

        {resultState ? (
          <div className="p-8 text-center flex flex-col items-center">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 border-2 ${
                resultState.autoApproved
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                  : 'bg-amber-500/20 border-amber-500 text-amber-400'
              }`}
            >
              {resultState.autoApproved ? (
                <CheckCircle className="w-10 h-10" />
              ) : (
                <Clock className="w-10 h-10" />
              )}
            </div>
            <h4 className="text-xl font-bold text-white font-display">
              {resultState.autoApproved
                ? isBangla
                  ? 'অটো উইথড্র সম্পন্ন হয়েছে!'
                  : 'Instant Auto Payout Completed!'
                : isBangla
                ? 'উত্তোলন অনুরোধ গৃহীত হয়েছে!'
                : 'Withdrawal Queued for Admin Approval!'}
            </h4>
            <p className="text-xs text-slate-200 mt-2 max-w-xs">
              {isBangla
                ? `৳${resultState.tx.amount.toLocaleString()} টাকা আপনার ${resultState.tx.method} নম্বরে (${resultState.tx.accountNumber}) পাঠানো হচ্ছে।`
                : `৳${resultState.tx.amount.toLocaleString()} BDT to ${resultState.tx.method} (${resultState.tx.accountNumber}). Ref: ${resultState.tx.trxId}`}
            </p>
            <button onClick={onClose} className="mt-6 w-full ck-gold-btn py-3 text-sm">
              {isBangla ? 'সম্পন্ন' : 'Done'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 max-h-[82vh] overflow-y-auto">
            <div className="p-3.5 rounded-2xl bg-[#001c25] border border-[#075a51] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#23ffc8] block">
                  {isBangla ? 'উত্তোলনযোগ্য ব্যালেন্স:' : 'Withdrawable Balance:'}
                </span>
                <span className="text-lg font-mono font-black text-[#ffe600]">
                  ৳{userBalance.toLocaleString()} BDT
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAmountValue(Math.floor(userBalance))}
                className="px-3 py-1.5 rounded-lg bg-[#004e56] hover:bg-[#0f727c] text-xs font-bold text-white transition-colors"
              >
                {isBangla ? 'সব নিন' : 'All Funds'}
              </button>
            </div>

            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between ${
                requiredTurnover > 0
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                  : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              }`}
            >
              <span>
                {requiredTurnover > 0
                  ? isBangla
                    ? `বাকি টার্নওভার (১.১x নিয়ম): ৳${Math.ceil(requiredTurnover).toLocaleString()}`
                    : `Remaining Turnover Needed: ৳${Math.ceil(requiredTurnover).toLocaleString()}`
                  : isBangla
                  ? 'টার্নওভার শর্ত পূরণ হয়েছে — উত্তোলনের জন্য প্রস্তুত'
                  : 'Turnover Requirement Cleared — Instant Withdraw Ready'}
              </span>
              <span className="font-mono font-black text-[11px]">
                {requiredTurnover > 0 ? 'LOCKED' : 'READY'}
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#e0fff7] block mb-2">
                {isBangla ? 'উত্তোলন মেথড নির্বাচন করুন:' : 'Select Withdrawal Gateway:'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {gateways.map((gw) => {
                  const active = selectedMethod?.id === gw.id;
                  return (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => {
                        setSelectedMethod(gw);
                        sound.playClick();
                      }}
                      className={`rounded-2xl p-0.5 transition-all ${
                        active
                          ? 'ring-2 ring-[#ffe600] shadow-[0_0_16px_rgba(255,230,0,0.35)] scale-[1.01]'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <PaymentLogo id={gw.id} variant="banner" size="sm" />
                    </button>
                  );
                })}
              </div>
              {selectedMethod && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-[#001a20] border border-[#0b5d66] flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">
                    {isBangla ? 'নির্বাচিত গেটওয়ে:' : 'Selected:'}{' '}
                    <strong className="text-[#ffe600]">
                      {isBangla ? selectedMethod.nameBn : selectedMethod.name}
                    </strong>
                  </span>
                  <span className="text-[#23ffc8] font-bold">
                    {isBangla ? '০% চার্জ · অটো পেআউট' : '0% Fee · Fast Payout'}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
                  {isBangla ? 'হিসাব নম্বর (MFS Wallet Number):' : 'Wallet / Phone Number:'}
                </label>
                <input
                  type="text"
                  placeholder="01XXXXXXXXX"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#075a51] font-mono text-sm text-white focus:border-[#23ffc8] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#e0fff7]">
                    {isBangla ? 'উত্তোলন পরিমাণ (টাকা):' : 'Withdrawal Amount (BDT):'}
                  </label>
                  <span className="text-[11px] font-mono text-[#23ffc8]">
                    Min: ৳{minWithdraw} · Max: ৳{maxWithdraw.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-xl px-3 py-2">
                  <span className="text-[#ffe600] font-bold mr-2 text-base">৳</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={String(minWithdraw)}
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full bg-transparent font-mono text-base font-bold text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !selectedMethod}
              className="w-full ck-gold-btn py-3.5 text-sm flex items-center justify-center gap-2"
            >
              <span>
                {isSubmitting
                  ? isBangla
                    ? 'প্রক্রিয়াকরণ হচ্ছে...'
                    : 'Processing...'
                  : isBangla
                  ? `৳${amount.toLocaleString()} উত্তোলন নিশ্চিত করুন`
                  : `Confirm ৳${amount.toLocaleString()} Withdrawal`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
