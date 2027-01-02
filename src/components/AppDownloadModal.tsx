import React, { useState } from 'react';
import {
  X,
  Download,
  CheckCircle,
  Apple,
  AlertCircle,
  Smartphone,
  Share,
  PlusSquare,
  Sparkles,
} from 'lucide-react';
import { sound } from '../utils/soundEffects';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { resolveAppIconUrl } from '../config/brandLogo';

interface AppDownloadProps {
  onClose: () => void;
  isBangla: boolean;
  appBonusAmount?: number;
  appBonusMinDeposit?: number;
  alreadyClaimed?: boolean;
  onClaimAppBonus: () => Promise<{ ok: boolean; claimed?: number; error?: string }>;
}

export const AppDownloadModal: React.FC<AppDownloadProps> = ({
  onClose,
  isBangla,
  appBonusAmount = 88,
  appBonusMinDeposit = 100,
  alreadyClaimed = false,
  onClaimAppBonus,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [installing, setInstalling] = useState(false);
  const [installNotice, setInstallNotice] = useState<string | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [downloadingBonus, setDownloadingBonus] = useState(false);
  const [claimedAmount, setClaimedAmount] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleInstallPWA = async () => {
    sound.playClick();
    setInstallNotice(null);
    if (isInstalled) {
      setInstallNotice(
        isBangla
          ? 'অ্যাপটি ইতিমধ্যেই আপনার ডিভাইসে ইনস্টল করা আছে!'
          : 'App is already installed on your device!'
      );
      return;
    }
    if (isInstallable) {
      setInstalling(true);
      try {
        const result = await install();
        if (result === 'accepted') {
          sound.playWin();
          setInstallNotice(
            isBangla
              ? 'সফলভাবে NagodJet অ্যাপ ইনস্টল শুরু হয়েছে!'
              : 'NagodJet App installed successfully!'
          );
        } else if (result === 'dismissed') {
          setInstallNotice(
            isBangla
              ? 'ইনস্টল বাতিল হয়েছে। পরে যেকোনো সময় আবার চেষ্টা করুন।'
              : 'Install cancelled. You can install anytime from here.'
          );
        } else {
          setInstallNotice(
            isBangla
              ? 'ব্রাউজার মেনু (⋮) থেকে "Install App" বা "Add to Home Screen" চাপুন।'
              : 'Use your browser menu (⋮) → "Install App" or "Add to Home Screen".'
          );
        }
      } finally {
        setInstalling(false);
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    setInstallNotice(
      isBangla
        ? 'আপনার ব্রাউজারের অ্যাড্রেস বার বা মেনু (⋮) থেকে "Install App" / "Add to Home Screen" সিলেক্ট করুন।'
        : 'Open your browser menu (⋮) and tap "Install App" or "Add to Home Screen".'
    );
  };

  const handleClaimBonus = async () => {
    if (downloadingBonus) return;
    setErrorMsg(null);
    setDownloadingBonus(true);
    sound.playClick();
    try {
      const res = await onClaimAppBonus();
      if (res.ok) {
        sound.playWin();
        setClaimedAmount(res.claimed ?? appBonusAmount);
      } else {
        setErrorMsg(
          res.error ||
            (isBangla
              ? 'অ্যাপ বোনাস দাবি করতে শর্ত পূরণ করুন'
              : 'Please meet eligibility requirements to claim')
        );
      }
    } finally {
      setDownloadingBonus(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-md bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl p-6 flex flex-col items-center text-center my-auto">
        <div className="absolute -top-16 inset-x-0 h-36 bg-gradient-to-b from-[#23ffc8]/20 via-[#ffe600]/10 to-transparent pointer-events-none" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#013941] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <img
          src={resolveAppIconUrl()}
          alt="NagodJet App"
          referrerPolicy="no-referrer"
          className="relative z-10 w-20 h-20 rounded-2xl shadow-[0_0_24px_rgba(255,230,0,0.3)] border-2 border-[#ffe600]/60 mb-3 object-cover"
        />

        <h3 className="text-xl font-black text-white font-display">
          {isBangla ? 'NagodJet অফিসিয়াল অ্যাপ (nagodjet.com)' : 'NagodJet Official App (nagodjet.com)'}
        </h3>
        <a
          href="https://nagodjet.com/"
          target="_blank"
          rel="noreferrer"
          className="text-xs font-mono font-bold text-[#ffe600] hover:underline mt-0.5"
        >
          https://nagodjet.com/
        </a>
        <p className="text-xs text-[#23ffc8] font-medium mt-1">
          {isBangla
            ? 'এক ক্লিকেই আপনার ফোনে বা পিসিতে অটো ইনস্টল করুন (PWA)'
            : 'Fast, lightweight 1-click auto install for Android, iOS & Desktop'}
        </p>

        {/* Primary Auto PWA Install CTA */}
        <div className="w-full mt-4 space-y-2.5">
          {isInstalled ? (
            <div className="w-full p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>
                {isBangla
                  ? 'অ্যাপ সফলভাবে ইনস্টল করা আছে!'
                  : 'NagodJet App is Installed!'}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleInstallPWA()}
              disabled={installing}
              className="w-full ck-gold-btn py-3.5 text-sm font-black flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,230,0,0.28)] disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>
                {installing
                  ? isBangla
                    ? 'ইনস্টল হচ্ছে...'
                    : 'Installing...'
                  : isInstallable
                  ? isBangla
                    ? 'এখনই অটো ইনস্টল করুন (Install App)'
                    : 'Install App Automatically'
                  : isIOS
                  ? isBangla
                    ? 'iPhone / iPad-এ ইনস্টল করুন'
                    : 'Install on iPhone / iPad'
                  : isBangla
                  ? 'অ্যাপ ইনস্টল করুন (PWA)'
                  : 'Install Official PWA App'}
              </span>
            </button>
          )}

          {installNotice && (
            <div className="p-2.5 rounded-xl bg-[#013941] border border-[#23ffc8]/40 text-[#e0fff7] text-[11px] leading-relaxed">
              {installNotice}
            </div>
          )}

          {/* iOS Safari Step-by-Step Guide */}
          {(isIOS || showIOSGuide) && !isInstalled && (
            <div className="p-3.5 rounded-2xl bg-[#001a20] border border-[#0b5d66] text-left space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffe600]">
                <Apple className="w-4 h-4" />
                <span>
                  {isBangla
                    ? 'iPhone / iPad (Safari) ইনস্টল গাইড:'
                    : 'iPhone / iPad (Safari) Install Steps:'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-200">
                <Share className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
                <span>
                  {isBangla
                    ? '১. Safari ব্রাউজারের নিচের Share বাটনে ট্যাপ করুন।'
                    : '1. Tap the Share button in Safari toolbar.'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-200">
                <PlusSquare className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
                <span>
                  {isBangla
                    ? '২. নিচে স্ক্রল করে "Add to Home Screen" সিলেক্ট করুন।'
                    : '2. Scroll down and tap "Add to Home Screen".'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Highlights row */}
        <div className="grid grid-cols-3 gap-2 w-full mt-4">
          {[
            { icon: <Smartphone className="w-4 h-4 text-[#23ffc8]" />, label: isBangla ? 'হালকা সাইজ' : 'Ultra Fast' },
            { icon: <Sparkles className="w-4 h-4 text-[#ffe600]" />, label: isBangla ? 'ফুল স্ক্রিন' : 'Full Screen' },
            { icon: <CheckCircle className="w-4 h-4 text-emerald-400" />, label: isBangla ? '১০০% নিরাপদ' : 'SSL Safe' },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-[#001d24] border border-[#0b5d66] flex flex-col items-center gap-1"
            >
              {item.icon}
              <span className="text-[10px] font-bold text-slate-200">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="w-full border-t border-[#0b5d66]/70 my-4" />

        {/* Server-verified App Bonus claim */}
        <div className="w-full space-y-2.5">
          <p className="text-xs text-[#ffe600] font-bold">
            {isBangla
              ? `সর্বনিম্ন ৳${appBonusMinDeposit} ডিপোজিট শেষে ১ বার ৳${appBonusAmount} অ্যাপ বোনাস!`
              : `One-time ৳${appBonusAmount} App Bonus after ৳${appBonusMinDeposit} verified deposit`}
          </p>

          {errorMsg && (
            <div className="w-full p-2.5 rounded-xl bg-rose-950/70 border border-rose-500 text-rose-200 text-xs font-bold flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {claimedAmount !== null ? (
            <div className="w-full p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle className="w-4 h-4" />
              <span>
                {isBangla
                  ? `৳${claimedAmount} অ্যাপ বোনাস অ্যাকাউন্টে যোগ হয়েছে!`
                  : `৳${claimedAmount} App Bonus Credited to Wallet!`}
              </span>
            </div>
          ) : alreadyClaimed ? (
            <div className="w-full p-3 rounded-2xl bg-[#013941] border border-[#0b5d66] text-[#23ffc8] text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle className="w-4 h-4" />
              <span>
                {isBangla ? 'আপনি ইতিমধ্যেই অ্যাপ বোনাস দাবি করেছেন' : 'App bonus already claimed'}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleClaimBonus()}
              disabled={downloadingBonus}
              className="w-full py-3 rounded-xl bg-[#013941] hover:bg-[#054c57] border border-[#23ffc8]/60 text-[#23ffc8] text-xs font-black flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#ffe600]" />
              <span>
                {downloadingBonus
                  ? isBangla
                    ? 'যাচাই হচ্ছে...'
                    : 'Verifying Eligibility...'
                  : isBangla
                  ? `অ্যাপ বোনাস দাবি করুন (৳${appBonusAmount})`
                  : `Claim App Bonus (৳${appBonusAmount})`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
