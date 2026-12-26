import { authFetch } from '../utils/authSession';
import React, { useState, useEffect, useRef } from 'react';
import { X, Send, MessageCircle } from 'lucide-react';
import { SiteSettings, SupportMessage, UserAccount } from '../types';
import { sound } from '../utils/soundEffects';

interface ChatProps {
  user: UserAccount | null;
  settings?: SiteSettings;
  onClose: () => void;
  isBangla: boolean;
}

export const LiveChatModal: React.FC<ChatProps> = ({ user, settings, onClose, isBangla }) => {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = async () => {
    if (!user) {
      setMessages([
        {
          id: 'guest-welcome',
          userId: 'guest',
          username: 'Guest',
          sender: 'admin',
          text: isBangla
            ? 'আসসালামু আলাইকুম! NagodJet (nagodjet.com) ২৪/৭ লাইভ কাস্টমার কেয়ারে স্বাগতম। সরাসরি অ্যাডমিন সাপোর্ট পেতে অনুগ্রহ করে লগইন করুন অথবা নিচে হোয়াটসঅ্যাপ / টেলিগ্রামে যোগাযোগ করুন।'
            : 'Welcome to NagodJet (nagodjet.com) 24/7 Live Support! Log in for direct ticket history with our Admin team, or contact WhatsApp / Telegram below.',
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }
    try {
      const res = await authFetch(`/api/support/${user.id}`);
      const json = await res.json();
      if (res.ok && Array.isArray(json.messages)) {
        if (json.messages.length === 0) {
          setMessages([
            {
              id: 'welcome-default',
              userId: user.id,
              username: user.username,
              sender: 'admin',
              text: isBangla
                ? `স্বাগতম ${user.username}! আপনার ডিপোজিট, উইথড্র বা গেম সংক্রান্ত যেকোনো সাহায্য এখানে পাবেন।`
                : `Hello ${user.username}! Our Admin team is online 24/7 to help with deposits, withdrawals, or VIP rewards.`,
              createdAt: new Date().toISOString(),
            },
          ]);
        } else {
          setMessages(json.messages);
        }
      }
    } catch {
      // keep existing
    }
  };

  useEffect(() => {
    loadMessages();
    if (!user) return;
    const timer = setInterval(loadMessages, 3000);
    return () => clearInterval(timer);
  }, [user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const quickPrompts = isBangla
    ? ['ডিপোজিট সমস্যা', 'উত্তোলন কতক্ষণ লাগে?', '১০০% ওয়েলকাম বোনাস চাই', 'VIP আপগ্রেড']
    : ['Deposit Issue', 'Withdrawal Time', 'Claim 100% Bonus', 'VIP Upgrade'];

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || sending) return;

    setInputText('');
    sound.playClick();

    if (!user) {
      const guestMsg: SupportMessage = {
        id: `u-${Date.now()}`,
        userId: 'guest',
        username: 'Guest',
        sender: 'user',
        text,
        createdAt: new Date().toISOString(),
      };
      const autoReply: SupportMessage = {
        id: `a-${Date.now() + 1}`,
        userId: 'guest',
        username: 'Guest',
        sender: 'admin',
        text: isBangla
          ? 'বিকাশ ও নগদে অটো ডিপোজিট ১-২ মিনিটে সম্পন্ন হয়। সরাসরি অ্যাডমিনের সাথে চ্যাট করতে উপরে "লগইন" বা "ডেমো" অ্যাকাউন্ট ব্যবহার করুন।'
          : 'Auto deposits via bKash/Nagad credit in 1-2 minutes. Please log in to chat directly with our Admin Support Inbox.',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, guestMsg, autoReply]);
      return;
    }

    setSending(true);
    try {
      const res = await authFetch('/api/support/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, text }),
      });
      if (res.ok) {
        await loadMessages();
        sound.playWin();
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#002632] border-2 border-[#0b5d66] rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[560px]">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#00352f] border-b border-[#0b5d66]">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-500 flex items-center justify-center font-black text-slate-950 text-sm">
                CK
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#00352f]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm font-bold text-white">24/7 VIP Support</h4>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-500/20 text-emerald-400 font-bold">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-[#23ffc8]">
                {user
                  ? isBangla
                    ? `অ্যাডমিন ইনবক্সের সাথে সরাসরি সংযুক্ত (${user.username})`
                    : `Connected to Admin Inbox (${user.username})`
                  : 'NagodJet Official Care (nagodjet.com)'}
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

        {/* Direct WhatsApp & Telegram Channel Strip */}
        <div className="px-4 py-2 bg-[#012d35] border-b border-[#075a51] grid grid-cols-2 gap-2">
          <a
            href={settings?.whatsappUrl || 'https://wa.me/8801798442211'}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 px-3 rounded-xl bg-[#25d366]/15 hover:bg-[#25d366]/25 border border-[#25d366]/50 text-[#25d366] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp 24/7</span>
          </a>
          <a
            href={settings?.telegramUrl || 'https://t.me/nagodjetofficial'}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 px-3 rounded-xl bg-[#0088cc]/15 hover:bg-[#0088cc]/25 border border-[#0088cc]/50 text-[#38bdf8] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Telegram Support</span>
          </a>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#001c25]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#ffe600] text-[#002632] font-bold rounded-br-none shadow-md'
                    : 'bg-[#013941] text-[#e0fff7] rounded-bl-none border border-[#0b5d66] shadow-md'
                }`}
              >
                {msg.text}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1">
                {msg.sender === 'admin' ? 'Support' : msg.username} ·{' '}
                {new Date(msg.createdAt).toLocaleTimeString()}
              </span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="p-2 bg-[#002632] border-t border-[#075a51] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSend(qp)}
              className="px-2.5 py-1 rounded-full bg-[#013941] hover:bg-[#004e56] border border-[#075a51] text-[11px] text-[#e0fff7] whitespace-nowrap transition-colors"
            >
              {qp}
            </button>
          ))}
        </div>

        <div className="p-3 bg-[#00352f] border-t border-[#075a51] flex items-center gap-2">
          <input
            type="text"
            placeholder={isBangla ? 'আপনার প্রশ্ন লিখুন...' : 'Type your message...'}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#001c25] border border-[#075a51] text-xs text-white focus:outline-none focus:border-[#23ffc8]"
          />
          <button
            onClick={() => handleSend()}
            disabled={sending}
            className="p-2.5 rounded-xl ck-gold-btn text-xs shadow-md disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
