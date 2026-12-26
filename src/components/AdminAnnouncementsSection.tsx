import { authFetch } from '../utils/authSession';
import React, { useState } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
  Save,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import { AnnouncementCard, AnnouncementItem } from '../types';
import { sound } from '../utils/soundEffects';

interface AdminAnnouncementsSectionProps {
  announcements: AnnouncementItem[];
  showOnVisit: boolean;
  onToggleShowOnVisit: (val: boolean) => Promise<void>;
  onRefresh: () => Promise<void>;
  onSyncFrontend: () => void;
  notify: (msg: string) => void;
  presetImages: Array<{ label: string; url: string }>;
}

const ACTION_PRESETS = [
  { value: '', label: 'None (Info Only)' },
  { value: 'deposit', label: 'Open Deposit Modal' },
  { value: 'daily_wheel', label: 'Open Daily Wheel' },
  { value: 'app_download', label: 'Open App Download' },
  { value: 'live_chat', label: 'Open Live Support Chat' },
  { value: 'promos', label: 'Open Promotions' },
  { value: 'vip', label: 'Open VIP Club' },
  { value: 'agent', label: 'Open Agent / Affiliate' },
  { value: 'custom', label: 'Custom External URL (https://...)' },
];

export const AdminAnnouncementsSection: React.FC<AdminAnnouncementsSectionProps> = ({
  announcements,
  showOnVisit,
  onToggleShowOnVisit,
  onRefresh,
  onSyncFrontend,
  notify,
  presetImages,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tabTitleBn, setTabTitleBn] = useState('');
  const [tabTitle, setTabTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState('NAGODJET.COM · বিশেষ ঘোষণা');
  const [dateLabel, setDateLabel] = useState('');
  const [subtitleBn, setSubtitleBn] = useState('');
  const [contentBn, setContentBn] = useState('');
  const [image, setImage] = useState('');
  const [actionTextBn, setActionTextBn] = useState('');
  const [actionMode, setActionMode] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [card1Title, setCard1Title] = useState('');
  const [card1Body, setCard1Body] = useState('');
  const [card2Title, setCard2Title] = useState('');
  const [card2Body, setCard2Body] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTabTitleBn('');
    setTabTitle('');
    setTitleBn('');
    setTitle('');
    setBadge('NAGODJET.COM · বিশেষ ঘোষণা');
    setDateLabel('');
    setSubtitleBn('');
    setContentBn('');
    setImage('');
    setActionTextBn('');
    setActionMode('');
    setCustomUrl('');
    setCard1Title('');
    setCard1Body('');
    setCard2Title('');
    setCard2Body('');
  };

  const startEdit = (item: AnnouncementItem) => {
    sound.playClick();
    setEditingId(item.id);
    setTabTitleBn(item.tabTitleBn || '');
    setTabTitle(item.tabTitle || '');
    setTitleBn(item.titleBn || '');
    setTitle(item.title || '');
    setBadge(item.badge || '');
    setDateLabel(item.dateLabel || '');
    setSubtitleBn(item.subtitleBn || item.subtitle || '');
    setContentBn(item.contentBn || item.content || '');
    setImage(item.image || '');
    setActionTextBn(item.actionTextBn || item.actionText || '');
    const isUrl = Boolean(item.actionType && /^https?:\/\//i.test(item.actionType));
    if (isUrl) {
      setActionMode('custom');
      setCustomUrl(item.actionType || '');
    } else {
      setActionMode(item.actionType || '');
      setCustomUrl('');
    }
    setCard1Title(item.cards?.[0]?.title || '');
    setCard1Body(item.cards?.[0]?.body || '');
    setCard2Title(item.cards?.[1]?.title || '');
    setCard2Body(item.cards?.[1]?.body || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitleBn = titleBn.trim() || tabTitleBn.trim() || title.trim();
    if (!finalTitleBn) {
      notify('Please enter a notification headline');
      return;
    }

    const cards: AnnouncementCard[] = [];
    if (card1Title.trim() || card1Body.trim()) {
      cards.push({ number: '01', title: card1Title.trim(), body: card1Body.trim() });
    }
    if (card2Title.trim() || card2Body.trim()) {
      cards.push({ number: '02', title: card2Title.trim(), body: card2Body.trim() });
    }

    const resolvedActionType =
      actionMode === 'custom' ? customUrl.trim() : actionMode;

    const payload = {
      tabTitleBn: tabTitleBn.trim() || finalTitleBn,
      tabTitle: tabTitle.trim() || tabTitleBn.trim() || finalTitleBn,
      titleBn: finalTitleBn,
      title: title.trim() || finalTitleBn,
      badge: badge.trim() || 'NagodJet',
      dateLabel: dateLabel.trim(),
      subtitleBn: subtitleBn.trim(),
      subtitle: subtitleBn.trim(),
      contentBn: contentBn.trim(),
      content: contentBn.trim(),
      image: image.trim(),
      cards,
      actionTextBn: actionTextBn.trim(),
      actionText: actionTextBn.trim(),
      actionType: resolvedActionType,
    };

    setSaving(true);
    sound.playClick();
    try {
      const url = editingId
        ? `/api/admin/announcements/${editingId}`
        : '/api/admin/announcements';
      const method = editingId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to save announcement');
        return;
      }
      notify(editingId ? 'Announcement updated live!' : 'New announcement published!');
      resetForm();
      await onRefresh();
      onSyncFrontend();
    } catch {
      notify('Network error saving announcement');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: AnnouncementItem) => {
    sound.playClick();
    await authFetch(`/api/admin/announcements/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !item.active }),
    });
    notify(!item.active ? 'Announcement shown' : 'Announcement hidden');
    await onRefresh();
    onSyncFrontend();
  };

  const handleDelete = async (id: string) => {
    sound.playClick();
    await authFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
    if (editingId === id) resetForm();
    notify('Announcement deleted');
    await onRefresh();
    onSyncFrontend();
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= announcements.length) return;
    sound.playClick();
    const curr = announcements[index];
    const swap = announcements[targetIdx];
    const currOrder = typeof curr.order === 'number' ? curr.order : index + 1;
    const swapOrder = typeof swap.order === 'number' ? swap.order : targetIdx + 1;
    const newCurrOrder = currOrder === swapOrder ? targetIdx + 1 : swapOrder;
    const newSwapOrder = currOrder === swapOrder ? index + 1 : currOrder;

    await Promise.all([
      authFetch(`/api/admin/announcements/${curr.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: newCurrOrder }),
      }),
      authFetch(`/api/admin/announcements/${swap.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: newSwapOrder }),
      }),
    ]);
    await onRefresh();
    onSyncFrontend();
  };

  return (
    <div className="space-y-5">
      {/* Auto-Show First Visit Toggle */}
      <div className="p-4 rounded-2xl bg-[#002a33] border border-[#0b5d66] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#ffe600] flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span>First-Visit Announcement Popup (ঘোষণা) — A-to-Z Control</span>
          </h3>
          <p className="text-[11px] text-slate-300 mt-0.5">
            Automatically displays the dark-teal multi-tab notification popup when any user visits the site.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onToggleShowOnVisit(!showOnVisit)}
          className={`px-4 py-2 rounded-xl text-xs font-black shrink-0 border transition-all ${
            showOnVisit
              ? 'bg-emerald-600/25 border-emerald-400 text-emerald-300'
              : 'bg-slate-800 border-slate-600 text-slate-300'
          }`}
        >
          {showOnVisit ? 'AUTO POPUP: ON (First Visit)' : 'AUTO POPUP: OFF'}
        </button>
      </div>

      {/* Add / Edit Announcement Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3"
      >
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#23ffc8]">
            {editingId ? 'Edit Announcement / নোটিশ এডিট করুন' : 'Create New Announcement / নতুন নোটিশ তৈরি করুন'}
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs text-white flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">Left Tab Title (Bangla)</label>
            <input
              type="text"
              placeholder="e.g. উইন্টার চ্যাম্পিয়নশিপ"
              value={tabTitleBn}
              onChange={(e) => setTabTitleBn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">Main Headline (Bangla)</label>
            <input
              type="text"
              placeholder="e.g. শীর্ষ ১০০ সদস্যের জন্য পুরস্কার!"
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">English Title (optional)</label>
            <input
              type="text"
              placeholder="e.g. Winter Championship"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!tabTitle) setTabTitle(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">Badge Label</label>
            <input
              type="text"
              placeholder="NAGODJET.COM · বিশেষ উৎসব"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600]"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">Date / Tag Pill</label>
            <input
              type="text"
              placeholder="আয়োজনের সময়: ১–৩১ ডিসেম্বর ২০২৬"
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">Highlight Subtitle</label>
            <input
              type="text"
              placeholder="শীর্ষ ১০০ সদস্যের জন্য বিশেষ পুরস্কার!"
              value={subtitleBn}
              onChange={(e) => setSubtitleBn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] text-slate-300 block mb-1">
              Banner Image URL (optional — or pick preset on right)
            </label>
            <input
              type="text"
              placeholder="https://... or /src/assets/images/..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">Pick Preset Banner</label>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) setImage(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            >
              <option value="">-- Choose Banner Image --</option>
              {presetImages.map((img) => (
                <option key={img.url} value={img.url}>
                  {img.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-[10px] text-slate-300 block mb-1">Full Notification Body Text</label>
            <textarea
              rows={3}
              placeholder="বিস্তারিত নোটিশ লিখুন..."
              value={contentBn}
              onChange={(e) => setContentBn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white resize-y"
            />
          </div>

          {/* Highlight Cards 01 & 02 */}
          <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
            <div className="p-2.5 rounded-xl bg-[#001f26] border border-[#075a51] space-y-1.5">
              <span className="text-[10px] font-bold text-[#ffe600] block">Feature Card 01 (optional)</span>
              <input
                type="text"
                placeholder="Card 01 Title"
                value={card1Title}
                onChange={(e) => setCard1Title(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#002c34] border border-[#0b5d66] text-white"
              />
              <input
                type="text"
                placeholder="Card 01 Body"
                value={card1Body}
                onChange={(e) => setCard1Body(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#002c34] border border-[#0b5d66] text-slate-200"
              />
            </div>
            <div className="p-2.5 rounded-xl bg-[#001f26] border border-[#075a51] space-y-1.5">
              <span className="text-[10px] font-bold text-[#ffe600] block">Feature Card 02 (optional)</span>
              <input
                type="text"
                placeholder="Card 02 Title"
                value={card2Title}
                onChange={(e) => setCard2Title(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#002c34] border border-[#0b5d66] text-white"
              />
              <input
                type="text"
                placeholder="Card 02 Body"
                value={card2Body}
                onChange={(e) => setCard2Body(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#002c34] border border-[#0b5d66] text-slate-200"
              />
            </div>
          </div>

          {/* CTA Button Config */}
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">CTA Button Text (optional)</label>
            <input
              type="text"
              placeholder="e.g. ডিপোজিট করুন"
              value={actionTextBn}
              onChange={(e) => setActionTextBn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-300 block mb-1">CTA Action</label>
            <select
              value={actionMode}
              onChange={(e) => setActionMode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8]"
            >
              {ACTION_PRESETS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {actionMode === 'custom' && (
            <div>
              <label className="text-[10px] text-slate-300 block mb-1">Custom URL</label>
              <input
                type="text"
                placeholder="https://t.me/..."
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="ck-gold-btn px-5 py-2.5 text-xs font-black flex items-center gap-1.5"
          >
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : editingId ? 'Update Notice Live' : 'Publish Notice'}</span>
          </button>
        </div>
      </form>

      {/* Existing Announcements List */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-2.5">
        <h4 className="text-sm font-bold text-[#ffe600]">
          Active & Hidden Announcements ({announcements.length})
        </h4>
        {announcements.length === 0 ? (
          <div className="text-xs text-slate-400 py-4 text-center">No announcements yet.</div>
        ) : (
          announcements.map((item, idx) => (
            <div
              key={item.id}
              className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-[#002632] border border-[#0b5d66] text-[#ffe600] text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.titleBn}
                    className="w-14 h-9 rounded object-cover border border-[#0b5d66] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {item.tabTitleBn || item.titleBn}
                  </div>
                  <div className="text-[10px] text-[#23ffc8] truncate">
                    {item.badge} {item.dateLabel ? `· ${item.dateLabel}` : ''}
                    {item.actionType ? ` · CTA: ${item.actionType}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleReorder(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded bg-[#002632] text-slate-300 hover:text-white disabled:opacity-30"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleReorder(idx, 1)}
                  disabled={idx === announcements.length - 1}
                  className="p-1.5 rounded bg-[#002632] text-slate-300 hover:text-white disabled:opacity-30"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="px-2.5 py-1 rounded bg-cyan-600/80 hover:bg-cyan-500 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(item)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 ${
                    item.active ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {item.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {item.active ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="p-1.5 text-rose-400 hover:text-rose-300"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
