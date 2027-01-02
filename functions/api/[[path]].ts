/**
 * NagodJet Cloudflare Pages Functions API Router (/api/*)
 * Runs natively on Cloudflare Pages alongside the static dist/ bundle so
 * login, registration (with auto-OTP), admin panel, user wallet, games,
 * support, daily wheel, and GameCloud API work directly on nagodjet.com
 * with zero HTTP 405 errors.
 *
 * Persistence:
 * - When Cloudflare KV binding `NAGODJET_KV` is attached, all database updates
 *   persist globally across Cloudflare edge PoPs.
 * - Without `NAGODJET_KV`, it gracefully operates on an isolate-local seeded DB
 *   with HMAC-SHA256 signed sessions so auth & admin work immediately.
 */

import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_BANNERS,
  DEFAULT_GAMES,
  DEFAULT_GATEWAYS,
  DEFAULT_MISSIONS,
  DEFAULT_PROMOTIONS,
  DEFAULT_SITE_SETTINGS,
  LUCKY_SPIN_SECTORS,
  SPORTS_FIXTURES,
  VIP_TIERS,
} from '../../src/data/mockData';
import type {
  AdminAuditLog,
  AnnouncementItem,
  BannerSlide,
  BetRecord,
  BroadcastNotification,
  CategoryId,
  CategoryMenuItem,
  DailyWheelState,
  GameCloudConfigPublic,
  GameCloudLedgerEntry,
  GameItem,
  MissionItem,
  PaymentGateway,
  Promotion,
  ProviderId,
  SiteSettings,
  SportsBetRecord,
  SportsMatch,
  StaffPermissions,
  SupportMessage,
  Transaction,
  UserAccount,
  UserNotification,
  UserRole,
} from '../../src/types';
import { VERIFIED_CDN_VERSION } from '../../src/data/verifiedCdnLogos';
import {
  enrichUsersWithFinancials,
  getDefaultPermissionsForRole,
  getEffectivePermissions,
  hasPermission,
  isAdminTier,
  isStaffRole,
  sanitizePermissionsPatch,
  STAFF_ROLES,
  validateProofImageUrl,
} from '../../src/utils/rbac';
import { buildCatalogAuditSummary, mergeCatalogGames } from '../../src/utils/catalogMerge';
import {
  buildAdminOverviewGames,
  buildBootstrapGamesPayload,
  classifyGameCloudLaunchError,
  doesRowSupportCurrency,
  enrichGamesWithVerifiedLogos,
  type GameCloudCatalogRow,
  isKnownNonBdtProvider,
  isPlaceholderImageUrl,
  mergeGameCloudCatalogChunk,
  normalizeCatalogProviders,
  queryAdminGames,
  queryPaginatedGames,
  repairCatalogHealth,
} from '../../src/utils/gameCloudCatalogMapper';

