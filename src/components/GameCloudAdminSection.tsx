import React, { useState, useEffect, useCallback } from 'react';
import {
  Plug,
  CheckCircle2,
  AlertCircle,
  Copy,
  ShieldCheck,
  PlayCircle,
  Activity,
  Download,
  BookOpen,
  DollarSign,
} from 'lucide-react';
import { GameCloudConfigPublic, GameCloudLedgerEntry, UserAccount } from '../types';
import { sound } from '../utils/soundEffects';

interface GameCloudAdminSectionProps {
  users: UserAccount[];
  onRefreshParent: () => Promise<void>;
  onSyncFrontend: () => void;
  notify: (msg: string) => void;
}

const PROVIDER_CATALOG_PRICING = [
  { name: 'JILI', price: '₹2,000' },
  { name: 'JDB', price: '₹2,000' },
  { name: 'SPRIBE', price: '₹2,000' },
  { name: 'PG Soft', price: '₹3,500 / ₹4,000*' },
  { name: 'EVOLUTION', price: '₹3,500 / ₹4,000*' },
  { name: 'INOUT', price: '₹3,500 / ₹4,000*' },
  { name: 'SABA', price: '₹3,500 / ₹4,000*' },
  { name: 'SPORTS API', price: '₹3,500 / ₹4,000*' },
  { name: 'LIVE CASINO', price: '₹3,500 / ₹4,000*' },
];

const PUBLIC_PROVIDERS = [
  'ALL',
  'JILI',
  'PGSOFT',
  'PRAGMATIC',
  'EVOLUTION',
  'SPRIBE',
  'FACHAI',
  'JDB',
  'HACKSAW',
  'CQ9',
  'JOKERGAMING',
  'REDTIGER',
  'FISHHUNTER',
];

