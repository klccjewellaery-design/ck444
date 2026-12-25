import React, { useState, useEffect, useCallback } from 'react';
import {
  Plug,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Copy,
  Gift,
  Sparkles,
  Download,
  Wallet,
  XCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  CategoryId,
  NexusBonusRecord,
  NexusConfigPublic,
  NexusProviderItem,
  NexusTourRecord,
  UserAccount,
} from '../types';
import { sound } from '../utils/soundEffects';

interface NexusAdminSectionProps {
  users: UserAccount[];
  onRefreshParent: () => Promise<void>;
  onSyncFrontend: () => void;
  notify: (msg: string) => void;
}

const POPULAR_PROVIDERS = [
  'JILI',
  'PGSOFT',
  'PRAGMATIC',
  'PP_LIVE_PRO',
  'EVOLUTION',
  'SPRIBE',
  'FACHAI',
  'HACKSAW',
  'FISHHUNTER',
  'REELKINGDOM',
  'SPADEGAMING',
  'JOKERGAMING',
  'CQ9',
  'HABANERO',
  'PLAYNGO',
  'NOLIMITCITY',
  'NETENT',
  'REDTIGER',
  'BIGTIMEGAMING',
  'BOOONGO',
  'PLAYSON',
  'EVOPLAY',
];

