import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Clock, X, XCircle } from 'lucide-react';
import type { BroadcastNotification, UserNotification } from '../types';

interface Props {
  notifications: BroadcastNotification[];
  userNotifications?: UserNotification[];
  onMarkUserNotificationsRead?: () => void;
  isBangla: boolean;
}

const SEEN_KEY = 'nj_seen_notif_ids';

export const NotificationBell: React.FC<Props> = ({
  notifications,
  userNotifications = [],
  onMarkUserNotificationsRead,
  isBangla,
}) => {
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

  const unreadUserCount = userNotifications.filter(
    (n) => !n.read && !seenIds.includes(n.id)
  ).length;
  const unreadBroadcastCount = notifications.filter(
    (n) => !seenIds.includes(n.id)
  ).length;
  const unreadCount = unreadUserCount + unreadBroadcastCount;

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
    const next = Array.from(
      new Set([
        ...seenIds,
        ...notifications.map((n) => n.id),
        ...userNotifications.map((n) => n.id),
      ])
    ).slice(-150);
    setSeenIds(next);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    if (unreadUserCount > 0 || userNotifications.some((n) => !n.read)) {
      onMarkUserNotificationsRead?.();
    }
  };

  const totalCount = userNotifications.length + notifications.length;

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
              <span>{isBangla ? 'নোটিফিকেশন ইনবক্স' : 'Notifications'}</span>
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
            {totalCount === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {isBangla ? 'কোনো নতুন নোটিফিকেশন নেই' : 'No notifications right now'}
              </div>
            ) : (
              <>
                {userNotifications.map((un) => {
                  const isDeposit = un.type === 'deposit';
                  const titleText = `${un.title} ${un.titleBn} ${un.message}`;
                  const isApproved = /approved|completed|credited|অনুমোদিত|সম্পন্ন/i.test(titleText);
                  const isRejected = /rejected|declined|failed|বাতিল/i.test(titleText);
                  return (
                    <div
                      key={un.id}
                      className={`p-3 space-y-1 hover:bg-[#013941]/50 ${
                        !un.read ? 'bg-[#013b38]/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5 min-w-0">
                          {isApproved ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : isRejected ? (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">
                            {isBangla ? un.titleBn || un.title : un.title}
                          </span>
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                            isDeposit
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : isRejected
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {isDeposit ? 'DEPOSIT' : un.type === 'withdraw' ? 'WITHDRAW' : un.type.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-200 leading-relaxed">
                        {isBangla ? un.messageBn || un.message : un.message}
                      </p>
                      <div className="text-[9px] text-slate-400 font-mono">
                        {new Date(un.createdAt).toLocaleString()}
                      </div>
                    </div>
                  );
                })}

                {notifications.map((n) => (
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
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
