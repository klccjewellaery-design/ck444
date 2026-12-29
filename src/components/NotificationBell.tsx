import React, { useEffect, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import type { BroadcastNotification } from '../types';

interface Props {
  notifications: BroadcastNotification[];
  isBangla: boolean;
}

const SEEN_KEY = 'nj_seen_notif_ids';

export const NotificationBell: React.FC<Props> = ({ notifications, isBangla }) => {
  const [open, setOpen] = useState(false);
  const [seenIds, setSeenIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SEEN_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !seenIds.includes(n.id)).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markAllRead = () => {
    const next = Array.from(new Set([...seenIds, ...notifications.map((n) => n.id)])).slice(-100);
    setSeenIds(next);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) markAllRead();
        }}
        className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#002229] border border-[#0b5d66] hover:border-[#23ffc8] flex items-center justify-center text-[#a4e8df] hover:text-[#ffe600] transition-colors"
        title={isBangla ? 'নোটিফিকেশন' : 'Notifications'}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-11 w-[calc(100vw-16px)] sm:w-80 bg-[#002632] border border-[#0b5d66] rounded-2xl shadow-2xl overflow-hidden z-50">
          <div className="px-3.5 py-2.5 bg-[#00352f] border-b border-[#0b5d66] flex items-center justify-between">
            <span className="text-xs font-black text-white flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#ffe600]" />
              <span>{isBangla ? 'অ্যাডমিন নোটিফিকেশন' : 'Notifications'}</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-[#0b5d66]/50">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {isBangla ? 'কোনো নতুন নোটিফিকেশন নেই' : 'No notifications right now'}
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-3 space-y-1 hover:bg-[#013941]/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#ffe600]">
                      {isBangla ? n.titleBn || n.title : n.title}
                    </span>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#001c25] text-[#23ffc8]">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-relaxed">
                    {isBangla ? n.messageBn || n.message : n.message}
                  </p>
                  <div className="text-[9px] text-slate-400 font-mono">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
