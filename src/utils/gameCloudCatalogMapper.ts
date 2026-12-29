import type { CategoryId, GameItem } from '../types';
import { MD5_UID_RE } from './catalogMerge';

export interface GameCloudCatalogRow {
  game_uid?: string;
  game_id?: string;
  game_name?: string;
  name?: string;
  provider_name?: string;
  provider?: string;
  provider_code?: string;
  category?: string;
  game_type?: string;
  image?: string;
  img?: string;
  thumbnail?: string;
  game_img?: string;
  banner?: string;
  status?: number | boolean | string;
}

export interface CatalogSyncChunkOptions {
  providerFilter?: string;
  activeOnly?: boolean;
  skipSweeps?: boolean;
  reactivateExisting?: boolean;
  maxCatalogGames?: number;
}

export interface CatalogSyncChunkResult {
  games: GameItem[];
  changed: boolean;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  providersAdded: string[];
}

const PROVIDER_MAP: Array<{ match: RegExp; provider: string; code: string; short: string }> = [
  { match: /^jili/i, provider: 'JILI', code: 'JILI', short: 'JL' },
  { match: /^(pg\s*soft|pgsoft|pocket\s*games|\bpg\b)/i, provider: 'PG Soft', code: 'PGSOFT', short: 'PG' },
  { match: /pragmatic.*live|pp\s*live|pplive/i, provider: 'Pragmatic Play Live', code: 'PP_LIVE_PRO', short: 'PL' },
  { match: /pragmatic/i, provider: 'Pragmatic Play', code: 'PRAGMATIC', short: 'PP' },
  { match: /^spribe/i, provider: 'Spribe', code: 'SPRIBE', short: 'SP' },
  { match: /^evolution|evolive/i, provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  { match: /in\s*out/i, provider: 'InOut', code: 'INOUT', short: 'IO' },
  { match: /fa\s*chai|fachai/i, provider: 'FaChai', code: 'FACHAI', short: 'FC' },
  { match: /hacksaw/i, provider: 'Hacksaw Gaming', code: 'HACKSAW', short: 'HS' },
  { match: /reel\s*kingdom/i, provider: 'Reel Kingdom', code: 'REELKINGDOM', short: 'RK' },
  { match: /spade/i, provider: 'Spadegaming', code: 'SPADEGAMING', short: 'SG' },
  { match: /^cq9/i, provider: 'CQ9', code: 'CQ9', short: 'C9' },
  { match: /habanero/i, provider: 'Habanero', code: 'HABANERO', short: 'HB' },
  { match: /joker/i, provider: 'Joker Gaming', code: 'JOKERGAMING', short: 'JK' },
  { match: /nolimit/i, provider: 'Nolimit City', code: 'NOLIMITCITY', short: 'NL' },
  { match: /net\s*ent/i, provider: 'NetEnt', code: 'NETENT', short: 'NE' },
  { match: /red\s*tiger/i, provider: 'Red Tiger', code: 'REDTIGER', short: 'RT' },
  { match: /play'?n\s*go|playngo/i, provider: "Play'n GO", code: 'PLAYNGO', short: 'PN' },
  { match: /dream\s*gaming|\bdg\b/i, provider: 'DreamGaming', code: 'DREAMGAMING', short: 'DG' },
  { match: /^on\s*gaming|ongaming/i, provider: 'ON Gaming', code: 'ONGAMING', short: 'ON' },
  { match: /568\s*win/i, provider: '568Win', code: '568WIN', short: '56' },
  { match: /9\s*wickets|wickets\s*9/i, provider: '9Wickets', code: 'WICKETS9', short: '9W' },
  { match: /^saba/i, provider: 'SABA', code: 'SABA', short: 'SB' },
  { match: /^jdb/i, provider: 'JDB', code: 'JDB', short: 'JD' },
  { match: /^bng|booongo/i, provider: 'BNG', code: 'BNG', short: 'BN' },
  { match: /^tada/i, provider: 'TaDa Gaming', code: 'TADA', short: 'TD' },
  { match: /ae\s*sexy|sexy\s*baccarat|awcm/i, provider: 'AE Sexy', code: 'AESEXY', short: 'AE' },
  { match: /bgaming/i, provider: 'BGaming', code: 'BGAMING', short: 'BG' },
  { match: /turbo/i, provider: 'Turbo Games', code: 'TURBO', short: 'TB' },
  { match: /smartsoft/i, provider: 'SmartSoft', code: 'SMARTSOFT', short: 'SS' },
  { match: /ezugi/i, provider: 'Ezugi', code: 'EZUGI', short: 'EZ' },
];

export function normalizeGameCloudProvider(
  rawProvider: string,
  rawCode?: string
): { provider: string; code: string; short: string } {
  const clean = String(rawProvider || rawCode || 'GameCloud').trim();
  for (const entry of PROVIDER_MAP) {
    if (entry.match.test(clean) || (rawCode && entry.match.test(rawCode))) {
      return { provider: entry.provider, code: entry.code, short: entry.short };
    }
  }
  const code = clean
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 18) || 'GAMECLOUD';
  const short =
    clean
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 2) || 'GC';
  return { provider: clean, code, short };
}