export const NexusAdminSection: React.FC<NexusAdminSectionProps> = ({
  users,
  onRefreshParent,
  onSyncFrontend,
  notify,
}) => {
  const [config, setConfig] = useState<NexusConfigPublic | null>(null);
  const [bonuses, setBonuses] = useState<NexusBonusRecord[]>([]);
  const [tours, setTours] = useState<NexusTourRecord[]>([]);
  const [providers, setProviders] = useState<NexusProviderItem[]>([]);

  // Config draft fields
  const [apiUrl, setApiUrl] = useState('https://api.nexusggr.com');
  const [agentCode, setAgentCode] = useState('');
  const [agentTokenInput, setAgentTokenInput] = useState('');
  const [walletMode, setWalletMode] = useState<'seamless' | 'transfer'>('seamless');
  const [defaultLang, setDefaultLang] = useState<'en' | 'bn'>('en');
  const [enabled, setEnabled] = useState(false);

  // Provider / Game Sync
  const [syncProvider, setSyncProvider] = useState('JILI');
  const [syncCategory, setSyncCategory] = useState<CategoryId>('slots');

  // Bonus API form (bonus_create)
  const [bonusUserId, setBonusUserId] = useState(users[1]?.id || users[0]?.id || '');
  const [bonusProvider, setBonusProvider] = useState('PRAGMATIC');
  const [bonusGameCode, setBonusGameCode] = useState('vs20fruitsw');
  const [bonusAmount, setBonusAmount] = useState(200);
  const [bonusMaxBet, setBonusMaxBet] = useState(50);

  // FreeSpin Tour API form (tour_create)
  const [tourUserId, setTourUserId] = useState(users[1]?.id || users[0]?.id || '');
  const [tourProvider, setTourProvider] = useState('PRAGMATIC');
  const [tourGameCode, setTourGameCode] = useState('vs20olympx');
  const [tourSpins, setTourSpins] = useState(15);
  const [tourBetLevel, setTourBetLevel] = useState(1);
  const [tourAmount, setTourAmount] = useState(150);

  // Transfer Wallet form
  const [txUserId, setTxUserId] = useState(users[1]?.id || users[0]?.id || '');
  const [txAmount, setTxAmount] = useState(500);

  const [busy, setBusy] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const goldApiUrl = `${origin}/api/nexus/gold_api`;

  const loadNexusData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/nexus');
      if (!res.ok) return;
      const json = await res.json();
      if (json.config) {
        const c = json.config as NexusConfigPublic;
        setConfig(c);
        setApiUrl(c.apiUrl || 'https://api.nexusggr.com');
        setAgentCode(c.agentCode || '');
        setWalletMode(c.walletMode || 'seamless');
        setDefaultLang(c.defaultLang || 'en');
        setEnabled(Boolean(c.enabled));
      }
      if (Array.isArray(json.bonuses)) setBonuses(json.bonuses);
      if (Array.isArray(json.tours)) setTours(json.tours);
    } catch {
      // Ignore transient error
    }
  }, []);

  useEffect(() => {
    void loadNexusData();
  }, [loadNexusData]);

  const showStatus = (ok: boolean, text: string) => {
    setStatusBanner({ ok, text });
    if (ok) notify(text);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('save');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          apiUrl,
          agentCode,
          agentToken: agentTokenInput || undefined,
          walletMode,
          defaultLang,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showStatus(false, json.error || 'Failed to save configuration');
      } else {
        setAgentTokenInput('');
        setConfig(json.config);
        showStatus(true, 'NexusGGR API settings saved securely on server!');
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Network error saving config');
    } finally {
      setBusy(null);
    }
  };

  const handleTestConnection = async () => {
    setBusy('test');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/test', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Upstream test failed (verify Agent Code/Token & IP whitelist)');
      } else {
        setConfig(json.config);
        showStatus(true, `Connected! NexusGGR Agent Balance: ${Number(json.balance || 0).toLocaleString()}`);
      }
    } catch {
      showStatus(false, 'Unable to reach server');
    } finally {
      setBusy(null);
    }
  };

  const handleFetchProviders = async () => {
    setBusy('providers');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/providers', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Failed to fetch provider_list');
      } else {
        setProviders(json.providers || []);
        showStatus(true, `Fetched ${(json.providers || []).length} providers from NexusGGR!`);
      }
    } catch {
      showStatus(false, 'Provider fetch failed');
    } finally {
      setBusy(null);
    }
  };

  const handleSyncGames = async () => {
    setBusy('sync_games');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/sync-games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerCode: syncProvider, category: syncCategory }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Game sync failed');
      } else {
        showStatus(
          true,
          `Synced ${syncProvider}: +${json.addedCount} added, ${json.updatedCount} updated (fetched ${json.totalFetched})`
        );
        await onRefreshParent();
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Game sync network error');
    } finally {
      setBusy(null);
    }
  };

  const handleSyncPublicGames = async () => {
    setBusy('sync_public');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/sync-public', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerCode: syncProvider, limit: 30 }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'Public catalog sync failed');
      } else {
        showStatus(
          true,
          `Imported from nexusggr.games (${syncProvider}): +${json.addedCount} added, ${json.updatedCount} updated (Total available: ${json.totalFetched})`
        );
        await onRefreshParent();
        onSyncFrontend();
      }
    } catch {
      showStatus(false, 'Network error syncing public catalog');
    } finally {
      setBusy(null);
    }
  };

  const handleCreateBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('bonus_create');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/bonus/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: bonusUserId,
          providerCode: bonusProvider,
          gameCode: bonusGameCode,
          amount: bonusAmount,
          maxBet: bonusMaxBet,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'bonus_create failed');
      } else {
        sound.playWin();
        showStatus(
          true,
          `Bonus ${json.bonus.bonusId} created (${json.bonus.upstreamSynced ? 'Live NexusGGR' : 'Local Tracked'})!`
        );
        await loadNexusData();
      }
    } catch {
      showStatus(false, 'Network error calling bonus_create');
    } finally {
      setBusy(null);
    }
  };

  const handleCancelBonus = async (bonusId: string) => {
    setBusy(`cancel-${bonusId}`);
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/bonus/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bonusId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'bonus_cancel failed');
      } else {
        showStatus(true, `Bonus ${bonusId} cancelled!`);
        await loadNexusData();
      }
    } finally {
      setBusy(null);
    }
  };

  const handleCreateTour = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('tour_create');
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/tour/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: tourUserId,
          providerCode: tourProvider,
          gameCode: tourGameCode,
          spinCount: tourSpins,
          betLevel: tourBetLevel,
          amount: tourAmount,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'tour_create failed');
      } else {
        sound.playWin();
        showStatus(true, `FreeSpin Tour ${json.tour.tourId} created!`);
        await loadNexusData();
      }
    } finally {
      setBusy(null);
    }
  };

  const handleCancelTour = async (tourId: string) => {
    setBusy(`ctour-${tourId}`);
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/tour/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tourId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || 'tour_cancel failed');
      } else {
        showStatus(true, `FreeSpin Tour ${tourId} cancelled!`);
        await loadNexusData();
      }
    } finally {
      setBusy(null);
    }
  };

  const handleTransferAction = async (action: 'user_create' | 'user_deposit' | 'user_withdraw') => {
    setBusy(`tx-${action}`);
    sound.playClick();
    try {
      const res = await fetch('/api/admin/nexus/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userId: txUserId, amount: txAmount }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showStatus(false, json.error || `${action} failed`);
      } else {
        sound.playWin();
        showStatus(true, `${action} succeeded on NexusGGR!`);
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Status Banner */}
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

      {/* 1. API Credentials & Seamless Gold API Callbacks */}
      <form
        onSubmit={handleSaveConfig}
        className="p-4 sm:p-5 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[#ffe600] flex items-center gap-2">
              <Plug className="w-4 h-4" />
              NexusGGR Aggregator & Bonus API Settings
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Connects to <span className="font-mono text-[#23ffc8]">api.nexusggr.com</span> · All tokens stay server-side only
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
                {enabled ? 'Live Launch Enabled' : 'Simulator Fallback'}
              </span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-slate-300 block mb-1">API Endpoint (HTTPS)</label>
            <input
              type="url"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="https://api.nexusggr.com"
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            />
          </div>
          <div>
            <label className="text-slate-300 block mb-1">Agent Code</label>
            <input
              type="text"
              value={agentCode}
              onChange={(e) => setAgentCode(e.target.value)}
              placeholder="your_agent_code"
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
            />
          </div>
          <div>
            <label className="text-slate-300 block mb-1">
              Agent Token {config?.hasAgentToken ? `(${config.tokenPreview})` : ''}
            </label>
            <input
              type="password"
              value={agentTokenInput}
              onChange={(e) => setAgentTokenInput(e.target.value)}
              placeholder={config?.hasAgentToken ? 'Enter new token to replace' : 'Paste agent_token'}
              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-slate-300 block mb-1">Wallet Mode</label>
              <select
                value={walletMode}
                onChange={(e) => setWalletMode(e.target.value as 'seamless' | 'transfer')}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-bold"
              >
                <option value="seamless">Seamless</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Game Lang</label>
              <select
                value={defaultLang}
                onChange={(e) => setDefaultLang(e.target.value as 'en' | 'bn')}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-bold"
              >
                <option value="en">EN</option>
                <option value="bn">BN</option>
              </select>
            </div>
          </div>
        </div>

        {/* Seamless Callback Info Box */}
        <div className="p-3 rounded-xl bg-[#001f26] border border-[#075a51] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-[#23ffc8] block">
              Seamless Wallet Callback URL (Paste in my.nexusggr.com Gold API Settings):
            </span>
            <code className="text-[11px] text-[#ffe600] font-mono break-all">{goldApiUrl}</code>
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(goldApiUrl);
              notify('Seamless Gold API URL copied!');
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
            <span>{busy === 'save' ? 'Saving...' : 'Save API Config'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={busy === 'test'}
            className="ck-teal-btn px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy === 'test' ? 'animate-spin' : ''}`} />
            <span>Test Connection (money_info)</span>
          </button>
          {typeof config?.agentBalance === 'number' && (
            <span className="px-3 py-1.5 rounded-lg bg-[#002632] border border-[#0b5d66] text-xs font-mono text-[#ffe600]">
              Agent Balance: {config.agentBalance.toLocaleString()}
            </span>
          )}
        </div>
      </form>

      {/* 2. Sync Providers & Games (provider_list & game_list) */}
      <div className="p-4 rounded-2xl bg-[#002632] border border-[#0b5d66] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-black text-[#23ffc8] uppercase tracking-wider flex items-center gap-1.5">
            <Download className="w-4 h-4" />
            Sync Providers & Game Catalog (provider_list / game_list)
          </h4>
          <button
            type="button"
            onClick={() => void handleFetchProviders()}
            disabled={busy === 'providers'}
            className="px-3 py-1.5 rounded-lg bg-[#013941] hover:bg-[#05444d] border border-[#0b5d66] text-[#ffe600] text-xs font-bold"
          >
            {busy === 'providers' ? 'Loading...' : 'Fetch Live Providers'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <select
            value={syncProvider}
            onChange={(e) => setSyncProvider(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-white font-mono"
          >
            <option value="ALL">ALL (35 Providers)</option>
            {(providers.length > 0 ? providers.map((p) => p.code) : POPULAR_PROVIDERS).map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <select
            value={syncCategory}
            onChange={(e) => setSyncCategory(e.target.value as CategoryId)}
            className="px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-white"
          >
            <option value="slots">Slots</option>
            <option value="live">Live Casino</option>
            <option value="poker">Poker / Cards</option>
            <option value="fishing">Fishing</option>
            <option value="crash">Crash</option>
            <option value="lottery">Lottery</option>
          </select>
          <button
            type="button"
            onClick={() => void handleSyncPublicGames()}
            disabled={busy === 'sync_public'}
            className="ck-teal-btn py-2 px-3 text-xs"
          >
            {busy === 'sync_public' ? 'Importing...' : `Import Public (${syncProvider})`}
          </button>
          <button
            type="button"
            onClick={() => void handleSyncGames()}
            disabled={busy === 'sync_games'}
            className="ck-gold-btn py-2 px-3 text-xs"
          >
            {busy === 'sync_games' ? 'Syncing API...' : `API Sync (${syncProvider})`}
          </button>
        </div>
        <p className="text-[11px] text-slate-400">
          Use <strong className="text-[#23ffc8]">Import Public</strong> anytime (no API key needed) to pull official titles & posters from <span className="font-mono text-[#ffe600]">nexusggr.games</span>, or <strong className="text-[#ffe600]">API Sync</strong> once your Agent Code & Token are saved.
        </p>
      </div>

      {/* 3. NexusGGR Bonus API Console (bonus_create, bonus_cancel, bonus_history) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreateBonus}
          className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3"
        >
          <h4 className="text-xs font-black text-[#ffe600] uppercase tracking-wider flex items-center gap-1.5">
            <Gift className="w-4 h-4" />
            Bonus API (bonus_create / bonus_cancel)
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-slate-300 block mb-1">Player (user_code)</label>
              <select
                value={bonusUserId}
                onChange={(e) => setBonusUserId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Provider Code</label>
              <input
                type="text"
                value={bonusProvider}
                onChange={(e) => setBonusProvider(e.target.value.toUpperCase())}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
              />
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Game Code</label>
              <input
                type="text"
                value={bonusGameCode}
                onChange={(e) => setBonusGameCode(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-slate-300 block mb-1">Amount (৳)</label>
                <input
                  type="number"
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(Number(e.target.value) || 0)}
                  className="w-full px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Max Bet</label>
                <input
                  type="number"
                  value={bonusMaxBet}
                  onChange={(e) => setBonusMaxBet(Number(e.target.value) || 0)}
                  className="w-full px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
                />
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy === 'bonus_create'}
            className="w-full ck-gold-btn py-2 text-xs"
          >
            {busy === 'bonus_create' ? 'Issuing Bonus...' : 'Issue Slot Bonus (bonus_create)'}
          </button>

          {bonuses.length > 0 && (
            <div className="space-y-1.5 max-h-44 overflow-y-auto pt-1">
              {bonuses.map((b) => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-xl bg-[#001f26] border border-[#075a51] flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {b.username} · {b.providerCode}/{b.gameCode}
                    </div>
                    <div className="text-[10px] font-mono text-[#23ffc8]">
                      {b.bonusId} · ৳{b.amount} (Max ৳{b.maxBet}) · {b.status}
                    </div>
                  </div>
                  {b.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => void handleCancelBonus(b.bonusId)}
                      disabled={busy === `cancel-${b.bonusId}`}
                      className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <XCircle className="w-3 h-3" />
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </form>

        {/* 4. FreeSpin Tour API (tour_create / tour_cancel) */}
        <form
          onSubmit={handleCreateTour}
          className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3"
        >
          <h4 className="text-xs font-black text-[#23ffc8] uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#ffe600]" />
            FreeSpin Tour API (tour_create / tour_cancel)
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-slate-300 block mb-1">Player (user_code)</label>
              <select
                value={tourUserId}
                onChange={(e) => setTourUserId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Provider / Game</label>
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="text"
                  value={tourProvider}
                  onChange={(e) => setTourProvider(e.target.value.toUpperCase())}
                  className="px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                />
                <input
                  type="text"
                  value={tourGameCode}
                  onChange={(e) => setTourGameCode(e.target.value)}
                  className="px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Spins / Bet Level</label>
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="number"
                  value={tourSpins}
                  onChange={(e) => setTourSpins(Number(e.target.value) || 1)}
                  className="px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
                />
                <input
                  type="number"
                  value={tourBetLevel}
                  onChange={(e) => setTourBetLevel(Number(e.target.value) || 1)}
                  className="px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Tour Value (৳)</label>
              <input
                type="number"
                value={tourAmount}
                onChange={(e) => setTourAmount(Number(e.target.value) || 10)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy === 'tour_create'}
            className="w-full ck-teal-btn py-2 text-xs"
          >
            {busy === 'tour_create' ? 'Creating Tour...' : 'Grant FreeSpin Tour (tour_create)'}
          </button>

          {tours.length > 0 && (
            <div className="space-y-1.5 max-h-44 overflow-y-auto pt-1">
              {tours.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-xl bg-[#001f26] border border-[#075a51] flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {t.username} · {t.spinCount} Spins ({t.gameCode})
                    </div>
                    <div className="text-[10px] font-mono text-[#ffe600]">
                      {t.tourId} · ৳{t.amount} · {t.status}
                    </div>
                  </div>
                  {t.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => void handleCancelTour(t.tourId)}
                      disabled={busy === `ctour-${t.tourId}`}
                      className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <XCircle className="w-3 h-3" />
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* 5. Transfer Wallet Manager (user_create / user_deposit / user_withdraw) */}
      <div className="p-4 rounded-2xl bg-[#002632] border border-[#0b5d66] space-y-3">
        <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-[#ffe600]" />
          Transfer Wallet Operations (user_create · user_deposit · user_withdraw)
        </h4>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={txUserId}
            onChange={(e) => setTxUserId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-white"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={txAmount}
            onChange={(e) => setTxAmount(Number(e.target.value) || 0)}
            placeholder="Amount"
            className="w-28 px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#ffe600] font-mono"
          />
          <button
            type="button"
            onClick={() => void handleTransferAction('user_create')}
            disabled={busy === 'tx-user_create'}
            className="px-3 py-2 rounded-lg bg-[#05444d] hover:bg-[#095964] text-white font-bold"
          >
            Register User
          </button>
          <button
            type="button"
            onClick={() => void handleTransferAction('user_deposit')}
            disabled={busy === 'tx-user_deposit'}
            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
          >
            Deposit to API
          </button>
          <button
            type="button"
            onClick={() => void handleTransferAction('user_withdraw')}
            disabled={busy === 'tx-user_withdraw'}
            className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold"
          >
            Withdraw from API
          </button>
        </div>
      </div>
    </div>
  );
};
