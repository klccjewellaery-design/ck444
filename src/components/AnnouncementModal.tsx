import React, { useState, useEffect } from 'react';
import { X, Star, ExternalLink, ChevronRight } from 'lucide-react';
import { AnnouncementItem } from '../types';
import { sound } from '../utils/soundEffects';

interface AnnouncementModalProps {
  announcements: AnnouncementItem[];
  brandName: string;
  onClose: () => void;
  onAction: (actionType: string) => void;
  isBangla: boolean;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  announcements,
  brandName,
  onClose,
  onAction,
  isBangla,
}) => {
  const activeItems = announcements.filter((a) => a.active);
  const [selectedId, setSelectedId] = useState<string>(activeItems[0]?.id || '');

  useEffect(() => {
    if (!activeItems.some((a) => a.id === selectedId) && activeItems[0]) {
      setSelectedId(activeItems[0].id);
    }
  }, [activeItems, selectedId]);

  if (activeItems.length === 0) return null;

  const active = activeItems.find((a) => a.id === selectedId) || activeItems[0];
  const heading = isBangla ? active.titleBn || active.title : active.title || active.titleBn;
  const sub = isBangla ? active.subtitleBn || active.subtitle : active.subtitle || active.subtitleBn;
  const body = isBangla ? active.contentBn || active.content : active.content || active.contentBn;
  const ctaLabel = isBangla
    ? active.actionTextBn || active.actionText
    : active.actionText || active.actionTextBn;
  const isExternalUrl = Boolean(active.actionType && /^https?:\/\//i.test(active.actionType));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl h-[86vh] max-h-[610px] flex flex-col bg-[#003b43] border border-[#12727b] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Floating Circular Yellow Close Button (Top-Right Corner matching reference) */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="Close announcements"
          className="absolute -top-3.5 -right-2.5 sm:-top-5 sm:-right-4 z-30 w-9 h-9 rounded-full bg-[#ffe600] hover:bg-[#fff04d] text-[#002632] flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.55)] border-2 border-[#fff7ad] transition-transform hover:scale-105 cursor-pointer"
        >
          <X className="w-5 h-5 stroke-[2.8]" />
        </button>

        {/* Modal Header */}
        <div className="px-5 pt-4 pb-3 shrink-0 flex items-center justify-between border-b border-[#0d5a63]/50">
          <h2 className="text-xl sm:text-2xl font-black text-[#ffe600] font-display tracking-wide">
            {isBangla ? 'ঘোষণা' : 'Announcements'}
          </h2>
          <a
            href="https://nagodjet.com/"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-[#23ffc8] hover:text-[#ffe600] transition-colors"
          >
            <span>{brandName} · nagodjet.com</span>
            <span className="text-slate-400">({activeItems.length})</span>
          </a>
        </div>

        {/* Two-Column Content Shell */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3 p-3 sm:p-4">
          {/* Left Vertical Tab Rail (horizontal scroll on mobile) */}
          <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto md:w-[228px] shrink-0 pb-1 md:pb-0 md:pr-2.5 md:border-r-2 md:border-[#23ffc8]/80 [scrollbar-color:#23ffc8_#00272e] [scrollbar-width:thin]">
            {activeItems.map((item) => {
              const isSelected = item.id === active.id;
              const tabText = isBangla
                ? item.tabTitleBn || item.tabTitle
                : item.tabTitle || item.tabTitleBn;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedId(item.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all shrink-0 md:shrink w-auto max-w-[205px] md:max-w-none md:w-full cursor-pointer border ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#ffe600] via-[#ffda00] to-[#ffb300] text-[#4a2200] border-[#fff5a8] shadow-[0_0_16px_rgba(255,230,0,0.35)] font-black'
                      : 'bg-[#002830] hover:bg-[#01424b] text-[#e0fff7] border-[#0c5d66] font-semibold'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#ff7a00]/25 text-[#d94800]'
                        : 'bg-amber-500/15 text-[#ff9f1c]'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5 fill-[#ffb300] text-[#ff6d00]" />
                  </span>
                  <span className="text-[11px] sm:text-xs leading-snug line-clamp-2">
                    {tabText}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Detail Pane */}
          <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-[#002c34] border border-[#0b5d66]/70 p-4 sm:p-5 space-y-4 [scrollbar-color:#23ffc8_#002026] [scrollbar-width:thin]">
            {/* Big Cyan Headline */}
            <h3 className="text-xl sm:text-2xl font-black text-[#23ffc8] leading-tight">
              {heading}
            </h3>

            {/* Framed Hero Showcase Card with Embedded Banner Image */}
            <div className="rounded-2xl p-1.5 bg-gradient-to-br from-[#3b1c1f] via-[#2b171b] to-[#1a1f24] border border-[#b8a369]/55 shadow-xl">
              {active.image ? (
                <div className="relative rounded-xl overflow-hidden bg-[#001d24] border border-[#b8a369]/40">
                  <img
                    src={active.image}
                    alt={heading}
                    referrerPolicy="no-referrer"
                    className="w-full h-[185px] sm:h-[235px] object-cover"
                  />
                  {/* Subtle top/bottom gradients so overlaid text is razor-sharp while artwork shines */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#00181e]/95 via-[#00181e]/20 to-[#00181e]/55" />

                  {/* Top Badge Strip */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#002830]/85 border border-[#ffe600]/60 text-[10px] sm:text-xs font-black text-[#ffe600] backdrop-blur-sm shadow">
                      {active.badge || brandName}
                    </span>
                    {active.dateLabel && (
                      <span className="px-2.5 py-1 rounded-full bg-[#002830]/85 border border-[#23ffc8]/45 text-[10px] sm:text-[11px] font-semibold text-[#e0fff7] backdrop-blur-sm shadow">
                        {active.dateLabel}
                      </span>
                    )}
                  </div>

                  {/* Bottom Caption inside Banner */}
                  <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-4 text-center sm:text-left">
                    <h4 className="text-base sm:text-xl font-black text-[#f3e19e] font-display drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] leading-snug">
                      {heading}
                    </h4>
                    {sub && (
                      <p className="text-[11px] sm:text-xs font-bold text-[#ffe600] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] mt-0.5 line-clamp-2">
                        {sub}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-gradient-to-b from-[#173a33] via-[#13322d] to-[#0d2624] border border-[#b8a369]/45 px-4 sm:px-6 py-6 sm:py-8 text-center space-y-3">
                  <div className="flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold text-[#e6dfc4]">
                    <span className="h-px w-8 sm:w-12 bg-[#b8a369]/55" />
                    <span>{active.badge || brandName}</span>
                    <span className="h-px w-8 sm:w-12 bg-[#b8a369]/55" />
                  </div>

                  <h4 className="text-2xl sm:text-3xl font-black text-[#f3e19e] font-display tracking-wide drop-shadow">
                    {heading}
                  </h4>

                  {sub && (
                    <p className="text-xs sm:text-sm font-bold text-[#ffe600] max-w-md mx-auto">
                      {sub}
                    </p>
                  )}

                  {active.dateLabel && (
                    <div className="inline-block px-4 py-1.5 rounded-lg bg-[#0d201e]/80 border border-[#b8a369]/50 text-[11px] sm:text-xs text-[#e6dfc4] font-semibold">
                      {active.dateLabel}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Optional 2-Column Numbered Highlight Cards */}
            {Array.isArray(active.cards) && active.cards.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {active.cards.map((card, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-[#0e2629] border border-[#b8a369]/30 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#18383b] border border-[#b8a369]/40 text-[#f3e19e] text-[10px] font-mono font-bold">
                        {card.number || String(idx + 1).padStart(2, '0')}
                      </span>
                      <h5 className="text-sm font-black text-[#f3e19e] leading-snug">
                        {card.title}
                      </h5>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{card.body}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Main Body Copy */}
            {body && (
              <div className="p-4 rounded-xl bg-[#002128] border border-[#0b5d66]/60 text-xs sm:text-sm text-[#d9f7f2] leading-relaxed whitespace-pre-line">
                {body}
              </div>
            )}

            {/* Optional Action Button */}
            {ctaLabel && active.actionType && (
              <div className="pt-1 flex justify-end">
                {isExternalUrl ? (
                  <a
                    href={active.actionType}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ck-gold-btn px-5 py-2.5 text-xs sm:text-sm font-black inline-flex items-center gap-2"
                  >
                    <span>{ctaLabel}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                      onAction(active.actionType || 'promos');
                    }}
                    className="ck-gold-btn px-5 py-2.5 text-xs sm:text-sm font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{ctaLabel}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
