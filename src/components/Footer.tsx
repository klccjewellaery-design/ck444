import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Headphones,
  Download,
  CheckCircle,
  ArrowUp,
  Send,
  MessageCircle,
  Crown,
  Gamepad2,
  Users,
  Settings,
  Smartphone,
  CreditCard,
  Award,
  Sparkles,
} from 'lucide-react';
import { PaymentGateway, SiteSettings } from '../types';
import { PaymentLogo } from './PaymentLogo';
import { LICENSED_PROVIDERS, ProviderLogoCard } from './ProviderLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { sound } from '../utils/soundEffects';
import { NagodJetLogo } from './NagodJetLogo';
import { AnimatedFooterNav, FooterNavKey } from './AnimatedFooterNav';
import { resolveAppIconUrl, resolveFooterLogoUrl } from '../config/brandLogo';

interface FooterProps {
  settings: SiteSettings;
  gateways: PaymentGateway[];
  isBangla: boolean;
  activeFooterNav?: FooterNavKey;
  onSelectHome?: () => void;
  onOpenOffers?: () => void;
  onOpenDeposit?: () => void;
  onOpenSpin?: () => void;
  onOpenRewards?: () => void;
  onOpenLiveChat: () => void;
  onOpenAppDownload: () => void;
  onOpenAgent: () => void;
  onOpenAdmin: () => void;
  onSelectProvider?: (code: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  gateways,
  isBangla,
  activeFooterNav = 'home',
  onSelectHome,
  onOpenOffers,
  onOpenDeposit,
  onOpenSpin,
  onOpenRewards,
  onOpenLiveChat,
  onOpenAppDownload,
  onOpenAgent,
  onOpenAdmin,
  onSelectProvider,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const resolvedFooterLogo = resolveFooterLogoUrl(settings.siteLogoUrl);
  const resolvedAppIcon = resolveAppIconUrl();

  useEffect(() => {
    setLogoFailed(false);
  }, [resolvedFooterLogo]);

  const showCustomLogo = Boolean(resolvedFooterLogo) && !logoFailed;

  // Always guarantee bKash, Nagad, Rocket, Upay, USDT show line by line cleanly in the footer
  const displayGatewayIds: string[] = (() => {
    const baseIds = ['bKash', 'Nagad', 'Rocket', 'Upay', 'USDT'];
    const result: string[] = [];
    const seen = new Set<string>();
    for (const gw of gateways) {
      const key = gw.id.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(gw.id);
      }
    }
    for (const id of baseIds) {
      if (!seen.has(id.toLowerCase())) {
        seen.add(id.toLowerCase());
        result.push(id);
      }
    }
    return result;
  })();

