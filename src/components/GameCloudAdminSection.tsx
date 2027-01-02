import { authFetch } from '../utils/authSession';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Plug,
  CheckCircle2,
  AlertCircle,
  Copy,
  ShieldCheck,
  PlayCircle,
  Activity,
  BookOpen,
  DollarSign,
  Layers,
  RefreshCw,
  DownloadCloud,
  Square,
  Zap,
} from 'lucide-react';
import { GameCloudConfigPublic, GameCloudLedgerEntry, UserAccount } from '../types';
import type { CatalogAuditSummary } from '../utils/catalogMerge';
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
  const [strictLiveMode, setStrictLiveMode] = useState(false);
  const [launchUrl, setLaunchUrl] = useState('https://api.gamecloudapi.com/api/v1/game/launch');
  const [resellerId, setResellerId] = useState<string>('');
  const [prefixSegment, setPrefixSegment] = useState<string>('');
  const [apiTokenInput, setApiTokenInput] = useState('');
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [mode, setMode] = useState<'seamless' | 'transfer'>('seamless');
  const [currencyCode, setCurrencyCode] = useState<'BDT' | 'INR' | 'USD'>('BDT');
  const [homeUrl, setHomeUrl] = useState('');
  const [webhookSecretInput, setWebhookSecretInput] = useState('');
  const [requireWebhookSecret, setRequireWebhookSecret] = useState(true);

  // Diagnostics / Test Launch
  const [testPlayerId, setTestPlayerId] = useState(users[1]?.id || users[0]?.id || 'user-1');
  const [testGameUid, setTestGameUid] = useState('a04d1f3eb8ccec8a4823bdf18e3f0e84');

  const [busy, setBusy] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [catalogAudit, setCatalogAudit] = useState<CatalogAuditSummary | null>(null);
  const [liveProviderAudit, setLiveProviderAudit] = useState<{
    ok: boolean;
    error?: string;
    sampledGames: number;
    reportedTotalGames?: number;
    providers: Array<{ name: string; count: number; activeCount: number }>;
    sampleRowKeys?: string[];
    imagesSampled?: number;
    checkedAt: string;
  } | null>(null);
  const [syncProviderFilter, setSyncProviderFilter] = useState('');
  const [syncMaxPages, setSyncMaxPages] = useState<number>(0); // 0 = All pages
  const [syncSkipSweeps, setSyncSkipSweeps] = useState(true);
  const [syncBdtOnly, setSyncBdtOnly] = useState(true);
  const [syncReactivate, setSyncReactivate] = useState(true);
  const [syncProgress, setSyncProgress] = useState<{
    running: boolean;
    page: number;
    lastPage?: number;
    fetched: number;
    added: number;
    updated: number;
    totalGames: number;
    message?: string;
    sampleRowKeys?: string[];
    imagesFound?: number;
    sampleImageUrl?: string;
  } | null>(null);
  const stopSyncRef = React.useRef(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const callbackUrl = `${origin}/api/gamecloud/webhook`;

  const loadData = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/gamecloud');
      if (!res.ok) return;
      const json = await res.json();
      if (json.config) {
        const c = json.config as GameCloudConfigPublic;
        setConfig(c);
        setEnabled(Boolean(c.enabled));
        setStrictLiveMode(Boolean(c.strictLiveMode));
        setLaunchUrl(c.launchUrl || 'https://api.gamecloudapi.com/api/v1/game/launch');
        setResellerId(c.resellerId > 0 ? String(c.resellerId) : '');
        setPrefixSegment(c.prefixSegment || '');
        setMode(c.mode || 'seamless');
        setCurrencyCode(c.currencyCode || 'BDT');
        setHomeUrl(c.homeUrl || origin);
        setRequireWebhookSecret(c.requireWebhookSecret !== false);
      }
      if (Array.isArray(json.ledger)) setLedger(json.ledger);
      if (json.stats) setStats(json.stats);
      const provRes = await authFetch('/api/admin/gamecloud/providers');
      if (provRes.ok) {
        const provJson = await provRes.json();
        if (provJson.local) setCatalogAudit(provJson.local);
      }
    } catch {
      // Ignore transient error
    }
  }, [origin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCheckLiveProviders = async () => {
    setBusy('check_providers');
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/gamecloud/providers?live=1');
      const json = await res.json();
      if (json.local) setCatalogAudit(json.local);
      if (json.live) {
        setLiveProviderAudit(json.live);
        if (json.live.ok) {
          showStatus(
            true,
            `Live GameCloud check OK: ${json.live.providers.length} providers found across ${json.live.sampledGames} sampled games`
          );
        } else {
          showStatus(false, json.live.error || 'Could not reach live GameCloud catalog endpoint');
        }
      }
    } catch {
      showStatus(false, 'Network error checking live GameCloud providers');
    } finally {
      setBusy(null);
    }
  };

  const handleActivateAllGames = async () => {
    setBusy('activate_all');
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/gamecloud/activate-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bdtOnly: syncBdtOnly }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Could not activate games');
      } else {
        if (json.local) setCatalogAudit(json.local);
        const parts: string[] = [];
        if (json.activatedCount > 0) parts.push(`${json.activatedCount} activated`);
        if (json.duplicatesRemoved > 0) parts.push(`${json.duplicatesRemoved} duplicates removed`);
        if (json.providersNormalized > 0) parts.push(`${json.providersNormalized} providers unified`);
        if (json.categoriesRepaired > 0) parts.push(`${json.categoriesRepaired} categories fixed`);
        if (json.imagesInherited > 0) parts.push(`${json.imagesInherited} logos inherited`);
        if (json.placeholdersStripped > 0) parts.push(`${json.placeholdersStripped} placeholder banners cleaned`);
        showStatus(
          true,
          parts.length > 0
            ? `Catalog repaired: ${parts.join(', ')} · Total active: ${json.local?.activeGames ?? ''}`
            : `All ${json.local?.activeGames ?? ''} games are already active and clean!`
        );
        await onRefreshParent();
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Network error activating games');
    } finally {
      setBusy(null);
    }
  };

  const handleStartFullSync = async () => {
    if (syncProgress?.running) return;
    stopSyncRef.current = false;
    setBusy('sync_catalog');
    sound.playClick();
    let page = 1;
    let totalFetched = 0;
    let totalAdded = 0;
    let totalUpdated = 0;
    let totalImagesFound = 0;
    let sampleImageUrl: string | undefined;
    let lastPage: number | undefined;
    let totalCatalogGames = catalogAudit?.totalGames || 0;
    const maxPages = syncMaxPages > 0 ? syncMaxPages : 60;

    setSyncProgress({
      running: true,
      page: 1,
      fetched: 0,
      added: 0,
      updated: 0,
      totalGames: totalCatalogGames,
      message: 'Starting GameCloud catalog sync...',
    });

    try {
      while (page <= maxPages && !stopSyncRef.current) {
        const res = await authFetch('/api/admin/gamecloud/sync-catalog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            page,
            limit: 500,
            providerFilter: syncProviderFilter.trim() || undefined,
            activeOnly: true,
            skipSweeps: syncSkipSweeps,
            bdtOnly: syncBdtOnly,
            reactivateExisting: syncReactivate,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) {
          setSyncProgress((prev) =>
            prev
              ? {
                  ...prev,
                  running: false,
                  message: json.error || `Sync stopped on page ${page}`,
                }
              : null
          );
          showStatus(false, json.error || `GameCloud sync failed on page ${page}`);
          return;
        }

        totalFetched += Number(json.fetchedCount || 0);
        totalAdded += Number(json.addedCount || 0);
        totalUpdated += Number(json.updatedCount || 0);
        totalImagesFound += Number(json.imagesFoundCount || 0);
        if (!sampleImageUrl && typeof json.sampleImageUrl === 'string' && json.sampleImageUrl) {
          sampleImageUrl = json.sampleImageUrl;
        }
        totalCatalogGames = Number(json.totalCatalogGames || totalCatalogGames);
        if (typeof json.lastPage === 'number') {
          lastPage = json.lastPage;
        } else if (typeof json.reportedTotalGames === 'number' && json.reportedTotalGames > 0) {
          lastPage = Math.ceil(json.reportedTotalGames / 500);
        }

        setSyncProgress({
          running: Boolean(json.hasMore && page < maxPages && !stopSyncRef.current),
          page,
          lastPage,
          fetched: totalFetched,
          added: totalAdded,
          updated: totalUpdated,
          totalGames: totalCatalogGames,
          message: `Synced page ${page}${lastPage ? `/${lastPage}` : ''} · +${totalAdded} added · ${totalImagesFound} logos found`,
          sampleRowKeys: Array.isArray(json.sampleRowKeys) ? json.sampleRowKeys : undefined,
          imagesFound: totalImagesFound,
          sampleImageUrl,
        });

        if (!json.hasMore || !json.nextPage) break;
        page = Number(json.nextPage);
      }

      const finalMsg = stopSyncRef.current
        ? `Sync stopped by admin · Added +${totalAdded}, Updated ${totalUpdated}, Total ${totalCatalogGames}`
        : `Sync complete! Added +${totalAdded} new games, Updated ${totalUpdated}, Total ${totalCatalogGames}`;
      setSyncProgress((prev) => (prev ? { ...prev, running: false, message: finalMsg } : null));
      showStatus(true, finalMsg);
      await loadData();
      await onRefreshParent();
      onSyncFrontend();
    } catch {
      setSyncProgress((prev) =>
        prev ? { ...prev, running: false, message: 'Network error during sync' } : null
      );
      showStatus(false, 'Network error while syncing GameCloud catalog');
    } finally {
      setBusy(null);
    }
  };

  const handleStopSync = () => {
    stopSyncRef.current = true;
  };

  const showStatus = (ok: boolean, text: string) => {
    setStatusBanner({ ok, text });
    if (ok) notify(text);
  };

  const handleClearDiagnostics = async () => {
    setBusy('clear_diag');
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/gamecloud/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearDiagnostics: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.config) {
        setConfig(json.config);
        showStatus(true, 'Diagnostic history cleared');
      }
    } catch {
      showStatus(false, 'Network error clearing diagnostics');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('save');
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/gamecloud/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          strictLiveMode,
          launchUrl,
          resellerId: resellerId ? Number(resellerId) : 0,
          prefixSegment: prefixSegment.trim() || undefined,
          apiToken: apiTokenInput.trim() || undefined,
          secretKey: secretKeyInput.trim() || undefined,
          mode,
          currencyCode,
          homeUrl,
          webhookSecret: webhookSecretInput || undefined,
          requireWebhookSecret,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showStatus(false, json.error || 'Failed to save GameCloud settings');
      } else {
        setApiTokenInput('');
        setSecretKeyInput('');
        setWebhookSecretInput('');
        setConfig(json.config);
        showStatus(true, 'GameCloud API v1.1 settings saved securely!');
        await onRefreshParent();
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Network error saving GameCloud settings');
    } finally {
      setBusy(null);
    }
  };

  const handleTestCallback = async () => {
    setBusy('test_callback');
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/gamecloud/test-callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: testPlayerId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Wallet callback self-check failed');
      } else {
        if (json.config) setConfig(json.config);
        sound.playWin();
        showStatus(
          true,
          `Callback Wallet Verified! Player ${json.username} (${json.playerId}) balance = ৳${Number(json.balance).toLocaleString()}`
        );
        await loadData();
      }
    } catch {
      showStatus(false, 'Network error testing seamless wallet callback');
    } finally {
      setBusy(null);
    }
  };

  const handleTestLaunch = async () => {
    setBusy('test_launch');
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/gamecloud/test-launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: testPlayerId, gameUid: testGameUid }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json.config) setConfig(json.config);
        showStatus(
          false,
          json.error || 'Test launch failed — verify your Reseller ID & GameCloud endpoint'
        );
      } else {
        setConfig(json.config);
        sound.playWin();
        showStatus(true, `GameCloud Launch SUCCESS! Session URL verified (${json.previewUrl})`);
        await onRefreshParent();
      }
    } catch {
      showStatus(false, 'Unable to reach GameCloud test endpoint');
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
          <div className="flex flex-wrap items-center gap-2">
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
            <label
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#002632] border border-[#0b5d66] text-xs font-bold cursor-pointer"
              title="ON থাকলে API ব্যর্থ হলে ডেমো সিমুলেটর খুলবে না, সরাসরি এরর দেখাবে"
            >
              <input
                type="checkbox"
                checked={strictLiveMode}
                onChange={(e) => setStrictLiveMode(e.target.checked)}
                className="accent-rose-400"
              />
              <span className={strictLiveMode ? 'text-amber-300' : 'text-slate-400'}>
                Strict API Only
              </span>
            </label>
            <label
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#002632] border border-[#0b5d66] text-xs font-bold cursor-pointer"
              title="GameCloud যদি কলব্যাকে আলাদা সিগনেচার/টোকেন হেডার না পাঠায় তবে এটি OFF করে টেস্ট করুন"
            >
              <input
                type="checkbox"
                checked={requireWebhookSecret}
                onChange={(e) => setRequireWebhookSecret(e.target.checked)}
                className="accent-[#23ffc8]"
              />
              <span className={requireWebhookSecret ? 'text-emerald-300' : 'text-amber-300'}>
                {requireWebhookSecret ? 'Webhook Auth ON' : 'Webhook Auth OFF'}
              </span>
            </label>
          </div>
        </div>

        {config?.lastError && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/60 text-rose-200 text-[11px] flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <div className="min-w-0 space-y-1">
                <span className="font-bold text-rose-300 block">
                  Last Launch Diagnostic{' '}
                  {config.lastErrorAt
                    ? `(${new Date(config.lastErrorAt).toLocaleString()})`
                    : ''}
                </span>
                <span className="font-mono break-all block">{config.lastError}</span>
                {/ggr\s*fund|below\s*minimum|auto-suspended|recharge\s*to\s*resume/i.test(
                  config.lastError
                ) && (
                  <span className="block text-amber-300 font-semibold">
                    GameCloud রিসেলার অ্যাকাউন্টের GGR ফান্ড ব্যালেন্স ২৫০-এর নিচে থাকায় লাইভ গেম সাসপেন্ড রয়েছে। GameCloud ড্যাশবোর্ডে GGR ব্যালেন্স রিচার্জ করলেই লাইভ গেম সাথে সাথে চালু হয়ে যাবে।
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleClearDiagnostics()}
              disabled={busy !== null}
              className="px-2.5 py-1 rounded-lg bg-rose-900/60 hover:bg-rose-800/80 border border-rose-400/40 text-rose-100 text-[10px] font-bold shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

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
            <label className="text-slate-300 block mb-1">Reseller ID (Integer, e.g. 375)</label>
            <input
              type="number"
              min={0}
              value={resellerId}
              onChange={(e) => setResellerId(e.target.value)}
              placeholder="375"
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono font-bold"
            />
          </div>

          <div>
            <label className="text-slate-300 block mb-1">API Prefix Segment</label>
            <input
              type="text"
              value={prefixSegment}
              onChange={(e) => setPrefixSegment(e.target.value.toUpperCase())}
              placeholder="RS_NAGODJE"
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono font-bold"
            />
          </div>
          <div>
            <label className="text-slate-300 block mb-1">
              API Token {config?.hasApiToken ? `(${config.tokenPreview})` : '(Required)'}
            </label>
            <input
              type="password"
              value={apiTokenInput}
              onChange={(e) => setApiTokenInput(e.target.value)}
              placeholder={config?.hasApiToken ? 'Leave blank to keep current' : 'Paste GameCloud API Token'}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            />
          </div>
          <div>
            <label className="text-slate-300 block mb-1">
              Secret Key {config?.hasSecretKey ? `(${config.secretKeyPreview})` : '(Required)'}
            </label>
            <input
              type="password"
              value={secretKeyInput}
              onChange={(e) => setSecretKeyInput(e.target.value)}
              placeholder={config?.hasSecretKey ? 'Leave blank to keep current' : 'Paste GameCloud Secret Key'}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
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
        <div className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] flex flex-col gap-2 text-xs">
          <span className="text-[11px] font-bold text-[#23ffc8] block">
            Seamless Wallet Callback URL (Paste either URL into GameCloud Operator Profile):
          </span>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <code className="text-[11px] text-[#ffe600] font-mono break-all">
              {origin}/api/v1/callback
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`${origin}/api/v1/callback`);
                notify('Callback URL (/api/v1/callback) copied!');
              }}
              className="px-3 py-1 rounded-lg bg-[#05444d] hover:bg-[#095964] text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-[#075a51]/60">
            <code className="text-[11px] text-slate-300 font-mono break-all">{callbackUrl}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(callbackUrl);
                notify('Webhook URL (/api/gamecloud/webhook) copied!');
              }}
              className="px-3 py-1 rounded-lg bg-[#05444d] hover:bg-[#095964] text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
          <span className="block text-[10px] text-slate-400">
            Supports <strong className="text-white">balance</strong>,{' '}
            <strong className="text-white">bet</strong>,{' '}
            <strong className="text-white">win</strong>, and{' '}
            <strong className="text-white">refund</strong> with duplicate{' '}
            <code className="text-[#23ffc8]">provider_txn_id</code> protection.
          </span>
          {config?.lastCallbackError && (
            <div className="pt-1 border-t border-[#075a51]/60 flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="text-amber-300 font-mono break-all">
                Last Webhook Event ({config.lastCallbackAction || 'callback'}): {config.lastCallbackError}
              </span>
              <button
                type="button"
                onClick={() => void handleClearDiagnostics()}
                disabled={busy !== null}
                className="px-2 py-0.5 rounded bg-[#05444d] hover:bg-[#095964] text-slate-200 font-bold cursor-pointer shrink-0"
              >
                Clear
              </button>
            </div>
          )}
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
            { step: '3', text: 'Games & Sports ট্যাবে প্রতিটি গেমের ৩২-অক্ষরের GameCloud game_uid সেট করুন' },
            { step: '4', text: 'নিচে Test Game Launch দিয়ে কানেকশন যাচাই করুন' },
            { step: '5', text: 'Live Launch ON ও চাইলে Strict API Only চালু করে দিন' },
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

      {/* 3. Test Game Launch */}
      <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3">
        <h4 className="text-xs font-black text-[#23ffc8] uppercase tracking-wider flex items-center gap-1.5">
          <PlayCircle className="w-4 h-4 text-[#ffe600]" />
          Test Game Launch (POST /api/v1/game/launch)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs items-end">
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
              placeholder="a04d1f3eb8ccec8a4823bdf18e3f0e84"
              className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handleTestLaunch()}
              disabled={busy !== null}
              className="flex-1 ck-gold-btn py-2 text-xs"
            >
              {busy === 'test_launch' ? 'Testing Launch...' : 'Test Launch'}
            </button>
            <button
              type="button"
              onClick={() => void handleTestCallback()}
              disabled={busy !== null}
              className="px-3 py-2 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer"
              title="গেম ব্যালেন্স কলব্যাক অ্যাকাউন্ট ব্যালেন্সের সাথে মিলছে কিনা যাচাই করুন"
            >
              {busy === 'test_callback' ? 'Checking...' : 'Verify Wallet Sync'}
            </button>
          </div>
        </div>
        {(config?.lastCallbackAt || config?.lastCallbackError) && (
          <div className="p-2.5 rounded-xl bg-[#001f26] border border-[#075a51] text-[11px] flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">
              Last Callback:{' '}
              <strong className="text-[#23ffc8]">{config.lastCallbackAction || 'balance'}</strong>{' '}
              ({config.lastCallbackPlayer || '—'}) ·{' '}
              {config.lastCallbackAt ? new Date(config.lastCallbackAt).toLocaleString() : '—'}
            </span>
            {config.lastCallbackError ? (
              <span className="text-rose-300 font-mono">{config.lastCallbackError}</span>
            ) : (
              <span className="text-emerald-300 font-bold">Wallet Sync OK</span>
            )}
          </div>
        )}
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

      {/* 5. Active Providers & Catalog Audit + Full GameCloud Sync */}
      {catalogAudit && (
        <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black text-[#ffe600] uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#23ffc8]" />
                Active Providers & Full GameCloud Catalog Sync
              </h4>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {catalogAudit.totalProviders} providers · {catalogAudit.activeGames}/{catalogAudit.totalGames} active games ·{' '}
                <span className="text-[#23ffc8] font-bold">{catalogAudit.md5VerifiedGames} MD5-verified UIDs</span> ·{' '}
                <span className="text-sky-300 font-bold">{catalogAudit.withImageGames ?? 0} real API logos</span>
                {catalogAudit.totalGames > catalogAudit.activeGames && (
                  <span className="text-amber-300 font-bold">
                    {' '}· {catalogAudit.totalGames - catalogAudit.activeGames} hidden/inactive
                  </span>
                )}
                {catalogAudit.duplicateMd5Count > 0 && (
                  <span className="text-rose-300 font-bold"> · {catalogAudit.duplicateMd5Count} duplicate MD5!</span>
                )}
              </p>
              {config?.lastSyncRowKeys && config.lastSyncRowKeys.length > 0 && (
                <p className="text-[10px] text-slate-400 font-mono mt-1 break-all">
                  Last API row fields: {config.lastSyncRowKeys.join(', ')} · Real non-placeholder logos in API payload:{' '}
                  <span className={(config.lastSyncImagesFound ?? 0) > 0 ? 'text-emerald-300' : 'text-amber-300'}>
                    {config.lastSyncImagesFound ?? 0}
                  </span>
                  {(config.lastSyncImagesFound ?? 0) === 0
                    ? ' (Catalog API text payloads are enriched automatically with 8,700+ verified official CDN artwork + NagodJet covers)'
                    : ''}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleActivateAllGames()}
                disabled={busy !== null}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {busy === 'activate_all'
                    ? 'Repairing...'
                    : catalogAudit.totalGames > catalogAudit.activeGames
                    ? `Repair & Activate All (${catalogAudit.totalGames - catalogAudit.activeGames})`
                    : 'Repair Catalog'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleCheckLiveProviders()}
                disabled={busy !== null}
                className="px-3.5 py-1.5 rounded-xl bg-[#002632] hover:bg-[#05444d] border border-[#23ffc8]/40 text-[#23ffc8] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy === 'check_providers' ? 'animate-spin' : ''}`} />
                <span>{busy === 'check_providers' ? 'Checking...' : 'Check Live GameCloud API'}</span>
              </button>
            </div>
          </div>

          {/* Full GameCloud Sync Toolbar */}
          <div className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs items-end">
              <div>
                <label className="text-[10px] text-slate-300 block mb-1">
                  Provider Filter (খালি = সব প্রোভাইডার)
                </label>
                <input
                  type="text"
                  value={syncProviderFilter}
                  onChange={(e) => setSyncProviderFilter(e.target.value)}
                  placeholder="e.g. JILI, PG Soft, Pragmatic"
                  disabled={Boolean(syncProgress?.running)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#002632] border border-[#0b5d66] text-white text-[11px]"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-300 block mb-1">Sync Depth (Pages × 500)</label>
                <select
                  value={syncMaxPages}
                  onChange={(e) => setSyncMaxPages(Number(e.target.value))}
                  disabled={Boolean(syncProgress?.running)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#002632] border border-[#0b5d66] text-[#23ffc8] font-bold text-[11px]"
                >
                  <option value={0}>All Pages (Full GameCloud Catalog)</option>
                  <option value={10}>10 Pages (~5,000 games)</option>
                  <option value={5}>5 Pages (~2,500 games)</option>
                  <option value={2}>2 Pages (~1,000 games)</option>
                </select>
              </div>
              <div className="flex flex-col gap-1 text-[10px] text-slate-300 py-0.5">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncBdtOnly}
                    onChange={(e) => setSyncBdtOnly(e.target.checked)}
                    disabled={Boolean(syncProgress?.running)}
                    className="accent-[#23ffc8]"
                  />
                  <span>BDT Games Only (Non-BDT Auto-Hide)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncSkipSweeps}
                    onChange={(e) => setSyncSkipSweeps(e.target.checked)}
                    disabled={Boolean(syncProgress?.running)}
                    className="accent-[#23ffc8]"
                  />
                  <span>Skip Sweepstakes clones</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncReactivate}
                    onChange={(e) => setSyncReactivate(e.target.checked)}
                    disabled={Boolean(syncProgress?.running)}
                    className="accent-[#ffe600]"
                  />
                  <span>Auto-activate matching BDT games</span>
                </label>
              </div>
              <div className="flex gap-2">
                {syncProgress?.running ? (
                  <button
                    type="button"
                    onClick={handleStopSync}
                    className="w-full px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop Sync</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleStartFullSync()}
                    disabled={busy !== null}
                    className="w-full ck-gold-btn py-2 text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <DownloadCloud className="w-4 h-4" />
                    <span>Sync Full Catalog</span>
                  </button>
                )}
              </div>
            </div>

            {syncProgress && (
              <div className="space-y-1.5 pt-1 border-t border-[#075a51]/60">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                  <span className="font-bold text-[#23ffc8]">{syncProgress.message}</span>
                  <span className="font-mono text-slate-300">
                    Scanned: {syncProgress.fetched.toLocaleString()} · +Added: {syncProgress.added.toLocaleString()} · Updated: {syncProgress.updated.toLocaleString()} · Total: {syncProgress.totalGames.toLocaleString()}
                  </span>
                </div>
                {syncProgress.lastPage && syncProgress.lastPage > 0 && (
                  <div className="w-full h-2 rounded-full bg-[#002632] overflow-hidden border border-[#0b5d66]">
                    <div
                      className="h-full bg-gradient-to-r from-[#23ffc8] to-[#ffe600] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.round((syncProgress.page / syncProgress.lastPage) * 100))}%`,
                      }}
                    />
                  </div>
                )}
                {syncProgress.sampleRowKeys && syncProgress.sampleRowKeys.length > 0 && (
                  <p className="text-[10px] text-slate-400 font-mono break-all">
                    API fields: {syncProgress.sampleRowKeys.join(', ')}
                    {typeof syncProgress.imagesFound === 'number'
                      ? ` · Logos detected: ${syncProgress.imagesFound}`
                      : ''}
                  </p>
                )}
                {syncProgress.sampleImageUrl && (
                  <p className="text-[10px] text-emerald-300 font-mono break-all">
                    Sample logo URL: {syncProgress.sampleImageUrl}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-[11px] max-h-56 overflow-y-auto pr-1">
            {catalogAudit.providers.map((p) => (
              <div
                key={p.name}
                className="p-2 rounded-xl bg-[#002632] border border-[#0b5d66] flex items-center justify-between gap-2"
              >
                <span className="font-bold text-white truncate">{p.name}</span>
                <span
                  className={`font-mono text-[10px] shrink-0 px-1.5 py-0.5 rounded ${
                    p.md5Verified === p.total
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : p.md5Verified > 0
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-600/30 text-slate-300'
                  }`}
                >
                  {p.md5Verified}/{p.total} MD5
                </span>
              </div>
            ))}
          </div>

          {liveProviderAudit && (
            <div className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] text-[11px] space-y-2">
              {liveProviderAudit.ok ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#23ffc8]">
                      Live GameCloud API: {liveProviderAudit.providers.length} providers ({liveProviderAudit.sampledGames} sampled
                      {liveProviderAudit.reportedTotalGames ? ` / ${liveProviderAudit.reportedTotalGames.toLocaleString()} total` : ''})
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(liveProviderAudit.checkedAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {liveProviderAudit.providers.slice(0, 24).map((lp) => (
                      <span
                        key={lp.name}
                        className="px-2 py-0.5 rounded bg-[#013941] border border-[#0b5d66] text-slate-200 font-mono text-[10px]"
                      >
                        {lp.name}: {lp.activeCount}
                      </span>
                    ))}
                  </div>
                  {liveProviderAudit.sampleRowKeys && liveProviderAudit.sampleRowKeys.length > 0 && (
                    <p className="text-[10px] text-slate-400 font-mono pt-1 border-t border-[#075a51]/50 break-all">
                      API fields returned: {liveProviderAudit.sampleRowKeys.join(', ')} · Logo URLs in sample:{' '}
                      <span className={(liveProviderAudit.imagesSampled ?? 0) > 0 ? 'text-emerald-300' : 'text-amber-300'}>
                        {liveProviderAudit.imagesSampled ?? 0}
                      </span>
                    </p>
                  )}
                </>
              ) : (
                <span className="text-rose-300">{liveProviderAudit.error}</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. Provider Pricing Catalogue Reference (from PDF Page 6) */}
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
