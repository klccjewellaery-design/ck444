import React, { useState, useEffect, useMemo } from 'react';
import { Flame, Search, Plus, X, RefreshCw } from 'lucide-react';
import { GameItem } from '../types';
import { sound } from '../utils/soundEffects';

interface AdminHotGamesPickerProps {
  dbGames: GameItem[];
  onRefresh: () => Promise<void>;
  onSyncFrontend: () => void;
  notify: (msg: string) => void;
}

export const AdminHotGamesPicker: React.FC<AdminHotGamesPickerProps> = ({
  dbGames,
  onRefresh,
  onSyncFrontend,
  notify,
}) => {
  const [apiGames, setApiGames] = useState<GameItem[]>([]);
  const [loadingApi, setLoadingApi] = useState(false);
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadApiCatalog = async () => {
    setLoadingApi(true);
    try {
      const res = await fetch('/api/nexus/public-all-games');
      const json = (await res.json()) as { ok?: boolean; games?: GameItem[] };
      if (Array.isArray(json.games)) {
        setApiGames(json.games);
      }
    } catch {
      notify('Failed to load API game catalog');
    } finally {
      setLoadingApi(false);
    }
  };

  useEffect(() => {
    void loadApiCatalog();
  }, []);

  const hotGames = useMemo(
    () => dbGames.filter((g) => g.isHot && g.active),
    [dbGames]
  );

  const hotKeySet = useMemo(() => {
    const s = new Set<string>();
    for (const g of hotGames) {
      s.add(g.id);
      if (g.gameCode) {
        s.add(`${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}`);
      }
    }
    return s;
  }, [hotGames]);

  const isGameHot = (g: GameItem) => {
    if (hotKeySet.has(g.id)) return true;
    if (g.gameCode && hotKeySet.has(`${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}`)) {
      return true;
    }
    return false;
  };

  const mergedCatalog = useMemo(() => {
    const seen = new Set<string>();
    const list: GameItem[] = [];
    for (const g of dbGames) {
      const k = g.gameCode ? `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}` : g.id;
      if (!seen.has(k)) {
        seen.add(k);
        list.push(g);
      }
    }
    for (const g of apiGames) {
      const k = g.gameCode ? `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}` : g.id;
      if (!seen.has(k)) {
        seen.add(k);
        list.push(g);
      }
    }
    return list;
  }, [dbGames, apiGames]);

  const providers = useMemo(() => {
    const set = new Set<string>();
    for (const g of mergedCatalog) {
      if (g.provider) set.add(g.provider);
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [mergedCatalog]);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedCatalog
      .filter((g) => {
        if (providerFilter !== 'ALL' && g.provider !== providerFilter) return false;
        if (!q) return true;
        return (
          g.title.toLowerCase().includes(q) ||
          g.titleBn.toLowerCase().includes(q) ||
          g.provider.toLowerCase().includes(q) ||
          (g.gameCode || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 36);
  }, [mergedCatalog, search, providerFilter]);

  const handleToggleHot = async (game: GameItem, nextHot: boolean) => {
    const key = game.gameCode
      ? `${(game.providerCode || game.provider).toUpperCase()}:${game.gameCode}`
      : game.id;
    setBusyKey(key);
    sound.playClick();
    try {
      const res = await fetch('/api/admin/games/toggle-hot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game, isHot: nextHot }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to update hot game');
        return;
      }
      notify(nextHot ? `"${game.title}" added to Hot Games!` : `"${game.title}" removed from Hot Games`);
      await onRefresh();
      onSyncFrontend();
    } catch {
      notify('Network error updating Hot Games');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#ffe600]/40 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#ffe600] flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>Homepage Hot Games Selector ({hotGames.length} Selected)</span>
          </h3>
          <p className="text-[11px] text-slate-300">
            Search any game from your site or the full 4,175+ NexusGGR API catalog and add/remove it from Homepage &ldquo;হট গেমস&rdquo;.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadApiCatalog()}
          disabled={loadingApi}
          className="px-3 py-1.5 rounded-lg bg-[#013941] hover:bg-[#05444d] border border-[#0b5d66] text-xs font-bold text-[#23ffc8] flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingApi ? 'animate-spin' : ''}`} />
          <span>{loadingApi ? 'Loading API...' : `Catalog (${mergedCatalog.length.toLocaleString()})`}</span>
        </button>
      </div>

      {/* Currently Selected Hot Games Chips */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#23ffc8]">
          Currently Active on Homepage Hot Games:
        </span>
        {hotGames.length === 0 ? (
          <div className="text-xs text-slate-400 p-3 rounded-xl bg-[#001f26] border border-[#075a51]">
            No Hot Games selected yet. Pick games below to feature them on the homepage.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl bg-[#001f26] border border-[#075a51]">
            {hotGames.map((g) => (
              <div
                key={g.id}
                className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-lg bg-gradient-to-r from-[#2c1900] to-[#013941] border border-[#ffe600]/50 text-[11px]"
              >
                <span className="font-bold text-white max-w-[140px] truncate">{g.title}</span>
                <span className="text-[9px] text-[#23ffc8]">{g.providerShort}</span>
                <button
                  type="button"
                  onClick={() => void handleToggleHot(g, false)}
                  className="w-4 h-4 rounded bg-rose-600/80 hover:bg-rose-500 text-white flex items-center justify-center"
                  title="Remove from Hot Games"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search & Provider Filter across 4,175+ API Games */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search any game from 4,175+ API catalog (e.g. Aviator, Super Ace, Gates...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white focus:border-[#23ffc8] focus:outline-none"
          />
        </div>
        <select
          value={providerFilter}
          onChange={(e) => setProviderFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#ffe600] font-bold sm:w-52"
        >
          {providers.map((p) => (
            <option key={p} value={p}>
              {p === 'ALL' ? 'All Providers' : p}
            </option>
          ))}
        </select>
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
        {searchResults.map((g) => {
          const hot = isGameHot(g);
          const key = g.gameCode
            ? `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode}`
            : g.id;
          return (
            <div
              key={key}
              className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                hot
                  ? 'bg-[#1a2e22] border-[#ffe600]/60'
                  : 'bg-[#013941] border-[#0b5d66]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {g.image ? (
                  <img
                    src={g.image}
                    alt={g.title}
                    referrerPolicy="no-referrer"
                    className="w-9 h-11 rounded object-cover border border-[#0b5d66] shrink-0"
                  />
                ) : (
                  <span className="text-xl shrink-0">{g.coverEmoji}</span>
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-white truncate">{g.title}</div>
                  <div className="text-[10px] text-[#23ffc8] truncate">
                    {g.provider} · {g.category}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={busyKey === key}
                onClick={() => void handleToggleHot(g, !hot)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black shrink-0 flex items-center gap-1 transition-all ${
                  hot
                    ? 'bg-rose-600/90 hover:bg-rose-500 text-white'
                    : 'bg-[#ffe600] hover:bg-yellow-300 text-[#421700]'
                }`}
              >
                {hot ? (
                  <>
                    <X className="w-3 h-3" /> Remove
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3" /> Hot
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
