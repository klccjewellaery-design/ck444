import type { GameItem } from '../types';

export const MD5_UID_RE = /^[a-f0-9]{32}$/i;

const PLACEHOLDER_URL_RE =
  /(images\.placeholders\.dev|via\.placeholder\.com|placeholder\.com|placehold\.co|placehold\.it|dummyimage\.com|fakeimg\.pl|picsum\.photos\/|ipsumimage)/i;

export function isPlaceholderImageUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const u = raw.trim();
  if (!u) return false;
  if (PLACEHOLDER_URL_RE.test(u)) return true;
  if (/^data:image\/svg\+xml/i.test(u)) return true;
  if (/[?&]text=/i.test(u) && /[?&](bgColor|textColor|width|height)=/i.test(u)) return true;
  return false;
}

export function isUsableGameImageUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const u = raw.trim();
  if (!u || u === 'null' || u === 'undefined' || u === '-') return false;
  if (isPlaceholderImageUrl(u)) return false;
  return /^https:\/\//i.test(u) || u.startsWith('/assets/') || u.startsWith('/src/assets/');
}

export function normalizeTitleKey(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]/g, '');
}

function getGameRichnessScore(g: GameItem): number {
  return (
    (isUsableGameImageUrl(g.image) ? 16 : 0) +
    (g.isHot ? 8 : 0) +
    (g.hasPlayableSim ? 4 : 0) +
    (!g.id.startsWith('nxs-sync-') ? 2 : 0) +
    (g.tag ? 1 : 0)
  );
}

/**
 * Collapses duplicate entries sharing the same provider + normalized game title
 * (e.g. multi-currency/region GameCloud clones like 3x "2 Wild 2 Die"),
 * always retaining the richest record with a real image / flagship metadata.
 */