  const handleInstallClick = async () => {
    sound.playClick();
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'accepted') {
        onOpenAppDownload();
      }
      return;
    }
    onOpenAppDownload();
  };

  return (
    <footer className="relative mt-14 overflow-hidden bg-gradient-to-b from-[#001b22] via-[#00161c] to-[#000f14] border-t border-[#0f6c75]/70 text-[#e0fff7]">
      {/* Subtle decorative radial glows */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-48 rounded-full bg-[#23ffc8]/8 blur-3xl" />
      <div className="pointer-events-none absolute -top-24 right-1/4 w-96 h-48 rounded-full bg-[#ffe600]/8 blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 md:pb-6 space-y-8">
        {/* 0. Unique Animated Footer Navigation */}
        <AnimatedFooterNav
          activeKey={activeFooterNav}
          isBangla={isBangla}
          onSelectHome={() => {
            if (onSelectHome) onSelectHome();
            else window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenOffers={() => {
            if (onOpenOffers) onOpenOffers();
            else onOpenAgent();
          }}
          onOpenDeposit={() => {
            if (onOpenDeposit) onOpenDeposit();
            else onOpenLiveChat();
          }}
          onOpenSpin={() => {
            if (onOpenSpin) onOpenSpin();
            else onOpenOffers?.();
          }}
          onOpenRewards={() => {
            if (onOpenRewards) onOpenRewards();
            else onOpenAgent();
          }}
          onOpenSupport={onOpenLiveChat}
        />

        {/* 1. Official Payment Gateway Banners — Clean Line by Line */}
        <section className="rounded-2xl bg-[#00242c]/70 border border-[#0b5d66]/80 p-4 sm:p-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#ffe600]/15 border border-[#ffe600]/40 flex items-center justify-center text-[#ffe600]">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black tracking-wide text-white font-display">
                  {isBangla ? 'অফিসিয়াল পেমেন্ট গেটওয়ে' : 'Official Payment Gateways'}
                </h3>
                <p className="text-[10px] text-[#23ffc8]">
                  {isBangla
                    ? 'বিকাশ, নগদ, রকেট, উপায় ও USDT — নিরাপদ ডিপোজিট ও দ্রুত উত্তোলন'
                    : 'Verified bKash, Nagad, Rocket, upay & USDT channels'}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isBangla ? '০% চার্জ · ভেরিফায়েড' : '0% Fee · Verified'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {displayGatewayIds.slice(0, 5).map((id) => (
              <div key={id} className="min-w-0">
                <PaymentLogo id={id} variant="banner" size="sm" />
              </div>
            ))}
          </div>
        </section>

        {/* 2. Licensed Game Providers Logo Banner Wall */}
        <section>
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#23ffc8]/15 border border-[#23ffc8]/40 flex items-center justify-center text-[#23ffc8]">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black tracking-wide text-white font-display">
                  {isBangla ? 'লাইসেন্সকৃত গেম প্রভাইডার' : 'Licensed Gaming Providers'}
                </h3>
                <p className="text-[10px] text-slate-400">
                  {isBangla
                    ? 'যেকোনো প্রভাইডার লোগোতে ক্লিক করে তাদের সব গেম খেলুন'
                    : 'Click any provider banner to browse their live games'}
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold text-[#ffe600]">
              <Award className="w-3.5 h-3.5" />
              RNG Certified Studios
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {LICENSED_PROVIDERS.map((provider) => (
              <ProviderLogoCard
                key={provider.id}
                provider={provider}
                onClick={(code) => {
                  sound.playClick();
                  onSelectProvider?.(code);
                  window.scrollTo({ top: 320, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        </section>

        {/* 3. Signature PWA App Install & 24/7 VIP Support Highlight Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#003a40] via-[#01494a] to-[#0b3142] border border-[#23ffc8]/40 p-5 sm:p-6 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-72 bg-gradient-to-l from-[#ffe600]/12 to-transparent" />
          <div className="relative flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4 text-center sm:text-left flex-col sm:flex-row">
              <img
                src={resolvedAppIcon}
                alt="NagodJet App"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl border-2 border-[#ffe600]/70 shadow-[0_0_24px_rgba(255,230,0,0.3)] shrink-0 object-cover"
              />
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <span className="text-base sm:text-lg font-black text-white font-display">
                    {isBangla
                      ? `${settings.brandLeft} | ${settings.brandRight} অফিসিয়াল অ্যাপ`
                      : `${settings.brandLeft} | ${settings.brandRight} Official App`}
                  </span>
                  <Sparkles className="w-4 h-4 text-[#ffe600]" />
                </div>
                <p className="text-xs text-[#c7fff0] mt-1 max-w-md">
                  {isBangla
                    ? 'এক ক্লিকেই আপনার Android, iPhone বা Desktop-এ PWA অ্যাপ অটো ইনস্টল করুন — সুপার ফাস্ট স্পিড ও ফুল-স্ক্রিন গেমিং।'
                    : 'Install our ultra-fast PWA app directly to your phone or desktop in one click — no APK risks.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              {isInstalled ? (
                <button
                  type="button"
                  onClick={onOpenAppDownload}
                  className="px-5 py-3 rounded-xl bg-emerald-500/20 border border-emerald-400/70 text-emerald-300 text-xs font-black flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isBangla ? 'অ্যাপ ইনস্টলড' : 'App Installed'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="ck-gold-btn px-6 py-3 text-xs sm:text-sm font-black flex items-center gap-2 shadow-[0_0_20px_rgba(255,230,0,0.28)]"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isInstallable
                      ? isBangla
                        ? 'অটো অ্যাপ ইনস্টল করুন'
                        : 'Install App Now'
                      : isBangla
                      ? 'অ্যাপ ডাউনলোড (PWA)'
                      : 'Get Official App'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenLiveChat();
                }}
                className="px-4 py-3 rounded-xl bg-[#002229]/90 hover:bg-[#00323c] border border-[#23ffc8]/50 text-[#23ffc8] text-xs font-bold flex items-center gap-2 transition-colors"
              >
                <Headphones className="w-4 h-4" />
                <span>{isBangla ? '২৪/৭ লাইভ সাপোর্ট' : '24/7 Support'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4. Multi-Column Footer Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pt-2 border-t border-[#075a51]/60">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-3.5 pt-4">
            <div className="flex items-center gap-1.5">
              {showCustomLogo ? (
                <img
                  src={resolvedFooterLogo}
                  alt={`${settings.brandLeft} ${settings.brandRight}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="h-11 max-w-[200px] object-contain"
                />
              ) : (
                <NagodJetLogo
                  brandLeft={settings.brandLeft || 'NAGOD'}
                  brandRight={settings.brandRight || 'JET'}
                  size="lg"
                  showDomain
                />
              )}
            </div>
            <p className="text-slate-300 text-xs leading-relaxed max-w-md">
              {isBangla
                ? `${settings.brandLeft}${settings.brandRight} (nagodjet.com) বাংলাদেশের বিশ্বস্ত অনলাইন গেমিং প্ল্যাটফর্ম। অফিসিয়াল GameCloud গেমস, বিকাশ/নগদ/রকেট/উপায় নিরাপদ লেনদেন এবং ২৪/৭ কাস্টমার সাপোর্ট।`
                : `${settings.brandLeft}${settings.brandRight} (nagodjet.com) delivers official GameCloud studio games, verified local MFS payments, and round-the-clock live assistance.`}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://nagodjet.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b3c3c] hover:bg-[#105454] border border-[#ffe600]/50 text-[#ffe600] text-[11px] font-bold transition-colors"
              >
                <span>🌐 nagodjet.com</span>
              </a>
              {settings.telegramUrl && (
                <a
                  href={settings.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b3c54] hover:bg-[#105272] border border-sky-400/40 text-sky-200 text-[11px] font-bold transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Telegram</span>
                </a>
              )}
              {settings.whatsappUrl && (
                <a
                  href={settings.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#093d2d] hover:bg-[#0d543e] border border-emerald-400/40 text-emerald-200 text-[11px] font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 pt-4">
            <h4 className="text-xs font-black text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-[#ffe600]" />
              {isBangla ? 'দ্রুত লিঙ্ক' : 'Navigation'}
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <button
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="hover:text-[#ffe600] transition-colors"
                >
                  {isBangla ? 'হোমপেজ ও গেমস' : 'Lobby & Games'}
                </button>
              </li>
              <li>
                <button onClick={onOpenAgent} className="hover:text-[#ffe600] transition-colors flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-[#23ffc8]" />
                  <span>
                    {isBangla
                      ? `রেফার প্রোগ্রাম (${settings.affiliateCommissionPercent}%)`
                      : `Affiliate (${settings.affiliateCommissionPercent}%)`}
                  </span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => void handleInstallClick()}
                  className="hover:text-[#ffe600] transition-colors flex items-center gap-1.5"
                >
                  <Smartphone className="w-3 h-3 text-[#23ffc8]" />
                  <span>{isBangla ? 'অ্যাপ ইনস্টল (PWA)' : 'Install App (PWA)'}</span>
                </button>
              </li>
              <li>
                <button onClick={onOpenLiveChat} className="hover:text-[#ffe600] transition-colors">
                  {isBangla ? '২৪/৭ গ্রাহক সেবা' : '24/7 Live Support'}
                </button>
              </li>
            </ul>
          </div>

          {/* Security & Fair Play */}
          <div className="lg:col-span-5 pt-4">
            <h4 className="text-xs font-black text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {isBangla ? 'নিরাপত্তা ও দায়িত্বশীল গেমিং' : 'Security & Responsible Gaming'}
            </h4>
            <p className="text-slate-400 text-xs leading-relaxed mb-3.5">
              {isBangla
                ? 'অনলাইন গেমিং কেবল বিনোদনের জন্য। ১৮ বছরের কম বয়সীদের প্রবেশ সম্পূর্ণ নিষিদ্ধ। প্রতিটি লেনদেন এনক্রিপ্টেড এবং ম্যানুয়াল ও অটো সিস্টেমে সুরক্ষিত।'
                : 'Online gaming is strictly for entertainment. 18+ only. Every transaction is SSL-encrypted and protected.'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />, title: '256-bit SSL', sub: 'Encrypted' },
                { icon: <Lock className="w-4 h-4 text-[#ffe600]" />, title: 'RNG Fair', sub: 'Certified' },
                { icon: <Headphones className="w-4 h-4 text-[#23ffc8]" />, title: '24/7 Live', sub: 'Support' },
                { icon: <span className="text-sm font-black text-rose-400">18+</span>, title: 'Strict', sub: 'Responsible' },
              ].map((b, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-[#00242c] border border-[#0b5d66] flex flex-col items-center justify-center text-center gap-0.5"
                >
                  {b.icon}
                  <span className="text-[11px] font-bold text-white leading-tight">{b.title}</span>
                  <span className="text-[9px] text-slate-400 leading-tight">{b.sub}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 5. Bottom Copyright & Back-to-Top Bar */}
        <div className="pt-5 border-t border-[#075a51]/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()}{' '}
            <a
              href="https://nagodjet.com/"
              target="_blank"
              rel="noreferrer"
              className="text-[#ffe600] hover:underline font-bold"
            >
              {settings.brandLeft}{settings.brandRight} (nagodjet.com)
            </a>{' '}
            · {isBangla ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All Rights Reserved.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a id="terms" href="#terms" className="hover:text-[#ffe600] transition-colors">
              Terms
            </a>
            <span>·</span>
            <a id="privacy" href="#privacy" className="hover:text-[#ffe600] transition-colors">
              Privacy
            </a>
            <span>·</span>
            <a id="responsible-gaming" href="#responsible-gaming" className="hover:text-[#ffe600] transition-colors">
              AML Policy
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#013941] hover:bg-[#06515c] border border-[#0b5d66] text-[#23ffc8] text-[10px] font-bold transition-colors"
              title={isBangla ? 'উপরে যান' : 'Back to Top'}
            >
              <ArrowUp className="w-3 h-3" />
              <span>{isBangla ? 'উপরে' : 'Top'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
