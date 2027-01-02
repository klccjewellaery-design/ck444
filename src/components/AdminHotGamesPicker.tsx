import { authFetch } from '../utils/authSession';
import React, { useEffect, useState, useMemo } from 'react';
import { Flame, Search, Plus, X, RefreshCw, ArrowUp, ArrowDown } from 'lucide-react';
import { GameItem } from '../types';
import { sound } from '../utils/soundEffects';

interface AdminHotGamesPickerProps {
  dbGames: GameItem[];
  totalGamesCount?: number;
  onRefresh: () => Promise<void>;
  onSyncFrontend: () => void;
  notify: (msg: string) => void;
}

export const AdminHotGamesPicker: React.FC<AdminHotGamesPickerProps> = ({
  dbGames,
  totalGamesCount,
  onRefresh,
  onSyncFrontend,
  notify,
}) => {
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [remoteMatches, setRemoteMatches] = useState<GameItem[] | null>(null);
  const [remoteProviders, setRemoteProviders] = useState<string[]>([]);

  const hotGames = useMemo(
    () =>
      dbGames
        .filter((g) => g.isHot && g.active)
        .sort((a, b) => (a.hotOrder ?? 9999) - (b.hotOrder ?? 9999)),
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
    return list;
  }, [dbGames]);

  const hasRemoteCatalog = Boolean(totalGamesCount && totalGamesCount > mergedCatalog.length);

  useEffect(() => {
    if (!hasRemoteCatalog) {
      setRemoteMatches(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({
          page: '1',
          limit: '36',
          provider: providerFilter,
          search: search.trim(),
          status: 'active',
        });
        const res = await authFetch(`/api/admin/games?${qs.toString()}`);
        const json = (await res.json().catch(() => ({}))) as {
          games?: GameItem[];
          providers?: Array<{ name: string }>;
        };
        if (!cancelled && res.ok && Array.isArray(json.games)) {
          setRemoteMatches(json.games);
          if (Array.isArray(json.providers)) {
            setRemoteProviders(json.providers.map((p) => p.name));
          }
        }
      } catch {
        // Keep local mergedCatalog results on transient failure
      }
    }, search ? 220 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasRemoteCatalog, search, providerFilter]);

  const providers = useMemo(() => {
    if (remoteProviders.length > 0) {
      return ['ALL', ...remoteProviders];
    }
    const set = new Set<string>();
    for (const g of mergedCatalog) {
      if (g.provider) set.add(g.provider);
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [mergedCatalog, remoteProviders]);

  const searchResults = useMemo(() => {
    if (remoteMatches) return remoteMatches;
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
  }, [remoteMatches, mergedCatalog, search, providerFilter]);

  const handleToggleHot = async (game: GameItem, nextHot: boolean) => {
    const key = game.gameCode
      ? `${(game.providerCode || game.provider).toUpperCase()}:${game.gameCode}`
      : game.id;
    setBusyKey(key);
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/games/toggle-hot', {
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

  const handleMoveHot = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= hotGames.length || reordering) return;
    const nextOrder = [...hotGames];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    const orderedIds = nextOrder.map((g) => g.id);

    setReordering(true);
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/games/reorder-hot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Failed to reorder Hot Games');
        return;
      }
      notify(`"${moved.title}" moved to #${targetIndex + 1}`);
      await onRefresh();
      onSyncFrontend();
    } catch {
      notify('Network error reordering Hot Games');
    } finally {
      setReordering(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#ffe600]/40 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#ffe600] flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>Homepage Hot / Popular Games Manager ({hotGames.length} Selected)</span>
          </h3>
          <p className="text-[11px] text-slate-300">
            Search any game from your GameCloud catalog, add/remove it from &ldquo;হট গেমস&rdquo;, and reorder with ▲/▼ arrows.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="px-3 py-1.5 rounded-lg bg-[#013941] hover:bg-[#05444d] border border-[#0b5d66] text-xs font-bold text-[#23ffc8] flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Catalog ({(totalGamesCount || mergedCatalog.length).toLocaleString()})</span>
        </button>
      </div>

      {/* Currently Selected Hot Games Chips with Reorder Arrows */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#23ffc8]">
          Active Display Order on Homepage Hot Games (#1 shows first):
        </span>
        {hotGames.length === 0 ? (
          <div className="text-xs text-slate-400 p-3 rounded-xl bg-[#001f26] border border-[#075a51]">
            No Hot Games selected yet. Pick games below to feature them on the homepage.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2.5 rounded-xl bg-[#001f26] border border-[#075a51]">
            {hotGames.map((g, idx) => (
              <div
                key={g.id}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-lg bg-gradient-to-r from-[#2c1900] to-[#013941] border border-[#ffe600]/50 text-[11px]"
              >
                <span className="text-[9px] font-mono font-black text-[#ffe600] mr-0.5">
                  #{idx + 1}
                </span>
                <span className="font-bold text-white max-w-[130px] truncate">{g.title}</span>
                <span className="text-[9px] text-[#23ffc8]">{g.providerShort}</span>
                <button
                  type="button"
                  disabled={idx === 0 || reordering}
                  onClick={() => void handleMoveHot(idx, -1)}
                  className="w-4 h-4 rounded bg-[#013941] hover:bg-[#05444d] text-[#23ffc8] flex items-center justify-center disabled:opacity-30"
                  title="Move Earlier"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === hotGames.length - 1 || reordering}
                  onClick={() => void handleMoveHot(idx, 1)}
                  className="w-4 h-4 rounded bg-[#013941] hover:bg-[#05444d] text-[#23ffc8] flex items-center justify-center disabled:opacity-30"
                  title="Move Later"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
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

      {/* Search & Provider Filter across GameCloud Games */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search any game (e.g. Aviator, Super Ace, Gates...)"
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
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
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