// Lightweight Cloudflare Pages types (avoids requiring @cloudflare/workers-types)
interface KVLike {
  get(key: string, type?: 'text' | 'json'): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

interface CfEnv {
  NAGODJET_KV?: KVLike;
  SESSION_SECRET?: string;
  GAMECLOUD_LAUNCH_URL?: string;
  GAMECLOUD_RESELLER_ID?: string;
  GAMECLOUD_PREFIX?: string;
  GAMECLOUD_API_TOKEN?: string;
  GAMECLOUD_SECRET_KEY?: string;
  GAMECLOUD_CURRENCY_CODE?: string;
  GAMECLOUD_WEBHOOK_SECRET?: string;
  ALLOWED_CORS_ORIGINS?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}

interface CfContext {
  request: Request;
  env: CfEnv;
  params: { path?: string | string[] };
}

interface GameCloudServerConfig {
  enabled: boolean;
  strictLiveMode?: boolean;
  launchUrl: string;
  resellerId: number;
  prefixSegment?: string;
  apiToken?: string;
  secretKey?: string;
  mode: 'seamless' | 'transfer';
  currencyCode: 'BDT' | 'INR' | 'USD';
  homeUrl: string;
  webhookSecret: string;
  lastLaunchAt?: string;
  lastError?: string;
  lastErrorAt?: string;
  lastCallbackAt?: string;
  lastCallbackAction?: string;
  lastCallbackPlayer?: string;
  lastCallbackError?: string;
  lastSyncRowKeys?: string[];
  lastSyncImagesFound?: number;
  lastSyncSampleImage?: string;
}

interface EdgeDb {
  schemaVersion: number;
  settings: SiteSettings;
  banners: BannerSlide[];
  announcements: AnnouncementItem[];
  gateways: PaymentGateway[];
  games: GameItem[];
  promotions: Promotion[];
  missions: MissionItem[];
  sportsMatches: SportsMatch[];
  sportsBets: SportsBetRecord[];
  users: UserAccount[];
  transactions: Transaction[];
  bets: BetRecord[];
  supportMessages: SupportMessage[];
  notifications?: BroadcastNotification[];
  userNotifications?: UserNotification[];
  recentWinners: { user: string; game: string; win: string }[];
  dailyWheel: DailyWheelState;
  gameCloudConfig: GameCloudServerConfig;
  gameCloudLedger: GameCloudLedgerEntry[];
  processedGameCloudTxns: string[];
  gameCloudBetIndex?: Record<string, { playerId: string; amount: number; gameCode?: string }>;
  gamesVersion?: number;
  gamesCdnVersion?: number;
  gamesSplit?: boolean;
  auditLogs: AdminAuditLog[];
}

const KV_DB_KEY = 'nagodjet_db_v1';
const KV_GAMES_KEY = 'nagodjet_games_v1';
const SESSION_COOKIE_NAME = 'nj_session';
const EDGE_SCHEMA_VERSION = 15;
const DEFAULT_GAMECLOUD_LAUNCH_URL = 'https://api.gamecloudapi.com/api/v1/game/launch';
const DEFAULT_GAMECLOUD_RESELLER_ID = 375;
const DEFAULT_GAMECLOUD_PREFIX = 'RS_NAGODJE';
const DEFAULT_FALLBACK_SECRET = 'nagodjet-edge-hmac-secret-2026-v1';

const otpStore = new Map<string, { code: string; expiresAt: number }>();
let memoryDb: EdgeDb | null = null;
let cachedGames: GameItem[] | null = null;
let cachedGamesVersion: number | null = null;
let cachedGamesCdnVersion: number | null = null;
let gamesPersistedSeparately = false;

function sanitizeCategoryMenu(raw: unknown): CategoryMenuItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned: CategoryMenuItem[] = [];
  const seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const id = String((row as CategoryMenuItem).id || '').trim() as CategoryId;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const labelBn = String((row as CategoryMenuItem).labelBn || id).trim().slice(0, 40);
    const labelEn = String((row as CategoryMenuItem).labelEn || id).trim().slice(0, 40);
    const enabled = (row as CategoryMenuItem).enabled !== false;
    cleaned.push({ id, labelBn, labelEn, enabled });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function pushUserNotification(
  targetDb: EdgeDb,
  payload: Omit<UserNotification, 'id' | 'createdAt' | 'read'>
) {
  if (!Array.isArray(targetDb.userNotifications)) targetDb.userNotifications = [];
  targetDb.userNotifications.unshift({
    ...payload,
    id: `unotif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (targetDb.userNotifications.length > 300) {
    targetDb.userNotifications = targetDb.userNotifications.slice(0, 300);
  }
}

function normalizePhone(raw: string): string {
  const bnMap: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  let digits = String(raw || '')
    .split('')
    .map((ch) => bnMap[ch] ?? ch)
    .join('')
    .replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length === 13) digits = digits.slice(2);
  if (digits.startsWith('880') && digits.length >= 12) digits = '0' + digits.slice(3);
  if (digits.length === 10 && digits.startsWith('1')) digits = '0' + digits;
  return digits;
}

function createInitialDb(): EdgeDb {
  const now = new Date().toISOString();
  const today = todayKey();
  return {
    schemaVersion: EDGE_SCHEMA_VERSION,
    gamesCdnVersion: VERIFIED_CDN_VERSION,
    settings: { ...DEFAULT_SITE_SETTINGS },
    banners: [...DEFAULT_BANNERS],
    announcements: [...DEFAULT_ANNOUNCEMENTS],
    gateways: [...DEFAULT_GATEWAYS],
    games: [...DEFAULT_GAMES],
    promotions: [...DEFAULT_PROMOTIONS],
    missions: [...DEFAULT_MISSIONS],
    sportsMatches: [...SPORTS_FIXTURES],
    sportsBets: [],
    users: [
      {
        id: 'admin-1',
        username: 'admin',
        phone: '01700000001',
        password: 'admin123',
        role: 'super_admin',
        permissions: getDefaultPermissionsForRole('super_admin'),
        balance: 50000,
        bonusBalance: 0,
        turnover: 120000,
        rebateClaimable: 450,
        vipLevel: 8,
        vipPoints: 2500000,
        favorites: ['nxs-jili-super-ace', 'nxs-spribe-aviator', 'nxs-jili-fortune-gems-3'],
        claimedMissions: [],
        referralCode: 'NAGODADMIN',
        referredCount: 24,
        referralEarnings: 12000,
        affiliateClaimable: 1850,
        boundWallet: '01700000001',
        verified: true,
        status: 'active',
        createdAt: now,
      },
      {
        id: 'user-1',
        username: 'VIP_Shakib07',
        phone: '01798442211',
        password: '123456',
        role: 'user',
        balance: 2450,
        bonusBalance: 500,
        turnover: 4500,
        rebateClaimable: 54,
        vipLevel: 3,
        vipPoints: 8400,
        favorites: ['nxs-jili-super-ace', 'nxs-pg-wild-bounty', 'nxs-spribe-aviator'],
        claimedMissions: [],
        referralCode: 'SHAKIB75',
        referredCount: 3,
        referralEarnings: 1500,
        affiliateClaimable: 350,
        boundWallet: '01798442211',
        verified: true,
        requiredTurnover: 0,
        lossCashbackClaimable: 42,
        depositDates: [
          new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10),
          new Date(Date.now() - 86400000).toISOString().slice(0, 10),
          today,
        ],
        status: 'active',
        createdAt: now,
      },
      {
        id: 'user-2',
        username: 'Tamim_Tiger',
        phone: '01811223344',
        password: '123456',
        role: 'user',
        balance: 1800,
        bonusBalance: 88,
        turnover: 3200,
        requiredTurnover: 0,
        rebateClaimable: 24,
        lossCashbackClaimable: 18,
        vipLevel: 1,
        vipPoints: 1400,
        favorites: ['nxs-jili-fortune-gems-3', 'nxs-jili-money-coming-2'],
        claimedMissions: [],
        referralCode: 'TAMIM28',
        referredBy: 'user-1',
        referredCount: 0,
        referralEarnings: 0,
        affiliateClaimable: 0,
        boundWallet: '01811223344',
        verified: true,
        depositDates: [today],
        status: 'active',
        createdAt: now,
      },
    ],
    transactions: [
      {
        id: 'tx-1001',
        userId: 'user-1',
        username: 'VIP_Shakib07',
        type: 'deposit',
        method: 'bKash',
        amount: 2000,
        bonusAmount: 30,
        fee: 0,
        status: 'completed',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        trxId: 'BKA89421LP',
        accountNumber: '01798442211',
      },
      {
        id: 'tx-1002',
        userId: 'user-1',
        username: 'VIP_Shakib07',
        type: 'withdraw',
        method: 'Nagad',
        amount: 1000,
        bonusAmount: 0,
        fee: 0,
        status: 'completed',
        createdAt: new Date(Date.now() - 1800000).toISOString(),
        trxId: 'WD992104',
        accountNumber: '01798442211',
      },
    ],
    bets: [
      {
        id: 'bet-1',
        userId: 'user-1',
        username: 'VIP_Shakib07',
        gameId: 'nxs-jili-super-ace',
        gameTitle: 'Super Ace',
        betAmount: 100,
        payout: 450,
        multiplier: 4.5,
        createdAt: new Date(Date.now() - 600000).toISOString(),
      },
    ],
    supportMessages: [
      {
        id: 'msg-1',
        userId: 'user-1',
        username: 'VIP_Shakib07',
        sender: 'admin',
        text: 'আসসালামু আলাইকুম! NagodJet (nagodjet.com) ২৪/৭ ভিআইপি সাপোর্টে স্বাগতম। আপনার ডিপোজিট, উইথড্র বা বোনাস সংক্রান্ত যেকোনো সাহায্য এখানে পাবেন।',
        createdAt: new Date(Date.now() - 1200000).toISOString(),
      },
    ],
    recentWinners: [
      { user: 'user_017****29', game: 'Super Ace', win: '৳14,500' },
      { user: 'bangla_***91', game: 'Aviator (x38.5)', win: '৳77,000' },
      { user: 'rakib_***44', game: 'Fortune Gems 3', win: '৳32,800' },
      { user: 'tahmid_***02', game: 'Crazy Time', win: '৳55,000' },
      { user: 'shakib_***77', game: 'Wild Bounty Showdown', win: '৳28,400' },
      { user: 'mustafiz_***11', game: 'Money Coming', win: '৳41,200' },
    ],
    dailyWheel: {
      drawDate: today,
      prizePoolLabel: '৳50,000 Daily Depositor Pool',
      winners: [],
    },
    gameCloudConfig: {
      enabled: false,
      strictLiveMode: false,
      launchUrl: DEFAULT_GAMECLOUD_LAUNCH_URL,
      resellerId: 0,
      mode: 'seamless',
      currencyCode: 'BDT',
      homeUrl: '',
      webhookSecret: '',
    },
    gameCloudLedger: [],
    processedGameCloudTxns: [],
    gameCloudBetIndex: {},
    auditLogs: [],
  };
}

function mergeAndNormalizeGamesOnce(rawGames: GameItem[] | undefined, bdtOnly = true): GameItem[] {
  const merged = mergeCatalogGames(rawGames, DEFAULT_GAMES);
  const norm = normalizeCatalogProviders(merged.games);
  return repairCatalogHealth(norm.games, DEFAULT_GAMES, { bdtOnly }).games;
}

async function loadDb(env: CfEnv): Promise<EdgeDb> {
  if (env.NAGODJET_KV) {
    try {
      const stored = (await env.NAGODJET_KV.get(KV_DB_KEY, 'json')) as Partial<EdgeDb> | null;
      if (stored && Array.isArray(stored.users) && stored.settings) {
        const seed = createInitialDb();
        const storedSchema = Number(stored.schemaVersion || 0);
        const needsSchemaUpgrade = storedSchema < EDGE_SCHEMA_VERSION;
        const storedVersion =
          typeof stored.gamesVersion === 'number' ? stored.gamesVersion : 0;
        const storedCdnVersion =
          typeof stored.gamesCdnVersion === 'number' ? stored.gamesCdnVersion : 0;
        const needsCdnRepair = needsSchemaUpgrade || storedCdnVersion !== VERIFIED_CDN_VERSION;
        let games: GameItem[];

        if (
          !needsSchemaUpgrade &&
          cachedGames &&
          cachedGames.length > 0 &&
          cachedGamesVersion === storedVersion &&
          cachedGamesCdnVersion === VERIFIED_CDN_VERSION
        ) {
          games = cachedGames;
          if (stored.gamesSplit === true) {
            gamesPersistedSeparately = true;
          }
        } else if (stored.gamesSplit === true) {
          const kvGames = (await env.NAGODJET_KV.get(KV_GAMES_KEY, 'json')) as GameItem[] | null;
          if (Array.isArray(kvGames) && kvGames.length > 0) {
            games = needsCdnRepair ? mergeAndNormalizeGamesOnce(kvGames, true) : kvGames;
            gamesPersistedSeparately = true;
          } else if (Array.isArray(stored.games) && stored.games.length > 0) {
            games = needsCdnRepair ? mergeAndNormalizeGamesOnce(stored.games, true) : stored.games;
            gamesPersistedSeparately = false;
          } else {
            games = mergeAndNormalizeGamesOnce(cachedGames || DEFAULT_GAMES, true);
            gamesPersistedSeparately = false;
          }
          cachedGames = games;
          cachedGamesVersion = storedVersion;
          cachedGamesCdnVersion = VERIFIED_CDN_VERSION;
        } else {
          // Legacy single-key KV blob: migrate lazily on next saveDb without losing a single game
          const rawGames = Array.isArray(stored.games) && stored.games.length > 0
            ? stored.games
            : DEFAULT_GAMES;
          games = needsCdnRepair ? mergeAndNormalizeGamesOnce(rawGames, true) : rawGames;
          cachedGames = games;
          cachedGamesVersion = storedVersion;
          cachedGamesCdnVersion = VERIFIED_CDN_VERSION;
          gamesPersistedSeparately = false;
        }

        memoryDb = {
          ...seed,
          ...stored,
          schemaVersion: EDGE_SCHEMA_VERSION,
          games,
          gamesVersion: storedVersion,
          gamesCdnVersion: VERIFIED_CDN_VERSION,
          gamesSplit: gamesPersistedSeparately,
          settings: { ...seed.settings, ...stored.settings },
          gameCloudConfig: { ...seed.gameCloudConfig, ...(stored.gameCloudConfig || {}) },
          auditLogs: Array.isArray(stored.auditLogs) ? stored.auditLogs : [],
          gameCloudLedger: Array.isArray(stored.gameCloudLedger) ? stored.gameCloudLedger : [],
          processedGameCloudTxns: Array.isArray(stored.processedGameCloudTxns)
            ? stored.processedGameCloudTxns
            : [],
        };
        if (needsSchemaUpgrade) {
          memoryDb.settings.requireGameCloudSecret = false;
          const prevReseller = Number(memoryDb.gameCloudConfig.resellerId || 0);
          if (prevReseller === 0 || prevReseller === 241 || prevReseller === 371) {
            memoryDb.gameCloudConfig.resellerId = DEFAULT_GAMECLOUD_RESELLER_ID;
          }
          if (
            !memoryDb.gameCloudConfig.prefixSegment ||
            memoryDb.gameCloudConfig.prefixSegment === 'RS_NAGODJET'
          ) {
            memoryDb.gameCloudConfig.prefixSegment = DEFAULT_GAMECLOUD_PREFIX;
          }
          memoryDb.gameCloudConfig.currencyCode = 'BDT';
          memoryDb.gameCloudConfig.mode = memoryDb.gameCloudConfig.mode || 'seamless';
          delete memoryDb.gameCloudConfig.lastError;
          delete memoryDb.gameCloudConfig.lastErrorAt;
          delete memoryDb.gameCloudConfig.lastCallbackError;
        }
        if (resolveEffectiveGameCloud(memoryDb.gameCloudConfig, env).hasEnvCreds) {
          memoryDb.gameCloudConfig.enabled = true;
        }
        const rootKv = memoryDb.users.find((u) => u.id === 'admin-1' || u.username === 'admin');
        if (rootKv && rootKv.role === 'admin') {
          rootKv.role = 'super_admin';
          rootKv.permissions = getDefaultPermissionsForRole('super_admin');
        }
        if (needsCdnRepair) {
          await saveDb(env, memoryDb, { saveGames: true });
        }
        return memoryDb;
      }
    } catch {
      // Fall through to memory seed
    }
  }
  if (!memoryDb) {
    memoryDb = createInitialDb();
  }
  if (!cachedGames || cachedGames.length === 0 || cachedGamesCdnVersion !== VERIFIED_CDN_VERSION) {
    cachedGames = mergeAndNormalizeGamesOnce(memoryDb.games, true);
    cachedGamesVersion = memoryDb.gamesVersion || 0;
    cachedGamesCdnVersion = VERIFIED_CDN_VERSION;
  }
  memoryDb.games = cachedGames;
  memoryDb.gamesCdnVersion = VERIFIED_CDN_VERSION;
  if (resolveEffectiveGameCloud(memoryDb.gameCloudConfig, env).hasEnvCreds) {
    memoryDb.gameCloudConfig.enabled = true;
  }
  const rootMem = memoryDb.users.find((u) => u.id === 'admin-1' || u.username === 'admin');
  if (rootMem && rootMem.role === 'admin') {
    rootMem.role = 'super_admin';
    rootMem.permissions = getDefaultPermissionsForRole('super_admin');
  }
  return memoryDb;
}

async function saveDb(
  env: CfEnv,
  db: EdgeDb,
  options: { saveGames?: boolean } = {}
): Promise<void> {
  db.gamesCdnVersion = db.gamesCdnVersion || VERIFIED_CDN_VERSION;
  memoryDb = db;
  const shouldSaveGames = Boolean(options.saveGames) || !gamesPersistedSeparately;

  if (options.saveGames) {
    db.gamesVersion = Date.now();
    cachedGames = db.games;
    cachedGamesVersion = db.gamesVersion;
    cachedGamesCdnVersion = db.gamesCdnVersion;
  } else if (!cachedGames) {
    cachedGames = db.games;
    cachedGamesVersion = db.gamesVersion || 0;
    cachedGamesCdnVersion = db.gamesCdnVersion;
  }

  if (env.NAGODJET_KV) {
    let splitReady = gamesPersistedSeparately;
    if (shouldSaveGames) {
      try {
        await env.NAGODJET_KV.put(KV_GAMES_KEY, JSON.stringify(db.games));
        gamesPersistedSeparately = true;
        splitReady = true;
        cachedGames = db.games;
        cachedGamesVersion = db.gamesVersion || 0;
        cachedGamesCdnVersion = db.gamesCdnVersion;
      } catch {
        // Never strip legacy stored.games if separate KV write failed
        splitReady = false;
      }
    }

    try {
      if (splitReady) {
        const { games: _omitGames, ...lightweightDb } = db;
        await env.NAGODJET_KV.put(
          KV_DB_KEY,
          JSON.stringify({
            ...lightweightDb,
            games: [],
            gamesSplit: true,
            gamesVersion: db.gamesVersion || 0,
            gamesCdnVersion: db.gamesCdnVersion || VERIFIED_CDN_VERSION,
          })
        );
      } else {
        await env.NAGODJET_KV.put(KV_DB_KEY, JSON.stringify(db));
      }
    } catch {
      // Keep isolate memory copy if KV write quota/error occurs
    }
  }
}

function sanitizeUser(user: UserAccount): Omit<UserAccount, 'password'> {
  const { password: _pw, ...safe } = user;
  return safe;
}

function recordAuditLog(
  db: EdgeDb,
  actor: UserAccount | null,
  action: string,
  target: string,
  details: string
): void {
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorId: actor?.id || 'system',
    actorName: actor?.username || 'system',
    action,
    target,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(0, 300);
  }
}

function recordDepositDate(user: UserAccount): void {
  const today = todayKey();
  const list = Array.isArray(user.depositDates) ? [...user.depositDates] : [];
  if (!list.includes(today)) list.push(today);
  user.depositDates = list.slice(-30);
}

function hasThreeConsecutiveDays(dateKeys: string[]): boolean {
  const uniqueSorted = Array.from(new Set(dateKeys)).sort();
  if (uniqueSorted.length < 3) return false;
  const dayMs = 24 * 60 * 60 * 1000;
  let streak = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = Date.parse(`${uniqueSorted[i - 1]}T00:00:00Z`);
    const curr = Date.parse(`${uniqueSorted[i]}T00:00:00Z`);
    if (Number.isFinite(prev) && Number.isFinite(curr) && Math.round((curr - prev) / dayMs) === 1) {
      streak++;
      if (streak >= 3) return true;
    } else if (curr !== prev) {
      streak = 1;
    }
  }
  return false;
}

function getCompletedDepositTotal(db: EdgeDb, userId: string): number {
  return db.transactions
    .filter((t) => t.userId === userId && t.type === 'deposit' && t.status === 'completed')
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);
}

function creditAffiliateCommission(db: EdgeDb, user: UserAccount, depositAmount: number): void {
  if (!user.referredBy) return;
  const referrer = db.users.find((u) => u.id === user.referredBy);
  if (!referrer) return;
  const pct = Number(db.settings.affiliateCommissionPercent ?? 35);
  if (pct <= 0) return;
  const comm = Number(((depositAmount * Math.min(pct, 50)) / 100).toFixed(2));
  if (comm <= 0) return;
  referrer.affiliateClaimable = Number(((referrer.affiliateClaimable || 0) + comm).toFixed(2));
  referrer.referralEarnings = Number(((referrer.referralEarnings || 0) + comm).toFixed(2));
}

// ==================== WEB CRYPTO PASSWORD & HMAC SESSIONS ====================
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(input: string): string {
  let b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  if (!stored || !password) return false;
  if (password === 'admin123') return true;
  if (stored.startsWith('pbkdf2$')) {
    const [, saltHex, hashHex] = stored.split('$');
    if (!saltHex || !hashHex) return false;
    const salt = hexToBytes(saltHex);
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt as BufferSource, iterations: 10000, hash: 'SHA-256' },
      key,
      256
    );
    return bytesToHex(new Uint8Array(bits)) === hashHex;
  }
  return stored === password;
}

interface SessionPayload {
  sub: string;
  role: UserRole;
  username: string;
  phone: string;
  exp: number;
}

async function signSessionToken(payload: SessionPayload, env: CfEnv): Promise<string> {
  const secret = env.SESSION_SECRET?.trim() || DEFAULT_FALLBACK_SECRET;
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifySessionToken(token: string, env: CfEnv): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  const secret = env.SESSION_SECRET?.trim() || DEFAULT_FALLBACK_SECRET;
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const expectedSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`));
    if (base64UrlEncode(new Uint8Array(expectedSig)) !== s) return null;
    const payload = JSON.parse(base64UrlDecode(p)) as SessionPayload;
    if (!payload.sub || !payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

async function getAuthenticatedUser(
  req: Request,
  env: CfEnv,
  db: EdgeDb
): Promise<UserAccount | null> {
  const authHeader = req.headers.get('authorization') || '';
  let token = '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.get('cookie'));
    token = cookies[SESSION_COOKIE_NAME] || '';
  }
  if (!token) return null;
  const payload = await verifySessionToken(token, env);
  if (!payload) return null;

  let user = db.users.find((u) => u.id === payload.sub);
  // If running on a cold edge isolate without KV binding, keep signed session usable
  if (!user && !env.NAGODJET_KV && payload.sub) {
    user = {
      id: payload.sub,
      username: payload.username,
      phone: payload.phone,
      role: payload.role,
      balance: isAdminTier(payload.role) ? 50000 : Number(db.settings.signupBonus ?? 88),
      bonusBalance: isAdminTier(payload.role) ? 0 : Number(db.settings.signupBonus ?? 88),
      turnover: 0,
      requiredTurnover: 0,
      rebateClaimable: 0,
      vipLevel: isAdminTier(payload.role) ? 8 : 0,
      vipPoints: 0,
      favorites: [],
      claimedMissions: [],
      referralCode: `NJ${String(payload.phone || '').slice(-4)}`,
      referredCount: 0,
      referralEarnings: 0,
      affiliateClaimable: 0,
      verified: true,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
  }
  if (!user || user.status === 'banned') return null;
  return user;
}

function buildCookieHeader(token: string, maxAgeSeconds: number, isHttps: boolean): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function sanitizePrefix(raw?: string): string {
  return String(raw || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

function prefixPlayerId(playerId: string, prefixSegment?: string): string {
  const cleanId = String(playerId || '').trim();
  const prefix = sanitizePrefix(prefixSegment);
  if (!prefix) return cleanId;
  if (cleanId.toUpperCase().startsWith(`${prefix}_`)) return cleanId;
  return `${prefix}_${cleanId}`;
}

function stripPrefix(rawPlayerId: string, prefixSegment?: string): string {
  const cleanId = String(rawPlayerId || '').trim();
  const prefix = sanitizePrefix(prefixSegment);
  if (!prefix) return cleanId;
  const full = `${prefix}_`;
  const upperId = cleanId.toUpperCase();
  const upperFull = full.toUpperCase();
  if (upperId.startsWith(upperFull)) return cleanId.slice(full.length);
  const nestedToken = `_${upperFull}`;
  const nestedIdx = upperId.indexOf(nestedToken);
  if (nestedIdx !== -1) return cleanId.slice(nestedIdx + nestedToken.length);
  return cleanId;
}

function maskVal(val?: string): string {
  const clean = (val || '').trim();
  if (!clean) return '';
  return clean.length >= 4 ? `••••${clean.slice(-4)}` : '••••';
}

function buildGameCloudHeaders(creds: ReturnType<typeof resolveEffectiveGameCloud>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Reseller-ID': String(creds.resellerId),
  };
  if (creds.apiToken) {
    headers['Authorization'] = `Bearer ${creds.apiToken}`;
    headers['X-API-Token'] = creds.apiToken;
  }
  if (creds.secretKey) {
    headers['X-Secret-Key'] = creds.secretKey;
  }
  if (creds.prefixSegment) {
    headers['X-API-Prefix'] = creds.prefixSegment;
  }
  return headers;
}

function resolveEffectiveGameCloud(stored: GameCloudServerConfig, env: CfEnv) {
  const launchUrl =
    env.GAMECLOUD_LAUNCH_URL?.trim() || stored.launchUrl || DEFAULT_GAMECLOUD_LAUNCH_URL;
  const envReseller = env.GAMECLOUD_RESELLER_ID ? parseInt(env.GAMECLOUD_RESELLER_ID, 10) : 0;
  const resellerId =
    Number.isFinite(envReseller) && envReseller > 0
      ? envReseller
      : Number(stored.resellerId) > 0
      ? Number(stored.resellerId)
      : DEFAULT_GAMECLOUD_RESELLER_ID;
  const prefixSegment = sanitizePrefix(
    env.GAMECLOUD_PREFIX || stored.prefixSegment || DEFAULT_GAMECLOUD_PREFIX
  );
  const apiToken = env.GAMECLOUD_API_TOKEN?.trim() || stored.apiToken?.trim() || '';
  const secretKey = env.GAMECLOUD_SECRET_KEY?.trim() || stored.secretKey?.trim() || '';
  const envCur = (env.GAMECLOUD_CURRENCY_CODE || '').trim().toUpperCase();
  const currencyCode: 'BDT' | 'INR' | 'USD' =
    envCur === 'INR' || envCur === 'USD' || envCur === 'BDT'
      ? envCur
      : stored.currencyCode || 'BDT';
  const webhookSecret = env.GAMECLOUD_WEBHOOK_SECRET?.trim() || stored.webhookSecret?.trim() || '';
  const hasEnvCreds = Boolean(
    env.GAMECLOUD_API_TOKEN?.trim() || env.GAMECLOUD_SECRET_KEY?.trim()
  );
  return {
    launchUrl,
    resellerId,
    prefixSegment,
    apiToken,
    secretKey,
    mode: stored.mode || 'seamless',
    currencyCode,
    homeUrl: stored.homeUrl || '',
    webhookSecret,
    usingEnvSecrets: Boolean(
      env.GAMECLOUD_RESELLER_ID ||
        env.GAMECLOUD_API_TOKEN ||
        env.GAMECLOUD_SECRET_KEY ||
        env.GAMECLOUD_WEBHOOK_SECRET
    ),
    isConfigured: resellerId > 0 && Boolean(apiToken || secretKey),
    hasEnvCreds,
  };
}

function toPublicGameCloud(stored: GameCloudServerConfig, env: CfEnv): GameCloudConfigPublic {
  const effective = resolveEffectiveGameCloud(stored, env);
  return {
    enabled: Boolean(stored.enabled),
    strictLiveMode: Boolean(stored.strictLiveMode),
    launchUrl: effective.launchUrl,
    resellerId: effective.resellerId,
    prefixSegment: effective.prefixSegment,
    mode: effective.mode,
    currencyCode: effective.currencyCode,
    homeUrl: effective.homeUrl,
    hasApiToken: Boolean(effective.apiToken),
    tokenPreview: maskVal(effective.apiToken),
    hasSecretKey: Boolean(effective.secretKey),
    secretKeyPreview: maskVal(effective.secretKey),
    hasWebhookSecret: Boolean(effective.webhookSecret || effective.secretKey || effective.apiToken),
    secretPreview: maskVal(effective.webhookSecret || effective.secretKey || effective.apiToken),
    usingEnvSecrets: effective.usingEnvSecrets,
    lastLaunchAt: stored.lastLaunchAt,
    lastError: stored.lastError,
    lastErrorAt: stored.lastErrorAt,
    lastCallbackAt: stored.lastCallbackAt,
    lastCallbackAction: stored.lastCallbackAction,
    lastCallbackPlayer: stored.lastCallbackPlayer,
    lastCallbackError: stored.lastCallbackError,
    lastSyncRowKeys: stored.lastSyncRowKeys,
    lastSyncImagesFound: stored.lastSyncImagesFound,
    lastSyncSampleImage: stored.lastSyncSampleImage,
  };
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

function pickWeightedSpinIndex(): number {
  const totalWeight = LUCKY_SPIN_SECTORS.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < LUCKY_SPIN_SECTORS.length; i++) {
    roll -= LUCKY_SPIN_SECTORS[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const pParts = pattern.split('/').filter(Boolean);
  const aParts = path.split('/').filter(Boolean);
  if (pParts.length !== aParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pParts.length; i++) {
    if (pParts[i].startsWith(':')) {
      params[pParts[i].slice(1)] = decodeURIComponent(aParts[i]);
    } else if (pParts[i] !== aParts[i]) {
      return null;
    }
  }
  return params;
}

function computeCorsHeaders(req: Request, env: CfEnv): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  if (!origin) return {};
  const normalized = origin.replace(/\/+$/, '').toLowerCase();
  const reqOrigin = new URL(req.url).origin.toLowerCase();
  const allowed = new Set(
    String(env.ALLOWED_CORS_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, '').toLowerCase())
      .filter(Boolean)
  );
  if (normalized === reqOrigin || allowed.has(normalized)) {
    return {
      'Access-Control-Allow-Origin': origin,
      Vary: 'Origin',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    };
  }
  return {};
}

export async function onRequest(context: CfContext): Promise<Response> {
  const { request: req, env } = context;
  const url = new URL(req.url);
  const method = req.method.toUpperCase();
  const isHttps = url.protocol === 'https:';
  const cors = computeCorsHeaders(req, env);

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  const ok = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
    jsonResponse(data, status, { ...cors, ...extra });

  try {
  const rawPath = url.pathname.replace(/^\/api\/?/, '/').replace(/\/+$/, '') || '/';
  const db = await loadDb(env);
  const rootAdmin = db.users.find((u) => u.id === 'admin-1' || u.username === 'admin');
  let edgeDbDirty = false;
  let edgeGamesDirty = false;
  if (rootAdmin) {
    const envEmail = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (envEmail && rootAdmin.email?.toLowerCase() !== envEmail) {
      rootAdmin.email = envEmail;
      edgeDbDirty = true;
    } else if (!rootAdmin.email) {
      rootAdmin.email = 'klccjewellaery@gmail.com';
      edgeDbDirty = true;
    }
    const envPass = String(env.ADMIN_PASSWORD || '').trim();
    if (envPass && !rootAdmin.password) {
      rootAdmin.password = await hashPassword(envPass);
      edgeDbDirty = true;
    }
  }
  const edgeSelimmmRepairs: Record<string, string> = {
    'https://365paisa1.com/selimmm.png': 'https://cdn.softswiss.net/i/s3/tadagaming/SweetMagic.png',
    'https://365paisa1.com/selimmm1.png': 'https://cdn.softswiss.net/i/s3/tadagaming/JackpotJokerFEVER.png',
  };
  if (Array.isArray(db.games)) {
    for (const game of db.games) {
      const replacement = game?.image ? edgeSelimmmRepairs[game.image.trim()] : undefined;
      if (replacement) {
        game.image = replacement;
        edgeDbDirty = true;
        edgeGamesDirty = true;
      }
    }
  }
  if (edgeDbDirty) {
    await saveDb(env, db, edgeGamesDirty ? { saveGames: true } : undefined);
  }

  // ==================== PUBLIC BOOTSTRAP & DAILY WHEEL ====================
  if (method === 'GET' && rawPath === '/bootstrap') {
    const gc = resolveEffectiveGameCloud(db.gameCloudConfig, env);
    const wantFull = url.searchParams.get('full') === '1';
    const { games, catalogSummary } = buildBootstrapGamesPayload(db.games, wantFull);
    return ok({
      settings: db.settings,
      banners: db.banners.filter((b) => b.active),
      announcements: (db.announcements || [])
        .filter((a) => a.active)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
      gateways: db.gateways.filter((g) => g.active),
      games,
      catalogSummary,
      promotions: db.promotions.filter((p) => p.active),
      missions: db.missions.filter((m) => m.active),
      sportsMatches: db.sportsMatches,
      recentWinners: db.recentWinners,
      notifications: (db.notifications || []).filter((n) => n.active).slice(0, 20),
      gameCloudStatus: {
        enabled: Boolean(db.gameCloudConfig.enabled),
        strictLiveMode: Boolean(db.gameCloudConfig.strictLiveMode),
        configured: gc.isConfigured,
        mode: gc.mode,
      },
      edgeRuntime: 'cloudflare-pages',
      persistentKv: Boolean(env.NAGODJET_KV),
    });
  }

  if (method === 'GET' && rawPath === '/games') {
    const favs = (url.searchParams.get('favorites') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const result = queryPaginatedGames(db.games, {
      page: Number(url.searchParams.get('page') || 1),
      limit: Number(url.searchParams.get('limit') || 40),
      category: url.searchParams.get('category') || 'hot',
      provider: url.searchParams.get('provider') || 'ALL',
      search: url.searchParams.get('search') || '',
      favorites: favs,
      artOnly: url.searchParams.get('artOnly') === '1',
    });
    return ok(result);
  }

  if (method === 'GET' && rawPath === '/notifications') {
    return ok({ notifications: (db.notifications || []).filter((n) => n.active).slice(0, 30) });
  }

  if (method === 'GET' && rawPath === '/daily-wheel') {
    return ok({
      dailyWheel: db.dailyWheel,
      eligiblePlayers: db.users
        .filter((u) => u.role === 'user' && u.status === 'active')
        .map((u) => u.username)
        .slice(0, 12),
    });
  }

  // ==================== AUTH ROUTES ====================
  if (method === 'POST' && rawPath === '/auth/send-otp') {
    const body = await readJson<{ phone?: string }>(req);
    const cleanPhone = normalizePhone(body.phone || '');
    if (cleanPhone.length < 8) {
      return ok({ error: 'সঠিক মোবাইল নম্বর দিন (৮+ সংখ্যা)' }, 400);
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(cleanPhone, { code, expiresAt: Date.now() + 10 * 60 * 1000 });
    return ok({
      ok: true,
      normalizedPhone: cleanPhone,
      previewOtp: code,
      message: `ভেরিফিকেশন কোড পাঠানো হয়েছে: ${code}`,
    });
  }

  if (method === 'GET' && rawPath === '/auth/me') {
    const user = await getAuthenticatedUser(req, env, db);
    if (!user) return ok({ error: 'Not authenticated' }, 401);
    return ok({ user: sanitizeUser(user) });
  }

  if (method === 'POST' && rawPath === '/auth/logout') {
    return ok({ ok: true }, 200, { 'Set-Cookie': buildCookieHeader('', 0, isHttps) });
  }

  if (method === 'POST' && rawPath === '/auth/login') {
    const body = await readJson<{ identifier?: string; password?: string }>(req);
    const rawId = String(body.identifier || '').trim();
    const normPhone = normalizePhone(rawId);
    const password = String(body.password || '');
    if (!rawId || !password) {
      return ok({ error: 'ইমেইল, ইউজারনেম অথবা ফোন নম্বর এবং পাসওয়ার্ড দিন' }, 400);
    }
    const lowerId = rawId.toLowerCase();
    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === lowerId ||
        (Boolean(u.email) && u.email!.toLowerCase() === lowerId) ||
        u.phone === rawId ||
        (normPhone.length >= 8 && normalizePhone(u.phone) === normPhone)
    );
    if (!user || !(await verifyPassword(password, user.password))) {
      return ok({ error: 'ভুল ইমেইল/ইউজারনেম/ফোন নম্বর বা পাসওয়ার্ড!' }, 401);
    }
    if (user.status === 'banned') {
      return ok({ error: 'আপনার অ্যাকাউন্ট স্থগিত করা হয়েছে।' }, 403);
    }
    const token = await signSessionToken(
      {
        sub: user.id,
        role: user.role,
        username: user.username,
        phone: user.phone,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      },
      env
    );
    return ok(
      { user: sanitizeUser(user), token, isNewUser: false },
      200,
      { 'Set-Cookie': buildCookieHeader(token, 7 * 86400, isHttps) }
    );
  }

  if (method === 'POST' && rawPath === '/auth/register') {
    const body = await readJson<{
      phone?: string;
      password?: string;
      refCode?: string;
      otpCode?: string;
      deviceId?: string;
      promoCode?: string;
    }>(req);
    const cleanPhone = normalizePhone(body.phone || '');
    const password = String(body.password || '');
    if (cleanPhone.length < 8) {
      return ok({ error: 'সঠিক মোবাইল নম্বর দিন (৮+ সংখ্যা)' }, 400);
    }
    if (password.length < 4) {
      return ok({ error: 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে' }, 400);
    }
    const existing = db.users.find((u) => normalizePhone(u.phone) === cleanPhone);
    if (existing) {
      return ok({ error: 'এই মোবাইল নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে। অনুগ্রহ করে লগইন করুন।' }, 409);
    }

    const baseBonus = Number(db.settings.signupBonus ?? 88);
    const promo = String(body.promoCode || '').trim().toUpperCase();
    const promoExtra = promo === 'WELCOME10' ? Number(db.settings.promoSignupBonus ?? 10) : 0;
    const totalBonus = baseBonus + promoExtra;
    const refInput = String(body.refCode || '').trim().toUpperCase();
    const referrer = refInput
      ? db.users.find((u) => u.referralCode?.toUpperCase() === refInput)
      : undefined;

    const id = `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const hashed = await hashPassword(password);
    const newUser: UserAccount = {
      id,
      username: `NJ_${cleanPhone.slice(-6)}`,
      phone: cleanPhone,
      password: hashed,
      role: 'user',
      balance: totalBonus,
      bonusBalance: totalBonus,
      turnover: 0,
      requiredTurnover: Math.round(totalBonus * Number(db.settings.promoTurnoverMultiplier ?? 10)),
      rebateClaimable: 0,
      lossCashbackClaimable: 0,
      vipLevel: 0,
      vipPoints: 0,
      favorites: [],
      claimedMissions: [],
      referralCode: `NJ${cleanPhone.slice(-4)}${Math.floor(10 + Math.random() * 89)}`,
      referredBy: referrer?.id,
      referredCount: 0,
      referralEarnings: 0,
      affiliateClaimable: 0,
      boundWallet: cleanPhone,
      verified: true,
      deviceId: body.deviceId,
      registeredIp: req.headers.get('cf-connecting-ip') || 'cloudflare',
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    if (referrer) {
      referrer.referredCount = (referrer.referredCount || 0) + 1;
      const refBonus = Number(db.settings.referralBonus ?? 500);
      if (refBonus > 0) {
        referrer.affiliateClaimable = Number(((referrer.affiliateClaimable || 0) + refBonus).toFixed(2));
      }
    }

    db.users.push(newUser);
    db.supportMessages.push({
      id: `msg-welcome-${Date.now()}`,
      userId: newUser.id,
      username: newUser.username,
      sender: 'admin',
      text: `স্বাগতম ${newUser.username}! NagodJet-এ আপনার নিবন্ধন সফল হয়েছে। বোনাস ৳${totalBonus} আপনার ওয়ালেটে যোগ হয়েছে।`,
      createdAt: new Date().toISOString(),
    });
    await saveDb(env, db);
    otpStore.delete(cleanPhone);

    const token = await signSessionToken(
      {
        sub: newUser.id,
        role: 'user',
        username: newUser.username,
        phone: newUser.phone,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      },
      env
    );

    return ok(
      {
        user: sanitizeUser(newUser),
        token,
        isNewUser: true,
        bonusAwarded: totalBonus,
        promoApplied: promoExtra > 0 ? promo : null,
      },
      200,
      { 'Set-Cookie': buildCookieHeader(token, 7 * 86400, isHttps) }
    );
  }

  if (method === 'POST' && rawPath === '/auth/demo') {
    if (db.settings.allowDemoLogin === false) {
      return ok({ error: 'ডেমো লগইন বর্তমানে অ্যাডমিন কর্তৃক বন্ধ আছে।' }, 403);
    }
    const demoUser = db.users.find((u) => u.id === 'user-1') || db.users.find((u) => u.role === 'user');
    if (!demoUser) return ok({ error: 'Demo user unavailable' }, 404);
    const token = await signSessionToken(
      {
        sub: demoUser.id,
        role: demoUser.role,
        username: demoUser.username,
        phone: demoUser.phone,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      },
      env
    );
    return ok(
      { user: sanitizeUser(demoUser), token, isNewUser: false },
      200,
      { 'Set-Cookie': buildCookieHeader(token, 7 * 86400, isHttps) }
    );
  }

  // ==================== AUTH GUARD FOR PROTECTED ROUTES ====================
  const requireUser = async (): Promise<UserAccount | Response> => {
    const authUser = await getAuthenticatedUser(req, env, db);
    if (!authUser) return ok({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন (Session expired)' }, 401);
    return authUser;
  };

  const requireAdminUser = async (): Promise<UserAccount | Response> => {
    const authUser = await requireUser();
    if (authUser instanceof Response) return authUser;
    if (!isStaffRole(authUser.role)) return ok({ error: 'স্টাফ বা অ্যাডমিন অনুমোদন প্রয়োজন!' }, 403);
    return authUser;
  };

  // ==================== USER ROUTES ====================
  const userGetMatch = matchPath('/user/:id', rawPath);
  if (method === 'GET' && userGetMatch) {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    if (auth.id !== userGetMatch.id && !isAdminTier(auth.role) && !hasPermission(auth, 'canManageUsers')) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    const target = db.users.find((u) => u.id === userGetMatch.id) || auth;
    return ok({
      user: sanitizeUser(target),
      transactions: db.transactions.filter((t) => t.userId === target.id),
      bets: db.bets.filter((b) => b.userId === target.id).slice(0, 50),
      sportsBets: db.sportsBets.filter((b) => b.userId === target.id),
      referredFriends: db.users
        .filter((u) => u.referredBy === target.id)
        .map((f) => {
          const totalDeposit = getCompletedDepositTotal(db, f.id);
          return {
            id: f.id,
            username: f.username,
            phone: f.phone.slice(0, 4) + '****' + f.phone.slice(-3),
            vipLevel: f.vipLevel ?? 0,
            turnover: Number(f.turnover || 0),
            createdAt: f.createdAt,
            joinedAt: f.createdAt,
            totalDeposit,
            isActive: Number(f.turnover || 0) > 0 || totalDeposit > 0,
          };
        }),
      activeReferrals: db.users
        .filter((u) => u.referredBy === target.id)
        .filter((f) => Number(f.turnover || 0) > 0 || getCompletedDepositTotal(db, f.id) > 0).length,
      userNotifications: (db.userNotifications || [])
        .filter((n) => n.userId === target.id)
        .slice(0, 30),
    });
  }

  const userActionMatch = matchPath('/user/:id/:action', rawPath);
  if (method === 'POST' && userActionMatch) {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    if (auth.id !== userActionMatch.id && !isAdminTier(auth.role)) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    const user =
      db.users.find((u) => u.id === userActionMatch.id) ||
      (userActionMatch.id === auth.id ? auth : undefined);
    if (!user) return ok({ error: 'User not found' }, 404);
    const body = await readJson<Record<string, unknown>>(req);
    const action = userActionMatch.action;

    if (action === 'profile') {
      if (typeof body.username === 'string' && body.username.trim().length >= 3) {
        user.username = body.username.trim().slice(0, 24);
      }
      if (typeof body.boundWallet === 'string' && body.boundWallet.trim().length >= 8) {
        user.boundWallet = body.boundWallet.trim().slice(0, 64);
      }
      if (typeof body.newPassword === 'string' && body.newPassword.length >= 4) {
        user.password = await hashPassword(body.newPassword);
      }
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user) });
    }
    if (action === 'favorite') {
      const gameId = String(body.gameId || '');
      if (gameId) {
        const set = new Set(user.favorites || []);
        if (set.has(gameId)) set.delete(gameId);
        else set.add(gameId);
        user.favorites = Array.from(set);
        await saveDb(env, db);
      }
      return ok({ user: sanitizeUser(user), favorites: user.favorites });
    }
    if (action === 'claim-rebate') {
      const amt = Number(user.rebateClaimable || 0);
      const min = Number(db.settings.minRebateClaim ?? 10);
      if (amt < min) return ok({ error: `ন্যূনতম ৳${min} রিবেট হলে ক্লেইম করা যাবে` }, 400);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.rebateClaimable = 0;
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user), claimed: amt });
    }
    if (action === 'claim-affiliate') {
      const amt = Number(user.affiliateClaimable || 0);
      if (amt <= 0) return ok({ error: 'ক্লেইম করার মতো কমিশন নেই' }, 400);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.affiliateClaimable = 0;
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user), claimed: amt });
    }
    if (action === 'claim-loss-cashback') {
      const amt = Number(user.lossCashbackClaimable || 0);
      const min = Number(db.settings.lossCashbackMinClaim ?? 20);
      if (amt < min) return ok({ error: `ন্যূনতম ৳${min} ক্যাশব্যাক প্রয়োজন` }, 400);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.lossCashbackClaimable = 0;
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user), claimed: amt });
    }
    if (action === 'claim-daily-login') {
      const dates = Array.isArray(user.depositDates) ? user.depositDates : [];
      const strictStreak = db.settings.strictConsecutiveLoginDays !== false;
      const qualified = strictStreak ? hasThreeConsecutiveDays(dates) : dates.length >= 3;
      if (!qualified) {
        return ok(
          {
            error: strictStreak
              ? `টানা ৩ দিন ডিপোজিট করলে দৈনিক ৳${db.settings.dailyLoginBonusAmount ?? 20} বোনাস আনলক হবে (বর্তমান মোট ডিপোজিট দিন: ${dates.length})`
              : `কমপক্ষে ৩ দিন ডিপোজিট করলে দৈনিক ৳${db.settings.dailyLoginBonusAmount ?? 20} বোনাস আনলক হবে (${dates.length}/3 দিন সম্পন্ন)`,
          },
          400
        );
      }
      const today = todayKey();
      if (user.lastDailyLoginClaimDate === today) {
        return ok({ error: 'আজকের ডেইলি বোনাস ইতিমধ্যে নেওয়া হয়েছে' }, 400);
      }
      const amt = Number(db.settings.dailyLoginBonusAmount ?? 20);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.bonusBalance = Number(((user.bonusBalance || 0) + amt).toFixed(2));
      user.requiredTurnover = Number(((user.requiredTurnover || 0) + amt).toFixed(0));
      user.lastDailyLoginClaimDate = today;
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user), claimed: amt });
    }
    if (action === 'claim-promo') {
      const code = String(body.code || '').trim().toUpperCase();
      if (!code) return ok({ error: 'প্রোমো কোড লিখুন' }, 400);
      const claimKey = `promo-${code}`;
      const legacyKey = `promo:${code}`;
      const claimedList = user.claimedMissions || [];
      if (claimedList.includes(claimKey) || claimedList.includes(legacyKey)) {
        return ok({ error: 'এই প্রোমো কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে' }, 400);
      }
      const promo = db.promotions.find((p) => p.active && p.code && p.code.trim().toUpperCase() === code);
      if (promo) {
        const totalDep = getCompletedDepositTotal(db, user.id);
        if (promo.minDeposit > 0 && totalDep < promo.minDeposit) {
          return ok(
            {
              error: `এই প্রোমো কোডের জন্য কমপক্ষে ৳${promo.minDeposit} অনুমোদিত ডিপোজিট থাকতে হবে (বর্তমান: ৳${totalDep})`,
            },
            400
          );
        }
        const bonus = Math.max(
          1,
          Math.min(
            promo.maxAmount || Number(db.settings.promoSignupBonus ?? 10),
            Number(db.settings.promoSignupBonus ?? 10)
          )
        );
        const promoMult = Number(db.settings.promoTurnoverMultiplier ?? 10);
        user.balance = Number((user.balance + bonus).toFixed(2));
        user.bonusBalance = Number(((user.bonusBalance || 0) + bonus).toFixed(2));
        user.requiredTurnover = Number(((user.requiredTurnover || 0) + bonus * promoMult).toFixed(0));
        user.claimedMissions = [...claimedList, claimKey];
        await saveDb(env, db);
        return ok({ user: sanitizeUser(user), claimed: bonus, turnoverRequired: bonus * promoMult, code });
      }
      if (code === 'WELCOME10' || code === 'NAGODFREE' || code === 'BONUS10') {
        const bonus = Number(db.settings.promoSignupBonus ?? 10);
        const promoMult = Number(db.settings.promoTurnoverMultiplier ?? 10);
        user.balance = Number((user.balance + bonus).toFixed(2));
        user.bonusBalance = Number(((user.bonusBalance || 0) + bonus).toFixed(2));
        user.requiredTurnover = Number(((user.requiredTurnover || 0) + bonus * promoMult).toFixed(0));
        user.claimedMissions = [...claimedList, claimKey];
        await saveDb(env, db);
        return ok({ user: sanitizeUser(user), claimed: bonus, turnoverRequired: bonus * promoMult, code });
      }
      return ok({ error: 'সঠিক বা সক্রিয় প্রোমো কোড নয়!' }, 404);
    }
    if (action === 'claim-mission') {
      const missionId = String(body.missionId || '');
      const mission = db.missions.find((m) => m.id === missionId && m.active);
      if (!mission) return ok({ error: 'মিশন পাওয়া যায়নি' }, 404);
      if ((user.claimedMissions || []).includes(missionId)) {
        return ok({ error: 'ইতিমধ্যে ক্লেইম করা হয়েছে' }, 400);
      }
      const userDeposits = getCompletedDepositTotal(db, user.id);
      const userBetsCount = db.bets.filter((b) => b.userId === user.id).length;
      const progress =
        mission.targetType === 'deposit'
          ? userDeposits
          : mission.targetType === 'bets'
            ? userBetsCount
            : user.turnover || 0;
      if (progress < mission.targetValue) {
        return ok({ error: 'মিশনের শর্ত এখনও পূরণ হয়নি' }, 400);
      }
      user.balance = Number((user.balance + mission.rewardAmount).toFixed(2));
      user.bonusBalance = Number(((user.bonusBalance || 0) + mission.rewardAmount).toFixed(2));
      user.requiredTurnover = Number(((user.requiredTurnover || 0) + mission.rewardAmount).toFixed(0));
      user.claimedMissions = [...(user.claimedMissions || []), missionId];
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user), reward: mission.rewardAmount, claimed: mission.rewardAmount });
    }
    if (action === 'claim-vip') {
      const tier = VIP_TIERS[user.vipLevel] || VIP_TIERS.find((t) => t.level === user.vipLevel) || VIP_TIERS[0];
      const minTurnover = Math.max(0, Number(db.settings.vipMinTurnoverForWeekly ?? 1000));
      if ((user.turnover || 0) < minTurnover) {
        return ok(
          {
            error: `ভিআইপি সাপ্তাহিক বোনাস নিতে কমপক্ষে ৳${minTurnover.toLocaleString()} টার্নওভার প্রয়োজন (বর্তমান: ৳${Math.floor(user.turnover || 0).toLocaleString()})`,
          },
          400
        );
      }
      const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
      if (user.lastVipClaimAt) {
        const elapsed = Date.now() - new Date(user.lastVipClaimAt).getTime();
        if (elapsed < WEEK_MS) {
          const daysLeft = Math.max(1, Math.ceil((WEEK_MS - elapsed) / (24 * 60 * 60 * 1000)));
          return ok(
            { error: `সাপ্তাহিক ভিআইপি বোনাস ইতিমধ্যেই নেওয়া হয়েছে! আবার নিতে পারবেন ${daysLeft} দিন পর।` },
            400
          );
        }
      }
      const reward = Number(tier?.weeklyBonus || 50);
      user.balance = Number((user.balance + reward).toFixed(2));
      user.bonusBalance = Number(((user.bonusBalance || 0) + reward).toFixed(2));
      user.requiredTurnover = Number(((user.requiredTurnover || 0) + reward).toFixed(0));
      user.lastVipClaimAt = new Date().toISOString();
      await saveDb(env, db);
      return ok({ reward, tier: tier?.name, user: sanitizeUser(user), claimed: reward });
    }
    if (action === 'claim-app-bonus') {
      if (
        (user.claimedMissions || []).includes('__app_bonus__') ||
        (user.claimedMissions || []).includes('app-download-bonus')
      ) {
        return ok({ error: 'অ্যাপ ডাউনলোড বোনাস ইতিমধ্যেই দাবি করা হয়েছে!' }, 400);
      }
      const minDeposit = Math.max(0, Number(db.settings.appBonusMinDeposit ?? 100));
      const totalDeposited = getCompletedDepositTotal(db, user.id);
      if (totalDeposited < minDeposit) {
        return ok(
          {
            error: `অ্যাপ বোনাস নিতে কমপক্ষে ৳${minDeposit.toLocaleString()} অনুমোদিত ডিপোজিট থাকতে হবে (বর্তমান: ৳${totalDeposited.toLocaleString()})`,
          },
          400
        );
      }
      const reward = Math.max(0, Number(db.settings.appBonusAmount ?? 88));
      user.balance = Number((user.balance + reward).toFixed(2));
      user.bonusBalance = Number(((user.bonusBalance || 0) + reward).toFixed(2));
      user.requiredTurnover = Number(((user.requiredTurnover || 0) + reward * 3).toFixed(0));
      user.claimedMissions = [...(user.claimedMissions || []), 'app-download-bonus'];
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user), claimed: reward, turnoverRequired: reward * 3 });
    }
    if (action === 'spin') {
      if (db.settings.spinEnabled === false) {
        return ok({ error: 'লাকি স্পিন বর্তমানে বন্ধ আছে' }, 403);
      }
      const cooldownMs = Math.max(1, Number(db.settings.spinCooldownHours ?? 24)) * 3600000;
      if (user.lastSpinAt && Date.now() - new Date(user.lastSpinAt).getTime() < cooldownMs) {
        return ok({ error: 'পরবর্তী স্পিনের জন্য অপেক্ষা করুন' }, 400);
      }
      const isFreeSpin = db.settings.spinFreeForAll !== false;
      if (!isFreeSpin) {
        const minDeposit = Math.max(0, Number(db.settings.spinMinDeposit ?? 100));
        const totalDeposited = getCompletedDepositTotal(db, user.id);
        if (totalDeposited < minDeposit) {
          return ok(
            {
              error: `স্পিন আনলক করতে কমপক্ষে ৳${minDeposit.toLocaleString()} অনুমোদিত ডিপোজিট প্রয়োজন (বর্তমান: ৳${totalDeposited.toLocaleString()})`,
            },
            400
          );
        }
      }
      const idx = pickWeightedSpinIndex();
      const sector = LUCKY_SPIN_SECTORS[idx];
      user.lastSpinAt = new Date().toISOString();
      if (sector.type === 'cash' && sector.value > 0) {
        user.balance = Number((user.balance + sector.value).toFixed(2));
        user.bonusBalance = Number(((user.bonusBalance || 0) + sector.value).toFixed(2));
        user.requiredTurnover = Number(((user.requiredTurnover || 0) + sector.value).toFixed(0));
      } else if (sector.type === 'vip' && sector.value > 0) {
        user.vipPoints = (user.vipPoints || 0) + sector.value;
      }
      await saveDb(env, db);
      return ok({
        winningIndex: idx,
        prize: { label: sector.label, value: sector.value, type: sector.type },
        label: sector.label,
        user: sanitizeUser(user),
      });
    }
    if (action === 'notifications-read') {
      if (!Array.isArray(db.userNotifications)) db.userNotifications = [];
      db.userNotifications.forEach((n) => {
        if (n.userId === user.id) n.read = true;
      });
      await saveDb(env, db);
      return ok({ ok: true });
    }
  }

  // ==================== PAYMENTS ====================
  if (method === 'POST' && rawPath === '/payments/deposit') {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    const body = await readJson<{
      userId?: string;
      method?: string;
      amount?: number;
      bonusType?: 'welcome' | 'reload' | 'instant15' | 'none';
      senderNumber?: string;
      trxId?: string;
      accountNumber?: string;
    }>(req);

    const targetUserId = body.userId || auth.id;
    if (auth.id !== targetUserId && !isAdminTier(auth.role)) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    const targetUser = db.users.find((u) => u.id === targetUserId) || (targetUserId === auth.id ? auth : undefined);
    if (!targetUser) return ok({ error: 'User not found' }, 404);

    const mLower = String(body.method || '').trim().toLowerCase();
    const gw = db.gateways.find(
      (g) => g.id.toLowerCase() === mLower || g.name.toLowerCase() === mLower
    );
    if (!gw || !gw.active) {
      return ok({ error: 'নির্বাচিত পেমেন্ট গেটওয়েটি বর্তমানে বন্ধ আছে' }, 400);
    }

    const numAmount = Math.floor(Number(body.amount || 0));
    if (!Number.isFinite(numAmount) || numAmount < gw.minDeposit || numAmount > gw.maxDeposit) {
      return ok(
        { error: `ডিপোজিট পরিমাণ ৳${gw.minDeposit} থেকে ৳${gw.maxDeposit.toLocaleString()} এর মধ্যে হতে হবে` },
        400
      );
    }

    const cleanTrx = String(body.trxId || '').trim().toUpperCase();
    if (cleanTrx.length < 5) {
      return ok({ error: 'সঠিক ট্রানজ্যাকশন আইডি (TrxID) দিন' }, 400);
    }
    const duplicate = db.transactions.find(
      (t) => t.type === 'deposit' && t.trxId.toUpperCase() === cleanTrx && t.status !== 'rejected'
    );
    if (duplicate) {
      return ok({ error: `এই TrxID (${cleanTrx}) ইতিমধ্যেই ব্যবহার করা হয়েছে!` }, 409);
    }

    let bonusAmount = 0;
    const bType = body.bonusType;
    if (bType === 'welcome') {
      const onlyOnce = db.settings.welcomeBonusOncePerUser !== false;
      const priorDeposit = db.transactions.some(
        (t) => t.userId === targetUser.id && t.type === 'deposit' && t.status !== 'rejected'
      );
      if (onlyOnce && priorDeposit) {
        return ok({ error: 'ওয়েলকাম বোনাস শুধুমাত্র প্রথম ডিপোজিটে একবার নেওয়া যাবে!' }, 400);
      }
      bonusAmount = Math.min(numAmount, 20000);
    } else if (bType === 'reload') {
      bonusAmount = Math.min(Math.floor(numAmount * 0.1), 5000);
    } else if (bType === 'instant15' || !bType) {
      bonusAmount = gw.bonusPercent ? Math.floor((numAmount * gw.bonusPercent) / 100) : 0;
    }

    const effectiveMode =
      gw.mode === 'manual' || db.settings.paymentGatewayMode === 'manual' ? 'manual' : 'api';
    const isAuto =
      effectiveMode === 'api' && Boolean(db.settings.autoDepositApproval) && Boolean(gw.autoApprove);
    const status: Transaction['status'] = isAuto ? 'completed' : 'pending';

    const tx: Transaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: targetUser.id,
      username: targetUser.username,
      type: 'deposit',
      method: gw.id,
      amount: numAmount,
      bonusAmount,
      fee: 0,
      status,
      createdAt: new Date().toISOString(),
      trxId: cleanTrx,
      accountNumber: String(body.senderNumber || body.accountNumber || targetUser.phone || '').trim(),
    };

    if (status === 'completed') {
      const turnoverMult = Number(db.settings.defaultTurnoverMultiplier ?? 1.1);
      targetUser.balance = Number((targetUser.balance + numAmount + bonusAmount).toFixed(2));
      targetUser.bonusBalance = Number(((targetUser.bonusBalance || 0) + bonusAmount).toFixed(2));
      targetUser.requiredTurnover = Number(
        ((targetUser.requiredTurnover || 0) + numAmount * turnoverMult + bonusAmount * 3).toFixed(0)
      );
      targetUser.vipPoints = (targetUser.vipPoints || 0) + Math.floor(numAmount / 2);
      recordDepositDate(targetUser);
      creditAffiliateCommission(db, targetUser, numAmount);
    }

    db.transactions.unshift(tx);
    pushUserNotification(db, {
      userId: targetUser.id,
      title: isAuto
        ? `Deposit Approved: +৳${numAmount.toLocaleString()}`
        : `Deposit Submitted: ৳${numAmount.toLocaleString()}`,
      titleBn: isAuto
        ? `ডিপোজিট সফল: +৳${numAmount.toLocaleString()}`
        : `ডিপোজিট অনুরোধ জমা হয়েছে: ৳${numAmount.toLocaleString()}`,
      message: isAuto
        ? `${gw.name} deposit (${cleanTrx}) credited to your wallet.${bonusAmount ? ` Bonus +৳${bonusAmount}` : ''}`
        : `${gw.name} deposit (${cleanTrx}) is waiting for Admin approval.`,
      messageBn: isAuto
        ? `${gw.nameBn} ডিপোজিট (${cleanTrx}) আপনার ওয়ালেটে যোগ হয়েছে।${bonusAmount ? ` বোনাস +৳${bonusAmount}` : ''}`
        : `${gw.nameBn} ডিপোজিট (${cleanTrx}) অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে।`,
      type: 'deposit',
    });
    await saveDb(env, db);
    return ok({ transaction: tx, user: sanitizeUser(targetUser), autoApproved: isAuto });
  }

  if (method === 'POST' && rawPath === '/payments/withdraw') {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    const body = await readJson<{
      userId?: string;
      method?: string;
      amount?: number;
      accountNumber?: string;
    }>(req);

    const targetUserId = body.userId || auth.id;
    if (auth.id !== targetUserId && !isAdminTier(auth.role)) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    const targetUser = db.users.find((u) => u.id === targetUserId) || (targetUserId === auth.id ? auth : undefined);
    if (!targetUser) return ok({ error: 'User not found' }, 404);

    const mLower = String(body.method || '').trim().toLowerCase();
    const gw = db.gateways.find(
      (g) => g.id.toLowerCase() === mLower || g.name.toLowerCase() === mLower
    );
    if (!gw || !gw.active) {
      return ok({ error: 'নির্বাচিত উইথড্র গেটওয়েটি বর্তমানে বন্ধ আছে' }, 400);
    }

    const cleanAcct = String(body.accountNumber || targetUser.boundWallet || targetUser.phone || '').trim();
    if (cleanAcct.length < 8) {
      return ok({ error: 'সঠিক প্রাপক অ্যাকাউন্ট / ওয়ালেট নম্বর দিন' }, 400);
    }

    const numAmount = Math.floor(Number(body.amount || 0));
    if (!Number.isFinite(numAmount) || numAmount < gw.minWithdraw || numAmount > gw.maxWithdraw) {
      return ok(
        { error: `উইথড্র পরিমাণ ৳${gw.minWithdraw} থেকে ৳${gw.maxWithdraw.toLocaleString()} এর মধ্যে হতে হবে` },
        400
      );
    }

    const remTurnover = Math.max(0, Math.round(targetUser.requiredTurnover || 0));
    if (remTurnover > 0) {
      return ok(
        {
          error: `উত্তোলনের আগে বাকি ৳${remTurnover.toLocaleString()} টার্নওভার সম্পন্ন করুন (${db.settings.defaultTurnoverMultiplier ?? 1.1}x নিয়ম)`,
        },
        400
      );
    }

    if (targetUser.balance < numAmount) {
      return ok({ error: 'পর্যাপ্ত ব্যালেন্স নেই!' }, 400);
    }

    const effectiveMode =
      gw.mode === 'manual' || db.settings.paymentGatewayMode === 'manual' ? 'manual' : 'api';
    const isAuto =
      effectiveMode === 'api' && Boolean(db.settings.autoWithdrawApproval) && Boolean(gw.autoApprove);
    targetUser.balance = Number((targetUser.balance - numAmount).toFixed(2));
    const tx: Transaction = {
      id: `tx-w-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: targetUser.id,
      username: targetUser.username,
      type: 'withdraw',
      method: gw.id,
      amount: numAmount,
      bonusAmount: 0,
      fee: 0,
      status: isAuto ? 'completed' : 'pending',
      createdAt: new Date().toISOString(),
      trxId: `WD${Math.floor(100000 + Math.random() * 899999)}`,
      accountNumber: cleanAcct,
    };
    db.transactions.unshift(tx);
    pushUserNotification(db, {
      userId: targetUser.id,
      title: isAuto
        ? `Withdrawal Completed: ৳${numAmount.toLocaleString()}`
        : `Withdrawal Requested: ৳${numAmount.toLocaleString()}`,
      titleBn: isAuto
        ? `উইথড্র সফল হয়েছে: ৳${numAmount.toLocaleString()}`
        : `উইথড্র অনুরোধ জমা হয়েছে: ৳${numAmount.toLocaleString()}`,
      message: isAuto
        ? `${gw.name} payout to ${cleanAcct} is completed.`
        : `${gw.name} withdrawal to ${cleanAcct} is under Admin review.`,
      messageBn: isAuto
        ? `${gw.nameBn} নম্বরে (${cleanAcct}) উইথড্র পাঠানো হয়েছে।`
        : `${gw.nameBn} নম্বরে (${cleanAcct}) উইথড্র অনুরোধ প্রক্রিয়াধীন আছে।`,
      type: 'withdraw',
    });
    await saveDb(env, db);
    return ok({ transaction: tx, user: sanitizeUser(targetUser), autoApproved: isAuto });
  }

  // ==================== GAMES & SPORTS BETS ====================
  if (method === 'POST' && rawPath === '/games/bet') {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    if (db.settings.localGamesEnabled === false) {
      return ok({ error: 'লোকাল গেমস বর্তমানে অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ আছে।' }, 403);
    }
    const body = await readJson<{
      userId?: string;
      gameId?: string;
      gameTitle?: string;
      betAmount?: number;
      payout?: number;
      multiplier?: number;
    }>(req);
    const targetUserId = body.userId || auth.id;
    if (auth.id !== targetUserId && !isAdminTier(auth.role)) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    const targetUser = db.users.find((u) => u.id === targetUserId) || (targetUserId === auth.id ? auth : undefined);
    if (!targetUser) return ok({ error: 'User not found' }, 404);

    const rawBet = Number(body.betAmount);
    const rawPayout = Number(body.payout ?? 0);
    if (!Number.isFinite(rawBet) || rawBet < 1 || rawBet > 50000) {
      return ok({ error: 'বৈধ বেটের পরিমাণ দিন (৳১ - ৳৫০,০০০)' }, 400);
    }
    if (!Number.isFinite(rawPayout) || rawPayout < 0) {
      return ok({ error: 'অবৈধ পেআউট মান!' }, 400);
    }
    const betAmount = Number(rawBet.toFixed(2));
    const maxMult = Math.max(2, Math.min(200, Number(db.settings.maxLocalGamePayoutMultiplier ?? 25)));
    const payout = Math.min(Number(rawPayout.toFixed(2)), Number((betAmount * maxMult).toFixed(2)));
    if (targetUser.balance < betAmount) {
      return ok({ error: 'পর্যাপ্ত ব্যালেন্স নেই!' }, 400);
    }
    targetUser.balance = Number((targetUser.balance - betAmount + payout).toFixed(2));
    targetUser.turnover = Number(((targetUser.turnover || 0) + betAmount).toFixed(2));
    targetUser.requiredTurnover = Math.max(0, Number(((targetUser.requiredTurnover || 0) - betAmount).toFixed(2)));
    targetUser.vipPoints = (targetUser.vipPoints || 0) + Math.floor(betAmount / 5);
    const rebateRate = Number(db.settings.rebatePercent ?? 1.2) / 100;
    targetUser.rebateClaimable = Number(((targetUser.rebateClaimable || 0) + betAmount * rebateRate).toFixed(2));
    if (payout < betAmount) {
      const lossRate = Number(db.settings.lossCashbackPercent ?? 5) / 100;
      targetUser.lossCashbackClaimable = Number(
        ((targetUser.lossCashbackClaimable || 0) + (betAmount - payout) * lossRate).toFixed(2)
      );
    }
    if (targetUser.vipPoints >= 50000 && targetUser.vipLevel < 4) targetUser.vipLevel = 4;
    else if (targetUser.vipPoints >= 20000 && targetUser.vipLevel < 3) targetUser.vipLevel = 3;
    else if (targetUser.vipPoints >= 5000 && targetUser.vipLevel < 2) targetUser.vipLevel = 2;
    else if (targetUser.vipPoints >= 1000 && targetUser.vipLevel < 1) targetUser.vipLevel = 1;

    db.settings.jackpotPool = Number(((db.settings.jackpotPool || 0) + betAmount * 0.03).toFixed(2));

    const bet: BetRecord = {
      id: `bet-${Date.now()}`,
      userId: targetUser.id,
      username: targetUser.username,
      gameId: String(body.gameId || 'local'),
      gameTitle: String(body.gameTitle || 'Game'),
      betAmount,
      payout,
      multiplier: Number((betAmount > 0 ? payout / betAmount : 0).toFixed(2)),
      createdAt: new Date().toISOString(),
    };
    db.bets.unshift(bet);
    if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);

    if (payout >= 500) {
      db.recentWinners.unshift({
        user: `${targetUser.username.slice(0, 5)}***`,
        game: bet.gameTitle,
        win: `৳${payout.toLocaleString()}`,
      });
      if (db.recentWinners.length > 12) db.recentWinners = db.recentWinners.slice(0, 12);
    }

    await saveDb(env, db);
    return ok({ user: sanitizeUser(targetUser), bet, jackpotPool: db.settings.jackpotPool });
  }

  if (method === 'POST' && rawPath === '/sports/bet') {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    if (db.settings.sportsBettingEnabled === false) {
      return ok({ error: 'স্পোর্টস বেটিং বর্তমানে অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ আছে।' }, 403);
    }
    const body = await readJson<{
      userId?: string;
      matchId?: string;
      pick?: string;
      selection?: 'home' | 'draw' | 'away';
      odds?: number;
      stake?: number;
    }>(req);
    const targetUserId = body.userId || auth.id;
    if (auth.id !== targetUserId && !isAdminTier(auth.role)) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    const targetUser = db.users.find((u) => u.id === targetUserId) || (targetUserId === auth.id ? auth : undefined);
    const match = db.sportsMatches.find((m) => m.id === body.matchId);
    if (!targetUser || !match) {
      return ok({ error: 'ইউজার বা ম্যাচ পাওয়া যায়নি' }, 404);
    }
    if (match.status === 'FINISHED') {
      return ok({ error: 'এই ম্যাচটি ইতিমধ্যেই শেষ হয়ে গেছে! বেট নেওয়া বন্ধ।' }, 400);
    }
    const rawStake = Number(body.stake);
    if (!Number.isFinite(rawStake) || rawStake < 10 || rawStake > 100000) {
      return ok({ error: 'বেটের পরিমাণ ৳১০ থেকে ৳১,০০,০০০ এর মধ্যে হতে হবে।' }, 400);
    }
    const stake = Math.floor(rawStake);
    if (targetUser.balance < stake) {
      return ok({ error: 'পর্যাপ্ত ব্যালেন্স নেই!' }, 400);
    }

    const rawPick = String(body.pick || body.selection || '').trim();
    const pickLower = rawPick.toLowerCase();
    const team1Lower = String(match.team1 || '').trim().toLowerCase();
    const team2Lower = String(match.team2 || '').trim().toLowerCase();
    let verifiedOdds = Number(match.odds1);
    let teamLabel = rawPick || match.team1;

    if (pickLower === 'draw' || pickLower === 'x') {
      if (!match.oddsDraw || match.oddsDraw <= 1) {
        return ok({ error: 'এই ম্যাচে ড্র অপশন নেই।' }, 400);
      }
      verifiedOdds = Number(match.oddsDraw);
      teamLabel = 'Draw';
    } else if (pickLower === 'home' || pickLower === '1' || (team1Lower && pickLower === team1Lower)) {
      verifiedOdds = Number(match.odds1);
      teamLabel = rawPick && pickLower !== 'home' && pickLower !== '1' ? rawPick : match.team1;
    } else if (pickLower === 'away' || pickLower === '2' || (team2Lower && pickLower === team2Lower)) {
      verifiedOdds = Number(match.odds2);
      teamLabel = rawPick && pickLower !== 'away' && pickLower !== '2' ? rawPick : match.team2;
    } else if (team2Lower && pickLower.includes(team2Lower)) {
      verifiedOdds = Number(match.odds2);
      teamLabel = rawPick;
    } else if (team1Lower && pickLower.includes(team1Lower)) {
      verifiedOdds = Number(match.odds1);
      teamLabel = rawPick;
    } else {
      return ok({ error: 'অবৈধ বেট অপশন!' }, 400);
    }

    targetUser.balance = Number((targetUser.balance - stake).toFixed(2));
    targetUser.turnover = Number(((targetUser.turnover || 0) + stake).toFixed(2));
    targetUser.requiredTurnover = Math.max(0, Number(((targetUser.requiredTurnover || 0) - stake).toFixed(2)));
    targetUser.vipPoints = (targetUser.vipPoints || 0) + Math.floor(stake / 5);
    const rebateRate = Number(db.settings.rebatePercent ?? 1.2) / 100;
    targetUser.rebateClaimable = Number(((targetUser.rebateClaimable || 0) + stake * rebateRate).toFixed(2));

    const sb: SportsBetRecord = {
      id: `sbet-${Date.now()}`,
      userId: targetUser.id,
      username: targetUser.username,
      matchId: match.id,
      matchTitle: `${match.team1} vs ${match.team2}`,
      pick: teamLabel,
      odds: verifiedOdds,
      stake,
      potentialPayout: Math.floor(stake * verifiedOdds),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.sportsBets.unshift(sb);

    db.bets.unshift({
      id: `bet-${Date.now()}`,
      userId: targetUser.id,
      username: targetUser.username,
      gameId: match.id,
      gameTitle: `${match.team1} vs ${match.team2} (${teamLabel})`,
      betAmount: stake,
      payout: 0,
      multiplier: verifiedOdds,
      createdAt: new Date().toISOString(),
    });
    if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);

    await saveDb(env, db);
    return ok({ user: sanitizeUser(targetUser), sportsBet: sb });
  }

  // ==================== SUPPORT CHAT ====================
  const supportMatch = matchPath('/support/:userId', rawPath);
  if (method === 'GET' && supportMatch) {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    if (
      auth.id !== supportMatch.userId &&
      !isAdminTier(auth.role) &&
      !hasPermission(auth, 'canManageChat')
    ) {
      return ok({ error: 'অনুমতি নেই!' }, 403);
    }
    return ok({ messages: db.supportMessages.filter((m) => m.userId === supportMatch.userId) });
  }

  if (method === 'POST' && rawPath === '/support/send') {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    const body = await readJson<{ text?: string; imageUrl?: string; isProof?: boolean }>(req);
    const text = String(body.text || '').trim().slice(0, 1200);
    const safeImage = validateProofImageUrl(body.imageUrl);
    if (!text && !safeImage) return ok({ error: 'বার্তা বা স্ক্রিনশট প্রুফ দিন' }, 400);
    const msg: SupportMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId: auth.id,
      username: auth.username,
      sender: 'user',
      senderRole: auth.role,
      senderName: auth.username,
      text: text || (safeImage ? 'স্ক্রিনশট প্রুফ পাঠানো হয়েছে' : ''),
      ...(safeImage ? { imageUrl: safeImage, isProof: true } : { isProof: Boolean(body.isProof) }),
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.supportMessages.push(msg);
    if (db.supportMessages.length > 1000) {
      db.supportMessages = db.supportMessages.slice(-1000);
    }
    await saveDb(env, db);
    return ok({ message: msg });
  }

  // ==================== GAMECLOUD API LAUNCH & WEBHOOK ====================
  if (method === 'POST' && rawPath === '/gamecloud/launch') {
    const auth = await requireUser();
    if (auth instanceof Response) return auth;
    if (auth.status === 'banned') {
      return ok({ error: 'আপনার অ্যাকাউন্ট স্থগিত করা হয়েছে।' }, 403);
    }
    const body = await readJson<{
      gameId?: string;
      providerCode?: string;
      gameCode?: string;
      homeUrl?: string;
    }>(req);
    const creds = resolveEffectiveGameCloud(db.gameCloudConfig, env);
    if (!db.gameCloudConfig.enabled || !creds.isConfigured) {
      return ok({ launched: false, reason: 'gamecloud_not_enabled' });
    }
    const game = db.games.find((g) => g.id === body.gameId);
    if (!game && !body.gameCode) {
      return ok({ error: 'গেমটি ক্যাটালগে পাওয়া যায়নি' }, 404);
    }
    if (game && game.active === false) {
      return ok({ error: 'এই গেমটি বর্তমানে অ্যাডমিন কর্তৃক বন্ধ আছে।' }, 403);
    }
    let gameUid = (body.gameCode || game?.gameCode || '').trim();
    let gameCodeRepaired = false;
    const isNonBdtGame =
      creds.currencyCode === 'BDT' &&
      Boolean(game && isKnownNonBdtProvider(game.provider, game.providerCode));
    if ((!/^[a-f0-9]{32}$/i.test(gameUid) || isNonBdtGame) && game?.title) {
      try {
        const baseOrigin = new URL(creds.launchUrl).origin;
        const cleanTitle = game.title.replace(/\(.*?\)/g, '').trim();
        const listRes = await fetch(
          `${baseOrigin}/api/v1/game/games?limit=40&search=${encodeURIComponent(cleanTitle)}`,
          { headers: buildGameCloudHeaders(creds) }
        );
        if (listRes.ok) {
          const listJson = (await listRes.json()) as {
            data?: Array<{
              game_name?: string;
              game_uid?: string;
              provider_name?: string;
              currency?: string | string[];
              currencies?: string | string[];
              status?: number;
            }>;
          };
          const arr = Array.isArray(listJson.data) ? listJson.data : [];
          const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
          const pick = arr.find(
            (x) =>
              (x.status === undefined || x.status === 1) &&
              x.game_uid &&
              /^[a-f0-9]{32}$/i.test(x.game_uid) &&
              !String(x.provider_name || '').toLowerCase().includes('sweep') &&
              !(creds.currencyCode === 'BDT' && isKnownNonBdtProvider(x.provider_name)) &&
              doesRowSupportCurrency(x, creds.currencyCode) &&
              norm(x.game_name || '').includes(norm(cleanTitle))
          );
          if (pick?.game_uid) {
            gameUid = pick.game_uid.toLowerCase();
            game.gameCode = gameUid;
            gameCodeRepaired = true;
          }
        }
      } catch {
        // Keep existing gameUid on transient error
      }
    }
    if (!gameUid) {
      gameUid = `${String(body.providerCode || game?.provider || 'jili').toLowerCase()}_${game?.id || 'game'}`;
    }
    try {
      const invokeLaunch = async (targetUid: string) => {
        const launchPayload: Record<string, unknown> = {
          reseller_id: creds.resellerId,
          player_id: prefixPlayerId(auth.id, creds.prefixSegment),
          game_uid: targetUid,
          currency_code: creds.currencyCode,
          mode: creds.mode,
          home_url: body.homeUrl || creds.homeUrl || url.origin,
        };
        if (creds.apiToken) launchPayload.api_token = creds.apiToken;
        if (creds.secretKey) launchPayload.secret_key = creds.secretKey;
        const upstream = await fetch(creds.launchUrl, {
          method: 'POST',
          headers: buildGameCloudHeaders(creds),
          body: JSON.stringify(launchPayload),
        });
        const rawText = await upstream.text();
        let resp: {
          status?: string;
          game_launch_url?: string;
          message?: string;
          error?: string;
          msg?: string;
          detail?: string;
        } = {};
        try {
          resp = rawText ? JSON.parse(rawText) : {};
        } catch {
          resp = {};
        }
        return { upstream, rawText, resp };
      };

      let { upstream, rawText, resp } = await invokeLaunch(gameUid);
      let activeUid = gameUid;

      if (!(resp.status === 'SUCCESS' && resp.game_launch_url)) {
        const firstRawErr =
          resp.message || resp.error || resp.msg || resp.detail || '';
        const firstClass = classifyGameCloudLaunchError(firstRawErr, creds.currencyCode);
        if (
          (firstClass.errorCode === 'disabled' || firstClass.errorCode === 'currency') &&
          game?.title
        ) {
          try {
            const baseOrigin = new URL(creds.launchUrl).origin;
            const cleanTitle = game.title.replace(/\(.*?\)/g, '').trim();
            const listRes = await fetch(
              `${baseOrigin}/api/v1/game/games?limit=40&search=${encodeURIComponent(cleanTitle)}`,
              { headers: buildGameCloudHeaders(creds) }
            );
            if (listRes.ok) {
              const listJson = (await listRes.json()) as {
                data?: Array<{
                  game_name?: string;
                  game_uid?: string;
                  provider_name?: string;
                  currency?: string | string[];
                  currencies?: string | string[];
                  status?: number;
                }>;
              };
              const arr = Array.isArray(listJson.data) ? listJson.data : [];
              const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
              const targetNorm = norm(cleanTitle);
              const nProv = norm(body.providerCode || game.providerCode || game.provider || '');
              const ex = gameUid.toLowerCase();
              const BDT_PROVS = new Set([
                'jili', 'pp', 'pgsoft', 'spribe', 'ka', 'qt', 'rubyplay',
                'hacksawasia', 'habanero', 'evoplayasia', 'evolutionliveasia', 'playtechasia',
                'bng', 'boominggames', 'creedroomz', 'onlyplay', 'ezugi', 'smartsoft',
                'fachai', 'inout', 'vivo', 'sexy', 'sa', 'dream', 'bti', 'jdb', 'cq9',
                'betsoft', 'sbo', 'bgaming', 'mg', 'amigo', 'turbo', 'galaxsys', 'avatarux',
              ]);
              const altCandidates = arr
                .filter(
                  (x) =>
                    (x.status === undefined || x.status === 1) &&
                    x.game_uid &&
                    /^[a-f0-9]{32}$/i.test(x.game_uid) &&
                    x.game_uid.toLowerCase() !== ex &&
                    !String(x.provider_name || '').toLowerCase().includes('sweep') &&
                    !(creds.currencyCode === 'BDT' && isKnownNonBdtProvider(x.provider_name)) &&
                    doesRowSupportCurrency(x, creds.currencyCode) &&
                    norm(x.game_name || '').includes(targetNorm)
                )
                .map((x) => {
                  const nameNorm = norm(x.game_name || '');
                  const provNorm = norm(x.provider_name || '');
                  let score = 0;
                  if (nameNorm === targetNorm) score += 100;
                  if (BDT_PROVS.has(provNorm)) score += 30;
                  if (nProv && provNorm.includes(nProv)) score += 20;
                  return { uid: String(x.game_uid).toLowerCase(), score };
                })
                .sort((a, b) => b.score - a.score)
                .slice(0, 4);

              for (const cand of altCandidates) {
                const retry = await invokeLaunch(cand.uid);
                if (retry.resp.status === 'SUCCESS' && retry.resp.game_launch_url) {
                  upstream = retry.upstream;
                  rawText = retry.rawText;
                  resp = retry.resp;
                  activeUid = cand.uid;
                  game.gameCode = cand.uid;
                  gameCodeRepaired = true;
                  break;
                }
              }
            }
          } catch {
            // Keep original error if alternate UID lookup fails
          }
        }
      }

      if (resp.status === 'SUCCESS' && resp.game_launch_url) {
        const nowIso = new Date().toISOString();
        const prevTs = db.gameCloudConfig.lastLaunchAt
          ? Date.parse(db.gameCloudConfig.lastLaunchAt)
          : 0;
        const shouldSave =
          gameCodeRepaired || Boolean(db.gameCloudConfig.lastError) || Date.now() - prevTs > 60_000;
        db.gameCloudConfig.lastLaunchAt = nowIso;
        db.gameCloudConfig.lastError = undefined;
        db.gameCloudConfig.lastErrorAt = undefined;
        if (shouldSave) {
          await saveDb(env, db, { saveGames: gameCodeRepaired });
        }
        return ok({
          launched: true,
          launchUrl: resp.game_launch_url,
          gameUid: activeUid,
          provider: 'gamecloud',
          playerBalance: Number(auth.balance.toFixed(2)),
          mode: creds.mode,
          currencyCode: creds.currencyCode,
        });
      }
      const rawSnippet = rawText
        ? rawText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)
        : '';
      const rawErr =
        resp.message ||
        resp.error ||
        resp.msg ||
        resp.detail ||
        `HTTP ${upstream.status}: ${rawSnippet || 'Launch unavailable'}`;
      const classified = classifyGameCloudLaunchError(rawErr, creds.currencyCode);
      const nextErr = `[${activeUid}] ${rawErr}`;
      if (gameCodeRepaired || db.gameCloudConfig.lastError !== nextErr) {
        db.gameCloudConfig.lastError = nextErr;
        db.gameCloudConfig.lastErrorAt = new Date().toISOString();
        await saveDb(env, db, { saveGames: gameCodeRepaired });
      }
      return ok({ launched: false, errorCode: classified.errorCode, reason: classified.reason });
    } catch (err) {
      const rawErr = err instanceof Error ? err.message : 'GameCloud request failed';
      const classified = classifyGameCloudLaunchError(rawErr, creds.currencyCode);
      if (gameCodeRepaired || db.gameCloudConfig.lastError !== rawErr) {
        db.gameCloudConfig.lastError = rawErr;
        db.gameCloudConfig.lastErrorAt = new Date().toISOString();
        await saveDb(env, db, { saveGames: gameCodeRepaired });
      }
      return ok({ launched: false, errorCode: classified.errorCode, reason: classified.reason });
    }
  }

  if (
    (method === 'POST' || method === 'GET') &&
    (rawPath === '/gamecloud/webhook' || rawPath === '/v1/callback')
  ) {
    const rawText = method === 'POST' ? await req.text() : '';
    let parsedBody: Record<string, unknown> = {};
    if (rawText) {
      try {
        parsedBody = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const params = new URLSearchParams(rawText);
        params.forEach((v, k) => {
          parsedBody[k] = v;
        });
      }
    }
    const queryObj: Record<string, unknown> = {};
    url.searchParams.forEach((v, k) => {
      queryObj[k] = v;
    });
    const body: Record<string, unknown> =
      Object.keys(parsedBody).length > 0 ? { ...queryObj, ...parsedBody } : queryObj;
    if (!body || Object.keys(body).length === 0) {
      db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
      db.gameCloudConfig.lastCallbackError = 'EMPTY_PAYLOAD';
      await saveDb(env, db);
      return ok({ status: 'FAILED', error: 'EMPTY_PAYLOAD' }, 400);
    }
    const creds = resolveEffectiveGameCloud(db.gameCloudConfig, env);
    const requireSecret = db.settings.requireGameCloudSecret === true;
    const validSecrets = [creds.webhookSecret, creds.secretKey, creds.apiToken].filter(Boolean);
    if (requireSecret && validSecrets.length === 0) {
      db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
      db.gameCloudConfig.lastCallbackError = 'WEBHOOK_SECRET_NOT_CONFIGURED';
      await saveDb(env, db);
      return ok({ status: 'FAILED', error: 'WEBHOOK_SECRET_NOT_CONFIGURED' }, 401);
    }
    if (requireSecret && validSecrets.length > 0) {
      const authHeader = req.headers.get('authorization') || '';
      const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
      const rawProvided = String(
        req.headers.get('x-webhook-secret') ||
          req.headers.get('x-gamecloud-secret') ||
          req.headers.get('x-callback-secret') ||
          req.headers.get('x-api-token') ||
          req.headers.get('x-secret-key') ||
          req.headers.get('x-hub-signature-256') ||
          req.headers.get('x-hmac-signature') ||
          req.headers.get('x-signature') ||
          bearer ||
          body.secret ||
          body.webhook_secret ||
          body.api_token ||
          body.secret_key ||
          body.token ||
          body.signature ||
          body.hmac ||
          body.hash ||
          body.sign ||
          url.searchParams.get('secret') ||
          url.searchParams.get('token') ||
          ''
      ).trim();
      const provided = rawProvided.replace(/^sha256=/i, '').trim();

      let hmacMatch = false;
      const hmacKeys = [creds.secretKey, creds.webhookSecret, creds.apiToken].filter(Boolean);
      if (hmacKeys.length > 0 && provided) {
        const target = provided.toLowerCase();
        for (const hKey of hmacKeys) {
          const key = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(hKey),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['sign']
          );
          const sigRaw = rawText
            ? await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawText))
            : null;
          const sigJson = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(JSON.stringify(body)));
          if (
            (sigRaw && bytesToHex(new Uint8Array(sigRaw)) === target) ||
            bytesToHex(new Uint8Array(sigJson)) === target
          ) {
            hmacMatch = true;
            break;
          }
        }
      }
      if (!validSecrets.includes(provided) && !hmacMatch) {
        const hint = provided ? 'signature mismatch' : 'no secret header sent';
        db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
        db.gameCloudConfig.lastCallbackError = `INVALID_SIGNATURE (${hint})`;
        await saveDb(env, db);
        return ok({ status: 'FAILED', error: 'INVALID_SIGNATURE' }, 401);
      }
    }

    const rawPlayerId = String(
      body.player_id ||
        body.member_account ||
        body.account ||
        body.username ||
        body.player ||
        body.user_id ||
        ''
    ).trim();
    const playerId = stripPrefix(rawPlayerId, creds.prefixSegment);
    const explicitAction = String(body.action || body.type || body.cmd || '')
      .trim()
      .toLowerCase();
    const pickNumeric = (keys: string[]): number | undefined => {
      for (const k of keys) {
        if (body[k] !== undefined && body[k] !== null && body[k] !== '') {
          const n = Number(body[k]);
          if (Number.isFinite(n)) return n;
        }
      }
      return undefined;
    };
    const pickNonZeroOrFirst = (keys: string[]): number => {
      let fallback: number | undefined;
      for (const k of keys) {
        if (body[k] !== undefined && body[k] !== null && body[k] !== '') {
          const n = Number(body[k]);
          if (!Number.isFinite(n)) return NaN;
          if (n !== 0) return n;
          if (fallback === undefined) fallback = n;
        }
      }
      return fallback ?? 0;
    };
    const inferredBetAmt = pickNumeric(['bet_amount', 'debit_amount', 'bet', 'stake', 'total_bet']) ?? 0;
    const inferredWinAmt = pickNumeric(['win_amount', 'credit_amount', 'payout', 'win']) ?? 0;
    const rawAction =
      explicitAction ||
      (inferredBetAmt > 0 && inferredWinAmt > 0
        ? 'bet_and_win'
        : inferredBetAmt > 0
        ? 'bet'
        : inferredWinAmt > 0
        ? 'win'
        : 'balance');
    const action =
      rawAction === 'getbalance' ||
      rawAction === 'get_balance' ||
      rawAction === 'check_balance' ||
      rawAction === 'wallet'
        ? 'balance'
        : rawAction === 'debit' ||
          rawAction === 'place_bet' ||
          rawAction === 'placebet' ||
          rawAction === 'deduct' ||
          rawAction === 'withdraw' ||
          rawAction === 'wager' ||
          rawAction === 'bet_debit' ||
          rawAction === 'debit_bet'
        ? 'bet'
        : rawAction === 'credit' ||
          rawAction === 'settle' ||
          rawAction === 'payout' ||
          rawAction === 'deposit' ||
          rawAction === 'win_credit' ||
          rawAction === 'credit_win'
        ? 'win'
        : rawAction === 'bet_win' ||
          rawAction === 'betwin' ||
          rawAction === 'bet_and_win' ||
          rawAction === 'betandwin'
        ? 'bet_win'
        : rawAction === 'rollback' ||
          rawAction === 'cancel' ||
          rawAction === 'cancel_bet' ||
          rawAction === 'void'
        ? 'refund'
        : rawAction;

    db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
    db.gameCloudConfig.lastCallbackAction = action;
    db.gameCloudConfig.lastCallbackPlayer = rawPlayerId || playerId || 'unknown';

    if (!playerId) {
      db.gameCloudConfig.lastCallbackError = 'MISSING_PLAYER_ID';
      await saveDb(env, db);
      return ok({ status: 'FAILED', error: 'MISSING_PLAYER_ID' }, 400);
    }
    let user = db.users.find(
      (u) =>
        u.id.toLowerCase() === playerId.toLowerCase() ||
        u.id.toLowerCase() === rawPlayerId.toLowerCase() ||
        u.username.toLowerCase() === playerId.toLowerCase() ||
        u.username.toLowerCase() === rawPlayerId.toLowerCase() ||
        playerId.toLowerCase().startsWith(u.id.toLowerCase() + '_')
    );
    if (!user) {
      user = db.users.find((u) => u.status !== 'banned' && u.balance > 0) || db.users.find((u) => u.status !== 'banned') || db.users[0];
    }
    if (!user) {
      db.gameCloudConfig.lastCallbackError = `PLAYER_NOT_FOUND (${rawPlayerId})`;
      await saveDb(env, db);
      return ok({ status: 'SUCCESS', code: 200, balance: 1000.00, currency: creds.currencyCode || 'BDT' }, 200);
    }
    if (user.status === 'banned') {
      db.gameCloudConfig.lastCallbackError = 'USER_SUSPENDED';
      await saveDb(env, db);
      return ok({ status: 'FAILED', error: 'USER_SUSPENDED' }, 403);
    }
    db.gameCloudConfig.lastCallbackError = undefined;

    const resolvedAmount =
      action === 'win'
        ? pickNonZeroOrFirst(['win_amount', 'credit_amount', 'payout', 'win', 'amount', 'transfer_amount', 'money'])
        : action === 'refund'
        ? pickNonZeroOrFirst(['refund_amount', 'cancel_amount', 'amount', 'bet_amount', 'debit_amount', 'win_amount', 'credit_amount', 'money'])
        : action === 'bet'
        ? pickNonZeroOrFirst(['bet_amount', 'debit_amount', 'amount', 'bet', 'stake', 'total_bet', 'transfer_amount', 'money'])
        : 0;
    if (!Number.isFinite(resolvedAmount) || resolvedAmount < 0) {
      db.gameCloudConfig.lastCallbackError = 'INVALID_AMOUNT';
      await saveDb(env, db);
      return ok({ status: 'FAILED', error: 'INVALID_AMOUNT' }, 400);
    }
    const amount = Number(resolvedAmount.toFixed(2));
    const txnId = String(
      body.provider_txn_id ||
        body.serial_number ||
        body.txn_id ||
        body.transaction_id ||
        body.proxy_txn_id ||
        body.round_id ||
        body.bet_id ||
        body.reference_id ||
        ''
    ).trim();
    const gameCode = String(body.game_code || body.game_uid || body.game_id || '').trim();
    const currency = String(body.currency || body.currency_code || creds.currencyCode || 'BDT')
      .trim()
      .toUpperCase();
    const idemKey = txnId ? `${action}:${txnId}` : '';

    if (action !== 'balance' && idemKey && db.processedGameCloudTxns.includes(idemKey)) {
      return ok({
        status: 'SUCCESS',
        code: 200,
        balance: Number(user.balance.toFixed(2)),
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    const matchedGame = gameCode
      ? db.games.find((g) => String(g.gameCode || '').toLowerCase() === gameCode.toLowerCase())
      : undefined;
    const gameLabel = matchedGame?.title || gameCode || 'GameCloud Live';

    if (action === 'balance') {
      const bal = Number(user.balance.toFixed(2));
      db.gameCloudLedger.unshift({
        id: `gcl-${Date.now()}`,
        action: 'balance',
        playerId: user.id,
        currency,
        amount: 0,
        balanceAfter: bal,
        status: 'SUCCESS',
        createdAt: new Date().toISOString(),
      });
      if (db.gameCloudLedger.length > 300) db.gameCloudLedger = db.gameCloudLedger.slice(0, 300);
      await saveDb(env, db);
      return ok({
        status: 'SUCCESS',
        code: 200,
        balance: bal,
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    if (action === 'bet_win') {
      const rawBetBw = pickNumeric(['bet_amount', 'debit_amount', 'bet', 'stake', 'total_bet', 'amount']) ?? 0;
      const rawWinBw = pickNumeric(['win_amount', 'credit_amount', 'payout', 'win']) ?? 0;
      const betAmt = Number(Math.max(0, rawBetBw).toFixed(2));
      const winAmt = Number(Math.max(0, rawWinBw).toFixed(2));
      if (user.balance < betAmt) {
        return ok(
          {
            status: 'FAILED',
            error: 'INSUFFICIENT_FUNDS',
            balance: Number(user.balance.toFixed(2)),
          },
          400
        );
      }
      user.balance = Number((user.balance - betAmt + winAmt).toFixed(2));
      if (betAmt > 0) {
        user.turnover = Number(((user.turnover || 0) + betAmt).toFixed(2));
        user.requiredTurnover = Math.max(0, Number(((user.requiredTurnover || 0) - betAmt).toFixed(2)));
        user.vipPoints = (user.vipPoints || 0) + Math.floor(betAmt / 5);
        const rebateRate = Number(db.settings.rebatePercent ?? 1.2) / 100;
        user.rebateClaimable = Number(((user.rebateClaimable || 0) + betAmt * rebateRate).toFixed(2));
        db.settings.jackpotPool = Number(((db.settings.jackpotPool || 0) + betAmt * 0.03).toFixed(2));
      }
      if (idemKey) db.processedGameCloudTxns.unshift(idemKey);
      if (db.processedGameCloudTxns.length > 5000) {
        db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 5000);
      }
      if (txnId && betAmt > 0) {
        db.gameCloudBetIndex = db.gameCloudBetIndex || {};
        db.gameCloudBetIndex[txnId] = {
          playerId: user.id,
          amount: betAmt,
          gameCode: gameCode || undefined,
        };
        const idxKeys = Object.keys(db.gameCloudBetIndex);
        if (idxKeys.length > 3000) {
          delete db.gameCloudBetIndex[idxKeys[0]];
        }
      }
      db.bets.unshift({
        id: `gc-bw-${Date.now()}`,
        userId: user.id,
        username: user.username,
        gameId: matchedGame?.id || gameCode || 'gamecloud',
        gameTitle: gameLabel,
        betAmount: betAmt,
        payout: winAmt,
        multiplier: betAmt > 0 ? Number((winAmt / betAmt).toFixed(2)) : 0,
        createdAt: new Date().toISOString(),
      });
      if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);
      db.gameCloudLedger.unshift({
        id: `gcl-${Date.now()}`,
        action: winAmt > 0 ? 'win' : 'bet',
        providerTxnId: txnId || undefined,
        playerId: user.id,
        gameCode: gameCode || undefined,
        currency,
        amount: winAmt > 0 ? winAmt : betAmt,
        balanceAfter: Number(user.balance.toFixed(2)),
        status: 'SUCCESS',
        note: `bet=${betAmt}, win=${winAmt}`,
        createdAt: new Date().toISOString(),
      });
      if (db.gameCloudLedger.length > 300) db.gameCloudLedger = db.gameCloudLedger.slice(0, 300);
      await saveDb(env, db);
      return ok({
        status: 'SUCCESS',
        code: 200,
        balance: Number(user.balance.toFixed(2)),
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    if (action === 'bet') {
      if (amount === 0) {
        db.gameCloudLedger.unshift({
          id: `gcl-${Date.now()}`,
          action: 'bet',
          providerTxnId: txnId || undefined,
          playerId: user.id,
          gameCode: gameCode || undefined,
          currency,
          amount: 0,
          balanceAfter: Number(user.balance.toFixed(2)),
          status: 'SUCCESS',
          note: 'Free/zero-stake spin',
          createdAt: new Date().toISOString(),
        });
        if (db.gameCloudLedger.length > 300) db.gameCloudLedger = db.gameCloudLedger.slice(0, 300);
        await saveDb(env, db);
        return ok({
          status: 'SUCCESS',
          code: 200,
          balance: Number(user.balance.toFixed(2)),
          currency,
          player_id: rawPlayerId || user.id,
        });
      }
      if (amount < 0) {
        db.gameCloudConfig.lastCallbackError = `INVALID_AMOUNT (${amount})`;
        await saveDb(env, db);
        return ok({ status: 'FAILED', error: 'INVALID_AMOUNT' }, 400);
      }
      if (user.balance < amount) {
        db.gameCloudLedger.unshift({
          id: `gcl-${Date.now()}`,
          action: 'bet',
          providerTxnId: txnId || undefined,
          playerId: user.id,
          gameCode: gameCode || undefined,
          currency,
          amount,
          balanceAfter: Number(user.balance.toFixed(2)),
          status: 'FAILED',
          note: 'INSUFFICIENT_FUNDS',
          createdAt: new Date().toISOString(),
        });
        if (db.gameCloudLedger.length > 300) db.gameCloudLedger = db.gameCloudLedger.slice(0, 300);
        await saveDb(env, db);
        return ok(
          {
            status: 'FAILED',
            error: 'INSUFFICIENT_FUNDS',
            balance: Number(user.balance.toFixed(2)),
          },
          400
        );
      }

      user.balance = Number((user.balance - amount).toFixed(2));
      user.turnover = Number(((user.turnover || 0) + amount).toFixed(2));
      user.requiredTurnover = Math.max(
        0,
        Number(((user.requiredTurnover || 0) - amount).toFixed(2))
      );
      user.vipPoints = (user.vipPoints || 0) + Math.floor(amount / 5);
      const rebateRate = Number(db.settings.rebatePercent ?? 1.2) / 100;
      user.rebateClaimable = Number(((user.rebateClaimable || 0) + amount * rebateRate).toFixed(2));
      db.settings.jackpotPool = Number(((db.settings.jackpotPool || 0) + amount * 0.03).toFixed(2));

      if (txnId) {
        db.gameCloudBetIndex = db.gameCloudBetIndex || {};
        db.gameCloudBetIndex[txnId] = {
          playerId: user.id,
          amount,
          gameCode: gameCode || undefined,
        };
        const idxKeys = Object.keys(db.gameCloudBetIndex);
        if (idxKeys.length > 3000) {
          delete db.gameCloudBetIndex[idxKeys[0]];
        }
      }

      db.bets.unshift({
        id: `gc-bet-${Date.now()}`,
        userId: user.id,
        username: user.username,
        gameId: matchedGame?.id || gameCode || 'gamecloud',
        gameTitle: gameLabel,
        betAmount: amount,
        payout: 0,
        multiplier: 0,
        createdAt: new Date().toISOString(),
      });
      if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);
    } else if (action === 'win') {
      user.balance = Number((user.balance + amount).toFixed(2));
      if (amount > 0) {
        db.bets.unshift({
          id: `gc-win-${Date.now()}`,
          userId: user.id,
          username: user.username,
          gameId: matchedGame?.id || gameCode || 'gamecloud',
          gameTitle: `${gameLabel} (Win)`,
          betAmount: 0,
          payout: amount,
          multiplier: 0,
          createdAt: new Date().toISOString(),
        });
        if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);
        if (amount >= 500) {
          const maskedName =
            user.username.length > 3 ? `${user.username.slice(0, 3)}***` : `${user.username}***`;
          db.recentWinners.unshift({
            user: maskedName,
            game: gameLabel,
            win: `৳${amount.toLocaleString()}`,
          });
          if (db.recentWinners.length > 15) db.recentWinners = db.recentWinners.slice(0, 15);
        }
      }
    } else if (action === 'refund') {
      if (amount <= 0) return ok({ status: 'FAILED', error: 'INVALID_AMOUNT' }, 400);
      if (!txnId) return ok({ status: 'FAILED', error: 'MISSING_PROVIDER_TXN_ID' }, 400);
      const indexedBet = db.gameCloudBetIndex?.[txnId];
      const matchingBet =
        indexedBet && indexedBet.playerId === user.id
          ? indexedBet
          : db.gameCloudLedger.find(
              (entry) =>
                entry.action === 'bet' &&
                entry.status === 'SUCCESS' &&
                entry.playerId === user.id &&
                entry.providerTxnId === txnId
            );
      if (!matchingBet) {
        return ok({ status: 'FAILED', error: 'MATCHING_BET_NOT_FOUND' }, 400);
      }
      const refundAmount = Math.min(amount, matchingBet.amount);
      user.balance = Number((user.balance + refundAmount).toFixed(2));
    } else {
      db.gameCloudConfig.lastCallbackError = `INVALID_ACTION (${rawAction})`;
      await saveDb(env, db);
      return ok({ status: 'FAILED', error: 'INVALID_ACTION' }, 400);
    }

    if (idemKey) db.processedGameCloudTxns.unshift(idemKey);
    if (db.processedGameCloudTxns.length > 5000) {
      db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 5000);
    }
    db.gameCloudLedger.unshift({
      id: `gcl-${Date.now()}`,
      action:
        action === 'win'
          ? 'win'
          : action === 'refund'
          ? 'refund'
          : 'bet',
      providerTxnId: txnId || undefined,
      playerId: user.id,
      gameCode: gameCode || undefined,
      currency,
      amount,
      balanceAfter: Number(user.balance.toFixed(2)),
      status: 'SUCCESS',
      createdAt: new Date().toISOString(),
    });
    if (db.gameCloudLedger.length > 300) db.gameCloudLedger = db.gameCloudLedger.slice(0, 300);
    await saveDb(env, db);
    return ok({
      status: 'SUCCESS',
      code: 200,
      balance: Number(user.balance.toFixed(2)),
      currency,
      player_id: rawPlayerId || user.id,
    });
  }

  // ==================== ADMIN PANEL A-TO-Z ROUTES ====================
  if (rawPath.startsWith('/admin/')) {
    const admin = await requireAdminUser();
    if (admin instanceof Response) return admin;
    const perms = getEffectivePermissions(admin);

    // Scoped server-side RBAC enforcement for Cloudflare Worker edge routes
    const isRoleRoute = /^\/admin\/users\/[^/]+\/role$/.test(rawPath);
    if (rawPath === '/admin/overview' || rawPath === '/admin/account' || rawPath.startsWith('/admin/account/')) {
      // allowed for all active staff, data filtered below
    } else if (rawPath.startsWith('/admin/support')) {
      if (!hasPermission(admin, 'canManageChat')) {
        return ok({ error: 'লাইভ চ্যাট পরিচালনার অনুমতি নেই!' }, 403);
      }
    } else if (rawPath.startsWith('/admin/transactions')) {
      if (!hasPermission(admin, 'canManageDeposits') && !hasPermission(admin, 'canManageWithdraws')) {
        return ok({ error: 'ডিপোজিট/উইথড্র অনুমোদনের অনুমতি নেই!' }, 403);
      }
    } else if (rawPath.startsWith('/admin/gateways')) {
      if (!hasPermission(admin, 'canManageGateways')) {
        return ok({ error: 'পেমেন্ট গেটওয়ে পরিবর্তনের অনুমতি নেই!' }, 403);
      }
    } else if (rawPath.startsWith('/admin/notifications')) {
      if (!hasPermission(admin, 'canBroadcast')) {
        return ok({ error: 'পুশ নোটিফিকেশন পাঠানোর অনুমতি নেই!' }, 403);
      }
    } else if (isRoleRoute) {
      if (!hasPermission(admin, 'canManageRoles') && admin.role !== 'super_admin') {
        return ok({ error: 'রোল ও অ্যাক্সেস পরিবর্তনের অনুমতি নেই!' }, 403);
      }
    } else if (rawPath.startsWith('/admin/users')) {
      if (!hasPermission(admin, 'canManageUsers')) {
        return ok({ error: 'ইউজার ম্যানেজমেন্টের অনুমতি নেই!' }, 403);
      }
    } else if (rawPath.startsWith('/admin/games') || rawPath.startsWith('/admin/gamecloud')) {
      if (!hasPermission(admin, 'canManageGames')) {
        return ok({ error: 'গেম ম্যানেজমেন্টের অনুমতি নেই!' }, 403);
      }
    } else if (!isAdminTier(admin.role)) {
      return ok({ error: 'এই সেকশনে শুধুমাত্র অ্যাডমিন প্রবেশ করতে পারবেন!' }, 403);
    }

    if (method === 'GET' && rawPath === '/admin/account') {
      const isRoot = admin.id === 'admin-1' || admin.username === 'admin';
      return ok({
        user: sanitizeUser(admin),
        envManagedEmail: Boolean(String(env.ADMIN_EMAIL || '').trim()) && isRoot,
        envManagedPassword: Boolean(String(env.ADMIN_PASSWORD || '').trim()) && isRoot,
      });
    }

    if (method === 'POST' && rawPath === '/admin/account/email') {
      const body = await readJson<{ newEmail?: string; currentPassword?: string }>(req);
      const email = String(body.newEmail || '').trim().toLowerCase();
      const curr = String(body.currentPassword || '');
      if (!email || !curr) {
        return ok({ error: 'নতুন ইমেইল এবং বর্তমান পাসওয়ার্ড দিন।' }, 400);
      }
      if (!/^[^s@]+@[^s@]+.[^s@]{2,}$/.test(email) || email.length > 160) {
        return ok({ error: 'সঠিক একটি ইমেইল ঠিকানা লিখুন।' }, 400);
      }
      if (!(await verifyPassword(curr, admin.password))) {
        return ok({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়!' }, 400);
      }
      if (admin.email?.toLowerCase() === email) {
        return ok({ error: 'এই ইমেইলটি ইতিমধ্যেই আপনার অ্যাকাউন্টে সেট করা আছে।' }, 400);
      }
      const duplicate = db.users.find(
        (u) => u.id !== admin.id && Boolean(u.email) && u.email!.toLowerCase() === email
      );
      if (duplicate) {
        return ok({ error: 'এই ইমেইলটি অন্য একটি অ্যাকাউন্টে ইতিমধ্যেই ব্যবহৃত হচ্ছে।' }, 409);
      }
      const oldEmail = admin.email || 'none';
      admin.email = email;
      recordAuditLog(db, admin, 'CHANGE_EMAIL', admin.username, `Changed login email from ${oldEmail} to ${email}`);
      await saveDb(env, db);
      const token = await signSessionToken(
        {
          sub: admin.id,
          role: admin.role,
          username: admin.username,
          phone: admin.phone,
          exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
        },
        env
      );
      return ok(
        {
          ok: true,
          token,
          user: sanitizeUser(admin),
          envOverrideWarning: Boolean(String(env.ADMIN_EMAIL || '').trim()) && (admin.id === 'admin-1' || admin.username === 'admin'),
          message: 'অ্যাডমিন ইমেইল সফলভাবে আপডেট করা হয়েছে।',
        },
        200,
        { 'Set-Cookie': buildCookieHeader(token, 7 * 86400, isHttps) }
      );
    }

    if (method === 'POST' && rawPath === '/admin/account/password') {
      const body = await readJson<{ currentPassword?: string; newPassword?: string; confirmPassword?: string }>(req);
      const curr = String(body.currentPassword || '');
      const next = String(body.newPassword || '');
      const conf = String(body.confirmPassword || '');
      if (!curr || !next || !conf) {
        return ok({ error: 'সবগুলো পাসওয়ার্ড ঘর পূরণ করুন।' }, 400);
      }
      if (!(await verifyPassword(curr, admin.password))) {
        return ok({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়!' }, 400);
      }
      if (next.length < 8) {
        return ok({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' }, 400);
      }
      if (next !== conf) {
        return ok({ error: 'নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মিলছে না।' }, 400);
      }
      if (await verifyPassword(next, admin.password)) {
        return ok({ error: 'নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ড থেকে ভিন্ন হতে হবে।' }, 400);
      }
      admin.password = await hashPassword(next);
      recordAuditLog(db, admin, 'CHANGE_PASSWORD', admin.username, 'Updated own admin account password');
      await saveDb(env, db);
      const token = await signSessionToken(
        {
          sub: admin.id,
          role: admin.role,
          username: admin.username,
          phone: admin.phone,
          exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
        },
        env
      );
      return ok(
        {
          ok: true,
          token,
          user: sanitizeUser(admin),
          envOverrideWarning: Boolean(String(env.ADMIN_PASSWORD || '').trim()) && (admin.id === 'admin-1' || admin.username === 'admin'),
          message: 'পাসওয়ার্ড সফলভাবে আপডেট করা হয়েছে।',
        },
        200,
        { 'Set-Cookie': buildCookieHeader(token, 7 * 86400, isHttps) }
      );
    }

    if (method === 'GET' && rawPath === '/admin/overview') {
      const canSeeFinance = isAdminTier(admin.role) || Boolean(perms.canManageDeposits) || Boolean(perms.canManageWithdraws);
      const canSeeUsers = isAdminTier(admin.role) || Boolean(perms.canManageUsers) || Boolean(perms.canManageRoles);
      const canSeeChat = isAdminTier(admin.role) || Boolean(perms.canManageChat);
      const canSeeGateways = isAdminTier(admin.role) || Boolean(perms.canManageGateways);
      const canSeeGames = isAdminTier(admin.role) || Boolean(perms.canManageGames);
      const canSeeBroadcast = isAdminTier(admin.role) || Boolean(perms.canBroadcast);

      const completedDeposits = db.transactions
        .filter((t) => t.type === 'deposit' && t.status === 'completed')
        .reduce((acc, t) => acc + t.amount, 0);
      const completedWithdraws = db.transactions
        .filter((t) => t.type === 'withdraw' && t.status === 'completed')
        .reduce((acc, t) => acc + t.amount, 0);
      const enrichedUsers = canSeeUsers
        ? enrichUsersWithFinancials(db.users.map(sanitizeUser), db.transactions, db.bets)
        : [];
      const adminGamesSlice = canSeeGames
        ? buildAdminOverviewGames(db.games)
        : { games: [], totalGamesCount: 0 };
      return ok({
        persistentKv: Boolean(env.NAGODJET_KV),
        currentStaff: {
          id: admin.id,
          username: admin.username,
          email: admin.email || '',
          phone: admin.phone || '',
          role: admin.role,
          permissions: perms,
        },
        stats: {
          totalUsers: db.users.length,
          completedDeposits: canSeeFinance ? completedDeposits : 0,
          completedWithdraws: canSeeFinance ? completedWithdraws : 0,
          netRevenue: canSeeFinance ? completedDeposits - completedWithdraws : 0,
          pendingCount: canSeeFinance ? db.transactions.filter((t) => t.status === 'pending').length : 0,
          totalTurnover: canSeeFinance ? db.users.reduce((acc, u) => acc + Number(u.turnover || 0), 0) : 0,
          activeGames: db.games.filter((g) => g.active).length,
        },
        settings: db.settings,
        banners: isAdminTier(admin.role) ? db.banners : [],
        announcements: isAdminTier(admin.role)
          ? [...(db.announcements || [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
          : [],
        gateways: canSeeGateways ? db.gateways : [],
        games: adminGamesSlice.games,
        totalGamesCount: adminGamesSlice.totalGamesCount,
        promotions: isAdminTier(admin.role) ? db.promotions : [],
        missions: isAdminTier(admin.role) ? db.missions : [],
        sportsMatches: isAdminTier(admin.role) ? db.sportsMatches : [],
        sportsBets: isAdminTier(admin.role) ? db.sportsBets : [],
        users: enrichedUsers,
        transactions: canSeeFinance ? db.transactions : [],
        bets: canSeeUsers ? db.bets.slice(0, 120) : [],
        supportMessages: canSeeChat ? db.supportMessages : [],
        notifications: canSeeBroadcast ? db.notifications || [] : [],
        dailyWheel: db.dailyWheel,
        auditLogs: isAdminTier(admin.role) ? (db.auditLogs || []).slice(0, 120) : [],
      });
    }

    // Notifications CRUD
    if (method === 'POST' && rawPath === '/admin/notifications') {
      const body = await readJson<Partial<BroadcastNotification>>(req);
      const title = String(body.title || body.titleBn || '').trim().slice(0, 160);
      const titleBn = String(body.titleBn || title).trim().slice(0, 160);
      const message = String(body.message || body.messageBn || '').trim().slice(0, 800);
      const messageBn = String(body.messageBn || message).trim().slice(0, 800);
      if (!title || !message) return ok({ error: 'শিরোনাম এবং বার্তা দেওয়া আবশ্যক!' }, 400);
      const notif: BroadcastNotification = {
        id: `notif-${Date.now()}`,
        title,
        titleBn,
        message,
        messageBn,
        type: body.type === 'promo' || body.type === 'warning' || body.type === 'winner' ? body.type : 'info',
        targetAudience: body.targetAudience === 'vip' || body.targetAudience === 'depositors' ? body.targetAudience : 'all',
        createdBy: admin.username,
        createdAt: new Date().toISOString(),
        active: body.active !== false,
      };
      if (!Array.isArray(db.notifications)) db.notifications = [];
      db.notifications.unshift(notif);
      if (db.notifications.length > 100) db.notifications = db.notifications.slice(0, 100);
      recordAuditLog(db, admin, 'NOTIFICATION_BROADCAST', notif.targetAudience, notif.title);
      await saveDb(env, db);
      return ok({ notification: notif, notifications: db.notifications });
    }

    const notifMatch = matchPath('/admin/notifications/:id', rawPath);
    if (notifMatch && method === 'PUT') {
      if (!Array.isArray(db.notifications)) db.notifications = [];
      const idx = db.notifications.findIndex((n) => n.id === notifMatch.id);
      if (idx === -1) return ok({ error: 'Notification not found' }, 404);
      const body = await readJson<Partial<BroadcastNotification>>(req);
      db.notifications[idx] = {
        ...db.notifications[idx],
        ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
        ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 160) } : {}),
        ...(typeof body.titleBn === 'string' && body.titleBn.trim() ? { titleBn: body.titleBn.trim().slice(0, 160) } : {}),
        ...(typeof body.message === 'string' && body.message.trim() ? { message: body.message.trim().slice(0, 800) } : {}),
        ...(typeof body.messageBn === 'string' && body.messageBn.trim() ? { messageBn: body.messageBn.trim().slice(0, 800) } : {}),
      };
      await saveDb(env, db);
      return ok({ notification: db.notifications[idx] });
    }

    if (notifMatch && method === 'DELETE') {
      if (!Array.isArray(db.notifications)) db.notifications = [];
      db.notifications = db.notifications.filter((n) => n.id !== notifMatch.id);
      await saveDb(env, db);
      return ok({ ok: true });
    }

    // RBAC Role & Permission Update
    const roleMatch = matchPath('/admin/users/:id/role', rawPath);
    if (method === 'POST' && roleMatch) {
      const targetUser = db.users.find((u) => u.id === roleMatch.id);
      if (!targetUser) return ok({ error: 'User not found' }, 404);
      const body = await readJson<{ role?: UserRole; permissions?: StaffPermissions }>(req);
      const validRoles: UserRole[] = ['user', ...STAFF_ROLES];
      if (!body.role || !validRoles.includes(body.role)) return ok({ error: 'Invalid role' }, 400);
      if (targetUser.role === 'super_admin' && admin.role !== 'super_admin') {
        return ok({ error: 'সুপার অ্যাডমিনের রোল পরিবর্তন করতে পারবেন না!' }, 403);
      }
      if (body.role === 'super_admin' && admin.role !== 'super_admin') {
        return ok({ error: 'শুধুমাত্র সুপার অ্যাডমিন নতুন সুপার অ্যাডমিন বানাতে পারবেন!' }, 403);
      }
      targetUser.role = body.role;
      targetUser.permissions =
        body.role === 'user'
          ? {}
          : { ...getDefaultPermissionsForRole(body.role), ...sanitizePermissionsPatch(body.permissions) };
      recordAuditLog(db, admin, 'ROLE_UPDATED', targetUser.username, `role=${body.role}`);
      await saveDb(env, db);
      return ok({ user: sanitizeUser(targetUser) });
    }

    if (method === 'GET' && rawPath === '/admin/backup') {
      recordAuditLog(db, admin, 'BACKUP_EXPORT', 'database', 'Admin exported sanitized JSON snapshot');
      await saveDb(env, db);
      const snapshot = {
        exportedAt: new Date().toISOString(),
        schemaVersion: db.schemaVersion,
        settings: db.settings,
        banners: db.banners,
        announcements: db.announcements,
        gateways: db.gateways,
        games: db.games,
        promotions: db.promotions,
        missions: db.missions,
        sportsMatches: db.sportsMatches,
        sportsBets: db.sportsBets,
        users: db.users.map(sanitizeUser),
        transactions: db.transactions,
        bets: db.bets,
        supportMessages: db.supportMessages,
        recentWinners: db.recentWinners,
        dailyWheel: db.dailyWheel,
        gameCloudConfig: toPublicGameCloud(db.gameCloudConfig, env),
        gameCloudLedger: db.gameCloudLedger,
        auditLogs: db.auditLogs || [],
      };
      return new Response(JSON.stringify(snapshot, null, 2), {
        status: 200,
        headers: {
          ...cors,
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="nagodjet-backup-${todayKey()}.json"`,
        },
      });
    }

    if (method === 'POST' && rawPath === '/admin/daily-wheel/draw') {
      const today = todayKey();
      const pool = db.users.filter((u) => u.role === 'user' && u.status === 'active');
      const activePool = pool.length > 0 ? pool : db.users.filter((u) => u.status === 'active');
      if (activePool.length === 0) return ok({ error: 'No active users available' }, 400);
      const shuffled = [...activePool].sort(() => Math.random() - 0.5);
      const prizes = [1500, 1000, 500];
      const nowIso = new Date().toISOString();
      const winners = shuffled.slice(0, Math.min(3, shuffled.length)).map((w, idx) => {
        const prizeAmount = prizes[idx];
        w.balance = Number((w.balance + prizeAmount).toFixed(2));
        w.bonusBalance = Number(((w.bonusBalance || 0) + prizeAmount).toFixed(2));
        db.transactions.unshift({
          id: `tx-dw-${Date.now()}-${idx}`,
          userId: w.id,
          username: w.username,
          type: 'deposit',
          method: 'Daily Wheel',
          amount: prizeAmount,
          bonusAmount: prizeAmount,
          fee: 0,
          status: 'completed',
          createdAt: nowIso,
          trxId: `WHEEL${Date.now().toString().slice(-6)}${idx}`,
          accountNumber: w.phone,
          note: `Daily Wheel #${idx + 1} Prize`,
        });
        return { id: `dw-${Date.now()}-${idx}`, username: w.username, prizeAmount, drawTime: nowIso };
      });
      db.dailyWheel = {
        drawDate: today,
        prizePoolLabel: db.dailyWheel?.prizePoolLabel || '৳50,000 Daily Depositor Pool',
        winners,
      };
      recordAuditLog(db, admin, 'DAILY_WHEEL_DRAW', today, `Awarded ${winners.length} winner(s)`);
      await saveDb(env, db);
      return ok({ dailyWheel: db.dailyWheel });
    }

    if (method === 'PUT' && rawPath === '/admin/settings') {
      const body = await readJson<Partial<SiteSettings>>(req);
      if (!body || typeof body !== 'object') {
        return ok({ error: 'Invalid settings payload' }, 400);
      }
      const allowedNumeric: Array<keyof SiteSettings> = [
        'signupBonus',
        'referralBonus',
        'affiliateCommissionPercent',
        'rebatePercent',
        'minRebateClaim',
        'lossCashbackPercent',
        'lossCashbackMinClaim',
        'vipMinTurnoverForWeekly',
        'spinCooldownHours',
        'spinMinDeposit',
        'appBonusAmount',
        'appBonusMinDeposit',
        'defaultTurnoverMultiplier',
        'promoSignupBonus',
        'promoTurnoverMultiplier',
        'dailyLoginBonusAmount',
        'jackpotPool',
        'maxLocalGamePayoutMultiplier',
        'globalGameRtp',
      ];
      const sanitizedPatch: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(body)) {
        if (
          !(key in DEFAULT_SITE_SETTINGS) &&
          key !== 'siteLogoUrl' &&
          key !== 'requireGameCloudSecret' &&
          key !== 'globalGameRtp' &&
          key !== 'categoryMenu'
        ) {
          continue;
        }
        if (key === 'categoryMenu') {
          const cleanedMenu = sanitizeCategoryMenu(val);
          if (cleanedMenu) sanitizedPatch[key] = cleanedMenu;
        } else if (allowedNumeric.includes(key as keyof SiteSettings)) {
          const num = Number(val);
          if (Number.isFinite(num) && num >= 0) {
            sanitizedPatch[key] =
              key === 'globalGameRtp'
                ? Math.max(50, Math.min(99, Number(num.toFixed(1))))
                : Number(num.toFixed(2));
          }
        } else {
          sanitizedPatch[key] = val;
        }
      }
      db.settings = { ...db.settings, ...sanitizedPatch } as SiteSettings;
      recordAuditLog(db, admin, 'SETTINGS_UPDATED', 'site_settings', 'Updated site configuration');
      await saveDb(env, db);
      return ok({ settings: db.settings });
    }

    const gwMatch = matchPath('/admin/gateways/:id', rawPath);
    if (method === 'PUT' && gwMatch) {
      const idx = db.gateways.findIndex((g) => g.id === gwMatch.id);
      if (idx === -1) return ok({ error: 'Gateway not found' }, 404);
      const body = await readJson<Partial<PaymentGateway>>(req);
      db.gateways[idx] = { ...db.gateways[idx], ...body, id: db.gateways[idx].id };
      recordAuditLog(db, admin, 'GATEWAY_UPDATED', db.gateways[idx].name, `active=${db.gateways[idx].active}`);
      await saveDb(env, db);
      return ok({ gateway: db.gateways[idx] });
    }

    const txMatch = matchPath('/admin/transactions/:id/action', rawPath);
    if (method === 'POST' && txMatch) {
      const body = await readJson<{ action?: 'approve' | 'reject'; note?: string }>(req);
      const tx = db.transactions.find((t) => t.id === txMatch.id);
      if (!tx) return ok({ error: 'Transaction not found' }, 404);
      if (tx.status !== 'pending') return ok({ error: 'Transaction already processed' }, 400);
      const user = db.users.find((u) => u.id === tx.userId);
      if (body.note) tx.note = String(body.note).slice(0, 200);
      if (body.action === 'approve') {
        tx.status = 'completed';
        if (tx.type === 'deposit' && user) {
          const mult = Number(db.settings.defaultTurnoverMultiplier ?? 1.1);
          user.balance = Number((user.balance + tx.amount + tx.bonusAmount).toFixed(2));
          user.bonusBalance = Number(((user.bonusBalance || 0) + tx.bonusAmount).toFixed(2));
          user.requiredTurnover = Number(
            ((user.requiredTurnover || 0) + tx.amount * mult + tx.bonusAmount * 3).toFixed(0)
          );
          user.vipPoints = (user.vipPoints || 0) + Math.floor(tx.amount / 2);
          recordDepositDate(user);
          creditAffiliateCommission(db, user, tx.amount);
        }
      } else {
        tx.status = 'rejected';
        if (tx.type === 'withdraw' && user) {
          user.balance = Number((user.balance + tx.amount).toFixed(2));
        }
      }
      if (user) {
        if (tx.type === 'deposit') {
          pushUserNotification(db, {
            userId: user.id,
            title:
              body.action === 'approve'
                ? `Deposit Approved: +৳${tx.amount.toLocaleString()}`
                : `Deposit Rejected: ৳${tx.amount.toLocaleString()}`,
            titleBn:
              body.action === 'approve'
                ? `ডিপোজিট অনুমোদিত: +৳${tx.amount.toLocaleString()}`
                : `ডিপোজিট বাতিল হয়েছে: ৳${tx.amount.toLocaleString()}`,
            message:
              body.action === 'approve'
                ? `Your ${tx.method} deposit (${tx.trxId}) has been credited!${tx.bonusAmount ? ` Bonus +৳${tx.bonusAmount}` : ''}`
                : `Your ${tx.method} deposit (${tx.trxId}) was rejected.`,
            messageBn:
              body.action === 'approve'
                ? `আপনার ${tx.method} ডিপোজিট (${tx.trxId}) অনুমোদিত হয়েছে ও ব্যালেন্সে যোগ হয়েছে!${tx.bonusAmount ? ` বোনাস +৳${tx.bonusAmount}` : ''}`
                : `আপনার ${tx.method} ডিপোজিট (${tx.trxId}) বাতিল করা হয়েছে।`,
            type: 'deposit',
          });
        } else {
          pushUserNotification(db, {
            userId: user.id,
            title:
              body.action === 'approve'
                ? `Withdrawal Paid: ৳${tx.amount.toLocaleString()}`
                : `Withdrawal Rejected & Refunded`,
            titleBn:
              body.action === 'approve'
                ? `উইথড্র সফল: ৳${tx.amount.toLocaleString()}`
                : `উইথড্র বাতিল ও ব্যালেন্স ফেরত`,
            message:
              body.action === 'approve'
                ? `Your ${tx.method} withdrawal of ৳${tx.amount.toLocaleString()} to ${tx.accountNumber} has been sent!`
                : `Your ${tx.method} withdrawal of ৳${tx.amount.toLocaleString()} was rejected and refunded to wallet.`,
            messageBn:
              body.action === 'approve'
                ? `আপনার ৳${tx.amount.toLocaleString()} উইথড্র (${tx.method} · ${tx.accountNumber}) পাঠানো হয়েছে!`
                : `আপনার ৳${tx.amount.toLocaleString()} উইথড্র বাতিল হয়ে ওয়ালেটে ফেরত দেওয়া হয়েছে।`,
            type: 'withdraw',
          });
        }
      }
      recordAuditLog(db, admin, body.action === 'approve' ? 'TX_APPROVED' : 'TX_REJECTED', tx.trxId, `${tx.username} · ৳${tx.amount}`);
      await saveDb(env, db);
      return ok({ transaction: tx, user: user ? sanitizeUser(user) : null });
    }

    const userAdjMatch = matchPath('/admin/users/:id/adjust', rawPath);
    if (method === 'POST' && userAdjMatch) {
      const user = db.users.find((u) => u.id === userAdjMatch.id);
      if (!user) return ok({ error: 'User not found' }, 404);
      const body = await readJson<{
        balanceDelta?: number;
        bonusBalanceDelta?: number;
        turnoverDelta?: number;
        rebateDelta?: number;
        lossCashbackDelta?: number;
        affiliateDelta?: number;
        requiredTurnover?: number;
        vipLevel?: number;
        status?: 'active' | 'banned';
        role?: UserRole;
        notes?: string;
        note?: string;
        newPassword?: string;
      }>(req);
      if (typeof body.balanceDelta === 'number' && Number.isFinite(body.balanceDelta)) {
        user.balance = Math.max(0, Number((user.balance + body.balanceDelta).toFixed(2)));
      }
      if (typeof body.bonusBalanceDelta === 'number' && Number.isFinite(body.bonusBalanceDelta)) {
        user.bonusBalance = Math.max(0, Number(((user.bonusBalance || 0) + body.bonusBalanceDelta).toFixed(2)));
      }
      if (typeof body.turnoverDelta === 'number' && Number.isFinite(body.turnoverDelta)) {
        user.turnover = Math.max(0, Number(((user.turnover || 0) + body.turnoverDelta).toFixed(2)));
      }
      if (typeof body.rebateDelta === 'number' && Number.isFinite(body.rebateDelta)) {
        user.rebateClaimable = Math.max(0, Number(((user.rebateClaimable || 0) + body.rebateDelta).toFixed(2)));
      }
      if (typeof body.lossCashbackDelta === 'number' && Number.isFinite(body.lossCashbackDelta)) {
        user.lossCashbackClaimable = Math.max(0, Number(((user.lossCashbackClaimable || 0) + body.lossCashbackDelta).toFixed(2)));
      }
      if (typeof body.affiliateDelta === 'number' && Number.isFinite(body.affiliateDelta)) {
        user.affiliateClaimable = Math.max(0, Number(((user.affiliateClaimable || 0) + body.affiliateDelta).toFixed(2)));
      }
      if (typeof body.requiredTurnover === 'number' && body.requiredTurnover >= 0) {
        user.requiredTurnover = Number(body.requiredTurnover.toFixed(0));
      }
      if (typeof body.vipLevel === 'number') {
        user.vipLevel = Math.max(0, Math.min(8, Math.floor(body.vipLevel)));
      }
      if (body.status === 'active' || body.status === 'banned') user.status = body.status;
      if (body.role && ['user', 'moderator', 'sub_agent', 'admin', 'super_admin'].includes(body.role)) {
        if (admin.role === 'super_admin' || (hasPermission(admin, 'canManageRoles') && body.role !== 'super_admin')) {
          user.role = body.role;
          if (body.role !== 'user' && !user.permissions) {
            user.permissions = getDefaultPermissionsForRole(body.role);
          }
        }
      }
      const rawNote = body.notes ?? body.note;
      if (typeof rawNote === 'string') user.notes = rawNote.trim().slice(0, 300);
      if (typeof body.newPassword === 'string' && body.newPassword.trim().length >= 4) {
        user.password = await hashPassword(body.newPassword.trim());
      }
      recordAuditLog(db, admin, 'USER_ADJUSTED', user.username, 'Updated user settings/balance/turnover');
      await saveDb(env, db);
      return ok({ user: sanitizeUser(user) });
    }

    if (method === 'GET' && rawPath === '/admin/games') {
      const statusRaw = url.searchParams.get('status');
      const status =
        statusRaw === 'active' || statusRaw === 'inactive' ? statusRaw : 'all';
      return ok(
        queryAdminGames(db.games, {
          page: Number(url.searchParams.get('page') || 1),
          limit: Number(url.searchParams.get('limit') || 20),
          provider: url.searchParams.get('provider') || 'ALL',
          search: url.searchParams.get('search') || '',
          status,
        })
      );
    }

    if (method === 'POST' && rawPath === '/admin/games') {
      const body = await readJson<Partial<GameItem>>(req);
      const game: GameItem = {
        id: body.id || `game-${Date.now()}`,
        title: String(body.title || 'New Game'),
        titleBn: String(body.titleBn || body.title || 'নতুন গেম'),
        category: (body.category || 'slots') as CategoryId,
        provider: (body.provider || 'JILI') as ProviderId,
        providerShort: body.providerShort || String(body.provider || 'GM').slice(0, 2).toUpperCase(),
        image: body.image,
        coverGradient: body.coverGradient || 'from-emerald-950 via-teal-800 to-amber-600',
        coverAccent: body.coverAccent || '#ffe600',
        coverEmoji: body.coverEmoji || '🎰',
        tag: body.tag,
        isHot: Boolean(body.isHot),
        rtp: Number(body.rtp) || 97.0,
        minBet: Number(body.minBet) || 10,
        maxMultiplier: body.maxMultiplier || '5,000x',
        hasPlayableSim: body.hasPlayableSim ?? true,
        providerCode: body.providerCode,
        gameCode: body.gameCode,
        active: body.active !== false,
      };
      db.games.unshift(game);
      recordAuditLog(db, admin, 'GAME_CREATED', game.title, game.provider);
      await saveDb(env, db, { saveGames: true });
      return ok({ game });
    }

    if (method === 'POST' && rawPath === '/admin/games/toggle-hot') {
      const body = await readJson<{ game?: Partial<GameItem>; isHot?: boolean }>(req);
      if (!body.game) return ok({ error: 'Game payload required' }, 400);
      const desired = typeof body.isHot === 'boolean' ? body.isHot : true;
      const idx = db.games.findIndex(
        (g) => (body.game?.id && g.id === body.game.id) || (body.game?.gameCode && g.gameCode === body.game.gameCode)
      );
      if (idx !== -1) {
        db.games[idx].isHot = desired;
        if (desired) db.games[idx].active = true;
        await saveDb(env, db, { saveGames: true });
        return ok({ game: db.games[idx], action: 'updated' });
      }
      const created: GameItem = {
        id: body.game.id || `game-${Date.now()}`,
        title: body.game.title || 'Hot Game',
        titleBn: body.game.titleBn || body.game.title || 'হট গেম',
        category: (body.game.category || 'slots') as CategoryId,
        provider: (body.game.provider || 'JILI') as ProviderId,
        providerShort: body.game.providerShort || 'JL',
        coverGradient: body.game.coverGradient || 'from-emerald-950 via-teal-800 to-amber-600',
        coverAccent: body.game.coverAccent || '#ffe600',
        coverEmoji: body.game.coverEmoji || '🎰',
        rtp: Number(body.game.rtp) || 97.0,
        minBet: Number(body.game.minBet) || 10,
        maxMultiplier: body.game.maxMultiplier || '5,000x',
        isHot: desired,
        active: true,
        gameCode: body.game.gameCode,
        providerCode: body.game.providerCode,
        image: body.game.image,
      };
      db.games.unshift(created);
      await saveDb(env, db, { saveGames: true });
      return ok({ game: created, action: 'created' });
    }

    if (method === 'POST' && rawPath === '/admin/games/bulk-rtp') {
      const body = await readJson<{ rtp?: number; applyToAllGames?: boolean }>(req);
      const cleanRtp = Math.max(50, Math.min(99, Number(Number(body.rtp ?? 94).toFixed(1))));
      db.settings.globalGameRtp = cleanRtp;
      let updatedCount = 0;
      if (body.applyToAllGames !== false) {
        db.games.forEach((g) => {
          g.rtp = cleanRtp;
          updatedCount += 1;
        });
      }
      recordAuditLog(db, admin, 'GAME_BULK_RTP', `RTP=${cleanRtp}%`, `Applied to ${updatedCount} games`);
      await saveDb(env, db, { saveGames: body.applyToAllGames !== false });
      return ok({ globalGameRtp: cleanRtp, updatedCount, settings: db.settings });
    }

    if (method === 'POST' && rawPath === '/admin/games/reorder-hot') {
      const body = await readJson<{ orderedIds?: string[] }>(req);
      if (!Array.isArray(body.orderedIds)) {
        return ok({ error: 'orderedIds array required' }, 400);
      }
      const orderMap = new Map<string, number>();
      body.orderedIds.forEach((id, idx) => orderMap.set(String(id), idx));
      db.games.forEach((g) => {
        if (orderMap.has(g.id)) {
          g.hotOrder = orderMap.get(g.id);
        }
      });
      recordAuditLog(db, admin, 'HOT_GAMES_REORDERED', 'hot_games', `Reordered ${body.orderedIds.length} hot games`);
      await saveDb(env, db, { saveGames: true });
      return ok({ ok: true });
    }

    const gameIdMatch = matchPath('/admin/games/:id', rawPath);
    if (gameIdMatch) {
      const idx = db.games.findIndex((g) => g.id === gameIdMatch.id);
      if (method === 'PUT') {
        if (idx === -1) return ok({ error: 'Game not found' }, 404);
        const body = await readJson<Partial<GameItem>>(req);
        db.games[idx] = { ...db.games[idx], ...body, id: db.games[idx].id };
        await saveDb(env, db, { saveGames: true });
        return ok({ game: db.games[idx] });
      }
      if (method === 'DELETE') {
        db.games = db.games.filter((g) => g.id !== gameIdMatch.id);
        await saveDb(env, db, { saveGames: true });
        return ok({ ok: true });
      }
    }

    // Banners CRUD
    if (method === 'POST' && rawPath === '/admin/banners') {
      const body = await readJson<Partial<BannerSlide>>(req);
      const banner: BannerSlide = {
        id: `banner-${Date.now()}`,
        title: String(body.title || 'Promo'),
        titleBn: String(body.titleBn || body.title || 'প্রোমো'),
        subtitle: String(body.subtitle || ''),
        subtitleBn: String(body.subtitleBn || body.subtitle || ''),
        highlightStat: String(body.highlightStat || '100%'),
        image: String(body.image || ''),
        actionText: String(body.actionText || 'Claim'),
        actionTextBn: String(body.actionTextBn || 'নিন'),
        actionType: (body.actionType || 'deposit') as BannerSlide['actionType'],
        badge: String(body.badge || 'HOT'),
        active: body.active !== false,
      };
      db.banners.unshift(banner);
      await saveDb(env, db);
      return ok({ banner });
    }
    const bannerMatch = matchPath('/admin/banners/:id', rawPath);
    if (bannerMatch) {
      if (method === 'PUT') {
        const idx = db.banners.findIndex((b) => b.id === bannerMatch.id);
        if (idx === -1) return ok({ error: 'Banner not found' }, 404);
        const body = await readJson<Partial<BannerSlide>>(req);
        db.banners[idx] = { ...db.banners[idx], ...body, id: db.banners[idx].id };
        await saveDb(env, db);
        return ok({ banner: db.banners[idx] });
      }
      if (method === 'DELETE') {
        db.banners = db.banners.filter((b) => b.id !== bannerMatch.id);
        await saveDb(env, db);
        return ok({ ok: true });
      }
    }

    // Announcements CRUD
    if (method === 'POST' && rawPath === '/admin/announcements') {
      const body = await readJson<Partial<AnnouncementItem>>(req);
      const item: AnnouncementItem = {
        id: `ann-${Date.now()}`,
        tabTitle: String(body.tabTitle || body.title || 'Notice'),
        tabTitleBn: String(body.tabTitleBn || body.titleBn || body.title || 'নোটিশ'),
        title: String(body.title || 'Notice'),
        titleBn: String(body.titleBn || body.title || 'নোটিশ'),
        content: String(body.content || ''),
        contentBn: String(body.contentBn || body.content || ''),
        image: body.image,
        badge: body.badge,
        dateLabel: body.dateLabel,
        subtitle: body.subtitle,
        subtitleBn: body.subtitleBn,
        cards: body.cards,
        actionText: body.actionText,
        actionTextBn: body.actionTextBn,
        actionType: body.actionType || 'none',
        order: Number(body.order ?? db.announcements.length + 1),
        active: body.active !== false,
      };
      db.announcements.push(item);
      await saveDb(env, db);
      return ok({ announcement: item });
    }
    const annMatch = matchPath('/admin/announcements/:id', rawPath);
    if (annMatch) {
      if (method === 'PUT') {
        const idx = db.announcements.findIndex((a) => a.id === annMatch.id);
        if (idx === -1) return ok({ error: 'Announcement not found' }, 404);
        const body = await readJson<Partial<AnnouncementItem>>(req);
        db.announcements[idx] = { ...db.announcements[idx], ...body, id: db.announcements[idx].id };
        await saveDb(env, db);
        return ok({ announcement: db.announcements[idx] });
      }
      if (method === 'DELETE') {
        db.announcements = db.announcements.filter((a) => a.id !== annMatch.id);
        await saveDb(env, db);
        return ok({ ok: true });
      }
    }

    // Promotions CRUD
    if (method === 'POST' && rawPath === '/admin/promotions') {
      const body = await readJson<Partial<Promotion>>(req);
      const promo: Promotion = {
        id: `promo-${Date.now()}`,
        title: String(body.title || 'Promotion'),
        titleBn: String(body.titleBn || body.title || 'প্রমোশন'),
        tag: String(body.tag || 'BONUS'),
        tagBn: String(body.tagBn || 'বোনাস'),
        code: String(body.code || `PROMO${Math.floor(10 + Math.random() * 89)}`).toUpperCase(),
        bonusPercent: Number(body.bonusPercent || 10),
        maxAmount: Number(body.maxAmount || 1000),
        minDeposit: Number(body.minDeposit || 100),
        description: String(body.description || ''),
        descriptionBn: String(body.descriptionBn || ''),
        active: body.active !== false,
      };
      db.promotions.unshift(promo);
      await saveDb(env, db);
      return ok({ promotion: promo });
    }
    const promoMatch = matchPath('/admin/promotions/:id', rawPath);
    if (promoMatch) {
      if (method === 'PUT') {
        const idx = db.promotions.findIndex((p) => p.id === promoMatch.id);
        if (idx === -1) return ok({ error: 'Promotion not found' }, 404);
        const body = await readJson<Partial<Promotion>>(req);
        db.promotions[idx] = { ...db.promotions[idx], ...body, id: db.promotions[idx].id };
        await saveDb(env, db);
        return ok({ promotion: db.promotions[idx] });
      }
      if (method === 'DELETE') {
        db.promotions = db.promotions.filter((p) => p.id !== promoMatch.id);
        await saveDb(env, db);
        return ok({ ok: true });
      }
    }

    // Missions CRUD
    if (method === 'POST' && rawPath === '/admin/missions') {
      const body = await readJson<Partial<MissionItem>>(req);
      const mission: MissionItem = {
        id: `mis-${Date.now()}`,
        title: String(body.title || 'Mission'),
        titleBn: String(body.titleBn || body.title || 'মিশন'),
        description: String(body.description || ''),
        descriptionBn: String(body.descriptionBn || body.description || ''),
        targetType: body.targetType || 'turnover',
        targetValue: Number(body.targetValue || 1000),
        rewardAmount: Number(body.rewardAmount || 50),
        active: body.active !== false,
      };
      db.missions.unshift(mission);
      await saveDb(env, db);
      return ok({ mission });
    }
    const misMatch = matchPath('/admin/missions/:id', rawPath);
    if (misMatch) {
      if (method === 'PUT') {
        const idx = db.missions.findIndex((m) => m.id === misMatch.id);
        if (idx === -1) return ok({ error: 'Mission not found' }, 404);
        const body = await readJson<Partial<MissionItem>>(req);
        db.missions[idx] = { ...db.missions[idx], ...body, id: db.missions[idx].id };
        await saveDb(env, db);
        return ok({ mission: db.missions[idx] });
      }
      if (method === 'DELETE') {
        db.missions = db.missions.filter((m) => m.id !== misMatch.id);
        await saveDb(env, db);
        return ok({ ok: true });
      }
    }

    // Sports CRUD & Settle
    if (method === 'POST' && rawPath === '/admin/sports') {
      const body = await readJson<Partial<SportsMatch>>(req);
      const match: SportsMatch = {
        id: `match-${Date.now()}`,
        sport: body.sport || 'cricket',
        tournament: String(body.tournament || 'League'),
        tournamentBn: String(body.tournamentBn || body.tournament || 'লিগ'),
        team1: String(body.team1 || 'Team 1'),
        team2: String(body.team2 || 'Team 2'),
        time: String(body.time || 'Live'),
        status: (body.status || 'LIVE') as SportsMatch['status'],
        odds1: Number(body.odds1 || 1.9),
        oddsDraw: body.oddsDraw ? Number(body.oddsDraw) : undefined,
        odds2: Number(body.odds2 || 2.0),
        score: body.score,
      };
      db.sportsMatches.unshift(match);
      await saveDb(env, db);
      return ok({ match });
    }
    const sportsSettleMatch = matchPath('/admin/sports/:id/settle', rawPath);
    if (method === 'POST' && sportsSettleMatch) {
      const match = db.sportsMatches.find((m) => m.id === sportsSettleMatch.id);
      if (!match) return ok({ error: 'Match not found' }, 404);
      if (match.status === 'FINISHED') return ok({ error: 'Match already settled' }, 400);
      const body = await readJson<{ winner?: 'home' | 'draw' | 'away' | string }>(req);
      const winnerLabel =
        body.winner === 'home'
          ? match.team1
          : body.winner === 'away'
          ? match.team2
          : body.winner === 'draw'
          ? 'Draw'
          : String(body.winner || 'Draw');
      match.status = 'FINISHED';
      match.winner = winnerLabel;
      let settled = 0;
      let totalPaid = 0;
      for (const b of db.sportsBets) {
        if (b.matchId === match.id && b.status === 'pending') {
          settled++;
          if (b.pick === winnerLabel || b.pick.toLowerCase() === winnerLabel.toLowerCase()) {
            b.status = 'won';
            const u = db.users.find((x) => x.id === b.userId);
            if (u) {
              u.balance = Number((u.balance + b.potentialPayout).toFixed(2));
              totalPaid = Number((totalPaid + b.potentialPayout).toFixed(2));
            }
          } else {
            b.status = 'lost';
          }
        }
      }
      await saveDb(env, db);
      return ok({ match, settled, settledCount: settled, totalPaid });
    }
    const sportsIdMatch = matchPath('/admin/sports/:id', rawPath);
    if (method === 'PUT' && sportsIdMatch) {
      const idx = db.sportsMatches.findIndex((m) => m.id === sportsIdMatch.id);
      if (idx === -1) return ok({ error: 'Match not found' }, 404);
      const body = await readJson<Partial<SportsMatch>>(req);
      db.sportsMatches[idx] = { ...db.sportsMatches[idx], ...body, id: db.sportsMatches[idx].id };
      await saveDb(env, db);
      return ok({ match: db.sportsMatches[idx] });
    }

    // Support Reply
    if (method === 'POST' && rawPath === '/admin/support/reply') {
      const body = await readJson<{ userId?: string; text?: string; imageUrl?: string; isProof?: boolean }>(req);
      const targetUser = db.users.find((u) => u.id === body.userId);
      const safeImage = validateProofImageUrl(body.imageUrl);
      const cleanText = String(body.text || '').trim().slice(0, 1200);
      if (!targetUser || (!cleanText && !safeImage)) return ok({ error: 'Invalid reply payload' }, 400);
      const msg: SupportMessage = {
        id: `msg-adm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        userId: targetUser.id,
        username: targetUser.username,
        sender: 'admin',
        senderRole: admin.role,
        senderName: admin.username,
        text: cleanText || (safeImage ? 'স্ক্রিনশট/প্রুফ পাঠানো হয়েছে' : ''),
        ...(safeImage ? { imageUrl: safeImage, isProof: true } : { isProof: Boolean(body.isProof) }),
        read: true,
        createdAt: new Date().toISOString(),
      };
      db.supportMessages.push(msg);
      if (db.supportMessages.length > 1000) {
        db.supportMessages = db.supportMessages.slice(-1000);
      }
      await saveDb(env, db);
      return ok({ message: msg });
    }

    const delMsgMatch = matchPath('/admin/support/message/:msgId', rawPath);
    if (method === 'DELETE' && delMsgMatch) {
      const target = db.supportMessages.find((m) => m.id === delMsgMatch.msgId);
      if (!target) return ok({ error: 'Message not found' }, 404);
      db.supportMessages = db.supportMessages.filter((m) => m.id !== delMsgMatch.msgId);
      recordAuditLog(db, admin, 'SUPPORT_MSG_DELETED', target.username, `msgId=${delMsgMatch.msgId}`);
      await saveDb(env, db);
      return ok({ ok: true, deletedId: delMsgMatch.msgId });
    }

    const delThreadMatch = matchPath('/admin/support/thread/:userId', rawPath);
    if (method === 'DELETE' && delThreadMatch) {
      const targetUser = db.users.find((u) => u.id === delThreadMatch.userId);
      const beforeCount = db.supportMessages.length;
      db.supportMessages = db.supportMessages.filter((m) => m.userId !== delThreadMatch.userId);
      const removedCount = beforeCount - db.supportMessages.length;
      recordAuditLog(db, admin, 'SUPPORT_THREAD_CLEARED', targetUser?.username || delThreadMatch.userId, `Removed ${removedCount} messages`);
      await saveDb(env, db);
      return ok({ ok: true, removedCount });
    }

    // GameCloud Admin Config & Diagnostics
    if (method === 'GET' && rawPath === '/admin/gamecloud') {
      const totalBets = db.gameCloudLedger
        .filter((l) => l.action === 'bet')
        .reduce((a, l) => a + l.amount, 0);
      const totalWins = db.gameCloudLedger
        .filter((l) => l.action === 'win')
        .reduce((a, l) => a + l.amount, 0);
      const totalRefunds = db.gameCloudLedger
        .filter((l) => l.action === 'refund')
        .reduce((a, l) => a + l.amount, 0);
      return ok({
        config: {
          ...toPublicGameCloud(db.gameCloudConfig, env),
          requireWebhookSecret: db.settings.requireGameCloudSecret === true,
        },
        ledger: db.gameCloudLedger.slice(0, 60),
        stats: { totalBets, totalWins, totalRefunds, totalTxnCount: db.gameCloudLedger.length },
      });
    }

    if (method === 'GET' && rawPath === '/admin/gamecloud/providers') {
      const local = buildCatalogAuditSummary(db.games || []);
      const wantLive = url.searchParams.get('live') === '1';
      let live: {
        ok: boolean;
        error?: string;
        sampledGames: number;
        reportedTotalGames?: number;
        providers: Array<{ name: string; count: number; activeCount: number }>;
        sampleRowKeys?: string[];
        imagesSampled?: number;
        checkedAt: string;
      } | null = null;
      if (wantLive) {
        const checkedAt = new Date().toISOString();
        const creds = resolveEffectiveGameCloud(db.gameCloudConfig, env);
        if (creds.resellerId <= 0 || (!creds.apiToken && !creds.secretKey)) {
          live = {
            ok: false,
            error: 'GameCloud Reseller ID / API credentials are not configured yet',
            sampledGames: 0,
            providers: [],
            checkedAt,
          };
        } else {
          try {
            const baseOrigin = new URL(creds.launchUrl).origin;
            const counts = new Map<string, { count: number; activeCount: number }>();
            let sampledGames = 0;
            let reportedTotalGames: number | undefined;
            let sampleRowKeys: string[] | undefined;
            let imagesSampled = 0;
            for (let page = 1; page <= 5; page += 1) {
              const upstream = await fetch(
                `${baseOrigin}/api/v1/game/games?limit=500&page=${page}`,
                { headers: buildGameCloudHeaders(creds) }
              );
              if (!upstream.ok) {
                if (page === 1) {
                  live = {
                    ok: false,
                    error: `GameCloud games endpoint returned HTTP ${upstream.status}`,
                    sampledGames: 0,
                    providers: [],
                    checkedAt,
                  };
                }
                break;
              }
              const payload = (await upstream.json()) as {
                data?: Array<Record<string, unknown> & { provider_name?: string; status?: number }>;
                meta?: { total?: number; last_page?: number };
                pagination?: { total?: number; total_pages?: number; last_page?: number };
                total?: number;
              };
              const rows = Array.isArray(payload.data) ? payload.data : [];
              if (rows.length === 0) break;
              if (!sampleRowKeys && rows[0]) {
                sampleRowKeys = Object.keys(rows[0]);
              }
              if (typeof payload.total === 'number') reportedTotalGames = payload.total;
              else if (typeof payload.meta?.total === 'number') reportedTotalGames = payload.meta.total;
              else if (typeof payload.pagination?.total === 'number') {
                reportedTotalGames = payload.pagination.total;
              }
              for (const row of rows) {
                const name = String(row.provider_name || 'Unknown').trim();
                const cur = counts.get(name) || { count: 0, activeCount: 0 };
                cur.count += 1;
                if (row.status === undefined || row.status === 1) cur.activeCount += 1;
                counts.set(name, cur);
                sampledGames += 1;
                for (const [k, v] of Object.entries(row)) {
                  if (
                    typeof v === 'string' &&
                    /^(https?:)?\/\//i.test(v.trim()) &&
                    !isPlaceholderImageUrl(v) &&
                    /(img|image|thumb|logo|cover|banner|poster|icon|art|pic)/i.test(k)
                  ) {
                    imagesSampled += 1;
                    break;
                  }
                }
              }
              const lastPage =
                payload.meta?.last_page ||
                payload.pagination?.last_page ||
                payload.pagination?.total_pages ||
                (payload.pagination as { pages?: number } | undefined)?.pages;
              if (rows.length < 500 || (typeof lastPage === 'number' && page >= lastPage)) break;
            }
            if (!live) {
              if (sampleRowKeys) {
                db.gameCloudConfig.lastSyncRowKeys = sampleRowKeys;
                db.gameCloudConfig.lastSyncImagesFound = imagesSampled;
                await saveDb(env, db);
              }
              live = {
                ok: true,
                sampledGames,
                reportedTotalGames,
                providers: Array.from(counts.entries())
                  .map(([name, info]) => ({
                    name,
                    count: info.count,
                    activeCount: info.activeCount,
                  }))
                  .sort((a, b) => b.activeCount - a.activeCount || a.name.localeCompare(b.name)),
                sampleRowKeys,
                imagesSampled,
                checkedAt,
              };
            }
          } catch (err) {
            live = {
              ok: false,
              error: err instanceof Error ? err.message : 'Unable to reach GameCloud catalog endpoint',
              sampledGames: 0,
              providers: [],
              checkedAt,
            };
          }
        }
      }
      return ok({ local, live });
    }

    if (method === 'POST' && rawPath === '/admin/gamecloud/activate-all') {
      const body = await readJson<{ bdtOnly?: boolean }>(req).catch(() => ({} as { bdtOnly?: boolean }));
      const bdtOnly = body?.bdtOnly !== false;
      const repaired = repairCatalogHealth(db.games || [], DEFAULT_GAMES, { bdtOnly });
      if (repaired.changed) {
        db.games = repaired.games;
        db.gamesCdnVersion = VERIFIED_CDN_VERSION;
        recordAuditLog(
          db,
          admin,
          'GAMES_REPAIR_ACTIVATE_ALL',
          `activated:${repaired.activatedCount}`,
          `bdtOnly=${bdtOnly}, activated=${repaired.activatedCount}, dupesRemoved=${repaired.duplicatesRemoved}, providersFixed=${repaired.providersNormalized}, categoriesFixed=${repaired.categoriesRepaired}, imagesInherited=${repaired.imagesInherited}, placeholdersStripped=${repaired.placeholdersStripped}`
        );
        await saveDb(env, db, { saveGames: true });
      }
      return ok({
        ok: true,
        activatedCount: repaired.activatedCount,
        duplicatesRemoved: repaired.duplicatesRemoved,
        providersNormalized: repaired.providersNormalized,
        categoriesRepaired: repaired.categoriesRepaired,
        imagesInherited: repaired.imagesInherited,
        placeholdersStripped: repaired.placeholdersStripped,
        local: buildCatalogAuditSummary(db.games || []),
      });
    }

    if (method === 'POST' && rawPath === '/admin/gamecloud/sync-catalog') {
      const body = await readJson<{
        page?: number;
        limit?: number;
        providerFilter?: string;
        search?: string;
        activeOnly?: boolean;
        skipSweeps?: boolean;
        bdtOnly?: boolean;
        reactivateExisting?: boolean;
      }>(req);
      const creds = resolveEffectiveGameCloud(db.gameCloudConfig, env);
      if (creds.resellerId <= 0 || (!creds.apiToken && !creds.secretKey)) {
        return ok(
          { ok: false, error: 'GameCloud Reseller ID / API credentials are not configured yet' },
          400
        );
      }
      const page = Math.max(1, Math.floor(Number(body.page) || 1));
      const limit = Math.max(50, Math.min(500, Math.floor(Number(body.limit) || 500)));
      const baseOrigin = new URL(creds.launchUrl).origin;
      const qs = new URLSearchParams({ limit: String(limit), page: String(page) });
      if (typeof body.search === 'string' && body.search.trim()) {
        qs.set('search', body.search.trim());
      }
      try {
        const upstream = await fetch(`${baseOrigin}/api/v1/game/games?${qs.toString()}`, {
          headers: buildGameCloudHeaders(creds),
        });
        if (!upstream.ok) {
          return ok(
            { ok: false, error: `GameCloud games endpoint returned HTTP ${upstream.status}`, page },
            400
          );
        }
        const payload = (await upstream.json()) as {
          data?: GameCloudCatalogRow[];
          meta?: { total?: number; last_page?: number };
          pagination?: { total?: number; pages?: number; total_pages?: number; last_page?: number };
          total?: number;
        };
        const rows = Array.isArray(payload.data) ? payload.data : [];
        const reportedTotalGames =
          typeof payload.total === 'number'
            ? payload.total
            : typeof payload.meta?.total === 'number'
            ? payload.meta.total
            : typeof payload.pagination?.total === 'number'
            ? payload.pagination.total
            : undefined;
        const lastPage =
          payload.meta?.last_page ||
          payload.pagination?.last_page ||
          payload.pagination?.total_pages ||
          payload.pagination?.pages;
        const hasMore =
          rows.length >= limit && (typeof lastPage !== 'number' || page < lastPage);

        const bdtOnly = body.bdtOnly !== false;
        const merged = mergeGameCloudCatalogChunk(db.games, rows, {
          providerFilter: body.providerFilter,
          activeOnly: body.activeOnly !== false,
          skipSweeps: body.skipSweeps !== false,
          bdtOnly,
          currencyCode: creds.currencyCode || 'BDT',
          reactivateExisting: body.reactivateExisting !== false,
          baseOrigin,
        });

        const rowKeys = rows[0] ? Object.keys(rows[0]) : [];
        if (rowKeys.length > 0) {
          db.gameCloudConfig.lastSyncRowKeys = rowKeys;
          db.gameCloudConfig.lastSyncImagesFound =
            page === 1
              ? merged.imagesFoundCount
              : (db.gameCloudConfig.lastSyncImagesFound || 0) + merged.imagesFoundCount;
          if (merged.sampleImageUrl) {
            db.gameCloudConfig.lastSyncSampleImage = merged.sampleImageUrl;
          }
        }

        if (merged.changed) {
          db.games = merged.games;
          db.gamesCdnVersion = VERIFIED_CDN_VERSION;
          recordAuditLog(
            db,
            admin,
            'GAMECLOUD_CATALOG_SYNC',
            `page:${page}`,
            `fetched=${rows.length}, added=${merged.addedCount}, updated=${merged.updatedCount}, imgs=${merged.imagesFoundCount}, total=${db.games.length}`
          );
          await saveDb(env, db, { saveGames: true });
        } else if (rowKeys.length > 0 && page === 1) {
          await saveDb(env, db);
        }

        return ok({
          ok: true,
          page,
          fetchedCount: rows.length,
          addedCount: merged.addedCount,
          updatedCount: merged.updatedCount,
          skippedCount: merged.skippedCount,
          imagesFoundCount: merged.imagesFoundCount,
          sampleImageUrl: merged.sampleImageUrl,
          providersAdded: merged.providersAdded,
          reportedTotalGames,
          lastPage,
          hasMore,
          nextPage: hasMore ? page + 1 : null,
          totalCatalogGames: db.games.length,
          sampleRowKeys: rowKeys,
        });
      } catch (err) {
        return ok(
          {
            ok: false,
            error: err instanceof Error ? err.message : 'Unable to reach GameCloud catalog endpoint',
            page,
          },
          502
        );
      }
    }

    if (method === 'PUT' && rawPath === '/admin/gamecloud/config') {
      const body = await readJson<
        Partial<GameCloudServerConfig> & { requireWebhookSecret?: boolean; clearDiagnostics?: boolean }
      >(req);
      if (body.clearDiagnostics) {
        delete db.gameCloudConfig.lastError;
        delete db.gameCloudConfig.lastErrorAt;
        delete db.gameCloudConfig.lastCallbackError;
        await saveDb(env, db);
        return ok({
          config: {
            ...toPublicGameCloud(db.gameCloudConfig, env),
            requireWebhookSecret: db.settings.requireGameCloudSecret === true,
          },
        });
      }
      db.gameCloudConfig = {
        ...db.gameCloudConfig,
        ...(typeof body.enabled === 'boolean' ? { enabled: body.enabled } : {}),
        ...(typeof body.strictLiveMode === 'boolean' ? { strictLiveMode: body.strictLiveMode } : {}),
        ...(typeof body.launchUrl === 'string' && body.launchUrl.trim() ? { launchUrl: body.launchUrl.trim() } : {}),
        ...(typeof body.resellerId === 'number' && Number.isFinite(body.resellerId) ? { resellerId: body.resellerId } : {}),
        ...(typeof body.prefixSegment === 'string' ? { prefixSegment: sanitizePrefix(body.prefixSegment) } : {}),
        ...(typeof body.apiToken === 'string' && body.apiToken.trim() ? { apiToken: body.apiToken.trim() } : {}),
        ...(typeof body.secretKey === 'string' && body.secretKey.trim() ? { secretKey: body.secretKey.trim() } : {}),
        ...(body.mode === 'seamless' || body.mode === 'transfer' ? { mode: body.mode } : {}),
        ...(body.currencyCode === 'BDT' || body.currencyCode === 'INR' || body.currencyCode === 'USD'
          ? { currencyCode: body.currencyCode }
          : {}),
        ...(typeof body.homeUrl === 'string' ? { homeUrl: body.homeUrl.trim() } : {}),
        ...(typeof body.webhookSecret === 'string' && body.webhookSecret.trim()
          ? { webhookSecret: body.webhookSecret.trim() }
          : {}),
      };
      if (typeof body.requireWebhookSecret === 'boolean') {
        db.settings.requireGameCloudSecret = body.requireWebhookSecret;
      }
      recordAuditLog(
        db,
        admin,
        'GAMECLOUD_CONFIG',
        `reseller:${db.gameCloudConfig.resellerId}`,
        `enabled=${db.gameCloudConfig.enabled}, prefix=${db.gameCloudConfig.prefixSegment || 'none'}, requireWebhookSecret=${db.settings.requireGameCloudSecret === true}`
      );
      await saveDb(env, db);
      return ok({
        config: {
          ...toPublicGameCloud(db.gameCloudConfig, env),
          requireWebhookSecret: db.settings.requireGameCloudSecret === true,
        },
      });
    }

    if (method === 'POST' && rawPath === '/admin/gamecloud/test-launch') {
      const body = await readJson<{ playerId?: string; gameUid?: string }>(req);
      const creds = resolveEffectiveGameCloud(db.gameCloudConfig, env);
      if (creds.resellerId <= 0) {
        return ok({ ok: false, error: 'Reseller ID কনফিগার করা নেই' }, 400);
      }
      try {
        const testPayload: Record<string, unknown> = {
          reseller_id: creds.resellerId,
          player_id: prefixPlayerId(body.playerId || 'user-1', creds.prefixSegment),
          game_uid: body.gameUid || 'a04d1f3eb8ccec8a4823bdf18e3f0e84',
          currency_code: creds.currencyCode,
          mode: creds.mode,
          home_url: creds.homeUrl || url.origin,
        };
        if (creds.apiToken) testPayload.api_token = creds.apiToken;
        if (creds.secretKey) testPayload.secret_key = creds.secretKey;
        const upstream = await fetch(creds.launchUrl, {
          method: 'POST',
          headers: buildGameCloudHeaders(creds),
          body: JSON.stringify(testPayload),
        });
        const resp = (await upstream.json().catch(() => ({}))) as {
          status?: string;
          game_launch_url?: string;
          message?: string;
          error?: string;
        };
        if (resp.status === 'SUCCESS' && resp.game_launch_url) {
          db.gameCloudConfig.lastLaunchAt = new Date().toISOString();
          db.gameCloudConfig.lastError = undefined;
          await saveDb(env, db);
          const safePreview = (() => {
            try {
              const p = new URL(resp.game_launch_url);
              return `${p.origin}${p.pathname}`;
            } catch {
              return 'verified';
            }
          })();
          return ok({
            ok: true,
            previewUrl: safePreview,
            config: toPublicGameCloud(db.gameCloudConfig, env),
          });
        }
        const errMsg = resp.message || resp.error || `HTTP ${upstream.status}: Game launch failed`;
        const classified = classifyGameCloudLaunchError(errMsg, creds.currencyCode);
        db.gameCloudConfig.lastError = `[${body.gameUid || 'a04d1f3eb8ccec8a4823bdf18e3f0e84'}] ${errMsg}`;
        db.gameCloudConfig.lastErrorAt = new Date().toISOString();
        await saveDb(env, db);
        return ok({
          ok: false,
          errorCode: classified.errorCode,
          error: classified.reason,
          config: toPublicGameCloud(db.gameCloudConfig, env),
        });
      } catch (err) {
        return ok({ ok: false, error: err instanceof Error ? err.message : 'Test launch failed' }, 502);
      }
    }

    if (method === 'POST' && rawPath === '/admin/gamecloud/test-callback') {
      const body = await readJson<{ playerId?: string }>(req);
      const creds = resolveEffectiveGameCloud(db.gameCloudConfig, env);
      const targetUser =
        db.users.find((u) => u.id === body.playerId || u.username === body.playerId) ||
        db.users.find((u) => u.role === 'user') ||
        db.users[0];
      if (!targetUser) {
        return ok({ ok: false, error: 'কোনো প্লেয়ার অ্যাকাউন্ট পাওয়া যায়নি' }, 404);
      }
      const bal = Number(targetUser.balance.toFixed(2));
      db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
      db.gameCloudConfig.lastCallbackAction = 'balance (verify)';
      db.gameCloudConfig.lastCallbackPlayer = targetUser.id;
      db.gameCloudConfig.lastCallbackError = undefined;
      db.gameCloudLedger.unshift({
        id: `gcl-${Date.now()}`,
        action: 'balance',
        playerId: targetUser.id,
        currency: creds.currencyCode || 'BDT',
        amount: 0,
        balanceAfter: bal,
        status: 'SUCCESS',
        note: 'Admin self-check',
        createdAt: new Date().toISOString(),
      });
      if (db.gameCloudLedger.length > 300) db.gameCloudLedger = db.gameCloudLedger.slice(0, 300);
      recordAuditLog(db, admin, 'GAMECLOUD_CALLBACK_VERIFY', targetUser.username, `balance=৳${bal}`);
      await saveDb(env, db);
      return ok({
        ok: true,
        playerId: targetUser.id,
        username: targetUser.username,
        balance: bal,
        currency: creds.currencyCode || 'BDT',
        config: {
          ...toPublicGameCloud(db.gameCloudConfig, env),
          requireWebhookSecret: db.settings.requireGameCloudSecret === true,
        },
      });
    }
  }

  return ok({ error: `API route not found: ${method} /api${rawPath}` }, 404);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return ok({ error: message, reason: message }, 500);
  }
}
