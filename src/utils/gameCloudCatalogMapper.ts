import type { CategoryId, GameItem } from '../types';
import { resolveVerifiedCdnLogo } from '../data/verifiedCdnLogos';
import {
  dedupeProviderTitles,
  isPlaceholderImageUrl,
  isUsableGameImageUrl,
  MD5_UID_RE,
  normalizeTitleKey,
} from './catalogMerge';

export { isPlaceholderImageUrl, isUsableGameImageUrl };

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
  imgUrl?: string;
  img_url?: string;
  image_url?: string;
  thumbnail?: string;
  thumb?: string;
  icon?: string;
  logo?: string;
  game_img?: string;
  game_image?: string;
  game_logo?: string;
  game_icon?: string;
  game_thumb?: string;
  cover?: string;
  cover_url?: string;
  banner?: string;
  banner_url?: string;
  bannerUrl?: string;
  pic?: string;
  picture?: string;
  poster?: string;
  poster_url?: string;
  icon_url?: string;
  iconUrl?: string;
  logo_url?: string;
  logoUrl?: string;
  thumb_url?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  img_path?: string;
  artwork?: string;
  artwork_url?: string;
  square_img?: string;
  portrait_img?: string;
  cdn_image?: string;
  images?: unknown;
  media?: unknown;
  assets?: unknown;
  status?: number | boolean | string;
}

export interface CatalogSyncChunkOptions {
  providerFilter?: string;
  activeOnly?: boolean;
  skipSweeps?: boolean;
  reactivateExisting?: boolean;
  maxCatalogGames?: number;
  baseOrigin?: string;
}

export interface CatalogSyncChunkResult {
  games: GameItem[];
  changed: boolean;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  imagesFoundCount: number;
  sampleImageUrl?: string;
  providersAdded: string[];
}

