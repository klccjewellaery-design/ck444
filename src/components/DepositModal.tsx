import { authFetch } from '../utils/authSession';
import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle,
  Copy,
  AlertCircle,
  Zap,
  Clock,
  HelpCircle,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { PaymentGateway, Promotion, SiteSettings, Transaction, UserAccount } from '../types';
import { sound } from '../utils/soundEffects';
import { PaymentLogo } from './PaymentLogo';

interface DepositProps {
  userId: string;
  userPhone: string;
  gateways: PaymentGateway[];
  promotions: Promotion[];
  settings?: SiteSettings;
  initialPromoCode?: string;
  onClose: () => void;
  onSuccess: (res: {
    user: UserAccount;
    transaction: Transaction;
    autoApproved: boolean;
  }) => void;
  isBangla: boolean;
}

export const DepositModal: React.FC<DepositProps> = ({
  userId,
  userPhone,
  gateways,
  settings,
  initialPromoCode,
  onClose,
  onSuccess,
  isBangla,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentGateway | null>(
    gateways[0] || null
  );
  const [amountStr, setAmountStr] = useState<string>('500');
  const amount = parseInt(amountStr, 10) || 0;
  const setAmountValue = (val: number) => setAmountStr(String(val));
  const [bonusType, setBonusType] = useState<'welcome' | 'reload' | 'instant15' | 'none'>(
    initialPromoCode === 'RELOAD10'
      ? 'reload'
      : initialPromoCode === 'WELCOME100'
      ? 'welcome'
      : 'instant15'
  );
  const [senderNumber, setSenderNumber] = useState(userPhone || '');
  const [trxId, setTrxId] = useState('');
  const [copied, setCopied] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'form' | 'checkout'>('form');
  const [secondsLeft, setSecondsLeft] = useState(600);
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

  useEffect(() => {
    if (checkoutStep !== 'checkout') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [checkoutStep]);

  // Quick deposit presets matching video (100 to 25,000)
  const quickAmounts = [100, 200, 500, 1000, 3000, 5000, 10000, 25000];

  const isManualOverride =
    selectedMethod?.mode === 'manual' ||
    selectedMethod?.hideApiNumber === true ||
    settings?.paymentGatewayMode === 'manual';

  const activeAccountNumber = selectedMethod
    ? isManualOverride && selectedMethod.customNumber
      ? selectedMethod.customNumber
      : selectedMethod.number
    : '';

  const handleCopyNumber = () => {
    if (!activeAccountNumber) return;
    navigator.clipboard.writeText(activeAccountNumber);
    setCopied(true);
    sound.playClick();
    setTimeout(() => setCopied(false), 2000);
  };

  const calculateBonus = () => {
    if (bonusType === 'welcome') return Math.min(amount, 20000);
    if (bonusType === 'reload') return Math.min(Math.floor(amount * 0.1), 5000);
    if (bonusType === 'instant15' && selectedMethod) {
      return Math.floor((amount * selectedMethod.bonusPercent) / 100);
    }
    return 0;
  };

  const handleProceedToCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) {
      setError(
        isBangla
          ? 'বর্তমানে কোনো পেমেন্ট গেটওয়ে সক্রিয় নেই'
          : 'No active payment gateway available'
      );
      return;
    }
    if (amount < selectedMethod.minDeposit || amount > selectedMethod.maxDeposit) {
      setError(
        isBangla
          ? `ডিপোজিট পরিমাণ ৳${selectedMethod.minDeposit} থেকে ৳${selectedMethod.maxDeposit.toLocaleString()} এর মধ্যে হতে হবে`
          : `Amount must be between ৳${selectedMethod.minDeposit} and ৳${selectedMethod.maxDeposit.toLocaleString()}`
      );
      return;
    }
    if (!senderNumber || senderNumber.length < 8) {
      setError(
        isBangla ? 'সঠিক প্রেরক নম্বর দিন' : 'Please enter valid sender phone number'
      );
      return;
    }
    setError('');
    setSecondsLeft(600);
    setCheckoutStep('checkout');
    sound.playClick();
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) return;
    if (!trxId || trxId.trim().length < 5) {
      setError(
        isBangla
          ? 'সঠিক ট্রানজ্যাকশন আইডি (TrxID) দিন'
          : 'Please enter valid Transaction ID (TrxID)'
      );
      return;
    }

    setError('');
    setIsSubmitting(true);
    sound.playClick();

    try {
      const res = await authFetch('/api/payments/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          method: selectedMethod.id,
          amount,
          bonusType,
          senderNumber,
          trxId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Deposit failed');
        return;
      }

      sound.playWin();
      setResultState({ autoApproved: json.autoApproved, tx: json.transaction });
      onSuccess(json);
    } catch {
      setError('Server error while processing deposit');
    } finally {
      setIsSubmitting(false);
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const turnoverMult = settings?.defaultTurnoverMultiplier ?? 1.1;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-2.5">
            {checkoutStep === 'checkout' && !resultState ? (
              <button
                type="button"
                onClick={() => setCheckoutStep('form')}
                className="w-8 h-8 rounded-lg bg-[#013941] border border-[#0b5d66] flex items-center justify-center text-[#23ffc8] hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-black">
                ৳
              </div>
            )}
            <div>
              <h3 className="text-base font-bold text-white font-display">
                {checkoutStep === 'checkout'
                  ? isBangla
                    ? 'পেমেন্ট চেকআউট'
                    : 'Automated Payment Checkout'
                  : isBangla
                  ? 'অটো ডিপোজিট করুন'
                  : 'Automated Deposit'}
              </h3>
              <p className="text-[11px] text-[#23ffc8]">
                {isBangla
                  ? `বিকাশ, নগদ, রকেট ও Binance Pay · মাত্র ${turnoverMult}x টার্নওভার`
                  : `bKash, Nagad, Rocket & Binance Pay · ${turnoverMult}x Turnover`}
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
                  ? 'অটো ডিপোজিট সফলভাবে সম্পন্ন!'
                  : 'Auto Deposit Approved & Credited!'
                : isBangla
                ? 'ডিপোজিট অনুরোধ জমা হয়েছে (Pending)'
                : 'Deposit Submitted for Admin Review'}
            </h4>
            <p className="text-xs text-slate-200 mt-2 max-w-xs">
              {resultState.autoApproved
                ? isBangla
                  ? `৳${resultState.tx.amount.toLocaleString()} টাকা এবং বোনাস ৳${resultState.tx.bonusAmount.toLocaleString()} টাকা তাৎক্ষণিক যোগ হয়েছে।`
                  : `৳${resultState.tx.amount.toLocaleString()} BDT + bonus ৳${resultState.tx.bonusAmount.toLocaleString()} credited automatically.`
                : isBangla
                ? 'ম্যানুয়াল গেটওয়ে থেকে অনুমোদনের সাথে সাথেই ব্যালেন্স যোগ হবে।'
                : 'Your balance will update immediately once approved in the Admin Panel.'}
            </p>
            <div className="mt-4 p-3 rounded-xl bg-[#001c25] border border-[#075a51] text-xs font-mono text-slate-300 w-full">
              <div>
                TrxID: <span className="text-[#ffe600] font-bold">{resultState.tx.trxId}</span>
              </div>
              <div>
                Method: <span className="text-white">{resultState.tx.method}</span> · Status:{' '}
                <span className="uppercase text-[#23ffc8]">{resultState.tx.status}</span>
              </div>
            </div>
            <button onClick={onClose} className="mt-6 w-full ck-gold-btn py-3 text-sm">
              {isBangla ? 'গেমে ফিরে যান' : 'Back to Games'}
            </button>
          </div>
        ) : checkoutStep === 'checkout' && selectedMethod ? (
          <form onSubmit={handleFinalSubmit} className="p-5 flex flex-col gap-4 max-h-[82vh] overflow-y-auto">
            {/* Step 2: Live Automated Gateway Checkout Popup */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#013941] to-[#002229] border-2 border-[#ffe600]/60 space-y-3">
              <div className="flex items-center justify-between">
                <PaymentLogo id={selectedMethod.id} size="md" />
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-[#23ffc8] block">
                    {isManualOverride ? 'CUSTOM AGENT' : 'AUTO API PAY'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 font-mono text-xs font-bold">
                    ⏱ {mm}:{ss}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#001a20] border border-[#0b5d66] flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block">
                    {isBangla ? 'সর্বমোট পাঠাবেন:' : 'Exact Total Amount:'}
                  </span>
                  <span className="text-2xl font-black font-mono text-[#ffe600]">
                    ৳{amount.toLocaleString()} BDT
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                  +৳{calculateBonus().toLocaleString()} Bonus
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#001c25] border border-[#23ffc8]/40 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#23ffc8] block font-bold">
                    {isManualOverride
                      ? isBangla
                        ? `${selectedMethod.nameBn} কাস্টম নম্বর (${selectedMethod.channelType}):`
                        : `${selectedMethod.name} Custom Number:`
                      : isBangla
                      ? `${selectedMethod.nameBn} (${selectedMethod.channelType}):`
                      : `${selectedMethod.name} (${selectedMethod.channelType}):`}
                  </span>
                  <span className="text-base sm:text-lg font-mono font-black text-[#ffe600] tracking-wider break-all">
                    {activeAccountNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="px-3 py-2 rounded-lg bg-[#004e56] hover:bg-[#0f727c] text-xs font-bold text-white flex items-center gap-1.5 shrink-0"
                >
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copied ? (isBangla ? 'কপিড' : 'Copied') : isBangla ? 'কপি' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
                {isBangla
                  ? 'টাকা পাঠানোর পর ট্রানজ্যাকশন আইডি (TrxID / TxHash) দিন:'
                  : 'Enter Transaction ID (TrxID / TxHash) after sending:'}
              </label>
              <input
                type="text"
                placeholder="e.g. 9K201FA76L"
                value={trxId}
                onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#001c25] border border-[#075a51] font-mono text-sm text-[#ffe600] focus:border-[#23ffc8] focus:outline-none uppercase"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full ck-gold-btn py-3.5 text-sm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? isBangla
                    ? 'পেমেন্ট যাচাই হচ্ছে...'
                    : 'Verifying Payment...'
                  : isBangla
                  ? 'পেমেন্ট নিশ্চিত করুন (Verify TrxID)'
                  : 'Confirm Payment (Verify TrxID)'}
              </span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleProceedToCheckout} className="p-5 flex flex-col gap-3.5 max-h-[82vh] overflow-y-auto">
            {/* How to Deposit Guide Toggle */}
            <div>
              <button
                type="button"
                onClick={() => setShowGuide((g) => !g)}
                className="w-full px-3 py-2 rounded-xl bg-[#013941] border border-[#0b5d66] text-xs font-bold text-[#23ffc8] flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-[#ffe600]" />
                  {isBangla ? 'কিভাবে ডিপোজিট করবেন? (সহজ গাইড)' : 'How to Deposit? (4-Step Guide)'}
                </span>
                <span className="text-[10px] text-[#ffe600]">{showGuide ? 'Hide' : 'Show'}</span>
              </button>
              {showGuide && (
                <div className="mt-2 p-3 rounded-xl bg-[#001c25] border border-[#075a51] text-[11px] text-slate-300 space-y-1">
                  <div>১. বিকাশ/নগদ/রকেট/উপায় বা Binance Pay বাছাই করুন এবং পরিমাণ (৳১০০–৳২৫,০০০+) দিন।</div>
                  <div>২. পরবর্তী পেমেন্ট চেকআউট থেকে নম্বর কপি করে Send Money / Pay করুন।</div>
                  <div>৩. TrxID বসিয়ে কনফার্ম করলে মাত্র কয়েক সেকেন্ডে ব্যালেন্স যোগ হবে।</div>
                  <div>৪. স্বাভাবিক ডিপোজিটে মাত্র {turnoverMult}x টার্নওভার পূর্ণ করে সাথে সাথে উত্তোলন করতে পারবেন।</div>
                </div>
              )}
            </div>

            {/* Step 1: Payment Gateway */}
            <div>
              <label className="text-xs font-semibold text-[#e0fff7] block mb-2">
                1. {isBangla ? 'পেমেন্ট মেথড নির্বাচন করুন:' : 'Select Payment Gateway:'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {gateways.map((pm) => {
                  const active = selectedMethod?.id === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        setSelectedMethod(pm);
                        sound.playClick();
                      }}
                      className={`relative rounded-2xl p-0.5 transition-all ${
                        active
                          ? 'ring-2 ring-[#ffe600] shadow-[0_0_16px_rgba(255,230,0,0.35)] scale-[1.01]'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <PaymentLogo id={pm.id} variant="banner" size="sm" />
                      {pm.badge && (
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/50 border border-[#23ffc8]/40 text-[9px] text-[#23ffc8] font-bold">
                          {pm.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedMethod && (
              <>
                {/* Step 2: Amount Presets (100 - 25,000) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#e0fff7]">
                      2. {isBangla ? 'ডিপোজিট পরিমাণ (টাকা):' : 'Deposit Amount (BDT):'}
                    </label>
                    <span className="text-[11px] text-[#23ffc8] font-mono">
                      Min: ৳{selectedMethod.minDeposit} · Max: ৳
                      {selectedMethod.maxDeposit.toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {quickAmounts.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAmountValue(amt)}
                        className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                          amount === amt
                            ? 'bg-[#ffe600] text-[#002632] shadow-sm'
                            : 'bg-[#013941] border border-[#075a51] text-[#e0fff7] hover:bg-[#004e56]'
                        }`}
                      >
                        ৳{amt.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-xl px-3 py-2">
                    <span className="text-[#ffe600] font-black mr-2 text-base">৳</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder={String(selectedMethod.minDeposit)}
                      value={amountStr}
                      onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full bg-transparent font-mono text-base font-bold text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Step 3: Bonus */}
                <div>
                  <label className="text-xs font-semibold text-[#e0fff7] block mb-2">
                    3. {isBangla ? 'বোনাস অফার (টার্নওভার নিয়মসহ):' : 'Select Bonus Offer:'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setBonusType('instant15')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        bonusType === 'instant15'
                          ? 'border-emerald-400 bg-[#004e56] ring-1 ring-emerald-400'
                          : 'border-[#075a51] bg-[#013941]'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-emerald-300 block">
                        +{selectedMethod.bonusPercent}% Auto
                      </span>
                      <span className="text-[10px] text-slate-300">
                        +৳{Math.floor((amount * selectedMethod.bonusPercent) / 100)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBonusType('reload')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        bonusType === 'reload'
                          ? 'border-[#23ffc8] bg-[#004e56] ring-1 ring-[#23ffc8]'
                          : 'border-[#075a51] bg-[#013941]'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-[#23ffc8] block">10% Daily</span>
                      <span className="text-[10px] text-slate-300">
                        +৳{Math.min(Math.floor(amount * 0.1), 5000)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBonusType('welcome')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        bonusType === 'welcome'
                          ? 'border-[#ffe600] bg-[#004e56] ring-1 ring-[#ffe600]'
                          : 'border-[#075a51] bg-[#013941]'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-[#ffe600] block">100% First</span>
                      <span className="text-[10px] text-slate-300">+৳{Math.min(amount, 20000)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBonusType('none')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        bonusType === 'none'
                          ? 'border-slate-400 bg-slate-800'
                          : 'border-[#075a51] bg-[#013941]'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-slate-300 block">No Bonus</span>
                      <span className="text-[10px] text-slate-400">{turnoverMult}x Turnover</span>
                    </button>
                  </div>
                </div>

                {/* Step 4: Sender Wallet */}
                <div>
                  <label className="text-xs font-semibold text-[#e0fff7] block mb-1">
                    4. {isBangla ? 'আপনার প্রেরক নম্বর (যে নম্বর থেকে পাঠাবেন):' : 'Sender Wallet Number:'}
                  </label>
                  <input
                    type="text"
                    placeholder="017XXXXXXXX"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#075a51] font-mono text-sm text-white focus:border-[#23ffc8] focus:outline-none"
                  />
                </div>
              </>
            )}

            {error && (
              <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedMethod}
              className="w-full ck-gold-btn py-3.5 text-sm flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 fill-[#b64100]" />
              <span>
                {isBangla
                  ? `পরবর্তী ধাপ: ৳${amount.toLocaleString()} পেমেন্ট করুন`
                  : `Proceed to Pay ৳${amount.toLocaleString()}`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