export function detectGameCloudCategory(
  title: string,
  provider: string,
  rawCategory?: string
): CategoryId {
  const hay = `${rawCategory || ''} ${provider} ${title}`.toLowerCase();
  if (/live|roulette|baccarat|blackjack|dragon\s*tiger|andar\s*bahar|teen\s*patti|sic\s*bo|crazy\s*time|monopoly|show|mega\s*wheel/.test(hay) && !/mini\s*roulette/.test(hay)) {
    return 'live';
  }
  if (/fish|fishing|hunter|shark|octopus/.test(hay)) {
    return 'fishing';
  }
  if (/aviator|crash|mines|plinko|limbo|dice|chicken\s*road|pilot|balloon|high\s*flyer|hi\s*lo|coinflip|go\s*rush|trader|goal|mini\s*roulette|hotline|spribe|inout/.test(hay)) {
    return 'crash';
  }
  if (/cricket|9wickets|lucky\s*sports/.test(hay)) {
    return 'cricket';
  }
  if (/sport|568win|saba|football\s*match|esport/.test(hay)) {
    return 'sports';
  }
  if (/keno|lottery|bingo|lotto|wingo/.test(hay)) {
    return 'lottery';
  }
  if (/poker|texas\s*hold/.test(hay)) {
    return 'poker';
  }
  return 'slots';
}

const GRADIENT_BY_CATEGORY: Record<CategoryId, { grad: string; accent: string; emoji: string }> = {
  hot: { grad: 'from-amber-950 via-orange-700 to-yellow-500', accent: '#ffe600', emoji: '🔥' },
  favorites: { grad: 'from-amber-950 via-orange-700 to-yellow-500', accent: '#ffe600', emoji: '⭐' },
  slots: { grad: 'from-indigo-950 via-purple-800 to-amber-600', accent: '#ffe600', emoji: '🎰' },
  live: { grad: 'from-rose-950 via-red-800 to-amber-600', accent: '#fb7185', emoji: '🎲' },
  cricket: { grad: 'from-emerald-950 via-green-700 to-teal-900', accent: '#23ffc8', emoji: '🏏' },
  poker: { grad: 'from-slate-900 via-emerald-800 to-teal-600', accent: '#34d399', emoji: '🃏' },
  fishing: { grad: 'from-cyan-950 via-blue-800 to-teal-600', accent: '#38bdf8', emoji: '🐟' },
  sports: { grad: 'from-green-950 via-emerald-700 to-teal-600', accent: '#4ade80', emoji: '⚽' },
  esports: { grad: 'from-violet-950 via-purple-700 to-indigo-600', accent: '#a78bfa', emoji: '🎮' },
  lottery: { grad: 'from-amber-900 via-orange-600 to-red-600', accent: '#fcd34d', emoji: '🎟️' },
  crash: { grad: 'from-emerald-950 via-teal-700 to-cyan-500', accent: '#23ffc8', emoji: '🚀' },
  my_games: { grad: 'from-emerald-950 via-green-800 to-cyan-900', accent: '#34d399', emoji: '🎮' },
  daily_wheel: { grad: 'from-amber-950 via-yellow-700 to-orange-600', accent: '#ffe600', emoji: '🎡' },
};

function isRowActive(status: GameCloudCatalogRow['status']): boolean {
  if (status === undefined || status === null) return true;
  if (typeof status === 'boolean') return status;
  if (typeof status === 'number') return status === 1;
  const s = String(status).trim().toLowerCase();
  return s === '1' || s === 'true' || s === 'active';
}

