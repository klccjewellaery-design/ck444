import React, { useState } from 'react';
import { Bell, Send, Trash2, Power } from 'lucide-react';
import type { BroadcastNotification } from '../types';

interface Props {
  notifications: BroadcastNotification[];
  onCreate: (payload: {
    title: string;
    titleBn: string;
    message: string;
    messageBn: string;
    type: BroadcastNotification['type'];
    targetAudience: BroadcastNotification['targetAudience'];
  }) => Promise<void>;
  onToggle: (id: string, active: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isBangla: boolean;
}

export const AdminNotificationsSection: React.FC<Props> = ({
  notifications,
  onCreate,
  onToggle,
  onDelete,
  isBangla,
}) => {
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [messageBn, setMessageBn] = useState('');
  const [messageEn, setMessageEn] = useState('');
  const [type, setType] = useState<BroadcastNotification['type']>('promo');
  const [targetAudience, setTargetAudience] = useState<BroadcastNotification['targetAudience']>('all');
  const [busy, setBusy] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const tBn = titleBn.trim() || titleEn.trim();
    const tEn = titleEn.trim() || titleBn.trim();
    const mBn = messageBn.trim() || messageEn.trim();
    const mEn = messageEn.trim() || messageBn.trim();
    if (!tBn || !mBn || busy) return;
    setBusy(true);
    try {
      await onCreate({
        title: tEn,
        titleBn: tBn,
        message: mEn,
        messageBn: mBn,
        type,
        targetAudience,
      });
      setTitleBn('');
      setTitleEn('');
      setMessageBn('');
      setMessageEn('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <form
        onSubmit={handleSend}
        className="lg:col-span-5 bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-black text-white">
          <Bell className="w-4 h-4 text-[#ffe600]" />
          <span>
            {isBangla
              ? 'সব ইউজারকে পুশ নোটিফিকেশন পাঠান'
              : 'Send Broadcast Push Notification'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">
              {isBangla ? 'ধরন (Type)' : 'Type'}
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as BroadcastNotification['type'])}
              className="w-full px-2.5 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
            >
              <option value="promo">{isBangla ? 'অফার / প্রোমো' : 'Promo / Offer'}</option>
              <option value="info">{isBangla ? 'তথ্য / আপডেট' : 'Info / Update'}</option>
              <option value="winner">{isBangla ? 'উইনার অ্যালার্ট' : 'Big Winner'}</option>
              <option value="warning">{isBangla ? 'জরুরি নোটিশ' : 'Important Alert'}</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">
              {isBangla ? 'টার্গেট ইউজার' : 'Target Audience'}
            </label>
            <select
              value={targetAudience}
              onChange={(e) =>
                setTargetAudience(e.target.value as BroadcastNotification['targetAudience'])
              }
              className="w-full px-2.5 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
            >
              <option value="all">{isBangla ? 'সকল ইউজার' : 'All Users'}</option>
              <option value="vip">{isBangla ? 'VIP প্লেয়ার' : 'VIP Players'}</option>
              <option value="depositors">{isBangla ? 'ডিপোজিটর' : 'Depositors'}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-[10px] text-[#23ffc8] block mb-1">
            {isBangla ? 'শিরোনাম (বাংলা) *' : 'Title (Bangla) *'}
          </label>
          <input
            type="text"
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            placeholder="যেমন: আজকে ১০০% বোনাস অফার!"
            className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-1">
            {isBangla ? 'শিরোনাম (English)' : 'Title (English)'}
          </label>
          <input
            type="text"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="e.g. Today 100% Bonus Offer!"
            className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
          />
        </div>

        <div>
          <label className="text-[10px] text-[#23ffc8] block mb-1">
            {isBangla ? 'বার্তা (বাংলা) *' : 'Message (Bangla) *'}
          </label>
          <textarea
            rows={3}
            value={messageBn}
            onChange={(e) => setMessageBn(e.target.value)}
            placeholder="বিস্তারিত বার্তা লিখুন যা সব ইউজারের বেল আইকনে দেখা যাবে..."
            className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-1">
            {isBangla ? 'বার্তা (English)' : 'Message (English)'}
          </label>
          <textarea
            rows={2}
            value={messageEn}
            onChange={(e) => setMessageEn(e.target.value)}
            placeholder="Optional English message..."
            className="w-full px-3 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
          />
        </div>

        <button
          type="submit"
          disabled={busy || (!titleBn.trim() && !titleEn.trim())}
          className="w-full ck-gold-btn py-2.5 text-xs flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {busy
              ? isBangla
                ? 'পাঠানো হচ্ছে...'
                : 'Sending...'
              : isBangla
                ? 'পুশ নোটিফিকেশন পাঠান'
                : 'Broadcast Now'}
          </span>
        </button>
      </form>

      <div className="lg:col-span-7 bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">
            {isBangla ? 'পাঠানো নোটিফিকেশন তালিকা' : 'Sent Broadcast Notifications'}
          </h3>
          <span className="text-xs text-[#23ffc8] font-mono">{notifications.length}</span>
        </div>

        {notifications.length === 0 ? (
          <div className="text-center text-xs text-slate-400 py-14">
            {isBangla ? 'এখনও কোনো পুশ নোটিফিকেশন পাঠানো হয়নি' : 'No broadcast notifications yet'}
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border ${
                  n.active
                    ? 'bg-[#001c25] border-[#0b5d66]'
                    : 'bg-[#001c25]/50 border-slate-700 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-white">
                        {isBangla ? n.titleBn || n.title : n.title}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#013941] text-[#23ffc8] uppercase">
                        {n.type}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 uppercase">
                        {n.targetAudience}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {isBangla ? n.messageBn || n.message : n.message}
                    </p>
                    <div className="text-[10px] text-slate-500 font-mono mt-1.5">
                      by {n.createdBy} · {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggle(n.id, !n.active)}
                      className={`p-1.5 rounded-lg border text-xs ${
                        n.active
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                      title={n.active ? 'Disable' : 'Enable'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(n.id)}
                      className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
