import React, { useMemo, useRef, useState } from 'react';
import { ImagePlus, MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import type { SupportMessage } from '../types';
import { compressImageToDataUrl } from '../utils/imageCompress';

interface Props {
  messages: SupportMessage[];
  onReply: (userId: string, text: string, imageUrl?: string) => Promise<void>;
  isBangla: boolean;
}

export const AdminSupportChatSection: React.FC<Props> = ({
  messages,
  onReply,
  isBangla,
}) => {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [pendingImage, setPendingImage] = useState<string>('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const threads = useMemo(() => {
    const map = new Map<
      string,
      { userId: string; username: string; msgs: SupportMessage[]; hasProof: boolean; lastAt: string }
    >();
    for (const m of messages) {
      const existing = map.get(m.userId);
      if (!existing) {
        map.set(m.userId, {
          userId: m.userId,
          username: m.username,
          msgs: [m],
          hasProof: Boolean(m.imageUrl || m.isProof),
          lastAt: m.createdAt,
        });
      } else {
        existing.msgs.push(m);
        if (m.imageUrl || m.isProof) existing.hasProof = true;
        if (m.createdAt > existing.lastAt) existing.lastAt = m.createdAt;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }, [messages]);

  const activeThread = threads.find((t) => t.userId === selectedUserId) || threads[0] || null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPendingImage(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach screenshot.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSend = async () => {
    if (!activeThread || sending) return;
    if (!replyText.trim() && !pendingImage) return;
    setSending(true);
    setError('');
    try {
      await onReply(activeThread.userId, replyText.trim(), pendingImage || undefined);
      setReplyText('');
      setPendingImage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[560px]">
      {/* Threads List */}
      <div className="lg:col-span-4 bg-[#002632] border border-[#0b5d66] rounded-2xl p-3 space-y-2 max-h-[620px] overflow-y-auto">
        <div className="px-2 py-1 flex items-center justify-between text-xs font-black text-[#23ffc8]">
          <span className="flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4" />
            <span>{isBangla ? 'লাইভ চ্যাট ইনবক্স' : 'Live Support Inbox'}</span>
          </span>
          <span className="font-mono">{threads.length}</span>
        </div>

        {threads.length === 0 ? (
          <div className="text-center text-xs text-slate-400 py-14">
            {isBangla ? 'কোনো চ্যাট মেসেজ নেই' : 'No support chats yet'}
          </div>
        ) : (
          threads.map((t) => {
            const last = t.msgs[t.msgs.length - 1];
            const isSelected = activeThread?.userId === t.userId;
            return (
              <button
                key={t.userId}
                type="button"
                onClick={() => setSelectedUserId(t.userId)}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-[#013941] border-[#23ffc8]'
                    : 'bg-[#001c25] border-[#0b5d66]/60 hover:border-[#0b5d66]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white truncate">{t.username}</span>
                  {t.hasProof && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      SS PROOF
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-300 truncate mt-1">
                  {last?.text || (last?.imageUrl ? '[Screenshot]' : '')}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-1">
                  ID: {t.userId} · {new Date(t.lastAt).toLocaleTimeString()}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Active Conversation */}
      <div className="lg:col-span-8 bg-[#002632] border border-[#0b5d66] rounded-2xl flex flex-col max-h-[620px] overflow-hidden">
        {!activeThread ? (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-400 p-8">
            {isBangla ? 'রিপ্লাই দিতে বাম দিক থেকে ইউজার নির্বাচন করুন' : 'Select a user thread to reply'}
          </div>
        ) : (
          <>
            <div className="px-4 py-3 bg-[#00352f] border-b border-[#0b5d66] flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-white">{activeThread.username}</div>
                <div className="text-[10px] font-mono text-[#23ffc8]">
                  User ID: {activeThread.userId} · {activeThread.msgs.length} messages
                </div>
              </div>
              <div className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isBangla ? 'মডারেটর চ্যাট' : 'Moderator Desk'}</span>
              </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#001c25]">
              {activeThread.msgs.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'admin' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs space-y-2 ${
                      msg.sender === 'admin'
                        ? 'bg-[#ffe600] text-[#002632] font-bold rounded-br-none'
                        : 'bg-[#013941] text-[#e0fff7] border border-[#0b5d66] rounded-bl-none'
                    }`}
                  >
                    {msg.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setLightboxImage(msg.imageUrl || null)}
                        className="block rounded-xl overflow-hidden border border-black/20 hover:opacity-90"
                      >
                        <img
                          src={msg.imageUrl}
                          alt="Screenshot proof"
                          className="max-h-52 w-auto object-contain bg-black/40"
                        />
                      </button>
                    )}
                    {msg.text && <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.senderName || msg.username}
                    {msg.senderRole ? ` (${msg.senderRole})` : ''} ·{' '}
                    {new Date(msg.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>

            {error && (
              <div className="px-4 py-1.5 bg-rose-500/15 text-rose-300 text-[11px]">{error}</div>
            )}

            {pendingImage && (
              <div className="px-4 py-2 bg-[#012d35] border-t border-[#0b5d66] flex items-center gap-3">
                <img
                  src={pendingImage}
                  alt="Preview"
                  className="h-14 w-14 object-cover rounded-lg border border-[#23ffc8]"
                />
                <span className="text-[11px] text-[#23ffc8] flex-1">
                  {isBangla ? 'স্ক্রিনশট/প্রুফ সংযুক্ত হয়েছে' : 'Screenshot proof attached'}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingImage('')}
                  className="p-1 rounded-lg bg-rose-500/20 text-rose-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="p-3 bg-[#00352f] border-t border-[#0b5d66] flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="p-2.5 rounded-xl bg-[#001c25] border border-[#0b5d66] text-[#23ffc8] hover:border-[#23ffc8]"
                title={isBangla ? 'SS / প্রুফ ছবি পাঠান' : 'Attach SS / proof'}
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isBangla ? 'মডারেটর উত্তর লিখুন...' : 'Type moderator reply...'}
                className="flex-1 px-3 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white focus:outline-none focus:border-[#23ffc8]"
              />
              <button
                type="button"
                disabled={sending}
                onClick={handleSend}
                className="ck-gold-btn p-2.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Fullscreen Proof Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Full proof"
            className="max-h-[90vh] max-w-[92vw] object-contain rounded-xl border border-white/20"
          />
        </div>
      )}
    </div>
  );
};