function pickHttpsImage(row: GameCloudCatalogRow): string {
  const candidates = [row.image, row.img, row.thumbnail, row.game_img, row.banner];
  for (const raw of candidates) {
    const u = String(raw || '').trim();
    if (/^https:\/\//i.test(u)) return u;
  }
  return '';
}

export function mergeGameCloudCatalogChunk(
  existing: GameItem[] | undefined,
  rows: GameCloudCatalogRow[],
  options: CatalogSyncChunkOptions = {}
): CatalogSyncChunkResult {
  const base = Array.isArray(existing) ? existing.map((g) => ({ ...g })) : [];
  const activeOnly = options.activeOnly !== false;
  const skipSweeps = options.skipSweeps !== false;
  const reactivateExisting = options.reactivateExisting !== false;
  const maxCatalogGames = options.maxCatalogGames ?? 18000;
  const filterNorm = String(options.providerFilter || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  const byMd5 = new Map<string, GameItem>();
  const seenIds = new Set<string>();
  const existingProviders = new Set<string>();

  for (const g of base) {
    seenIds.add(g.id);
    existingProviders.add(String(g.provider || '').toLowerCase());
    const code = String(g.gameCode || '').trim().toLowerCase();
    if (MD5_UID_RE.test(code) && !byMd5.has(code)) {
      byMd5.set(code, g);
    }
  }

  let changed = false;
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const providersAddedSet = new Set<string>();

  for (const row of rows) {
    const uid = String(row.game_uid || row.game_id || '').trim().toLowerCase();
    if (!MD5_UID_RE.test(uid)) {
      skippedCount += 1;
      continue;
    }
    if (activeOnly && !isRowActive(row.status)) {
      skippedCount += 1;
      continue;
    }
    const rawProv = String(row.provider_name || row.provider || '').trim();
    if (skipSweeps && /sweep/i.test(rawProv)) {
      skippedCount += 1;
      continue;
    }
    const provInfo = normalizeGameCloudProvider(rawProv, row.provider_code);
    if (filterNorm) {
      const pNorm = `${provInfo.provider} ${provInfo.code} ${rawProv}`
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      if (!pNorm.includes(filterNorm)) {
        skippedCount += 1;
        continue;
      }
    }

    const existingGame = byMd5.get(uid);
    if (existingGame) {
      let rowUpdated = false;
      if (reactivateExisting && existingGame.active === false) {
        existingGame.active = true;
        rowUpdated = true;
      }
      if (!existingGame.image) {
        const img = pickHttpsImage(row);
        if (img) {
          existingGame.image = img;
          rowUpdated = true;
        }
      }
      if (rowUpdated) {
        updatedCount += 1;
        changed = true;
      } else {
        skippedCount += 1;
      }
      continue;
    }

    if (base.length >= maxCatalogGames) {
      skippedCount += 1;
      continue;
    }

    const title = String(row.game_name || row.name || `${provInfo.provider} Game`).trim();
    const category = detectGameCloudCategory(title, provInfo.provider, row.category || row.game_type);
    const visual = GRADIENT_BY_CATEGORY[category] || GRADIENT_BY_CATEGORY.slots;
    const img = pickHttpsImage(row);
    const id = `nxs-sync-${uid.slice(0, 12)}`;
    if (seenIds.has(id)) {
      skippedCount += 1;
      continue;
    }

    const newItem: GameItem = {
      id,
      title,
      titleBn: title,
      category,
      isHot: false,
      provider: provInfo.provider,
      providerShort: provInfo.short,
      ...(img ? { image: img } : {}),
      coverGradient: visual.grad,
      coverAccent: visual.accent,
      coverEmoji: visual.emoji,
      rtp: category === 'live' ? 97.3 : category === 'crash' ? 97.0 : 96.5,
      minBet: category === 'sports' ? 50 : category === 'live' ? 20 : 10,
      maxMultiplier: category === 'live' || category === 'sports' ? 'Live Odds' : '5,000x',
      providerCode: provInfo.code,
      gameCode: uid,
      active: true,
    };

    base.push(newItem);
    byMd5.set(uid, newItem);
    seenIds.add(id);
    addedCount += 1;
    changed = true;

    const pKey = provInfo.provider.toLowerCase();
    if (!existingProviders.has(pKey)) {
      existingProviders.add(pKey);
      providersAddedSet.add(provInfo.provider);
    }
  }

  return {
    games: base,
    changed,
    addedCount,
    updatedCount,
    skippedCount,
    providersAdded: Array.from(providersAddedSet),
  };
}
