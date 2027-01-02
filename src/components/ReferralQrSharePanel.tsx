import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle,
  Copy,
  Download,
  QrCode,
  Send,
  Share2,
  MessageCircle,
  Globe,
} from 'lucide-react';
import { sound } from '../utils/soundEffects';

interface ReferralQrSharePanelProps {
  referralCode: string;
  totalInvites: number;
  activeReferrals: number;
  earnedRewards: number;
  referralBonus: number;
  isBangla: boolean;
}

export const ReferralQrSharePanel: React.FC<ReferralQrSharePanelProps> = ({
  referralCode,
  totalInvites,
  activeReferrals,
  earnedRewards,
  referralBonus,
  isBangla,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://nagodjet.com';
  const cleanCode = referralCode || 'NAGODVIP';
  const referralLink = `${origin}/?r=${encodeURIComponent(cleanCode)}`;
  const shareText = isBangla
    ? `NagodJet এ যোগ দিন এবং সাইনআপে বোনাস পান! আমার রেফারেল কোড: ${cleanCode} — ${referralLink}`
    : `Join NagodJet and claim a welcome bonus! Use my referral code ${cleanCode}: ${referralLink}`;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(referralLink, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#002229',
        light: '#f4fffc',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [referralLink]);

  const showNotice = (msg: string) => {
    setShareNote(msg);
    setTimeout(() => setShareNote(null), 2400);
  };

  const copyText = async (value: string, onDone: (v: boolean) => void, message: string) => {
    sound.playClick();
    try {
      await navigator.clipboard.writeText(value);
      onDone(true);
      showNotice(message);
      setTimeout(() => onDone(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        onDone(true);
        showNotice(message);
        setTimeout(() => onDone(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    sound.playClick();
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `nagodjet-referral-${cleanCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotice(isBangla ? 'QR কোড ডাউনলোড হয়েছে!' : 'QR code saved!');
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    sound.playClick();
    try {
      await navigator.share({
        title: 'NagodJet Referral',
        text: shareText,
        url: referralLink,
      });
      showNotice(isBangla ? 'শেয়ার সম্পন্ন হয়েছে!' : 'Shared successfully!');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        copyText(shareText, setCopiedMsg, isBangla ? 'শেয়ার মেসেজ কপি হয়েছে!' : 'Share message copied!');
      }
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareText)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`;

  return (
    <div className="space-y-3.5">
      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] text-center">
          <span className="text-[10px] text-slate-300 block">
            {isBangla ? 'মোট আমন্ত্রণ' : 'Total Invites'}
          </span>
          <span className="text-lg font-black text-amber-400 font-mono tabular-nums">
            {totalInvites.toLocaleString()}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] text-center">
          <span className="text-[10px] text-slate-300 block">
            {isBangla ? 'সক্রিয় রেফারেল' : 'Active Referrals'}
          </span>
          <span className="text-lg font-black text-[#23ffc8] font-mono tabular-nums">
            {activeReferrals.toLocaleString()}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] text-center">
          <span className="text-[10px] text-slate-300 block">
            {isBangla ? 'অর্জিত পুরস্কার' : 'Earned Rewards'}
          </span>
          <span className="text-lg font-black text-white font-mono tabular-nums">
            ৳{earnedRewards.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Unique Link + QR Code Card */}
      <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3.5">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* QR Box */}
          <div className="shrink-0 flex flex-col items-center gap-2">
            <div className="w-32 h-32 rounded-2xl bg-[#f4fffc] p-2 border-2 border-[#23ffc8]/60 shadow-[0_8px_24px_rgba(0,0,0,0.4)] flex items-center justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={isBangla ? 'আপনার রেফারেল QR কোড' : 'Your referral QR code'}
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <QrCode className="w-10 h-10 text-[#00343c] opacity-60" />
              )}
            </div>
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#002632] hover:bg-[#054550] border border-[#12737c] text-[11px] font-bold text-[#23ffc8] flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] disabled:opacity-45 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isBangla ? 'QR সেভ করুন' : 'Save QR'}</span>
            </button>
          </div>

          {/* Link & Code Controls */}
          <div className="w-full flex-1 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#e0fff7]">
                {isBangla ? 'আপনার ইউনিক রেফারেল লিংক' : 'Your Unique Referral Link'}
              </span>
              <span className="text-[10px] text-[#23ffc8] font-mono tabular-nums">
                +৳{referralBonus}/invite
              </span>
            </div>

            <div className="flex items-center gap-2 bg-[#002632] border border-[#0b5d66] rounded-xl px-3 py-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                aria-label={isBangla ? 'রেফারেল লিংক' : 'Referral link'}
                className="w-full min-w-0 bg-transparent font-mono text-xs text-amber-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  copyText(
                    referralLink,
                    setCopiedLink,
                    isBangla ? 'রেফারেল লিংক কপি হয়েছে!' : 'Referral link copied!'
                  )
                }
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#004e56] hover:bg-[#0f727c] text-xs font-bold text-white flex items-center gap-1.5 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
              >
                {copiedLink ? (
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedLink ? (isBangla ? 'কপিড' : 'Copied') : isBangla ? 'কপি' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 bg-[#00212b] border border-[#075a51] rounded-xl px-3 py-2">
              <div className="text-xs">
                <span className="text-slate-400 mr-1.5">{isBangla ? 'কোড:' : 'Code:'}</span>
                <span className="font-mono font-black text-[#ffe600] tracking-wider">{cleanCode}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    cleanCode,
                    setCopiedCode,
                    isBangla ? 'রেফারেল কোড কপি হয়েছে!' : 'Referral code copied!'
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-[#003a44] hover:bg-[#0b5d66] text-[11px] font-bold text-[#23ffc8] flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
              >
                {copiedCode ? <CheckCircle className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode ? (isBangla ? 'কপিড' : 'Copied') : isBangla ? 'কোড কপি' : 'Copy Code'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Share Actions */}
        <div className="pt-2.5 border-t border-[#0b5d66]/70 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="min-h-[40px] px-3.5 py-2 rounded-xl ck-gold-btn text-xs flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#23ffc8] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isBangla ? 'শেয়ার করুন' : 'Share Now'}</span>
              </button>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 border border-emerald-400/40 text-white text-xs font-bold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-sky-700/80 hover:bg-sky-600 border border-sky-400/40 text-white text-xs font-bold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Telegram</span>
            </a>
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-blue-700/80 hover:bg-blue-600 border border-blue-400/40 text-white text-xs font-bold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600]"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Facebook</span>
            </a>
            <button
              type="button"
              onClick={() =>
                copyText(
                  shareText,
                  setCopiedMsg,
                  isBangla ? 'শেয়ার মেসেজ কপি হয়েছে!' : 'Invite message copied!'
                )
              }
              className="min-h-[40px] px-3 py-2 rounded-xl bg-[#002632] hover:bg-[#054550] border border-[#12737c] text-[#e0fff7] text-xs font-bold flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
            >
              {copiedMsg ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#23ffc8]" />}
              <span>{copiedMsg ? (isBangla ? 'মেসেজ কপিড' : 'Msg Copied') : isBangla ? 'মেসেজ কপি' : 'Copy Invite'}</span>
            </button>
          </div>
          {shareNote && (
            <p className="text-[11px] font-semibold text-[#23ffc8]" role="status">
              {shareNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
