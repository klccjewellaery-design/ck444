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
// existing Cloudflare KV stores get the corrected verified BDT UIDs automatically.
const BDT_UID_UPGRADES: Array<{
  id: string;
  oldCodes?: string[];
  newCode: string;
  title?: string;
  titleBn?: string;
  provider?: string;
  providerCode?: string;
  providerShort?: string;
  category?: GameItem['category'];
  clearImage?: boolean;
}> = [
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
  // Hacksaw Asia (BDT) UIDs — revert accidental Hacksaw Latam downgrades back to BDT
  {
    id: 'nxs-hacksaw-toshi-ways',
    oldCodes: ['ad2a575c900b7215317cb10ac5d0bf1b'],
    newCode: '2964fa4754bf32be5ba6ae3a7bd37bc1',
  },
  {
    id: 'nxs-hacksaw-army-of-ares',
    oldCodes: ['e4a0d6047814fe0fca50112a4f8eb146'],
    newCode: '0a70b975abf56fd9aca336bfc06e037f',
  },
  // Evolution-live Asia (BDT) upgrades from Evolution Live Row (INR/BRL-only)
  {
    id: 'nxs-evo-lightning-roulette',
    oldCodes: ['4a858d6b74c05260d3ea2762838798c7'],
    newCode: 'a64f8dd3a43b182af99a5c808e50281f',
  },
  {
    id: 'nxs-evo-dream-catcher',
    oldCodes: ['7f50a6fbfcd9257299303b5757d43525'],
    newCode: 'f4518e68c2850dca9192d50a51545363',
  },
  {
    id: 'nxs-evo-immersive-roulette',
    oldCodes: ['3b43390eebe1f1a84b15f1251a253b24'],
    newCode: '8cb8868012fe084a9faa8f72b8f4478f',
  },
  {
    id: 'nxs-evo-gold-vault-roulette',
    oldCodes: ['a8d52f6fa06dafce786d70d190c25cbe'],
    newCode: '5a3b314ddbff34a180a3ccd0b29f400c',
  },
  {
    id: 'nxs-evo-imperial-quest',
    oldCodes: ['624db9f6b362baf19796f281dfdee1ab'],
    newCode: 'c87da5e03ca594bbb1527be612a9adb7',
  },
  {
    id: 'nxs-evo-bac-bo',
    oldCodes: ['9b25f8d744859c6840d16ff6103dc5a6'],
    newCode: 'd7dd9fb0cd485b97757c9b4d627ead9e',
  },
  // Provider/Title/BDT repairs for mis-mapped flagship items
  {
    id: 'nxs-pplive-blackjack-2',
    oldCodes: ['be54f1ba28574321430177d62d58bb96'],
    newCode: 'bbe6d54eef7a5074d1e3a4e0949b8d00',
    title: 'Free Bet Blackjack 2',
    titleBn: 'ফ্রি বেট ব্ল্যাকজ্যাক ২',
    provider: 'Pragmatic Play Live',
    providerCode: 'PP_LIVE_PRO',
    providerShort: 'PL',
  },
  {
    id: 'nxs-imp-jili-fruit-king',
    oldCodes: ['e794bf5717aca371152df192341fe68b'],
    newCode: '748c8f874063d6629dfc910dd38e85e5',
    provider: 'CQ9',
    providerCode: 'CQ9',
    providerShort: 'C9',
    clearImage: true,
  },
  {
    id: 'nxs-imp-dreamgaming-airwave-roulette',
    oldCodes: ['8737e1ef982bd7ba41ec02c1823626f9'],
    newCode: 'aebfbc5a3fe2f28af7eaf4cf7a59d436',
    provider: 'Microgaming',
    providerCode: 'MG',
    providerShort: 'MG',
  },
  {
    id: 'nxs-imp-ongaming-amstel-roulette',
    oldCodes: ['3630a6a3c836afa6864578ef21f8fa93'],
    newCode: '76bce76b87bd3ce8d5d5ace38bcc6ed6',
    provider: 'Microgaming',
    providerCode: 'MG',
    providerShort: 'MG',
  },
  {
    id: 'nxs-spribe-mini-roulette',
    oldCodes: ['fb20d21f04d607baf4f19268af77bcfa'],
    newCode: '9dc7ac6155c5a19c1cc204853e426367',
  },
  {
    id: 'nxs-esports-goal',
    oldCodes: ['spribe_goal_pro', 'c68a515f0b3b10eec96cf6d33299f4e2'],
    newCode: '3af74cc02faf7045b3a1af17a9c5991f',
    title: 'Cricket Boom',
    titleBn: 'ক্রিকেট বুম',
    provider: 'Turbo Games',
    providerCode: 'TURBO',
    providerShort: 'TB',
    clearImage: true,
  },
];

