import React, { useState } from 'react';
import { ChevronUp, ChevronLeft, X } from 'lucide-react';
import { SiteSettings } from '../types';
import { sound } from '../utils/soundEffects';
import {
  WhatsAppRealIcon,
  TelegramRealIcon,
  SupportHeadsetIcon,
  DailyWheelRealIcon,
} from './RealIcons';

interface FloatingDockProps {
  settings: SiteSettings;
  onOpenSupport: () => void;
  onOpenFeatured: () => void;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  settings,
  onOpenSupport,
  onOpenFeatured,
}) => {
  const [dockVisible, setDockVisible] = useState(true);
  const [showFeatured, setShowFeatured] = useState(true);

  // When collapsed via X button, show a sleek tiny toggle tab to re-open anytime
  if (!dockVisible) {
    return (
      <div className="fixed right-0 bottom-24 md:bottom-10 z-30">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setDockVisible(true);
            setShowFeatured(true);
          }}
          title="Show Support & Quick Actions"
          className="group flex items-center gap-1 pl-2.5 pr-1.5 py-2 rounded-l-2xl bg-gradient-to-l from-[#044952] to-[#02323b] border border-r-0 border-[#23ffc8]/60 shadow-[0_6px_18px_rgba(0,0,0,0.5)] hover:border-[#ffe600] transition-all hover:pl-3.5"
        >
          <ChevronLeft className="w-4 h-4 text-[#23ffc8] group-hover:text-[#ffe600] transition-colors" />
          <SupportHeadsetIcon className="w-6 h-6" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed right-1.5 sm:right-3.5 bottom-[72px] md:bottom-6 z-30 flex flex-col items-end gap-1.5 sm:gap-2 scale-[0.82] sm:scale-100 origin-bottom-right">
      {/* Dismiss / Collapse whole dock X button */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setDockVisible(false);
        }}
        title="Hide Quick Bar (Tap tab to restore)"
        className="w-6 h-6 rounded-full bg-[#001d24]/90 hover:bg-rose-600 border border-[#0f6c75] hover:border-white text-slate-300 hover:text-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-90"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Official WhatsApp Button */}
      <a
        href={settings.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sound.playClick()}
        className="group relative w-11 h-11 rounded-full shadow-[0_6px_18px_rgba(37,211,102,0.45)] border-2 border-white/80 flex items-center justify-center transition-all duration-200 hover:scale-115 hover:-translate-y-0.5 active:scale-95 animate-ck-float"
        title="WhatsApp Support"
      >
        <WhatsAppRealIcon className="w-full h-full" />
      </a>

      {/* Official Telegram Button */}
      <a
        href={settings.telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => sound.playClick()}
        className="group relative w-11 h-11 rounded-full shadow-[0_6px_18px_rgba(30,150,200,0.45)] border-2 border-white/80 flex items-center justify-center transition-all duration-200 hover:scale-115 hover:-translate-y-0.5 active:scale-95 animate-ck-float"
        style={{ animationDelay: '0.4s' }}
        title="Telegram Channel"
      >
        <TelegramRealIcon className="w-full h-full" />
      </a>

      {/* 24/7 Live Support Headset */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          onOpenSupport();
        }}
        className="group relative w-11 h-11 rounded-full shadow-[0_6px_18px_rgba(56,189,248,0.45)] border-2 border-white/80 flex items-center justify-center transition-all duration-200 hover:scale-115 hover:-translate-y-0.5 active:scale-95 animate-ck-float"
        style={{ animationDelay: '0.8s' }}
        title="24/7 Live Customer Care"
      >
        <SupportHeadsetIcon className="w-full h-full" />
      </button>

      {/* Scroll to Top */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="w-9 h-9 rounded-full bg-gradient-to-b from-[#ff9e2c] via-[#ff6a00] to-[#c93b00] hover:brightness-110 border-2 border-[#fff2b2]/80 text-white flex items-center justify-center shadow-[0_5px_14px_rgba(255,106,0,0.45)] transition-all hover:scale-110 hover:-translate-y-1 active:scale-90"
        title="Scroll to Top"
      >
        <ChevronUp className="w-5 h-5 stroke-[3]" />
      </button>

      {/* Dismissible Animated Daily Free Spin Wheel Widget */}
      {settings.showFeaturedWidget && showFeatured && settings.spinEnabled !== false && (
        <div className="relative mt-0.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowFeatured(false);
            }}
            className="absolute -top-1.5 -left-1.5 z-20 w-5 h-5 rounded-full bg-[#001d24] hover:bg-rose-600 border border-white/60 text-white flex items-center justify-center shadow transition-colors"
            title="Close Wheel Shortcut"
          >
            <X className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenFeatured();
            }}
            className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#ffe600] via-[#ffb800] to-[#b64100] border-2 border-[#fff7c2] shadow-[0_0_24px_rgba(255,214,68,0.65)] flex flex-col items-center justify-center p-1 hover:scale-110 active:scale-95 transition-transform animate-ck-float"
            title="Daily Lucky Spin"
          >
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-red-600 border-2 border-white animate-ping" />
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-red-600 border-2 border-white" />
            <DailyWheelRealIcon className="w-8 h-8 animate-ck-slow-spin" />
            <span className="text-[7px] font-black text-white bg-[#00352f] px-1.5 py-[1px] rounded-full -mt-1 border border-[#ffe600]/80 tracking-wider">
              {settings.spinFreeForAll !== false ? 'FREE' : 'SPIN'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