export const GameCloudAdminSection: React.FC<GameCloudAdminSectionProps> = ({
  users,
  onRefreshParent,
  onSyncFrontend,
  notify,
}) => {
  const [config, setConfig] = useState<GameCloudConfigPublic | null>(null);
  const [ledger, setLedger] = useState<GameCloudLedgerEntry[]>([]);
  const [stats, setStats] = useState({
    totalBets: 0,
    totalWins: 0,
    totalRefunds: 0,
    totalTxnCount: 0,
  });

  // Config draft fields matching GameCloud API v1.1 spec
  const [enabled, setEnabled] = useState(false);
  const [launchUrl, setLaunchUrl] = useState('https://api.gamecloudapi.com/api/v1/game/launch');
  const [resellerId, setResellerId] = useState<string>('');
  const [mode, setMode] = useState<'seamless' | 'transfer'>('seamless');
  const [currencyCode, setCurrencyCode] = useState<'BDT' | 'INR' | 'USD'>('BDT');
  const [homeUrl, setHomeUrl] = useState('');
  const [webhookSecretInput, setWebhookSecretInput] = useState('');

  // Diagnostics / Test Launch
  const [testPlayerId, setTestPlayerId] = useState(users[1]?.id || users[0]?.id || 'user-1');
  const [testGameUid, setTestGameUid] = useState('spribe_aviator');
  const [syncProvider, setSyncProvider] = useState('JILI');

  const [busy, setBusy] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const callbackUrl = `${origin}/api/gamecloud/webhook`;

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/gamecloud');
      if (!res.ok) return;
      const json = await res.json();
      if (json.config) {
        const c = json.config as GameCloudConfigPublic;
        setConfig(c);
        setEnabled(Boolean(c.enabled));
        setLaunchUrl(c.launchUrl || 'https://api.gamecloudapi.com/api/v1/game/launch');
        setResellerId(c.resellerId > 0 ? String(c.resellerId) : '');
        setMode(c.mode || 'seamless');
        setCurrencyCode(c.currencyCode || 'BDT');
        setHomeUrl(c.homeUrl || origin);
      }
      if (Array.isArray(json.ledger)) setLedger(json.ledger);
      if (json.stats) setStats(json.stats);
    } catch {
      // Ignore transient error
    }
  }, [origin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const showStatus = (ok: boolean, text: string) => {
    setStatusBanner({ ok, text });
    if (ok) notify(text);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('save');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/gamecloud/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          launchUrl,
          resellerId: resellerId ? Number(resellerId) : 0,
          mode,
          currencyCode,
          homeUrl,
          webhookSecret: webhookSecretInput || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showStatus(false, json.error || 'Failed to save GameCloud settings');
      } else {
        setWebhookSecretInput('');
        setConfig(json.config);
        showStatus(true, 'GameCloud API v1.1 settings saved securely!');
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Network error saving GameCloud settings');
    } finally {
      setBusy(null);
    }
  };

  const handleTestLaunch = async () => {
    setBusy('test_launch');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/gamecloud/test-launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: testPlayerId, gameUid: testGameUid }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(
          false,
          json.error || 'Test launch failed — verify your Reseller ID & GameCloud endpoint'
        );
      } else {
        setConfig(json.config);
        sound.playWin();
        showStatus(true, `GameCloud Launch SUCCESS! Session URL verified (${json.previewUrl})`);
      }
    } catch {
      showStatus(false, 'Unable to reach GameCloud test endpoint');
    } finally {
      setBusy(null);
    }
  };

  const handleSyncPublicCatalog = async () => {
    setBusy('sync_public');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/sync-public', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerCode: syncProvider, limit: 35 }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Public catalog import failed');
      } else {
        showStatus(
          true,
          `Imported (${syncProvider}): +${json.addedCount} added, ${json.updatedCount} updated (Total available: ${json.totalFetched})`
        );
        await onRefreshParent();
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Network error importing games');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      {statusBanner && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            statusBanner.ok
              ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200'
              : 'bg-rose-950/70 border-rose-500 text-rose-200'
          }`}
        >
          {statusBanner.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* 1. GameCloud API v1.1 Main Config Form */}
      <form
        onSubmit={handleSaveConfig}
        className="p-4 sm:p-5 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[#ffe600] flex items-center gap-2">
              <Plug className="w-4 h-4" />
              GameCloud API v1.1 — Game Launch & Seamless Wallet
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Official Endpoint:{' '}
              <span className="font-mono text-[#23ffc8]">
                api.gamecloudapi.com/api/v1/game/launch
              </span>{' '}
              · All secrets remain server-side only
            </p>
          </div>
          <div className="flex items-center gap-2">
            {config?.usingEnvSecrets && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                ENV Secrets Active
              </span>
            )}
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#002632] border border-[#0b5d66] text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="accent-[#ffe600]"
              />
              <span className={enabled ? 'text-[#23ffc8]' : 'text-slate-300'}>
                {enabled ? 'Live Launch ON' : 'Simulator Fallback'}
              </span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="lg:col-span-2">
            <label className="text-slate-300 block mb-1">Launch Endpoint (HTTPS POST)</label>
            <input
              type="url"
              value={launchUrl}
              onChange={(e) => setLaunchUrl(e.target.value)}
              placeholder="https://api.gamecloudapi.com/api/v1/game/launch"
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            />
          </div>
          <div>
            <label className="text-slate-300 block mb-1">Reseller ID (Integer, e.g. 241)</label>
            <input
              type="number"
              min={0}
              value={resellerId}
              onChange={(e) => setResellerId(e.target.value)}
              placeholder="241"
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono font-bold"
            />
          </div>

          <div>
            <label className="text-slate-300 block mb-1">Wallet Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'seamless' | 'transfer')}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-bold"
            >
              <option value="seamless">seamless (Recommended)</option>
              <option value="transfer">transfer</option>
            </select>
          </div>
          <div>
            <label className="text-slate-300 block mb-1">Currency Code</label>
            <select
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value as 'BDT' | 'INR' | 'USD')}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-bold"
            >
              <option value="BDT">BDT (৳ Taka)</option>
              <option value="INR">INR (₹ Rupee)</option>
              <option value="USD">USD ($ Dollar)</option>
            </select>
          </div>
          <div>
            <label className="text-slate-300 block mb-1">
              Webhook Secret {config?.hasWebhookSecret ? `(${config.secretPreview})` : '(Optional)'}
            </label>
            <input
              type="password"
              value={webhookSecretInput}
              onChange={(e) => setWebhookSecretInput(e.target.value)}
              placeholder={config?.hasWebhookSecret ? 'Leave blank to keep current' : 'Optional HMAC/Token secret'}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="text-slate-300 block mb-1">Home Redirect URL (on game exit)</label>
            <input
              type="url"
              value={homeUrl}
              onChange={(e) => setHomeUrl(e.target.value)}
              placeholder={origin || 'https://your-site.com'}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            />
          </div>
        </div>

        {/* Seamless Wallet Webhook Callback Box */}
        <div className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-[#23ffc8] block">
              Seamless Wallet Callback URL (Paste into GameCloud Operator Profile):
            </span>
            <code className="text-[11px] text-[#ffe600] font-mono break-all">{callbackUrl}</code>
            <span className="block text-[10px] text-slate-400 mt-0.5">
              Supports <strong className="text-white">balance</strong>,{' '}
              <strong className="text-white">bet</strong>,{' '}
              <strong className="text-white">win</strong>, and{' '}
              <strong className="text-white">refund</strong> with duplicate{' '}
              <code className="text-[#23ffc8]">provider_txn_id</code> protection.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(callbackUrl);
              notify('GameCloud Callback URL copied!');
            }}
            className="px-3 py-1.5 rounded-lg bg-[#05444d] hover:bg-[#095964] text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy URL
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy === 'save'}
            className="ck-gold-btn px-5 py-2 text-xs flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{busy === 'save' ? 'Saving...' : 'Save GameCloud Config'}</span>
          </button>
          {config?.lastLaunchAt && (
            <span className="px-3 py-1.5 rounded-lg bg-[#002632] border border-[#0b5d66] text-[11px] text-slate-300">
              Last live launch: {new Date(config.lastLaunchAt).toLocaleString()}
            </span>
          )}
        </div>
      </form>

      {/* 2. Integration Flow Guide (From PDF v1.1) */}
      <div className="p-4 rounded-2xl bg-[#002632] border border-[#0b5d66] space-y-2.5">
        <h4 className="text-xs font-black text-[#ffe600] flex items-center gap-1.5 uppercase tracking-wider">
          <BookOpen className="w-4 h-4 text-[#23ffc8]" />
          কীভাবে GameCloud API চালু করবেন (Setup Steps)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-[11px]">
          {[
            { step: '1', text: 'GameCloud থেকে আপনার Reseller ID নিন ও উপরে বসান' },
            { step: '2', text: 'উপরের Callback URL কপি করে Operator Profile-এ পেস্ট করুন' },
            { step: '3', text: 'Currency (BDT/INR/USD) ও Optional Secret সেভ করুন' },
            { step: '4', text: 'নিচে Test Game Launch দিয়ে কানেকশন যাচাই করুন' },
            { step: '5', text: 'Live Launch ON করে দিলে সব গেম সরাসরি API-তে চলবে' },
          ].map((s) => (
            <div
              key={s.step}
              className="p-2.5 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-start gap-2"
            >
              <span className="w-5 h-5 rounded-full bg-[#ffe600] text-[#3b1500] font-black flex items-center justify-center shrink-0 text-[10px]">
                {s.step}
              </span>
              <span className="text-slate-200 leading-snug">{s.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Test Game Launch + Public Game Importer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3">
          <h4 className="text-xs font-black text-[#23ffc8] uppercase tracking-wider flex items-center gap-1.5">
            <PlayCircle className="w-4 h-4 text-[#ffe600]" />
            Test Game Launch (POST /api/v1/game/launch)
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-slate-300 block mb-1">Player ID</label>
              <select
                value={testPlayerId}
                onChange={(e) => setTestPlayerId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} ({u.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">game_uid</label>
              <input
                type="text"
                value={testGameUid}
                onChange={(e) => setTestGameUid(e.target.value)}
                placeholder="spribe_aviator"
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleTestLaunch()}
            disabled={busy === 'test_launch'}
            className="w-full ck-gold-btn py-2 text-xs"
          >
            {busy === 'test_launch' ? 'Testing Launch API...' : 'Run Test Launch'}
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3">
          <h4 className="text-xs font-black text-[#23ffc8] uppercase tracking-wider flex items-center gap-1.5">
            <Download className="w-4 h-4 text-[#ffe600]" />
            Import Game Posters & Titles (4,175+ Games)
          </h4>
          <div className="flex gap-2 text-xs">
            <select
              value={syncProvider}
              onChange={(e) => setSyncProvider(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            >
              {PUBLIC_PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p === 'ALL' ? 'ALL PROVIDERS' : p}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleSyncPublicCatalog()}
              disabled={busy === 'sync_public'}
              className="ck-teal-btn px-4 py-2 text-xs shrink-0"
            >
              {busy === 'sync_public' ? 'Importing...' : 'Import Games'}
            </button>
          </div>
          <p className="text-[11px] text-slate-300">
            Keep your lobby stocked with official posters & titles anytime before going live on GameCloud.
          </p>
        </div>
      </div>

      {/* 4. Seamless Wallet Ledger & Totals */}
      <div className="p-4 rounded-2xl bg-[#002632] border border-[#0b5d66] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#23ffc8]" />
            Live Seamless Wallet Webhook Ledger ({stats.totalTxnCount})
          </h4>
          <div className="flex flex-wrap gap-2 text-[11px] font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-[#013941] text-rose-300">
              Bets: ৳{stats.totalBets.toLocaleString()}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#013941] text-emerald-300">
              Wins: ৳{stats.totalWins.toLocaleString()}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#013941] text-[#ffe600]">
              Refunds: ৳{stats.totalRefunds.toLocaleString()}
            </span>
          </div>
        </div>

        {ledger.length === 0 ? (
          <div className="text-xs text-slate-400 py-5 text-center border border-dashed border-[#0b5d66] rounded-xl">
            No GameCloud webhook callbacks received yet. Once your Operator Callback URL receives{' '}
            <code className="text-[#23ffc8]">balance / bet / win / refund</code> requests, they will appear live here.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-60 overflow-y-auto rounded-xl border border-[#0b5d66]">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-[#013941] text-[#23ffc8] uppercase sticky top-0">
                <tr>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Player</th>
                  <th className="px-3 py-2">Txn ID</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Balance After</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#07444d] bg-[#001d24]">
                {ledger.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-3 py-2 font-bold uppercase text-[#ffe600]">{entry.action}</td>
                    <td className="px-3 py-2 text-white">{entry.playerId}</td>
                    <td className="px-3 py-2 font-mono text-slate-300">
                      {entry.providerTxnId || '—'}
                    </td>
                    <td className="px-3 py-2 font-mono text-white">
                      {entry.currency} {entry.amount.toLocaleString()}
                    </td>
                    <td className="px-3 py-2 font-mono text-emerald-300">
                      {entry.balanceAfter.toLocaleString()}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          entry.status === 'SUCCESS'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {entry.status}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Provider Pricing Catalogue Reference (from PDF Page 6) */}
      <div className="p-4 rounded-2xl bg-[#001f26] border border-[#0b5d66] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-black text-[#ffe600] flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-[#23ffc8]" />
            GameCloud Provider Pricing Reference (Indicative INR)
          </h4>
          <span className="px-3 py-1 rounded-lg bg-[#ffe600]/15 border border-[#ffe600]/45 text-[#ffe600] text-xs font-black">
            All API Bundle: ₹18,000
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-[11px]">
          {PROVIDER_CATALOG_PRICING.map((item) => (
            <div
              key={item.name}
              className="p-2.5 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between gap-2"
            >
              <span className="font-bold text-white truncate">{item.name}</span>
              <span className="font-mono text-[#23ffc8] shrink-0">{item.price}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-400">
          *Indicative pricing from supplied documentation v1.1 (confirm final commercial terms with GameCloud before purchase).
        </p>
      </div>
    </div>
  );
};