const PROVIDER_MAP: Array<{ match: RegExp; provider: string; code: string; short: string }> = [
  { match: /^jili/i, provider: 'JILI', code: 'JILI', short: 'JL' },
  { match: /^tada/i, provider: 'TaDa Gaming', code: 'TADA', short: 'TD' },
  { match: /^(pgs|pegasus)$/i, provider: 'Pegasus', code: 'PGS', short: 'PX' },
  { match: /^(pg\s*soft|pgsoft|pocket\s*games|\bpg\b)$/i, provider: 'PG Soft', code: 'PGSOFT', short: 'PG' },
  { match: /^(pg\s*soft|pgsoft|pocket\s*games)/i, provider: 'PG Soft', code: 'PGSOFT', short: 'PG' },
  { match: /pragmatic.*live|pp\s*live|pplive/i, provider: 'Pragmatic Play Live', code: 'PP_LIVE_PRO', short: 'PL' },
  { match: /^(pp|pragmatic)(\s|$)/i, provider: 'Pragmatic Play', code: 'PRAGMATIC', short: 'PP' },
  { match: /^spribe/i, provider: 'Spribe', code: 'SPRIBE', short: 'SP' },
  { match: /^evolution|evolive/i, provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  { match: /^evoplay/i, provider: 'Evoplay', code: 'EVOPLAY_ASIA', short: 'EP' },
  { match: /in\s*out/i, provider: 'InOut', code: 'INOUT', short: 'IO' },
  { match: /fa\s*chai|fachai/i, provider: 'FaChai', code: 'FACHAI', short: 'FC' },
  { match: /hacksaw/i, provider: 'Hacksaw Gaming', code: 'HACKSAW', short: 'HS' },
  { match: /reel\s*kingdom/i, provider: 'Reel Kingdom', code: 'REELKINGDOM', short: 'RK' },
  { match: /^(sg|spade)/i, provider: 'Spadegaming', code: 'SPADEGAMING', short: 'SG' },
  { match: /^cq9/i, provider: 'CQ9', code: 'CQ9', short: 'C9' },
  { match: /habanero/i, provider: 'Habanero', code: 'HABANERO', short: 'HB' },
  { match: /joker/i, provider: 'Joker Gaming', code: 'JOKERGAMING', short: 'JK' },
  { match: /nolimit/i, provider: 'Nolimit City', code: 'NOLIMITCITY', short: 'NL' },
  { match: /net\s*ent/i, provider: 'NetEnt', code: 'NETENT', short: 'NE' },
  { match: /red\s*tiger/i, provider: 'Red Tiger', code: 'REDTIGER', short: 'RT' },
  { match: /play'?n\s*go|playngo/i, provider: "Play'n GO", code: 'PLAYNGO', short: 'PN' },
  { match: /^playtech/i, provider: 'Playtech', code: 'PLAYTECH_ASIA', short: 'PT' },
  { match: /dream\s*gaming|\bdg\b/i, provider: 'DreamGaming', code: 'DREAMGAMING', short: 'DG' },
  { match: /^on\s*gaming|ongaming/i, provider: 'ON Gaming', code: 'ONGAMING', short: 'ON' },
  { match: /568\s*win/i, provider: '568Win', code: '568WIN', short: '56' },
  { match: /9\s*wickets|wickets\s*9/i, provider: '9Wickets', code: 'WICKETS9', short: '9W' },
  { match: /^saba/i, provider: 'SABA', code: 'SABA', short: 'SB' },
  { match: /^jdb/i, provider: 'JDB', code: 'JDB', short: 'JD' },
  { match: /^bng|booongo|3\s*oks/i, provider: 'BNG', code: 'BNG', short: 'BN' },
  { match: /ae\s*sexy|sexy\s*baccarat|awcm/i, provider: 'AE Sexy', code: 'AESEXY', short: 'AE' },
  { match: /^(bg|bgaming)$/i, provider: 'BGaming', code: 'BGAMING', short: 'BG' },
  { match: /^(mg|microgaming)$/i, provider: 'Microgaming', code: 'MG', short: 'MG' },
  { match: /^(ka|ka\s*gaming|kagaming)$/i, provider: 'KA Gaming', code: 'KA', short: 'KA' },
  { match: /^(qt|qtech)$/i, provider: 'QTech', code: 'QT', short: 'QT' },
  { match: /turbo/i, provider: 'Turbo Games', code: 'TURBO', short: 'TB' },
  { match: /smartsoft/i, provider: 'SmartSoft', code: 'SMARTSOFT', short: 'SS' },
  { match: /ezugi/i, provider: 'Ezugi', code: 'EZUGI', short: 'EZ' },
  { match: /^endorphina/i, provider: 'Endorphina', code: 'ENDORPHINA', short: 'EN' },
  { match: /^ruby\s*play/i, provider: 'RubyPlay', code: 'RUBYPLAY', short: 'RP' },
  { match: /^booming/i, provider: 'Booming Games', code: 'BOOMING_GAMES', short: 'BM' },
  { match: /^amigo/i, provider: 'Amigo Gaming', code: 'AMIGO', short: 'AM' },
  { match: /^onlyplay/i, provider: 'Onlyplay', code: 'ONLYPLAY', short: 'OP' },
  { match: /^penguinking/i, provider: 'PenguinKing', code: 'PENGUINKING', short: 'PK' },
  { match: /^skywind/i, provider: 'Skywind', code: 'SKYWIND', short: 'SW' },
  { match: /^barbara\s*bang/i, provider: 'Barbara Bang', code: 'BARBARA_BANG', short: 'BB' },
  { match: /^game\s*art/i, provider: 'GameArt', code: 'GAMEART', short: 'GA' },
  { match: /^avatar\s*ux/i, provider: 'AvatarUX', code: 'AVATARUX', short: 'AX' },
  { match: /^bet\s*soft/i, provider: 'Betsoft', code: 'BETSOFT', short: 'BS' },
  { match: /^galaxsys/i, provider: 'Galaxsys', code: 'GALAXSYS', short: 'GX' },
  { match: /^playson/i, provider: 'Playson', code: 'PLAYSON', short: 'PS' },
  { match: /^relax/i, provider: 'Relax Gaming', code: 'RELAX', short: 'RX' },
  { match: /^creedroomz/i, provider: 'CreedRoomz', code: 'CREEDROOMZ', short: 'CR' },
  { match: /^dragon\s*gaming/i, provider: 'Dragon Gaming', code: 'DRAGON_GAMING', short: 'DR' },
  { match: /^dragoon\s*soft/i, provider: 'Dragoon Soft', code: 'DRAGOON_SOFT', short: 'DS' },
  { match: /^ygr/i, provider: 'YGR', code: 'YGR', short: 'YG' },
  { match: /^next\s*spin|nextspin/i, provider: 'NextSpin', code: 'NEXTSPIN', short: 'NS' },
  { match: /^evo888h5/i, provider: 'EVO888H5', code: 'EVO888H5', short: 'E8' },
  { match: /^ag$/i, provider: 'Asia Gaming', code: 'AG', short: 'AG' },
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

function normalizeCandidateImageUrl(raw: unknown, baseOrigin?: string): string {
  if (typeof raw !== 'string') return '';
  let u = raw.trim();
  if (!u || u === 'null' || u === 'undefined' || u === '-') return '';
  if (u.startsWith('//')) {
    u = `https:${u}`;
  } else if (/^http:\/\//i.test(u)) {
    u = `https://${u.slice(7)}`;
  } else if (baseOrigin && u.startsWith('/')) {
    u = `${baseOrigin.replace(/\/+$/, '')}${u}`;
  } else if (baseOrigin && !/^https:\/\//i.test(u) && /\.(webp|png|jpg|jpeg|avif|gif)(\?.*)?$/i.test(u)) {
    u = `${baseOrigin.replace(/\/+$/, '')}/${u.replace(/^\/+/, '')}`;
  }
  if (/^https:\/\//i.test(u) && !isPlaceholderImageUrl(u)) return u;
  return '';
}

function pickFromNested(obj: unknown, baseOrigin?: string, depth = 0): string {
  if (!obj || typeof obj !== 'object' || depth > 2) return '';
  const record = obj as Record<string, unknown>;
  const preferred = ['portrait', 'vertical', 'poster', 'cover', 'url', 'src', 'image', 'img', 'thumb', 'thumbnail', 'icon', 'logo', 'banner', 'square', 'default'];
  for (const key of preferred) {
    const val = record[key];
    const direct = normalizeCandidateImageUrl(val, baseOrigin);
    if (direct) return direct;
  }
  for (const val of Object.values(record)) {
    const direct = normalizeCandidateImageUrl(val, baseOrigin);
    if (direct) return direct;
    if (val && typeof val === 'object') {
      const nested = pickFromNested(val, baseOrigin, depth + 1);
      if (nested) return nested;
    }
  }
  return '';
}

export function pickHttpsImage(row: GameCloudCatalogRow, baseOrigin?: string): string {
  const candidates = [
    row.portrait_img,
    row.image,
    row.img,
    row.imgUrl,
    row.img_url,
    row.image_url,
    row.imageUrl,
    row.game_img,
    row.game_image,
    row.cover,
    row.cover_url,
    row.poster,
    row.poster_url,
    row.thumbnail,
    row.thumbnailUrl,
    row.thumb,
    row.thumb_url,
    row.game_thumb,
    row.banner,
    row.banner_url,
    row.bannerUrl,
    row.artwork,
    row.artwork_url,
    row.cdn_image,
    row.square_img,
    row.pic,
    row.picture,
    row.game_logo,
    row.logo_url,
    row.logoUrl,
    row.logo,
    row.game_icon,
    row.icon_url,
    row.iconUrl,
    row.icon,
    row.img_path,
  ];
  for (const raw of candidates) {
    const resolved = normalizeCandidateImageUrl(raw, baseOrigin);
    if (resolved) return resolved;
  }
  const nestedSources = [row.images, row.media, row.assets];
  for (const src of nestedSources) {
    const resolved = pickFromNested(src, baseOrigin);
    if (resolved) return resolved;
  }
  // Fallback scan for any unknown key containing img/image/thumb/logo/cover/banner
  const rawRecord = row as Record<string, unknown>;
  for (const [k, v] of Object.entries(rawRecord)) {
    if (/(img|image|thumb|logo|cover|banner|poster|icon|art|pic)/i.test(k)) {
      const resolved = normalizeCandidateImageUrl(v, baseOrigin);
      if (resolved) return resolved;
    }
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
  const baseOrigin = options.baseOrigin;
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
  let imagesFoundCount = 0;
  let sampleImageUrl: string | undefined;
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
    const title = String(row.game_name || row.name || `${provInfo.provider} Game`).trim();
    const img =
      pickHttpsImage(row, baseOrigin) ||
      resolveVerifiedCdnLogo(provInfo.code, title) ||
      '';
    if (img) {
      imagesFoundCount += 1;
      if (!sampleImageUrl) sampleImageUrl = img;
    }

    if (existingGame) {
      let rowUpdated = false;
      if (reactivateExisting && existingGame.active === false) {
        existingGame.active = true;
        rowUpdated = true;
      }
      if (isPlaceholderImageUrl(existingGame.image)) {
        if (img) {
          existingGame.image = img;
        } else {
          delete existingGame.image;
        }
        rowUpdated = true;
      } else if (!existingGame.image && img) {
        existingGame.image = img;
        rowUpdated = true;
      }
      if (existingGame.provider !== provInfo.provider || existingGame.providerCode !== provInfo.code) {
        const key = String(existingGame.provider || '').trim().toUpperCase();
        if (EXACT_ALIAS_MAP[key]) {
          existingGame.provider = provInfo.provider;
          existingGame.providerCode = provInfo.code;
          existingGame.providerShort = provInfo.short;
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

    const category = detectGameCloudCategory(title, provInfo.provider, row.category || row.game_type);
    const visual = GRADIENT_BY_CATEGORY[category] || GRADIENT_BY_CATEGORY.slots;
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
    imagesFoundCount,
    sampleImageUrl,
    providersAdded: Array.from(providersAddedSet),
  };
}

// Known exact short-code provider aliases returned by GameCloud /api/v1/game/games
const EXACT_ALIAS_MAP: Record<string, { provider: string; code: string; short: string }> = {
  PP: { provider: 'Pragmatic Play', code: 'PRAGMATIC', short: 'PP' },
  'PP LIVE': { provider: 'Pragmatic Play Live', code: 'PP_LIVE_PRO', short: 'PL' },
  PGS: { provider: 'Pegasus', code: 'PGS', short: 'PX' },
  PG: { provider: 'PG Soft', code: 'PGSOFT', short: 'PG' },
  SG: { provider: 'Spadegaming', code: 'SPADEGAMING', short: 'SG' },
  BG: { provider: 'BGaming', code: 'BGAMING', short: 'BG' },
  KA: { provider: 'KA Gaming', code: 'KA', short: 'KA' },
  MG: { provider: 'Microgaming', code: 'MG', short: 'MG' },
  QT: { provider: 'QTech', code: 'QT', short: 'QT' },
  TADA: { provider: 'TaDa Gaming', code: 'TADA', short: 'TD' },
  TADA_GAMING: { provider: 'TaDa Gaming', code: 'TADA', short: 'TD' },
  'BNG(3OKS)': { provider: 'BNG', code: 'BNG', short: 'BN' },
  'PLAY\'N GO': { provider: "Play'n GO", code: 'PLAYNGO', short: 'PN' },
  'HACKSAW ASIA': { provider: 'Hacksaw Gaming', code: 'HACKSAW', short: 'HS' },
  'HACKSAW LATAM': { provider: 'Hacksaw Gaming', code: 'HACKSAW', short: 'HS' },
  'HACKSAW WORLD': { provider: 'Hacksaw Gaming', code: 'HACKSAW', short: 'HS' },
  'EVOPLAY ASIA': { provider: 'Evoplay', code: 'EVOPLAY_ASIA', short: 'EP' },
  'EVOPLAY EU': { provider: 'Evoplay', code: 'EVOPLAY_ASIA', short: 'EP' },
  'PLAYTECH ASIA': { provider: 'Playtech', code: 'PLAYTECH_ASIA', short: 'PT' },
  'PLAYTECH EU': { provider: 'Playtech', code: 'PLAYTECH_ASIA', short: 'PT' },
  'TURBO ASIA': { provider: 'Turbo Games', code: 'TURBO', short: 'TB' },
  'TURBO EU': { provider: 'Turbo Games', code: 'TURBO', short: 'TB' },
  'EVOLUTION-RED TIGER ASIA': { provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  'EVOLUTION-NETENT ASIA': { provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  'EVOLUTION-NLC ASIA': { provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  'EVOLUTION-BTG ASIA': { provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  'EVOLUTION LIVE ROW': { provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
  'EVOLUTION-LIVE ASIA': { provider: 'Evolution', code: 'EVOLUTION', short: 'EV' },
};

/**
 * Unifies split GameCloud short-code provider labels (e.g. PP -> Pragmatic Play,
 * PGS -> PG Soft, SG -> Spadegaming) without renaming custom/local providers.
 */
export function normalizeCatalogProviders(
  games: GameItem[] | undefined
): { games: GameItem[]; changed: boolean; normalizedCount: number } {
  if (!Array.isArray(games) || games.length === 0) {
    return { games: [], changed: false, normalizedCount: 0 };
  }
  let changed = false;
  let normalizedCount = 0;
  const out = games.map((g) => {
    const key = String(g.provider || '').trim().toUpperCase();
    const mapped = EXACT_ALIAS_MAP[key];
    if (!mapped) return g;
    if (g.provider === mapped.provider && g.providerCode === mapped.code) return g;
    changed = true;
    normalizedCount += 1;
    return {
      ...g,
      provider: mapped.provider,
      providerCode: mapped.code,
      providerShort: mapped.short,
    };
  });
  return { games: out, changed, normalizedCount };
}

export interface CatalogHealthRepairResult {
  games: GameItem[];
  changed: boolean;
  activatedCount: number;
  duplicatesRemoved: number;
  providersNormalized: number;
  categoriesRepaired: number;
  imagesInherited: number;
  placeholdersStripped: number;
}

const LEGACY_GAMECLOUD_UID_MAP: Record<string, string> = {
  ad2a575c900b7215317cb10ac5d0bf1b: '2964fa4754bf32be5ba6ae3a7bd37bc1',
  e4a0d6047814fe0fca50112a4f8eb146: '0a70b975abf56fd9aca336bfc06e037f',
  a64f8dd3a43b182af99a5c808e50281f: '4a858d6b74c05260d3ea2762838798c7',
  f4518e68c2850dca9192d50a51545363: '7f50a6fbfcd9257299303b5757d43525',
  '8cb8868012fe084a9faa8f72b8f4478f': '3b43390eebe1f1a84b15f1251a253b24',
  '5a3b314ddbff34a180a3ccd0b29f400c': 'a8d52f6fa06dafce786d70d190c25cbe',
  c87da5e03ca594bbb1527be612a9adb7: '624db9f6b362baf19796f281dfdee1ab',
  d7dd9fb0cd485b97757c9b4d627ead9e: '9b25f8d744859c6840d16ff6103dc5a6',
};

export function enrichGamesWithVerifiedLogos(
  games: GameItem[] | undefined,
  verifiedSourceGames?: GameItem[]
): { games: GameItem[]; enrichedCount: number; placeholdersStripped: number } {
  if (!Array.isArray(games) || games.length === 0) {
    return { games: [], enrichedCount: 0, placeholdersStripped: 0 };
  }

  const verifiedByProvTitle = new Map<string, string>();
  const verifiedByTitle = new Map<string, string>();
  const registerVerified = (item: GameItem) => {
    const img = typeof item.image === 'string' ? item.image.trim() : '';
    if (!isUsableGameImageUrl(img)) return;
    const tKey = normalizeTitleKey(item.title);
    if (!tKey) return;
    const pKey = String(item.providerCode || item.provider || '').trim().toUpperCase();
    if (pKey && !verifiedByProvTitle.has(`${pKey}::${tKey}`)) {
      verifiedByProvTitle.set(`${pKey}::${tKey}`, img);
    }
    if (tKey.length >= 6 && !verifiedByTitle.has(tKey)) {
      verifiedByTitle.set(tKey, img);
    }
  };
  for (const g of games) registerVerified(g);
  if (Array.isArray(verifiedSourceGames)) {
    for (const vg of verifiedSourceGames) registerVerified(vg);
  }

  let enrichedCount = 0;
  let placeholdersStripped = 0;

  const out = games.map((raw) => {
    let g = raw;
    let cloned = false;
    const legacyCode = String(g.gameCode || '').trim().toLowerCase();
    const migratedCode = legacyCode ? LEGACY_GAMECLOUD_UID_MAP[legacyCode] : undefined;
    if (migratedCode) {
      g = { ...g, gameCode: migratedCode };
      cloned = true;
      enrichedCount += 1;
    }
    if (isPlaceholderImageUrl(g.image)) {
      if (!cloned) g = { ...g };
      delete g.image;
      cloned = true;
      placeholdersStripped += 1;
    }
    if (!isUsableGameImageUrl(g.image)) {
      const tKey = normalizeTitleKey(g.title);
      const gProv = String(g.providerCode || g.provider || '').trim().toUpperCase();
      const matchedImg =
        (gProv ? verifiedByProvTitle.get(`${gProv}::${tKey}`) : undefined) ||
        (tKey.length >= 6 ? verifiedByTitle.get(tKey) : undefined) ||
        resolveVerifiedCdnLogo(gProv || g.provider, g.title);
      if (matchedImg) {
        if (!cloned) g = { ...g };
        g.image = matchedImg;
        enrichedCount += 1;
      }
    }
    return g;
  });

  return { games: out, enrichedCount, placeholdersStripped };
}

/**
 * Full one-click catalog repair:
 * - Activates all inactive/off games
 * - Strips placeholder text-only image URLs (e.g. images.placeholders.dev)
 * - Removes duplicate MD5 gameCode entries (keeping the richest record)
 * - Unifies split provider short-codes (PP, PGS, PG, SG, BG, KA, MG, QT)
 * - Re-classifies generic synced games whose title clearly indicates fishing/live/crash/sports/lottery/poker
 * - Attaches verified CDN logos from bundled flagship games and verified studio CDNs
 */
export function repairCatalogHealth(
  games: GameItem[] | undefined,
  verifiedSourceGames?: GameItem[]
): CatalogHealthRepairResult {
  if (!Array.isArray(games) || games.length === 0) {
    return {
      games: [],
      changed: false,
      activatedCount: 0,
      duplicatesRemoved: 0,
      providersNormalized: 0,
      categoriesRepaired: 0,
      imagesInherited: 0,
      placeholdersStripped: 0,
    };
  }

  let activatedCount = 0;
  let duplicatesRemoved = 0;
  let providersNormalized = 0;
  let categoriesRepaired = 0;
  let imagesInherited = 0;
  let placeholdersStripped = 0;

  const verifiedByProvTitle = new Map<string, string>();
  const verifiedByTitle = new Map<string, string>();
  const registerVerified = (item: GameItem) => {
    const img = typeof item.image === 'string' ? item.image.trim() : '';
    if (!isUsableGameImageUrl(img)) return;
    const tKey = normalizeTitleKey(item.title);
    if (!tKey) return;
    const pKey = String(item.providerCode || item.provider || '').trim().toUpperCase();
    if (pKey && !verifiedByProvTitle.has(`${pKey}::${tKey}`)) {
      verifiedByProvTitle.set(`${pKey}::${tKey}`, img);
    }
    if (!verifiedByTitle.has(tKey)) {
      verifiedByTitle.set(tKey, img);
    }
  };
  for (const g of games) registerVerified(g);
  if (Array.isArray(verifiedSourceGames)) {
    for (const vg of verifiedSourceGames) registerVerified(vg);
  }

  const deduped: GameItem[] = [];
  const md5Index = new Map<string, number>();

  for (const raw of games) {
    const g: GameItem = { ...raw };
    if (g.active === false) {
      g.active = true;
      activatedCount += 1;
    }

    if (isPlaceholderImageUrl(g.image)) {
      delete g.image;
      placeholdersStripped += 1;
    }

    const pKey = String(g.provider || '').trim().toUpperCase();
    const mapped = EXACT_ALIAS_MAP[pKey];
    if (mapped && (g.provider !== mapped.provider || g.providerCode !== mapped.code)) {
      g.provider = mapped.provider;
      g.providerCode = mapped.code;
      g.providerShort = mapped.short;
      providersNormalized += 1;
    }

    // Re-detect category only for synced games currently stuck in slots
    if (g.id.startsWith('nxs-sync-') && g.category === 'slots') {
      const detected = detectGameCloudCategory(g.title, g.provider);
      if (detected !== g.category) {
        g.category = detected;
        categoriesRepaired += 1;
      }
    }

    // Inherit verified CDN image if this game lacks a usable image
    if (!isUsableGameImageUrl(g.image)) {
      const tKey = normalizeTitleKey(g.title);
      const gProv = String(g.providerCode || g.provider || '').trim().toUpperCase();
      const matchedImg =
        (gProv ? verifiedByProvTitle.get(`${gProv}::${tKey}`) : undefined) ||
        (tKey.length >= 6 ? verifiedByTitle.get(tKey) : undefined) ||
        resolveVerifiedCdnLogo(gProv || g.provider, g.title);
      if (matchedImg) {
        g.image = matchedImg;
        imagesInherited += 1;
      }
    }

    const code = String(g.gameCode || '').trim().toLowerCase();
    if (MD5_UID_RE.test(code)) {
      const existingIdx = md5Index.get(code);
      if (existingIdx !== undefined) {
        const cur = deduped[existingIdx];
        const curScore = (isUsableGameImageUrl(cur.image) ? 4 : 0) + (cur.isHot ? 2 : 0) + (cur.hasPlayableSim ? 1 : 0);
        const newScore = (isUsableGameImageUrl(g.image) ? 4 : 0) + (g.isHot ? 2 : 0) + (g.hasPlayableSim ? 1 : 0);
        if (newScore > curScore) {
          deduped[existingIdx] = g;
        }
        duplicatesRemoved += 1;
        continue;
      }
      md5Index.set(code, deduped.length);
    }

    deduped.push(g);
  }

  return {
    games: deduped,
    changed:
      activatedCount > 0 ||
      duplicatesRemoved > 0 ||
      providersNormalized > 0 ||
      categoriesRepaired > 0 ||
      imagesInherited > 0 ||
      placeholdersStripped > 0,
    activatedCount,
    duplicatesRemoved,
    providersNormalized,
    categoriesRepaired,
    imagesInherited,
    placeholdersStripped,
  };
}

export interface CompactProviderCount {
  code: string;
  name: string;
  count: number;
}

export interface PublicCatalogSummary {
  totalGames: number;
  totalProviders: number;
  providers: CompactProviderCount[];
  paginated: boolean;
}

export function buildProviderCounts(activeGames: GameItem[]): CompactProviderCount[] {
  const map = new Map<string, { name: string; count: number }>();
  for (const g of activeGames) {
    const code = String(g.providerCode || g.provider || '')
      .trim()
      .toUpperCase();
    if (!code) continue;
    const cur = map.get(code);
    if (cur) {
      cur.count += 1;
    } else {
      map.set(code, { name: String(g.provider || code).trim(), count: 1 });
    }
  }
  return Array.from(map.entries())
    .map(([code, info]) => ({ code, name: info.name, count: info.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function sanitizeGameForPublic(game: GameItem): GameItem {
  if (!isPlaceholderImageUrl(game.image)) return game;
  const { image: _dropped, ...rest } = game;
  return rest;
}

/**
 * Returns a fast curated initial slice (~240 games max) plus full provider counts
 * so /api/bootstrap stays ~120KB instead of ~6MB when 15,000+ games are synced.
 */
export function buildBootstrapGamesPayload(
  allGames: GameItem[] | undefined,
  full = false
): { games: GameItem[]; catalogSummary: PublicCatalogSummary } {
  const rawActive = (Array.isArray(allGames) ? allGames : []).filter((g) => g.active !== false);
  const active = dedupeProviderTitles(rawActive);
  const providers = buildProviderCounts(active);

  if (full || active.length <= 400) {
    return {
      games: active.map(sanitizeGameForPublic),
      catalogSummary: {
        totalGames: active.length,
        totalProviders: providers.length,
        providers,
        paginated: false,
      },
    };
  }

  // Prioritize flagship games (with usable real CDN image or isHot), then fill up to 240
  const prioritized: GameItem[] = [];
  const seen = new Set<string>();
  const add = (g: GameItem) => {
    if (prioritized.length >= 240 || seen.has(g.id)) return;
    seen.add(g.id);
    prioritized.push(sanitizeGameForPublic(g));
  };
  for (const g of active) {
    if (isUsableGameImageUrl(g.image)) add(g);
  }
  for (const g of active) {
    if (g.isHot) add(g);
  }
  for (const g of active) {
    add(g);
    if (prioritized.length >= 240) break;
  }

  return {
    games: prioritized,
    catalogSummary: {
      totalGames: active.length,
      totalProviders: providers.length,
      providers,
      paginated: true,
    },
  };
}

export interface GamesQueryParams {
  page?: number;
  limit?: number;
  category?: string;
  provider?: string;
  search?: string;
  favorites?: string[];
  artOnly?: boolean;
}

export function queryPaginatedGames(allGames: GameItem[] | undefined, params: GamesQueryParams) {
  const rawActive = (Array.isArray(allGames) ? allGames : []).filter((g) => g.active !== false);
  const search = String(params.search || '').trim().toLowerCase();
  const isUidSearch = MD5_UID_RE.test(search);
  const active = isUidSearch ? rawActive : dedupeProviderTitles(rawActive);
  const providers = buildProviderCounts(dedupeProviderTitles(rawActive));
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const limit = Math.max(1, Math.min(100, Math.floor(Number(params.limit) || 40)));
  const providerCode = String(params.provider || 'ALL').trim().toUpperCase();
  const category = String(params.category || 'hot').trim().toLowerCase();
  const favSet = new Set(params.favorites || []);
  const artOnly = Boolean(params.artOnly);

  const filtered = active.filter((game) => {
    if (artOnly && !isUsableGameImageUrl(game.image)) {
      return false;
    }
    if (providerCode && providerCode !== 'ALL') {
      const gCode = String(game.providerCode || game.provider || '').trim().toUpperCase();
      if (gCode !== providerCode) return false;
    }
    if (search) {
      return (
        game.title.toLowerCase().includes(search) ||
        game.titleBn.toLowerCase().includes(search) ||
        game.provider.toLowerCase().includes(search) ||
        (game.providerCode || '').toLowerCase().includes(search) ||
        (game.gameCode || '').toLowerCase().includes(search)
      );
    }
    if (providerCode && providerCode !== 'ALL') {
      if (category === 'favorites') return favSet.has(game.id);
      return true;
    }
    if (!category || category === 'all' || category === 'hot' || category === 'daily_wheel') {
      return true;
    }
    if (category === 'favorites') return favSet.has(game.id);
    if (category === 'slots') return game.category === 'slots' || game.category === 'crash';
    if (category === 'cricket') {
      return game.category === 'cricket' || game.category === 'sports' || game.category === 'esports';
    }
    return game.category === category;
  });

  // Sort games with real usable CDN images & isHot first, with deterministic title tie-break
  const sorted = filtered.slice().sort((a, b) => {
    const aScore = (isUsableGameImageUrl(a.image) ? 2 : 0) + (a.isHot ? 1 : 0);
    const bScore = (isUsableGameImageUrl(b.image) ? 2 : 0) + (b.isHot ? 1 : 0);
    if (bScore !== aScore) return bScore - aScore;
    return a.title.localeCompare(b.title);
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    games: sorted.slice(start, start + limit).map(sanitizeGameForPublic),
    total,
    page: safePage,
    limit,
    totalPages,
    providers,
  };
}

/**
 * Returns a fast, bounded game slice for /api/admin/overview so 16k+ synced games
 * never cause multi-megabyte overview hangs while still keeping 100% of selected Hot Games.
 */
export function buildAdminOverviewGames(allGames: GameItem[] | undefined): {
  games: GameItem[];
  totalGamesCount: number;
} {
  const list = Array.isArray(allGames) ? allGames : [];
  const totalGamesCount = list.length;
  if (totalGamesCount <= 260) {
    return {
      games: list.map(sanitizeGameForPublic),
      totalGamesCount,
    };
  }

  const out: GameItem[] = [];
  const seen = new Set<string>();
  const push = (g: GameItem) => {
    if (seen.has(g.id)) return;
    seen.add(g.id);
    out.push(sanitizeGameForPublic(g));
  };

  // Always include every Hot game first so AdminHotGamesPicker ordering works cleanly
  const hotList = list
    .filter((g) => g.isHot)
    .sort((a, b) => (a.hotOrder ?? 9999) - (b.hotOrder ?? 9999));
  for (const g of hotList) push(g);

  // Include local/flagship/custom games next
  for (const g of list) {
    if (out.length >= 240) break;
    if (!g.id.startsWith('nxs-sync-')) push(g);
  }

  // Fill remaining slots up to 240 with synced games that have verified images
  for (const g of list) {
    if (out.length >= 240) break;
    if (isUsableGameImageUrl(g.image)) push(g);
  }
  for (const g of list) {
    if (out.length >= 240) break;
    push(g);
  }

  return { games: out, totalGamesCount };
}

export interface AdminGamesQueryParams {
  page?: number;
  limit?: number;
  provider?: string;
  search?: string;
  status?: 'all' | 'active' | 'inactive';
}

export function queryAdminGames(allGames: GameItem[] | undefined, params: AdminGamesQueryParams) {
  const list = Array.isArray(allGames) ? allGames : [];
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const limit = Math.max(1, Math.min(100, Math.floor(Number(params.limit) || 24)));
  const provider = String(params.provider || 'ALL').trim();
  const provUpper = provider.toUpperCase();
  const search = String(params.search || '').trim().toLowerCase();
  const status = params.status || 'all';

  const provMap = new Map<string, number>();
  for (const g of list) {
    const p = String(g.provider || g.providerCode || '').trim();
    if (!p) continue;
    provMap.set(p, (provMap.get(p) || 0) + 1);
  }
  const providers = Array.from(provMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const filtered = list.filter((g) => {
    if (status === 'active' && g.active === false) return false;
    if (status === 'inactive' && g.active !== false) return false;
    if (provider && provUpper !== 'ALL') {
      const pName = String(g.provider || '').trim().toUpperCase();
      const pCode = String(g.providerCode || '').trim().toUpperCase();
      if (pName !== provUpper && pCode !== provUpper) return false;
    }
    if (search) {
      return (
        g.title.toLowerCase().includes(search) ||
        g.titleBn.toLowerCase().includes(search) ||
        g.provider.toLowerCase().includes(search) ||
        (g.providerCode || '').toLowerCase().includes(search) ||
        (g.gameCode || '').toLowerCase().includes(search) ||
        g.id.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const sorted = filtered.slice().sort((a, b) => {
    const aScore = (a.isHot ? 4 : 0) + (isUsableGameImageUrl(a.image) ? 2 : 0) + (!a.id.startsWith('nxs-sync-') ? 1 : 0);
    const bScore = (b.isHot ? 4 : 0) + (isUsableGameImageUrl(b.image) ? 2 : 0) + (!b.id.startsWith('nxs-sync-') ? 1 : 0);
    if (bScore !== aScore) return bScore - aScore;
    return a.title.localeCompare(b.title);
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    games: sorted.slice(start, start + limit).map(sanitizeGameForPublic),
    total,
    totalCatalog: list.length,
    page: safePage,
    limit,
    totalPages,
    providers,
  };
}

export function classifyGameCloudLaunchError(
  rawErr: string,
  currencyCode: string
): { errorCode: 'ggr_low' | 'disabled' | 'currency' | 'other'; reason: string } {
  const clean = String(rawErr || '').trim() || 'GameCloud launch failed';
  if (/ggr\s*fund|below\s*minimum|auto-suspended|insufficient.*fund|recharge\s*to\s*resume/i.test(clean)) {
    return {
      errorCode: 'ggr_low',
      reason: `GameCloud রিসেলার GGR ফান্ড ব্যালেন্স কম আছে (ন্যূনতম ২৫০ রিচার্জ প্রয়োজন): ${clean}`,
    };
  }
  if (/currently\s*disabled|game\s*is\s*disabled|not\s*available|not\s*allowed|not\s*found|invalid\s*game/i.test(clean)) {
    return {
      errorCode: 'disabled',
      reason: `এই গেমটি বর্তমানে প্রোভাইডার API-তে বন্ধ আছে (${clean})`,
    };
  }
  if (/currency\s*is\s*not\s*supported|please\s*use\s*\[/i.test(clean)) {
    return {
      errorCode: 'currency',
      reason: `এই গেমের প্রোভাইডারটি বর্তমানে ${currencyCode} কারেন্সিতে সাপোর্টেড নয় (${clean})`,
    };
  }
  return { errorCode: 'other', reason: clean };
}