export function dedupeProviderTitles(games: GameItem[]): GameItem[] {
  if (!Array.isArray(games) || games.length <= 1) return games || [];
  const out: GameItem[] = [];
  const idxByKey = new Map<string, number>();

  for (const g of games) {
    const provKey = String(g.providerCode || g.provider || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_');
    const titleKey = normalizeTitleKey(g.title);
    const composite = titleKey ? `${provKey}::${titleKey}` : `id::${g.id}`;

    const existingIdx = idxByKey.get(composite);
    if (existingIdx !== undefined) {
      if (getGameRichnessScore(g) > getGameRichnessScore(out[existingIdx])) {
        out[existingIdx] = g;
      }
      continue;
    }
    idxByKey.set(composite, out.length);
    out.push(g);
  }
  return out;
}

export interface ProviderSummaryItem {
  name: string;
  code: string;
  total: number;
  active: number;
  md5Verified: number;
  nonMd5: number;
}

export interface CatalogAuditSummary {
  totalGames: number;
  activeGames: number;
  inactiveGames: number;
  withImageGames: number;
  md5VerifiedGames: number;
  nonMd5Games: number;
  totalProviders: number;
  duplicateMd5Count: number;
  providers: ProviderSummaryItem[];
}

// Known UID repairs applied during schema upgrade / KV catalog merge so
// existing Cloudflare KV stores get the corrected verified UIDs automatically.
const BDT_UID_UPGRADES: Array<{ id: string; oldCodes: string[]; newCode: string; providerCode?: string }> = [
  {
    id: 'nxs-jili-crazy-777',
    oldCodes: ['19bc7a9810483b7c036a9e82b74d1b28'],
    newCode: '8c62471fd4e28c084a61811a3958f7a1',
  },
  {
    id: 'nxs-rk-big-bass-bonanza',
    oldCodes: ['a1e2d7531a01882eb08df884ac2d6f3b'],
    newCode: '327fa121c295ee87c7e2c60611d064bc',
  },
  {
    id: 'nxs-rk-buffalo-king-megaways',
    oldCodes: ['7eec191ef363e4fc6f97f2c5a622af11'],
    newCode: '0ea5af839234de02f6ddcf4c51f31f59',
  },
  {
    id: 'nxs-hacksaw-toshi-ways',
    oldCodes: ['2964fa4754bf32be5ba6ae3a7bd37bc1'],
    newCode: 'ad2a575c900b7215317cb10ac5d0bf1b',
  },
  {
    id: 'nxs-hacksaw-army-of-ares',
    oldCodes: ['0a70b975abf56fd9aca336bfc06e037f'],
    newCode: 'e4a0d6047814fe0fca50112a4f8eb146',
  },
  {
    id: 'nxs-spribe-mini-roulette',
    oldCodes: ['fb20d21f04d607baf4f19268af77bcfa'],
    newCode: '9dc7ac6155c5a19c1cc204853e426367',
  },
  {
    id: 'nxs-esports-goal',
    oldCodes: ['spribe_goal_pro'],
    newCode: 'c68a515f0b3b10eec96cf6d33299f4e2',
  },
];

const CATALOG_REPAIRS: Record<string, Partial<GameItem>> = {
  'nxs-playngo-piggy-blitz': {
    gameCode: 'piggyblitzcasinogold',
  },
  'nxs-spribe-plinko': {
    gameCode: '6ab7a4fe5161936012d6b06143918223',
  },
  'nxs-esports-nexustrike': {
    gameCode: 'ESPORTS',
  },
  'cricket-9wickets': {
    providerCode: 'WICKETS9',
    gameCode: '07baf9e1388d32cd4cee0c0c91b23020',
  },
};

/**
 * Safely merges newly verified DEFAULT_GAMES into an existing DB game list
 * without overwriting admin edits, custom games, users, settings, or secrets.
 */
export function mergeCatalogGames(
  existing: GameItem[] | undefined,
  defaults: GameItem[]
): { games: GameItem[]; changed: boolean; addedCount: number; repairedCount: number } {
  const base = Array.isArray(existing) ? existing.map((g) => ({ ...g })) : [];
  let changed = !Array.isArray(existing);
  let repairedCount = 0;
  let addedCount = 0;

  if (base.length === 0) {
    return {
      games: defaults.map((g) => ({ ...g })),
      changed: true,
      addedCount: defaults.length,
      repairedCount: 0,
    };
  }

  // 1. Repair known UID collisions / unmapped flagship entries in place
  for (const game of base) {
    const bdtUpgrade = BDT_UID_UPGRADES.find(
      (u) => u.id === game.id && u.oldCodes.includes(String(game.gameCode || '').trim().toLowerCase())
    );
    if (bdtUpgrade) {
      game.gameCode = bdtUpgrade.newCode;
      if (bdtUpgrade.providerCode && !game.providerCode) game.providerCode = bdtUpgrade.providerCode;
      changed = true;
      repairedCount += 1;
      continue;
    }

    const patch = CATALOG_REPAIRS[game.id];
    if (!patch) continue;
    // Repair Piggy Blitz only if it still holds Plinko's MD5
    if (
      game.id === 'nxs-playngo-piggy-blitz' &&
      (game.gameCode || '').toLowerCase() === '6ab7a4fe5161936012d6b06143918223'
    ) {
      game.gameCode = patch.gameCode;
      changed = true;
      repairedCount += 1;
      continue;
    }
    // Repair Plinko if it lacks a valid 32-char MD5
    if (game.id === 'nxs-spribe-plinko' && !MD5_UID_RE.test((game.gameCode || '').trim())) {
      game.gameCode = patch.gameCode;
      changed = true;
      repairedCount += 1;
      continue;
    }
    // Repair 9Wickets if it lacks a valid 32-char MD5
    if (game.id === 'cricket-9wickets' && !MD5_UID_RE.test((game.gameCode || '').trim())) {
      game.gameCode = patch.gameCode;
      if (!game.providerCode) game.providerCode = patch.providerCode;
      changed = true;
      repairedCount += 1;
      continue;
    }
    if (
      game.id === 'nxs-esports-nexustrike' &&
      (game.gameCode || '').toUpperCase() === 'SPORTSBOOK'
    ) {
      game.gameCode = patch.gameCode;
      changed = true;
      repairedCount += 1;
    }
  }

  // 2. Append any missing default game (deduped by id and 32-char MD5 gameCode)
  const seenIds = new Set(base.map((g) => g.id));
  const seenMd5 = new Set(
    base
      .map((g) => String(g.gameCode || '').trim().toLowerCase())
      .filter((code) => MD5_UID_RE.test(code))
  );

  for (const def of defaults) {
    if (seenIds.has(def.id)) continue;
    const defCode = String(def.gameCode || '').trim().toLowerCase();
    if (MD5_UID_RE.test(defCode) && seenMd5.has(defCode)) continue;
    base.push({ ...def });
    seenIds.add(def.id);
    if (MD5_UID_RE.test(defCode)) seenMd5.add(defCode);
    changed = true;
    addedCount += 1;
  }

  return { games: base, changed, addedCount, repairedCount };
}

export function buildCatalogAuditSummary(games: GameItem[]): CatalogAuditSummary {
  const map = new Map<string, ProviderSummaryItem>();
  const seenMd5 = new Set<string>();
  let duplicateMd5Count = 0;
  let activeGames = 0;
  let withImageGames = 0;
  let md5VerifiedGames = 0;

  for (const g of games) {
    const isActive = g.active !== false;
    const codeRaw = String(g.gameCode || '').trim().toLowerCase();
    const isMd5 = MD5_UID_RE.test(codeRaw);
    if (isActive) activeGames += 1;
    if (isUsableGameImageUrl(g.image)) withImageGames += 1;
    if (isMd5) {
      md5VerifiedGames += 1;
      if (seenMd5.has(codeRaw)) duplicateMd5Count += 1;
      else seenMd5.add(codeRaw);
    }
    const provName = String(g.provider || g.providerCode || 'Unknown').trim();
    const provCode = String(g.providerCode || provName)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '_');
    const existing = map.get(provName);
    if (existing) {
      existing.total += 1;
      if (isActive) existing.active += 1;
      if (isMd5) existing.md5Verified += 1;
      else existing.nonMd5 += 1;
    } else {
      map.set(provName, {
        name: provName,
        code: provCode,
        total: 1,
        active: isActive ? 1 : 0,
        md5Verified: isMd5 ? 1 : 0,
        nonMd5: isMd5 ? 0 : 1,
      });
    }
  }

  const providers = Array.from(map.values()).sort(
    (a, b) => b.md5Verified - a.md5Verified || b.total - a.total || a.name.localeCompare(b.name)
  );

  return {
    totalGames: games.length,
    activeGames,
    inactiveGames: games.length - activeGames,
    withImageGames,
    md5VerifiedGames,
    nonMd5Games: games.length - md5VerifiedGames,
    totalProviders: providers.length,
    duplicateMd5Count,
    providers,
  };
}