// Full structural patches applied cleanly by id for non-MD5 / fishing / sports / deactivated legacy entries
const CATALOG_REPAIRS: Record<string, Partial<GameItem> & { clearImage?: boolean }> = {
  'nxs-spribe-plinko': {
    gameCode: '6ab7a4fe5161936012d6b06143918223',
  },
  'nxs-imp-inout-cricket-inout': {
    title: 'Chicken Road 2.0',
    titleBn: 'চিকেন রোড ২.০',
  },
  // Upgrade non-MD5 Fishing cards to verified BDT JILI/JDB/FaChai fishing UIDs
  'nxs-fh-thunder-dragon': {
    title: 'All-Star Fishing',
    titleBn: 'অল-স্টার ফিশিং',
    provider: 'JILI',
    providerCode: 'JILI',
    providerShort: 'JL',
    gameCode: '9ec2a18752f83e45ccedde8dfeb0f6a7',
    clearImage: true,
  },
  'nxs-fh-fortune-kings': {
    title: 'Bombing Fishing',
    titleBn: 'বম্বিং ফিশিং',
    provider: 'JILI',
    providerCode: 'JILI',
    providerShort: 'JL',
    gameCode: 'e333695bcff28acdbecc641ae6ee2b23',
    clearImage: true,
  },
  'nxs-fh-king-kong': {
    title: 'Cai Shen Fishing',
    titleBn: 'কাই শেন ফিশিং',
    provider: 'JDB',
    providerCode: 'JDB',
    providerShort: 'JD',
    gameCode: '6df463eabe5fcdaa033e1c89b9ffd162',
    clearImage: true,
  },
  'nxs-fh-aladdin-adventure': {
    title: 'Dragon Fishing',
    titleBn: 'ড্রাগন ফিশিং',
    provider: 'JDB',
    providerCode: 'JDB',
    providerShort: 'JD',
    gameCode: '1145d7cd96518a5ba2f77cb14cb363c4',
    clearImage: true,
  },
  'nxs-fh-monster-frenzy': {
    title: 'Bao Chuan Fishing',
    titleBn: 'বাও চুয়ান ফিশিং',
    provider: 'FaChai',
    providerCode: 'FACHAI',
    providerShort: 'FC',
    gameCode: 'e896288c157bc846234d254d03b083f1',
    clearImage: true,
  },
  'nxs-fh-fish-circus': {
    title: 'Fa Chai Fishing',
    titleBn: 'ফা চাই ফিশিং',
    provider: 'FaChai',
    providerCode: 'FACHAI',
    providerShort: 'FC',
    gameCode: '04666c8536a1ae5e7a86a4c019fed992',
    clearImage: true,
  },
  // Upgrade Sportsbook / E-Sports / Lottery / Cricket to real verified BDT UIDs
  'nxs-sportsbook-nexustrike': {
    title: 'Betby Sportsbook',
    titleBn: 'বেটবাই স্পোর্টসবুক',
    provider: 'Betby',
    providerCode: 'BETBY',
    providerShort: 'BT',
    gameCode: '8a704858d5deb4af1ddc722092ac7614',
    clearImage: true,
  },
  'nxs-esports-nexustrike': {
    title: 'BtiGaming Sports',
    titleBn: 'বিটিআই স্পোর্টস এক্সচেঞ্জ',
    provider: 'BTI',
    providerCode: 'BTI',
    providerShort: 'BT',
    gameCode: '4d31f1186a81e208c003a7e37411ce35',
    clearImage: true,
  },
  'nxs-lottery-lobby': {
    title: 'Bingo Carnaval',
    titleBn: 'বিঙ্গো কার্নিভাল',
    provider: 'JILI',
    providerCode: 'JILI',
    providerShort: 'JL',
    gameCode: 'd419ec9ab6a23590770fd77b036aed16',
    clearImage: true,
  },
  'cricket-9wickets': {
    providerCode: 'WICKETS9',
    gameCode: '07baf9e1388d32cd4cee0c0c91b23020',
  },
  'cricket-lucky-sports': {
    provider: 'Lucky Sports',
    providerCode: 'LUCKSPORT',
    providerShort: 'LS',
    gameCode: '92b24e4c25107367a80e0fe1a97c24e4',
  },
  'cricket-saba-sports': {
    provider: 'SABA',
    providerCode: 'SABA',
    providerShort: 'SB',
    gameCode: '08ced9dd788aed11ff3c7f387ae0f063',
    clearImage: true,
  },
  // NagodJet Originals use custom in-app GamePosterArtwork instead of duplicated third-party thumbnails
  'my-aviator': { clearImage: true },
  'my-flyx': { clearImage: true },
  'my-7up7down': { clearImage: true },
  'my-mines': { clearImage: true },
  'my-plinko': { clearImage: true },
  // Non-BDT / duplicate entries deactivated safely so they don't break with currency/duplicate errors
  'nxs-nolimit-blood-shadow-2': { active: false },
  'nxs-netent-arabian-nights': { active: false },
  'nxs-redtiger-777-strike': { active: false },
  'nxs-playngo-piggy-blitz': { active: false },
  'nxs-imp-568win-568win-sportsbook': { active: false },
  'nxs-imp-jili-crazy777': { active: false },
  'nxs-imp-spribe-mini-roulette': { active: false },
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

  // 1. Repair known UID collisions / non-BDT entries / unmapped flagship entries in place
  for (const game of base) {
    const curCode = String(game.gameCode || '').trim().toLowerCase();
    const bdtUpgrade = BDT_UID_UPGRADES.find(
      (u) => u.id === game.id && (!u.oldCodes || u.oldCodes.includes(curCode))
    );
    if (bdtUpgrade && curCode !== bdtUpgrade.newCode) {
      game.gameCode = bdtUpgrade.newCode;
      if (bdtUpgrade.title) game.title = bdtUpgrade.title;
      if (bdtUpgrade.titleBn) game.titleBn = bdtUpgrade.titleBn;
      if (bdtUpgrade.provider) game.provider = bdtUpgrade.provider;
      if (bdtUpgrade.providerCode) game.providerCode = bdtUpgrade.providerCode;
      if (bdtUpgrade.providerShort) game.providerShort = bdtUpgrade.providerShort;
      if (bdtUpgrade.clearImage && game.image) delete game.image;
      changed = true;
      repairedCount += 1;
    }

    const patch = CATALOG_REPAIRS[game.id];
    if (!patch) continue;

    if (game.id === 'nxs-spribe-plinko' && !MD5_UID_RE.test((game.gameCode || '').trim())) {
      game.gameCode = patch.gameCode;
      changed = true;
      repairedCount += 1;
      continue;
    }

    if (game.id === 'nxs-imp-inout-cricket-inout' && game.title !== patch.title) {
      game.title = patch.title!;
      game.titleBn = patch.titleBn!;
      changed = true;
      repairedCount += 1;
      continue;
    }

    if (game.id.startsWith('my-') && patch.clearImage && game.image) {
      delete game.image;
      changed = true;
      repairedCount += 1;
      continue;
    }

    if (patch.active === false && game.active !== false) {
      game.active = false;
      changed = true;
      repairedCount += 1;
      continue;
    }

    if (
      patch.gameCode &&
      (game.id.startsWith('nxs-fh-') ||
        game.id === 'nxs-sportsbook-nexustrike' ||
        game.id === 'nxs-esports-nexustrike' ||
        game.id === 'nxs-lottery-lobby' ||
        game.id.startsWith('cricket-')) &&
      String(game.gameCode || '').toLowerCase() !== String(patch.gameCode).toLowerCase()
    ) {
      if (patch.title) game.title = patch.title;
      if (patch.titleBn) game.titleBn = patch.titleBn;
      if (patch.provider) game.provider = patch.provider;
      if (patch.providerCode) game.providerCode = patch.providerCode;
      if (patch.providerShort) game.providerShort = patch.providerShort;
      game.gameCode = patch.gameCode;
      if (patch.clearImage && game.image) delete game.image;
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
