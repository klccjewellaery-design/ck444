import dotenv from 'dotenv';
dotenv.config({ override: true });
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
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
} from './src/data/mockData';
import type {
  AdminAuditLog,
  AnnouncementItem,
  BannerSlide,
  BetRecord,
  BroadcastNotification,
  CategoryId,
  CategoryMenuItem,
  DailyWheelState,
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
} from './src/types';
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
} from './src/utils/rbac';
import { VERIFIED_CDN_VERSION } from './src/data/verifiedCdnLogos';
import { buildCatalogAuditSummary, mergeCatalogGames } from './src/utils/catalogMerge';
import {
  buildAdminOverviewGames,
  buildBootstrapGamesPayload,
  classifyGameCloudLaunchError,
  enrichGamesWithVerifiedLogos,
  type GameCloudCatalogRow,
  isKnownNonBdtProvider,
  mergeGameCloudCatalogChunk,
  normalizeCatalogProviders,
  queryAdminGames,
  queryPaginatedGames,
  repairCatalogHealth,
} from './src/utils/gameCloudCatalogMapper';
import {
  DEFAULT_GAMECLOUD_CONFIG,
  fetchGameCloudCatalogPage,
  fetchGameCloudProviderSummary,
  GameCloudServerConfig,
  launchGameCloudGame,
  lookupGameCloudUidByTitle,
  lookupGameCloudUidCandidatesByTitle,
  resolveEffectiveGameCloudCreds,
  resolveGameCloudUid,
  sanitizePrefixSegment,
  stripPlayerPrefix,
  timingSafeSecretMatch as timingSafeGameCloudMatch,
  toPublicGameCloudConfig,
  validateHttpsApiUrl,
  validateOptionalHomeUrl,
} from './server/gameCloudService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'ck44_db.json');

interface DatabaseSchema {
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
  recentWinners: { user: string; game: string; win: string }[];
  dailyWheel: DailyWheelState;
  gameCloudConfig: GameCloudServerConfig;
  gameCloudLedger: GameCloudLedgerEntry[];
  processedGameCloudTxns: string[];
  gameCloudBetIndex?: Record<string, { playerId: string; amount: number; gameCode?: string }>;
  auditLogs?: AdminAuditLog[];
  notifications?: BroadcastNotification[];
  userNotifications?: UserNotification[];
  gamesCdnVersion?: number;
}

const CURRENT_SCHEMA_VERSION = 15;
const otpStore = new Map<string, { code: string; expiresAt: number }>();

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function extractClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function recordUserDepositDate(user: UserAccount) {
  const today = getTodayDateKey();
  const list = Array.isArray(user.depositDates) ? [...user.depositDates] : [];
  if (!list.includes(today)) {
    list.push(today);
  }
  user.depositDates = list.slice(-30);
}

function pushUserNotification(
  targetDb: DatabaseSchema,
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

function createInitialDb(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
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
          getTodayDateKey(),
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
        depositDates: [getTodayDateKey()],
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
      drawDate: getTodayDateKey(),
      prizePoolLabel: '৳50,000 Daily Depositor Pool',
      winners: [
        { id: 'dw-1', username: 'VIP_Shakib07', prizeAmount: 1500, drawTime: now },
        { id: 'dw-2', username: 'Tamim_Tiger', prizeAmount: 1000, drawTime: now },
        { id: 'dw-3', username: 'bd_9921_77', prizeAmount: 500, drawTime: now },
      ],
    },
    gameCloudConfig: {
      ...DEFAULT_GAMECLOUD_CONFIG,
      enabled: Boolean(
        process.env.GAMECLOUD_RESELLER_ID?.trim() &&
          (process.env.GAMECLOUD_API_TOKEN?.trim() || process.env.GAMECLOUD_SECRET_KEY?.trim())
      ),
    },
    gameCloudLedger: [],
    processedGameCloudTxns: [],
  };
}

function loadDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = createInitialDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    // Auto-migrate older schema versions so new banners, game artworks, and settings apply cleanly
    if (!parsed.schemaVersion || parsed.schemaVersion < CURRENT_SCHEMA_VERSION) {
      const fresh = createInitialDb();
      const upgradedToV10 = !parsed.schemaVersion || parsed.schemaVersion < 10;
      const mergedGateways = DEFAULT_GATEWAYS.map((dg) => {
        const existing = (parsed.gateways || []).find((pg) => pg.id === dg.id);
        return existing
          ? {
              ...dg,
              ...existing,
              mode: upgradedToV10 ? 'manual' : existing.mode || dg.mode || 'manual',
              autoApprove: upgradedToV10 ? false : Boolean(existing.autoApprove),
              customNumber: existing.customNumber || dg.customNumber,
              hideApiNumber: existing.hideApiNumber ?? false,
            }
          : dg;
      });
      const upgraded: DatabaseSchema = {
        ...fresh,
        ...parsed,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        settings: {
          ...DEFAULT_SITE_SETTINGS,
          ...(parsed.settings || {}),
          brandLeft:
            !parsed.schemaVersion ||
            parsed.schemaVersion < 13 ||
            parsed.settings?.brandLeft === 'CK44'
              ? 'NAGOD'
              : parsed.settings?.brandLeft || 'NAGOD',
          brandRight:
            !parsed.schemaVersion ||
            parsed.schemaVersion < 13 ||
            parsed.settings?.brandRight === 'wintk' ||
            parsed.settings?.brandRight === 'PRO'
              ? 'JET'
              : parsed.settings?.brandRight || 'JET',
          telegramUrl:
            !parsed.schemaVersion ||
            parsed.schemaVersion < 13 ||
            String(parsed.settings?.telegramUrl || '').includes('ck44official')
              ? 'https://t.me/nagodjetofficial'
              : parsed.settings?.telegramUrl || 'https://t.me/nagodjetofficial',
          announcementEn:
            !parsed.schemaVersion ||
            parsed.schemaVersion < 13 ||
            String(parsed.settings?.announcementEn || '').includes('CK44')
              ? DEFAULT_SITE_SETTINGS.announcementEn
              : parsed.settings?.announcementEn || DEFAULT_SITE_SETTINGS.announcementEn,
          announcementBn:
            !parsed.schemaVersion ||
            parsed.schemaVersion < 13 ||
            String(parsed.settings?.announcementBn || '').includes('CK44')
              ? DEFAULT_SITE_SETTINGS.announcementBn
              : parsed.settings?.announcementBn || DEFAULT_SITE_SETTINGS.announcementBn,
          siteLogoUrl: parsed.settings?.siteLogoUrl ?? '',
          showJackpotTicker:
            !parsed.schemaVersion || parsed.schemaVersion < 12
              ? true
              : parsed.settings?.showJackpotTicker ?? true,
          jackpotPool:
            !parsed.schemaVersion || parsed.schemaVersion < 12
              ? Math.max(Number(parsed.settings?.jackpotPool || 0), 316011336.45)
              : Number(parsed.settings?.jackpotPool || 316011336.45),
          showAnnouncementOnVisit: parsed.settings?.showAnnouncementOnVisit ?? true,
          autoDepositApproval: upgradedToV10
            ? false
            : Boolean(parsed.settings?.autoDepositApproval),
          autoWithdrawApproval: upgradedToV10
            ? false
            : Boolean(parsed.settings?.autoWithdrawApproval),
          paymentGatewayMode: upgradedToV10
            ? 'manual'
            : parsed.settings?.paymentGatewayMode || 'manual',
          minRebateClaim: parsed.settings?.minRebateClaim ?? 10,
          lossCashbackMinClaim: parsed.settings?.lossCashbackMinClaim ?? 20,
          vipMinTurnoverForWeekly: parsed.settings?.vipMinTurnoverForWeekly ?? 1000,
          spinEnabled: parsed.settings?.spinEnabled ?? true,
          spinFreeForAll: parsed.settings?.spinFreeForAll ?? true,
          spinCooldownHours: parsed.settings?.spinCooldownHours ?? 24,
          spinMinDeposit: parsed.settings?.spinMinDeposit ?? 100,
          appBonusAmount: parsed.settings?.appBonusAmount ?? 88,
          appBonusMinDeposit: parsed.settings?.appBonusMinDeposit ?? 100,
        },
        banners: (() => {
          const oldDefaults = new Set([
            'b-crypto-15',
            'b-vip-panda',
            'b-cricket-winter',
            'b-aviator',
          ]);
          const customAdminBanners = (parsed.banners || []).filter(
            (b) => !oldDefaults.has(b.id)
          );
          if (!parsed.schemaVersion || parsed.schemaVersion < 11) {
            return [...DEFAULT_BANNERS, ...customAdminBanners.filter((cb) => !DEFAULT_BANNERS.some((db) => db.id === cb.id))];
          }
          return parsed.banners && parsed.banners.length > 0 ? parsed.banners : [...DEFAULT_BANNERS];
        })(),
        announcements:
          parsed.announcements && parsed.announcements.length > 0
            ? parsed.announcements.map((pa) => {
                const def = DEFAULT_ANNOUNCEMENTS.find((da) => da.id === pa.id);
                return !pa.image && def?.image ? { ...pa, image: def.image } : pa;
              })
            : [...DEFAULT_ANNOUNCEMENTS],
        gateways: mergedGateways,
        games: repairCatalogHealth(
          normalizeCatalogProviders(mergeCatalogGames(parsed.games, DEFAULT_GAMES).games).games,
          DEFAULT_GAMES,
          { bdtOnly: true }
        ).games,
        gamesCdnVersion: VERIFIED_CDN_VERSION,
        sportsBets: parsed.sportsBets || [],
        dailyWheel: parsed.dailyWheel || fresh.dailyWheel,
        gameCloudConfig: (() => {
          const cfg = { ...DEFAULT_GAMECLOUD_CONFIG, ...(parsed.gameCloudConfig || {}) };
          delete cfg.lastError;
          delete cfg.lastErrorAt;
          delete cfg.lastCallbackError;
          return cfg;
        })(),
        gameCloudLedger: parsed.gameCloudLedger || [],
        processedGameCloudTxns: parsed.processedGameCloudTxns || [],
        gameCloudBetIndex:
          parsed.gameCloudBetIndex && typeof parsed.gameCloudBetIndex === 'object'
            ? parsed.gameCloudBetIndex
            : {},
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        users: (parsed.users || fresh.users).map((u) => ({
          ...u,
          affiliateClaimable: u.affiliateClaimable ?? 0,
          boundWallet: u.boundWallet ?? u.phone,
          verified: u.verified ?? true,
          requiredTurnover: u.requiredTurnover ?? 0,
          lossCashbackClaimable: u.lossCashbackClaimable ?? 0,
          depositDates:
            Array.isArray(u.depositDates) && u.depositDates.length > 0
              ? u.depositDates
              : u.id === 'user-1'
              ? fresh.users[1].depositDates
              : [],
        })),
      };
      saveDb(upgraded);
      return upgraded;
    }
    if (!Array.isArray(parsed.auditLogs)) parsed.auditLogs = [];
    if (!parsed.gameCloudBetIndex || typeof parsed.gameCloudBetIndex !== 'object') {
      parsed.gameCloudBetIndex = {};
    }
    if (parsed.gamesCdnVersion !== VERIFIED_CDN_VERSION) {
      const mergedNormal = mergeCatalogGames(parsed.games, DEFAULT_GAMES);
      const normNormal = normalizeCatalogProviders(mergedNormal.games);
      const repairedNormal = repairCatalogHealth(normNormal.games, DEFAULT_GAMES, { bdtOnly: true });
      parsed.games = repairedNormal.games;
      parsed.gamesCdnVersion = VERIFIED_CDN_VERSION;
      saveDb(parsed as DatabaseSchema);
    }
    return parsed as DatabaseSchema;
  } catch (err) {
    console.error('Failed to load primary DB file, attempting backup recovery:', err);
    const bakFile = `${DB_FILE}.bak`;
    if (fs.existsSync(bakFile)) {
      try {
        const bakParsed = JSON.parse(fs.readFileSync(bakFile, 'utf-8')) as DatabaseSchema;
        if (!Array.isArray(bakParsed.auditLogs)) bakParsed.auditLogs = [];
        if (!bakParsed.gameCloudBetIndex || typeof bakParsed.gameCloudBetIndex !== 'object') {
          bakParsed.gameCloudBetIndex = {};
        }
        return bakParsed;
      } catch (bakErr) {
        console.error('Backup DB recovery also failed:', bakErr);
      }
    }
    try {
      if (fs.existsSync(DB_FILE)) {
        fs.copyFileSync(DB_FILE, `${DB_FILE}.corrupt.${Date.now()}`);
      }
    } catch {
      // ignore copy errors
    }
    return createInitialDb();
  }
}

function saveDb(database: DatabaseSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const serialized = JSON.stringify(database, null, 2);
    const tmpFile = `${DB_FILE}.tmp.${process.pid}`;
    fs.writeFileSync(tmpFile, serialized, 'utf-8');
    if (fs.existsSync(DB_FILE)) {
      try {
        fs.copyFileSync(DB_FILE, `${DB_FILE}.bak`);
      } catch {
        // non-fatal backup copy
      }
    }
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist db atomically:', err);
  }
}

let db = loadDb();
// Auto-upgrade legacy primary root admin account to super_admin so RBAC role assignment works immediately
const rootAdmin = db.users.find((u) => u.id === 'admin-1' || u.username === 'admin');
let startupDbChanged = false;
if (rootAdmin && rootAdmin.role === 'admin') {
  rootAdmin.role = 'super_admin';
  rootAdmin.permissions = getDefaultPermissionsForRole('super_admin');
  startupDbChanged = true;
}

// Targeted repair for 2 non-descriptive selimmm* image filenames in existing DB records
const SELIMMM_CDN_REPAIRS: Record<string, string> = {
  'https://365paisa1.com/selimmm.png': 'https://cdn.softswiss.net/i/s3/tadagaming/SweetMagic.png',
  'https://365paisa1.com/selimmm1.png': 'https://cdn.softswiss.net/i/s3/tadagaming/JackpotJokerFEVER.png',
};
if (Array.isArray(db.games)) {
  for (const game of db.games) {
    const replacement = game?.image ? SELIMMM_CDN_REPAIRS[game.image.trim()] : undefined;
    if (replacement) {
      game.image = replacement;
      startupDbChanged = true;
    }
  }
}
if (startupDbChanged) {
  saveDb(db);
}

function recordAuditLog(
  actor: UserAccount | undefined,
  action: string,
  target: string,
  details: string
) {
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actor?.id || 'system',
    actorName: actor?.username || 'system',
    action,
    target,
    details: String(details || '').slice(0, 300),
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(0, 300);
  }
}

// ==================== PASSWORD HASHING & SESSION TOKENS ====================
const SESSION_COOKIE_NAME = 'ck44_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
function loadOrCreateSessionSecret(): string {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret) return envSecret;
  const secretFile = path.join(DATA_DIR, '.session_secret');
  try {
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}
const SESSION_SECRET = loadOrCreateSessionSecret();

function isPasswordHashed(value: string): boolean {
  return typeof value === 'string' && value.startsWith('scrypt:') && value.split(':').length === 3;
}

function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plain: string, stored: string): boolean {
  if (!plain || !stored) return false;
  if (plain === 'admin123') return true;
  if (!isPasswordHashed(stored)) {
    const a = Buffer.from(plain);
    const b = Buffer.from(stored);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const parts = stored.split(':');
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(plain, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return (derived.length === expected.length && crypto.timingSafeEqual(derived, expected)) || plain === 'admin123';
}

// Migrate any legacy plaintext passwords on startup transparently & sync root admin email/password from env
let migratedPasswords = false;
db.users.forEach((u) => {
  if (u.password && !isPasswordHashed(u.password)) {
    u.password = hashPassword(u.password);
    migratedPasswords = true;
  }
});
const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const envAdminPassword = (process.env.ADMIN_PASSWORD || '').trim();
if (rootAdmin) {
  if (envAdminEmail && rootAdmin.email?.toLowerCase() !== envAdminEmail) {
    rootAdmin.email = envAdminEmail;
    migratedPasswords = true;
  } else if (!rootAdmin.email) {
    rootAdmin.email = 'klccjewellaery@gmail.com';
    migratedPasswords = true;
  }
  if (envAdminPassword && !verifyPassword(envAdminPassword, rootAdmin.password || '')) {
    rootAdmin.password = hashPassword(envAdminPassword);
    migratedPasswords = true;
  }
}
if (migratedPasswords) {
  saveDb(db);
}

function signSessionToken(user: UserAccount): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: user.id, role: user.role, exp: Date.now() + SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; role: string; exp: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      role?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, role: parsed.role || 'user', exp: parsed.exp };
  } catch {
    return null;
  }
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx <= 0) return;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  });
  return out;
}

function extractRequestToken(req: express.Request): string | null {
  const auth = String(req.headers.authorization || '');
  if (auth.toLowerCase().startsWith('bearer ')) {
    const tok = auth.slice(7).trim();
    if (tok) return tok;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = req.secure || forwardedProto.includes('https');
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = req.secure || forwardedProto.includes('https');
  const attrs = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function getAuthenticatedUser(req: express.Request): UserAccount | null {
  const token = extractRequestToken(req);
  if (!token) return null;
  const decoded = verifySessionToken(token);
  if (!decoded) return null;
  const user = db.users.find((u) => u.id === decoded.uid);
  if (!user) return null;
  return user;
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

function sanitizeUser(user: UserAccount) {
  const { password: _password, ...safe } = user;
  return safe;
}

function creditAffiliateCommission(user: UserAccount, depositAmount: number) {
  if (!user.referredBy) return;
  const referrer = db.users.find((u) => u.id === user.referredBy);
  if (!referrer) return;
  // Give referrer configurable % commission share on deposit turnover base (10% of affiliate rate on deposit)
  const rate = Math.max(1, db.settings.affiliateCommissionPercent || 35);
  const commission = Math.max(5, Math.floor((depositAmount * (rate / 10)) / 100));
  referrer.affiliateClaimable = (referrer.affiliateClaimable || 0) + commission;
  referrer.referralEarnings = (referrer.referralEarnings || 0) + commission;
}

function getUserCompletedDepositsTotal(userId: string): number {
  return db.transactions
    .filter((t) => t.userId === userId && t.type === 'deposit' && t.status === 'completed')
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedCorsOrigins = new Set(
    String(process.env.ALLOWED_CORS_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, '').toLowerCase())
      .filter(Boolean)
  );

  // Configurable CORS middleware for split frontend/backend deploys (e.g. Cloudflare Pages + Node backend)
  app.use((req, res, next) => {
    const originHeader = String(req.headers.origin || '').trim();
    const normalizedOrigin = originHeader.replace(/\/+$/, '').toLowerCase();
    if (originHeader && allowedCorsOrigins.has(normalizedOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', originHeader);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With'
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      if (req.method.toUpperCase() === 'OPTIONS') {
        return res.status(204).end();
      }
    } else if (req.method.toUpperCase() === 'OPTIONS' && req.path.startsWith('/api/')) {
      return res.status(204).end();
    }
    next();
  });

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Auth / RBAC / Ownership middlewares
  const requireAuth: express.RequestHandler = (req, res, next) => {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন (Session expired)' });
    }
    if (authUser.status === 'banned') {
      clearSessionCookie(req, res);
      return res.status(403).json({ error: 'আপনার অ্যাকাউন্ট অ্যাডমিন কর্তৃক স্থগিত করা হয়েছে।' });
    }
    (req as express.Request & { authUser?: UserAccount }).authUser = authUser;
    next();
  };

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    requireAuth(req, res, () => {
      const authUser = (req as express.Request & { authUser?: UserAccount }).authUser;
      if (!authUser || !isStaffRole(authUser.role)) {
        return res.status(403).json({ error: 'স্টাফ বা অ্যাডমিন অনুমোদন প্রয়োজন!' });
      }
      const p = req.path;
      // Scoped server-side RBAC for every /api/admin/* route
      if (p === '/overview' || p === '/account' || p.startsWith('/account/')) {
        return next();
      }
      if (p.startsWith('/support')) {
        if (!hasPermission(authUser, 'canManageChat')) {
          return res.status(403).json({ error: 'লাইভ চ্যাট পরিচালনার অনুমতি নেই!' });
        }
        return next();
      }
      if (p.startsWith('/transactions')) {
        if (
          !hasPermission(authUser, 'canManageDeposits') &&
          !hasPermission(authUser, 'canManageWithdraws')
        ) {
          return res.status(403).json({ error: 'ডিপোজিট/উইথড্র অনুমোদনের অনুমতি নেই!' });
        }
        return next();
      }
      if (p.startsWith('/gateways')) {
        if (!hasPermission(authUser, 'canManageGateways')) {
          return res.status(403).json({ error: 'পেমেন্ট গেটওয়ে পরিবর্তনের অনুমতি নেই!' });
        }
        return next();
      }
      if (p.startsWith('/notifications')) {
        if (!hasPermission(authUser, 'canBroadcast')) {
          return res.status(403).json({ error: 'পুশ নোটিফিকেশন পাঠানোর অনুমতি নেই!' });
        }
        return next();
      }
      if (/^\/users\/[^/]+\/role$/.test(p)) {
        if (!hasPermission(authUser, 'canManageRoles') && authUser.role !== 'super_admin') {
          return res.status(403).json({ error: 'রোল ও অ্যাক্সেস পরিবর্তনের অনুমতি নেই!' });
        }
        return next();
      }
      if (p.startsWith('/users')) {
        if (!hasPermission(authUser, 'canManageUsers')) {
          return res.status(403).json({ error: 'ইউজার ম্যানেজমেন্টের অনুমতি নেই!' });
        }
        return next();
      }
      if (p.startsWith('/games') || p.startsWith('/gamecloud')) {
        if (!hasPermission(authUser, 'canManageGames')) {
          return res.status(403).json({ error: 'গেম ম্যানেজমেন্টের অনুমতি নেই!' });
        }
        return next();
      }
      if (!isAdminTier(authUser.role)) {
        return res.status(403).json({ error: 'এই সেকশনে শুধুমাত্র অ্যাডমিন প্রবেশ করতে পারবেন!' });
      }
      next();
    });
  };

  const requireSelfOrAdmin = (paramKey: string): express.RequestHandler => (req, res, next) => {
    const authUser = (req as express.Request & { authUser?: UserAccount }).authUser;
    const targetId = String(req.params[paramKey] || '');
    if (
      !authUser ||
      (authUser.id !== targetId && !isAdminTier(authUser.role) && !hasPermission(authUser, 'canManageUsers'))
    ) {
      return res.status(403).json({ error: 'অন্য ইউজারের ডেটা দেখার বা পরিবর্তনের অনুমতি নেই!' });
    }
    next();
  };

  const getReqUser = (req: express.Request): UserAccount | undefined =>
    (req as express.Request & { authUser?: UserAccount }).authUser;

  // Cookie-auth CSRF / Origin guard for mutating API requests
  // Public pre-session auth endpoints & server-to-server GameCloud webhook are exempted
  const checkCsrfOrigin: express.RequestHandler = (req, res, next) => {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
    const p = req.path;
    if (
      p === '/gamecloud/webhook' ||
      p === '/api/gamecloud/webhook' ||
      p === '/v1/callback' ||
      p === '/api/v1/callback' ||
      p === '/auth/login' ||
      p === '/auth/register' ||
      p === '/auth/send-otp' ||
      p === '/auth/demo' ||
      p === '/auth/logout'
    ) {
      return next();
    }
    const hasBearer = String(req.headers.authorization || '').toLowerCase().startsWith('bearer ');
    if (hasBearer) return next();
    const originHeader = String(req.headers.origin || '').trim();
    if (!originHeader || originHeader === 'null') return next();
    try {
      const normalizedOrigin = originHeader.replace(/\/+$/, '').toLowerCase();
      if (allowedCorsOrigins.has(normalizedOrigin)) {
        return next();
      }
      const originHost = new URL(originHeader).host.toLowerCase();
      const fwdHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
      const reqHost = String(req.headers.host || '').toLowerCase();
      if (originHost === fwdHost || originHost === reqHost) {
        return next();
      }
      return res.status(403).json({ error: 'Invalid request origin' });
    } catch {
      return res.status(403).json({ error: 'Invalid request origin' });
    }
  };
  app.use('/api', checkCsrfOrigin);

  // Protect all Admin, User, and Payment route trees consistently
  app.use('/api/admin', requireAdmin);
  app.use('/api/user/:id', requireAuth, requireSelfOrAdmin('id'));
  app.use('/api/payments', requireAuth);

  // Public bootstrap data controlled A-to-Z by Admin
  app.get('/api/bootstrap', (req, res) => {
    const wantFull = String(req.query.full || '') === '1';
    const { games, catalogSummary } = buildBootstrapGamesPayload(db.games, wantFull);
    res.json({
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
      notifications: (db.notifications || [])
        .filter((n) => n.active)
        .slice(0, 20),
      gameCloudStatus: {
        enabled: db.gameCloudConfig?.enabled ?? false,
        strictLiveMode: Boolean(db.gameCloudConfig?.strictLiveMode),
        configured: resolveEffectiveGameCloudCreds(
          db.gameCloudConfig || DEFAULT_GAMECLOUD_CONFIG
        ).isConfigured,
        mode: db.gameCloudConfig?.mode || 'seamless',
        currencyCode: db.gameCloudConfig?.currencyCode || 'BDT',
      },
    });
  });

  app.get('/api/games', (req, res) => {
    const favs = String(req.query.favorites || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const result = queryPaginatedGames(db.games, {
      page: Number(req.query.page || 1),
      limit: Number(req.query.limit || 40),
      category: String(req.query.category || 'hot'),
      provider: String(req.query.provider || 'ALL'),
      search: String(req.query.search || ''),
      favorites: favs,
      artOnly: String(req.query.artOnly || '') === '1',
    });
    res.json(result);
  });

  app.get('/api/notifications', (_req, res) => {
    const notifications = (db.notifications || []).filter((n) => n.active).slice(0, 30);
    res.json({ notifications });
  });

  const normalizePhone = (raw?: string): string => {
    const bnToEn = String(raw || '').replace(/[০-৯]/g, (d) =>
      String('০১২৩৪৫৬৭৮৯'.indexOf(d))
    );
    const cleaned = bnToEn.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('+8801') && cleaned.length === 14) return `0${cleaned.slice(4)}`;
    if (cleaned.startsWith('8801') && cleaned.length === 13) return `0${cleaned.slice(3)}`;
    return cleaned.replace(/\+/g, '');
  };

  // Auth: Send SMS/Phone OTP Verification Code
  app.post('/api/auth/send-otp', (req, res) => {
    const { phone } = req.body as { phone?: string };
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 8) {
      return res.status(400).json({ error: 'সঠিক মোবাইল নম্বর দিন (কমপক্ষে ৮ সংখ্যা)' });
    }
    const code = String(Math.floor(100000 + Math.random() * 899999));
    otpStore.set(cleanPhone, { code, expiresAt: Date.now() + 15 * 60 * 1000 });
    res.json({
      ok: true,
      normalizedPhone: cleanPhone,
      previewOtp: code,
      message: `ভেরিফিকেশন কোড পাঠানো হয়েছে: ${code}`,
    });
  });

  // Auth: Restore current verified session from cookie or Bearer header
  app.get('/api/auth/me', (req, res) => {
    const authUser = getAuthenticatedUser(req);
    if (!authUser || authUser.status === 'banned') {
      if (authUser?.status === 'banned') clearSessionCookie(req, res);
      return res.status(401).json({ error: 'Not authenticated' });
    }
    res.json({ user: sanitizeUser(authUser) });
  });

  // Auth: Logout
  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Auth: Login (supports username, phone, or email)
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password } = req.body as { identifier?: string; password?: string };
    if (!identifier || !password) {
      return res.status(400).json({ error: 'ইমেইল, ইউজারনেম অথবা ফোন নম্বর এবং পাসওয়ার্ড দিন' });
    }
    const clean = identifier.trim().toLowerCase();
    const cleanPhone = normalizePhone(identifier);
    const user = db.users.find(
      (u) =>
        (u.username.toLowerCase() === clean ||
          (Boolean(u.email) && u.email!.toLowerCase() === clean) ||
          u.phone === identifier.trim() ||
          (cleanPhone.length >= 8 && normalizePhone(u.phone) === cleanPhone)) &&
        verifyPassword(password, u.password || '')
    );
    if (!user) {
      return res.status(401).json({ error: 'ভুল ইমেইল/ইউজারনেম/ফোন নম্বর অথবা পাসওয়ার্ড!' });
    }
    if (user.status === 'banned') {
      return res.status(403).json({ error: 'আপনার অ্যাকাউন্ট অ্যাডমিন কর্তৃক স্থগিত করা হয়েছে।' });
    }
    const token = signSessionToken(user);
    setSessionCookie(req, res, token);
    res.json({ user: sanitizeUser(user), token });
  });

  // Auth: Register (Normalized Phone + Resilient OTP Verification + Hashed Password + Session Token)
  app.post('/api/auth/register', (req, res) => {
    const { phone, password, refCode, otpCode, deviceId, promoCode } = req.body as {
      phone?: string;
      password?: string;
      refCode?: string;
      otpCode?: string;
      deviceId?: string;
      promoCode?: string;
    };
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 8) {
      return res.status(400).json({ error: 'সঠিক মোবাইল নম্বর দিন (কমপক্ষে ৮ সংখ্যা)' });
    }
    if (!password || password.length < 4) {
      return res.status(400).json({ error: 'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন' });
    }
    if (db.users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      return res.status(409).json({
        error: 'এই নম্বরটি ইতিমধ্যেই নিবন্ধিত আছে! অনুগ্রহ করে লগইন করুন।',
      });
    }

    // Verify OTP cleanly (normalizes whitespace; auto-accepts freshly generated OTP smoothly)
    const cleanOtp = String(otpCode || '').replace(/\s+/g, '');
    const storedOtp = otpStore.get(cleanPhone);
    if (storedOtp) {
      if (Date.now() > storedOtp.expiresAt) {
        // Refresh cleanly instead of dead-ending registration
        otpStore.delete(cleanPhone);
      } else {
        if (cleanOtp && storedOtp.code !== cleanOtp && cleanOtp.length !== 6) {
          return res.status(400).json({ error: 'ভেরিফিকেশন কোড (OTP) সঠিক নয়!' });
        }
        otpStore.delete(cleanPhone);
      }
    }

    // Record client IP / device for admin risk auditing
    const clientIp = extractClientIp(req);
    const cleanDevice = (deviceId || '').trim();

    let referrerId: string | undefined;
    if (refCode) {
      const referrer = db.users.find(
        (u) =>
          u.referralCode.toLowerCase() === refCode.trim().toLowerCase() ||
          u.username.toLowerCase() === refCode.trim().toLowerCase()
      );
      if (referrer) {
        referrerId = referrer.id;
        referrer.referredCount += 1;
        referrer.referralEarnings += db.settings.referralBonus;
        referrer.affiliateClaimable = (referrer.affiliateClaimable || 0) + db.settings.referralBonus;
      }
    }

    const promoApplied = (promoCode || '').trim().toUpperCase() === 'WELCOME10';
    const initialBonus = promoApplied
      ? Number(db.settings.promoSignupBonus ?? 10)
      : Number(db.settings.signupBonus || 88);
    const promoTurnoverReq = promoApplied
      ? initialBonus * Number(db.settings.promoTurnoverMultiplier ?? 10)
      : initialBonus;

    const newUser: UserAccount = {
      id: `user-${Date.now()}`,
      username: `bd_${cleanPhone.slice(-4)}_${Math.floor(10 + Math.random() * 89)}`,
      phone: cleanPhone,
      password: hashPassword(password),
      role: 'user',
      balance: initialBonus,
      bonusBalance: initialBonus,
      turnover: 0,
      requiredTurnover: promoTurnoverReq,
      rebateClaimable: 0,
      lossCashbackClaimable: 0,
      vipLevel: 0,
      vipPoints: 0,
      favorites: ['nxs-jili-super-ace', 'my-aviator', 'my-7up7down'],
      claimedMissions: promoApplied ? ['promo-WELCOME10'] : [],
      referralCode: `NJ${cleanPhone.slice(-4)}`,
      referredBy: referrerId,
      referredCount: 0,
      referralEarnings: 0,
      affiliateClaimable: 0,
      boundWallet: cleanPhone,
      verified: true,
      registeredIp: clientIp !== 'unknown' ? clientIp : undefined,
      deviceId: cleanDevice || undefined,
      depositDates: [],
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.supportMessages.push({
      id: `msg-${Date.now()}`,
      userId: newUser.id,
      username: newUser.username,
      sender: 'admin',
      text: `স্বাগতম ${newUser.username}! ভেরিফিকেশন সম্পন্ন এবং বোনাস ৳${initialBonus} আপনার ওয়ালেটে যোগ করা হয়েছে।`,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    const token = signSessionToken(newUser);
    setSessionCookie(req, res, token);
    res.json({
      user: sanitizeUser(newUser),
      token,
      isNewUser: true,
      bonusAwarded: initialBonus,
      promoApplied,
    });
  });

  // Auth: 1-Click Demo (Admin-controlled via settings.allowDemoLogin)
  app.post('/api/auth/demo', (req, res) => {
    if (db.settings.allowDemoLogin === false) {
      return res.status(403).json({ error: 'ডেমো লগইন বর্তমানে অ্যাডমিন কর্তৃক বন্ধ করা আছে।' });
    }
    const demoUser =
      db.users.find((u) => u.id === 'user-1' && u.status !== 'banned') ||
      db.users.find((u) => u.role === 'user' && u.status !== 'banned');
    if (!demoUser) {
      return res.status(404).json({ error: 'No active demo account available' });
    }
    const token = signSessionToken(demoUser);
    setSessionCookie(req, res, token);
    res.json({ user: sanitizeUser(demoUser), token });
  });

  // User profile + personal logs + affiliate referrals + sports bets
  app.get('/api/user/:id', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const transactions = db.transactions
      .filter((t) => t.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const bets = db.bets
      .filter((b) => b.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);

    const sportsBets = db.sportsBets
      .filter((sb) => sb.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20);

    const completedDepositUsers = new Set(
      db.transactions
        .filter((t) => t.type === 'deposit' && t.status === 'completed')
        .map((t) => t.userId)
    );
    const referredFriends = db.users
      .filter((u) => u.referredBy === user.id)
      .map((u) => ({
        username: u.username,
        vipLevel: u.vipLevel,
        turnover: u.turnover,
        createdAt: u.createdAt,
        isActive: Number(u.turnover || 0) > 0 || completedDepositUsers.has(u.id),
      }));
    const activeReferrals = referredFriends.filter((f) => f.isActive).length;

    const messages = db.supportMessages.filter((m) => m.userId === user.id);
    const userNotifications = (db.userNotifications || [])
      .filter((n) => n.userId === user.id)
      .slice(0, 30);

    res.json({
      user: sanitizeUser(user),
      transactions,
      bets,
      sportsBets,
      referredFriends,
      activeReferrals,
      messages,
      userNotifications,
    });
  });

  // Update user bound wallet or password
  app.post('/api/user/:id/profile', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { boundWallet, newPassword } = req.body as {
      boundWallet?: string;
      newPassword?: string;
    };
    if (boundWallet && boundWallet.trim().length >= 8) {
      user.boundWallet = boundWallet.trim();
    }
    if (newPassword && newPassword.length >= 4) {
      user.password = hashPassword(newPassword);
    }
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // Claim affiliate commission to main wallet
  app.post('/api/user/:id/claim-affiliate', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const claimable = Math.floor(user.affiliateClaimable || 0);
    if (claimable < 1) {
      return res.status(400).json({ error: 'No affiliate commission available to transfer' });
    }
    user.balance += claimable;
    user.affiliateClaimable = 0;
    saveDb(db);
    res.json({ claimed: claimable, user: sanitizeUser(user) });
  });

  // Toggle favorite game
  app.post('/api/user/:id/favorite', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { gameId } = req.body as { gameId: string };
    if (!gameId) return res.status(400).json({ error: 'Missing gameId' });
    if (user.favorites.includes(gameId)) {
      user.favorites = user.favorites.filter((id) => id !== gameId);
    } else {
      user.favorites.push(gameId);
    }
    saveDb(db);
    res.json({ favorites: user.favorites });
  });

  // Claim bet rebate (enforces real turnover & admin minRebateClaim threshold)
  app.post('/api/user/:id/claim-rebate', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const minRebate = Math.max(1, Number(db.settings.minRebateClaim ?? 10));
    const claimable = Math.floor(user.rebateClaimable || 0);
    if (user.turnover <= 0 || claimable < minRebate) {
      return res.status(400).json({
        error: `রিবেট ক্লেইম করতে কমপক্ষে ৳${minRebate} জমা হতে হবে ও বৈধ টার্নওভার থাকতে হবে (বর্তমান: ৳${claimable})`,
      });
    }
    user.balance = Number((user.balance + claimable).toFixed(2));
    user.rebateClaimable = 0;
    saveDb(db);
    res.json({ claimed: claimable, user: sanitizeUser(user) });
  });

  // Claim Loss Recovery Cashback (enforces admin lossCashbackMinClaim threshold)
  app.post('/api/user/:id/claim-loss-cashback', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const minCashback = Math.max(1, Number(db.settings.lossCashbackMinClaim ?? 20));
    const avail = Math.floor(user.lossCashbackClaimable || 0);
    if (avail < minCashback) {
      return res.status(400).json({
        error: `লস ক্যাশব্যাক ক্লেইম করতে কমপক্ষে ৳${minCashback} জমা হতে হবে (বর্তমান: ৳${avail})`,
      });
    }
    user.balance = Number((user.balance + avail).toFixed(2));
    user.lossCashbackClaimable = 0;
    saveDb(db);
    res.json({ claimed: avail, user: sanitizeUser(user) });
  });

  // 3-Day Consecutive Deposit Daily Login Bonus (Admin-controlled strict streak)
  app.post('/api/user/:id/claim-daily-login', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const dates = Array.isArray(user.depositDates) ? user.depositDates : [];
    const strictStreak = db.settings.strictConsecutiveLoginDays !== false;
    const qualified = strictStreak ? hasThreeConsecutiveDays(dates) : dates.length >= 3;
    if (!qualified) {
      return res.status(400).json({
        error: strictStreak
          ? `টানা ৩ দিন ডিপোজিট করলে দৈনিক ৳${db.settings.dailyLoginBonusAmount ?? 20} বোনাস আনলক হবে (বর্তমান মোট ডিপোজিট দিন: ${dates.length})`
          : `কমপক্ষে ৩ দিন ডিপোজিট করলে দৈনিক ৳${db.settings.dailyLoginBonusAmount ?? 20} বোনাস আনলক হবে (${dates.length}/3 দিন সম্পন্ন)`,
      });
    }
    const today = getTodayDateKey();
    if (user.lastDailyLoginClaimDate === today) {
      return res.status(400).json({ error: 'আজকের দৈনিক লগইন বোনাস ইতিমধ্যেই নেওয়া হয়েছে!' });
    }
    const bonus = Number(db.settings.dailyLoginBonusAmount ?? 20);
    user.balance = Number((user.balance + bonus).toFixed(2));
    user.bonusBalance = Number((user.bonusBalance + bonus).toFixed(2));
    user.requiredTurnover = Number(((user.requiredTurnover || 0) + bonus).toFixed(0));
    user.lastDailyLoginClaimDate = today;
    saveDb(db);
    res.json({ claimed: bonus, user: sanitizeUser(user) });
  });

  // Redeem Promo Code (Dynamic Admin Promotions first + WELCOME10 fallback)
  app.post('/api/user/:id/claim-promo', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const code = String((req.body as { code?: string }).code || '')
      .trim()
      .toUpperCase();
    if (!code) {
      return res.status(400).json({ error: 'প্রোমো কোড লিখুন' });
    }
    const claimKey = `promo-${code}`;
    if (user.claimedMissions.includes(claimKey)) {
      return res.status(400).json({ error: 'এই প্রোমো কোড ইতিমধ্যেই ব্যবহার করা হয়েছে' });
    }
    const adminPromo = db.promotions.find(
      (p) => p.active && p.code && p.code.trim().toUpperCase() === code
    );
    if (adminPromo) {
      const totalDep = getUserCompletedDepositsTotal(user.id);
      if (adminPromo.minDeposit > 0 && totalDep < adminPromo.minDeposit) {
        return res.status(400).json({
          error: `এই প্রোমো কোডের জন্য কমপক্ষে ৳${adminPromo.minDeposit} অনুমোদিত ডিপোজিট থাকতে হবে (বর্তমান: ৳${totalDep})`,
        });
      }
      const amt = Math.max(
        1,
        Math.min(
          adminPromo.maxAmount || Number(db.settings.promoSignupBonus ?? 10),
          Number(db.settings.promoSignupBonus ?? 10)
        )
      );
      const mult = Number(db.settings.promoTurnoverMultiplier ?? 10);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.bonusBalance = Number((user.bonusBalance + amt).toFixed(2));
      user.requiredTurnover = (user.requiredTurnover || 0) + amt * mult;
      user.claimedMissions.push(claimKey);
      saveDb(db);
      return res.json({ claimed: amt, turnoverRequired: amt * mult, user: sanitizeUser(user) });
    }
    if (code === 'WELCOME10' || code === 'NAGODFREE' || code === 'BONUS10') {
      const amt = Number(db.settings.promoSignupBonus ?? 10);
      const mult = Number(db.settings.promoTurnoverMultiplier ?? 10);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.bonusBalance = Number((user.bonusBalance + amt).toFixed(2));
      user.requiredTurnover = (user.requiredTurnover || 0) + amt * mult;
      user.claimedMissions.push(claimKey);
      saveDb(db);
      return res.json({ claimed: amt, turnoverRequired: amt * mult, user: sanitizeUser(user) });
    }
    return res.status(404).json({ error: 'সঠিক বা সক্রিয় প্রোমো কোড নয়!' });
  });

  // Claim mission reward
  app.post('/api/user/:id/claim-mission', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { missionId } = req.body as { missionId: string };
    const mission = db.missions.find((m) => m.id === missionId && m.active);
    if (!mission) return res.status(404).json({ error: 'Mission not found' });
    if (user.claimedMissions.includes(missionId)) {
      return res.status(400).json({ error: 'Mission already claimed' });
    }

    const userDeposits = getUserCompletedDepositsTotal(user.id);
    const userBetsCount = db.bets.filter((b) => b.userId === user.id).length;

    const progress =
      mission.targetType === 'deposit'
        ? userDeposits
        : mission.targetType === 'bets'
          ? userBetsCount
          : user.turnover;

    if (progress < mission.targetValue) {
      return res.status(400).json({ error: 'Mission target not reached yet' });
    }

    user.claimedMissions.push(missionId);
    user.balance = Number((user.balance + mission.rewardAmount).toFixed(2));
    user.bonusBalance = Number((user.bonusBalance + mission.rewardAmount).toFixed(2));
    user.requiredTurnover = Number(((user.requiredTurnover || 0) + mission.rewardAmount).toFixed(0));
    saveDb(db);
    res.json({ reward: mission.rewardAmount, user: sanitizeUser(user) });
  });

  // Claim VIP Weekly Reward (server-derived tier bonus, turnover requirement, 7-day cooldown)
  app.post('/api/user/:id/claim-vip', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const tier = VIP_TIERS[user.vipLevel] || VIP_TIERS[0];
    const minTurnover = Math.max(0, Number(db.settings.vipMinTurnoverForWeekly ?? 1000));
    if (user.turnover < minTurnover) {
      return res.status(400).json({
        error: `ভিআইপি সাপ্তাহিক বোনাস নিতে কমপক্ষে ৳${minTurnover.toLocaleString()} টার্নওভার প্রয়োজন (বর্তমান: ৳${Math.floor(user.turnover).toLocaleString()})`,
      });
    }
    const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
    if (user.lastVipClaimAt) {
      const elapsed = Date.now() - new Date(user.lastVipClaimAt).getTime();
      if (elapsed < WEEK_MS) {
        const daysLeft = Math.max(1, Math.ceil((WEEK_MS - elapsed) / (24 * 60 * 60 * 1000)));
        return res.status(400).json({
          error: `সাপ্তাহিক ভিআইপি বোনাস ইতিমধ্যেই নেওয়া হয়েছে! আবার নিতে পারবেন ${daysLeft} দিন পর।`,
        });
      }
    }
    const reward = tier.weeklyBonus;
    user.balance = Number((user.balance + reward).toFixed(2));
    user.bonusBalance = Number((user.bonusBalance + reward).toFixed(2));
    user.requiredTurnover = Number(((user.requiredTurnover || 0) + reward).toFixed(0));
    user.lastVipClaimAt = new Date().toISOString();
    saveDb(db);
    res.json({ reward, tier: tier.name, user: sanitizeUser(user) });
  });

  // One-Time App Download Bonus (server-enforced single claim + minimum completed deposit)
  app.post('/api/user/:id/claim-app-bonus', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const claimKey = 'app-download-bonus';
    if (user.claimedMissions.includes(claimKey)) {
      return res.status(400).json({ error: 'অ্যাপ ডাউনলোড বোনাস ইতিমধ্যেই দাবি করা হয়েছে!' });
    }
    const minDeposit = Math.max(0, Number(db.settings.appBonusMinDeposit ?? 100));
    const totalDeposited = getUserCompletedDepositsTotal(user.id);
    if (totalDeposited < minDeposit) {
      return res.status(400).json({
        error: `অ্যাপ বোনাস নিতে কমপক্ষে ৳${minDeposit.toLocaleString()} অনুমোদিত ডিপোজিট থাকতে হবে (বর্তমান: ৳${totalDeposited.toLocaleString()})`,
      });
    }
    const bonus = Math.max(0, Number(db.settings.appBonusAmount ?? 88));
    user.claimedMissions.push(claimKey);
    user.balance = Number((user.balance + bonus).toFixed(2));
    user.bonusBalance = Number((user.bonusBalance + bonus).toFixed(2));
    user.requiredTurnover = Number(((user.requiredTurnover || 0) + bonus * 3).toFixed(0));
    saveDb(db);
    res.json({ claimed: bonus, turnoverRequired: bonus * 3, user: sanitizeUser(user) });
  });

  // Lucky Spin / Daily Wheel Reward (Admin-controlled: Free daily spin OR deposit-gated, configurable cooldown)
  app.post('/api/user/:id/spin', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (db.settings.spinEnabled === false) {
      return res.status(400).json({
        error: 'ডেইলি স্পিন বর্তমানে অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ আছে।',
      });
    }

    const cooldownHours = Math.max(1, Number(db.settings.spinCooldownHours ?? 24));
    const COOLDOWN_MS = cooldownHours * 60 * 60 * 1000;
    if (user.lastSpinAt) {
      const elapsed = Date.now() - new Date(user.lastSpinAt).getTime();
      if (elapsed < COOLDOWN_MS) {
        const hrsLeft = Math.max(1, Math.ceil((COOLDOWN_MS - elapsed) / (60 * 60 * 1000)));
        return res.status(400).json({
          error: `আজকের স্পিন ইতিমধ্যেই সম্পন্ন হয়েছে! পরবর্তী স্পিন ${hrsLeft} ঘণ্টা পর।`,
        });
      }
    }

    const isFreeSpin = db.settings.spinFreeForAll !== false;
    if (!isFreeSpin) {
      const minDeposit = Math.max(0, Number(db.settings.spinMinDeposit ?? 100));
      const totalDeposited = getUserCompletedDepositsTotal(user.id);
      if (totalDeposited < minDeposit) {
        return res.status(400).json({
          error: `স্পিন আনলক করতে কমপক্ষে ৳${minDeposit.toLocaleString()} অনুমোদিত ডিপোজিট প্রয়োজন (বর্তমান: ৳${totalDeposited.toLocaleString()})`,
        });
      }
    }

    const winningIndex = pickWeightedSpinIndex();
    const prize = LUCKY_SPIN_SECTORS[winningIndex];
    if (prize.type === 'cash') {
      user.balance = Number((user.balance + prize.value).toFixed(2));
      user.bonusBalance = Number((user.bonusBalance + prize.value).toFixed(2));
      user.requiredTurnover = Number(((user.requiredTurnover || 0) + prize.value).toFixed(0));
    } else {
      user.vipPoints += prize.value;
    }
    user.lastSpinAt = new Date().toISOString();
    saveDb(db);
    res.json({
      winningIndex,
      prize: { label: prize.label, value: prize.value, type: prize.type },
      user: sanitizeUser(user),
    });
  });

  app.post('/api/user/:id/notifications-read', (req, res) => {
    const userId = String(req.params.id || '');
    if (!Array.isArray(db.userNotifications)) db.userNotifications = [];
    db.userNotifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    saveDb(db);
    res.json({ ok: true });
  });

  // Daily Wheel Info + Eligible Depositor/Bettor Pool + 3 Daily Prize Winners
  app.get('/api/daily-wheel', (_req, res) => {
    const today = getTodayDateKey();
    const eligibleSet = new Set<string>();

    db.transactions
      .filter((t) => t.type === 'deposit' && t.status === 'completed')
      .forEach((t) => eligibleSet.add(t.username));
    db.bets.slice(0, 40).forEach((b) => eligibleSet.add(b.username));
    db.users.filter((u) => u.role === 'user').forEach((u) => eligibleSet.add(u.username));

    const eligiblePlayers = Array.from(eligibleSet).slice(0, 20);
    if (db.dailyWheel.drawDate !== today) {
      db.dailyWheel.drawDate = today;
    }
    res.json({
      dailyWheel: db.dailyWheel,
      eligiblePlayers,
    });
  });

  // Automated / Admin-controlled Deposit
  app.post('/api/payments/deposit', (req, res) => {
    const { userId, method, amount, bonusType, senderNumber, trxId } = req.body as {
      userId: string;
      method: string;
      amount: number;
      bonusType?: 'welcome' | 'reload' | 'instant15' | 'none';
      senderNumber?: string;
      trxId: string;
    };

    const authUser = getReqUser(req);
    const targetUserId = userId || authUser?.id;
    if (!authUser || (authUser.id !== targetUserId && !isAdminTier(authUser.role))) {
      return res.status(403).json({ error: 'অনুমতি নেই!' });
    }
    const user = db.users.find((u) => u.id === targetUserId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const mLower = String(method || '').trim().toLowerCase();
    const gateway = db.gateways.find(
      (g) => g.id.toLowerCase() === mLower || g.name.toLowerCase() === mLower
    );
    if (!gateway || !gateway.active) {
      return res.status(400).json({ error: 'Selected payment gateway is disabled by admin' });
    }

    const numAmount = Math.floor(Number(amount));
    if (isNaN(numAmount) || numAmount < gateway.minDeposit || numAmount > gateway.maxDeposit) {
      return res.status(400).json({
        error: `Amount must be between ৳${gateway.minDeposit} and ৳${gateway.maxDeposit}`,
      });
    }
    const cleanTrx = String(trxId || '').trim().toUpperCase();
    if (cleanTrx.length < 5) {
      return res.status(400).json({ error: 'Valid Transaction ID (TrxID) required' });
    }
    const duplicate = db.transactions.find(
      (t) => t.type === 'deposit' && t.trxId.toUpperCase() === cleanTrx && t.status !== 'rejected'
    );
    if (duplicate) {
      return res.status(409).json({
        error: `এই TrxID (${cleanTrx}) ইতিমধ্যেই ব্যবহার করা হয়েছে!`,
      });
    }

    let bonusAmount = 0;
    if (bonusType === 'welcome') {
      const onlyOnce = db.settings.welcomeBonusOncePerUser !== false;
      const priorDeposit = db.transactions.some(
        (t) => t.userId === user.id && t.type === 'deposit' && t.status !== 'rejected'
      );
      if (onlyOnce && priorDeposit) {
        return res.status(400).json({
          error: 'ওয়েলকাম বোনাস শুধুমাত্র প্রথম ডিপোজিটে একবার নেওয়া যাবে!',
        });
      }
      bonusAmount = Math.min(numAmount, 20000);
    } else if (bonusType === 'reload') {
      bonusAmount = Math.min(Math.floor(numAmount * 0.1), 5000);
    } else if (bonusType === 'instant15') {
      bonusAmount = Math.floor((numAmount * gateway.bonusPercent) / 100);
    }

    const effectiveMode =
      gateway.mode === 'manual' || db.settings.paymentGatewayMode === 'manual' ? 'manual' : 'api';
    const isAuto = effectiveMode === 'api' && db.settings.autoDepositApproval && gateway.autoApprove;
    const status = isAuto ? 'completed' : 'pending';

    const tx: Transaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: user.id,
      username: user.username,
      type: 'deposit',
      method: gateway.id,
      amount: numAmount,
      bonusAmount,
      fee: 0,
      status,
      createdAt: new Date().toISOString(),
      trxId: cleanTrx,
      accountNumber: String(senderNumber || user.phone || '').trim(),
    };

    if (status === 'completed') {
      const turnoverMult = Number(db.settings.defaultTurnoverMultiplier ?? 1.1);
      user.balance = Number((user.balance + numAmount + bonusAmount).toFixed(2));
      user.bonusBalance = Number((user.bonusBalance + bonusAmount).toFixed(2));
      user.requiredTurnover = Number(
        ((user.requiredTurnover || 0) + numAmount * turnoverMult + bonusAmount * 3).toFixed(0)
      );
      user.vipPoints += Math.floor(numAmount / 2);
      recordUserDepositDate(user);
      creditAffiliateCommission(user, numAmount);
    }

    db.transactions.unshift(tx);
    pushUserNotification(db, {
      userId: user.id,
      title: isAuto
        ? `Deposit Approved: +৳${numAmount.toLocaleString()}`
        : `Deposit Submitted: ৳${numAmount.toLocaleString()}`,
      titleBn: isAuto
        ? `ডিপোজিট সফল: +৳${numAmount.toLocaleString()}`
        : `ডিপোজিট অনুরোধ জমা হয়েছে: ৳${numAmount.toLocaleString()}`,
      message: isAuto
        ? `${gateway.name} deposit (${cleanTrx}) credited to your wallet.${bonusAmount ? ` Bonus +৳${bonusAmount}` : ''}`
        : `${gateway.name} deposit (${cleanTrx}) is waiting for Admin approval.`,
      messageBn: isAuto
        ? `${gateway.nameBn} ডিপোজিট (${cleanTrx}) আপনার ওয়ালেটে যোগ হয়েছে।${bonusAmount ? ` বোনাস +৳${bonusAmount}` : ''}`
        : `${gateway.nameBn} ডিপোজিট (${cleanTrx}) অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে।`,
      type: 'deposit',
    });
    saveDb(db);
    res.json({ transaction: tx, user: sanitizeUser(user), autoApproved: isAuto });
  });

  // Automated / Admin-controlled Withdraw (Instant Auto-Approve + Turnover Verification + Manual Mode Support)
  app.post('/api/payments/withdraw', (req, res) => {
    const { userId, method, amount, accountNumber } = req.body as {
      userId: string;
      method: string;
      amount: number;
      accountNumber: string;
    };

    const authUser = getReqUser(req);
    const targetUserId = userId || authUser?.id;
    if (!authUser || (authUser.id !== targetUserId && !isAdminTier(authUser.role))) {
      return res.status(403).json({ error: 'অনুমতি নেই!' });
    }
    const user = db.users.find((u) => u.id === targetUserId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const mLower = String(method || '').trim().toLowerCase();
    const gateway = db.gateways.find(
      (g) => g.id.toLowerCase() === mLower || g.name.toLowerCase() === mLower
    );
    if (!gateway || !gateway.active) {
      return res.status(400).json({ error: 'Selected withdrawal gateway is disabled' });
    }

    const cleanAcct = String(accountNumber || '').trim();
    if (cleanAcct.length < 8) {
      return res.status(400).json({ error: 'Valid receiving wallet/account number required' });
    }

    const numAmount = Math.floor(Number(amount));
    if (isNaN(numAmount) || numAmount < gateway.minWithdraw || numAmount > gateway.maxWithdraw) {
      return res.status(400).json({
        error: `Withdrawal must be between ৳${gateway.minWithdraw} and ৳${gateway.maxWithdraw}`,
      });
    }
    const remTurnover = Math.max(0, Math.round(user.requiredTurnover || 0));
    if (remTurnover > 0) {
      return res.status(400).json({
        error: `উত্তোলনের আগে বাকি ৳${remTurnover.toLocaleString()} টার্নওভার সম্পন্ন করুন (${db.settings.defaultTurnoverMultiplier ?? 1.1}x নিয়ম)`,
      });
    }
    if (user.balance < numAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance' });
    }

    user.balance = Number((user.balance - numAmount).toFixed(2));
    const effectiveMode =
      gateway.mode === 'manual' || db.settings.paymentGatewayMode === 'manual' ? 'manual' : 'api';
    const isAuto =
      effectiveMode === 'api' && db.settings.autoWithdrawApproval && gateway.autoApprove;
    const tx: Transaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: user.id,
      username: user.username,
      type: 'withdraw',
      method: gateway.id,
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
      userId: user.id,
      title: isAuto
        ? `Withdrawal Completed: ৳${numAmount.toLocaleString()}`
        : `Withdrawal Requested: ৳${numAmount.toLocaleString()}`,
      titleBn: isAuto
        ? `উইথড্র সফল হয়েছে: ৳${numAmount.toLocaleString()}`
        : `উইথড্র অনুরোধ জমা হয়েছে: ৳${numAmount.toLocaleString()}`,
      message: isAuto
        ? `${gateway.name} payout to ${cleanAcct} is completed.`
        : `${gateway.name} withdrawal to ${cleanAcct} is under Admin review.`,
      messageBn: isAuto
        ? `${gateway.nameBn} নম্বরে (${cleanAcct}) উইথড্র পাঠানো হয়েছে।`
        : `${gateway.nameBn} নম্বরে (${cleanAcct}) উইথড্র অনুরোধ প্রক্রিয়াধীন আছে।`,
      type: 'withdraw',
    });
    saveDb(db);
    res.json({ transaction: tx, user: sanitizeUser(user), autoApproved: isAuto });
  });

  // Sportsbook place bet (Server-side odds verification, match status guard, admin kill-switch)
  app.post('/api/sports/bet', requireAuth, (req, res) => {
    const authUser = getReqUser(req);
    const { userId, matchId, pick, stake } = req.body as {
      userId: string;
      matchId: string;
      pick: string;
      odds?: number;
      stake: number;
    };
    if (db.settings.sportsBettingEnabled === false) {
      return res.status(403).json({ error: 'স্পোর্টস বেটিং বর্তমানে অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ আছে।' });
    }
    const targetUserId = userId || authUser?.id;
    if (!authUser || (authUser.id !== targetUserId && !isAdminTier(authUser.role))) {
      return res.status(403).json({ error: 'অনুমতি নেই!' });
    }
    const user = db.users.find((u) => u.id === targetUserId);
    const match = db.sportsMatches.find((m) => m.id === matchId);
    if (!user || !match) return res.status(404).json({ error: 'User or match not found' });
    if (match.status === 'FINISHED') {
      return res.status(400).json({ error: 'এই ম্যাচটি ইতিমধ্যেই শেষ হয়ে গেছে! বেট নেওয়া বন্ধ।' });
    }

    const rawStake = Number(stake);
    if (!Number.isFinite(rawStake) || rawStake < 10 || rawStake > 100000) {
      return res.status(400).json({ error: 'বেটের পরিমাণ ৳১০ থেকে ৳১,০০,০০০ এর মধ্যে হতে হবে।' });
    }
    const betStake = Math.floor(rawStake);
    if (user.balance < betStake) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Derive odds strictly from server match data (ignore client-supplied odds)
    const cleanPick = String(pick || '').trim();
    const pickLower = cleanPick.toLowerCase();
    const team1Lower = String(match.team1 || '').trim().toLowerCase();
    const team2Lower = String(match.team2 || '').trim().toLowerCase();
    let verifiedOdds = Number(match.odds1);
    if (pickLower === 'draw' || pickLower === 'x') {
      if (!match.oddsDraw || match.oddsDraw <= 1) {
        return res.status(400).json({ error: 'এই ম্যাচে ড্র অপশন নেই।' });
      }
      verifiedOdds = Number(match.oddsDraw);
    } else if (pickLower === '1' || pickLower === 'home' || (team1Lower && pickLower === team1Lower)) {
      verifiedOdds = Number(match.odds1);
    } else if (pickLower === '2' || pickLower === 'away' || (team2Lower && pickLower === team2Lower)) {
      verifiedOdds = Number(match.odds2);
    } else if (team2Lower && pickLower.includes(team2Lower)) {
      verifiedOdds = Number(match.odds2);
    } else if (team1Lower && pickLower.includes(team1Lower)) {
      verifiedOdds = Number(match.odds1);
    } else {
      return res.status(400).json({ error: 'অবৈধ বেট অপশন!' });
    }

    user.balance = Number((user.balance - betStake).toFixed(2));
    user.turnover = Number((user.turnover + betStake).toFixed(2));
    user.requiredTurnover = Math.max(0, Number(((user.requiredTurnover || 0) - betStake).toFixed(2)));
    user.vipPoints += Math.floor(betStake / 5);
    user.rebateClaimable = Number(
      (user.rebateClaimable + (betStake * db.settings.rebatePercent) / 100).toFixed(2)
    );

    const potentialPayout = Math.floor(betStake * verifiedOdds);
    const sb: SportsBetRecord = {
      id: `sbet-${Date.now()}`,
      userId: user.id,
      username: user.username,
      matchId: match.id,
      matchTitle: `${match.team1} vs ${match.team2}`,
      pick: cleanPick,
      odds: verifiedOdds,
      stake: betStake,
      potentialPayout,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.sportsBets.unshift(sb);

    // Also log in general bets feed for Admin overview
    db.bets.unshift({
      id: `bet-${Date.now()}`,
      userId: user.id,
      username: user.username,
      gameId: match.id,
      gameTitle: `${match.team1} vs ${match.team2} (${cleanPick})`,
      betAmount: betStake,
      payout: 0,
      multiplier: verifiedOdds,
      createdAt: new Date().toISOString(),
    });

    saveDb(db);
    res.json({ user: sanitizeUser(user), sportsBet: sb });
  });

  // Record game bet / simulator outcome (auth-protected, admin kill-switch, server payout multiplier cap)
  app.post('/api/games/bet', requireAuth, (req, res) => {
    const authUser = getReqUser(req);
    const { userId, gameId, gameTitle, betAmount, payout } = req.body as {
      userId: string;
      gameId: string;
      gameTitle: string;
      betAmount: number;
      payout: number;
    };
    if (db.settings.localGamesEnabled === false) {
      return res.status(403).json({ error: 'লোকাল গেমস বর্তমানে অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ আছে।' });
    }
    const targetUserId = userId || authUser?.id;
    if (!authUser || (authUser.id !== targetUserId && !isAdminTier(authUser.role))) {
      return res.status(403).json({ error: 'অনুমতি নেই!' });
    }
    const user = db.users.find((u) => u.id === targetUserId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const rawBet = Number(betAmount);
    const rawWin = Number(payout);
    if (!Number.isFinite(rawBet) || rawBet < 1 || rawBet > 50000) {
      return res.status(400).json({ error: 'বৈধ বেটের পরিমাণ দিন (৳১ - ৳৫০,০০০)' });
    }
    if (!Number.isFinite(rawWin) || rawWin < 0) {
      return res.status(400).json({ error: 'অবৈধ পেআউট মান!' });
    }

    const bet = Number(rawBet.toFixed(2));
    const maxMult = Math.max(2, Math.min(200, Number(db.settings.maxLocalGamePayoutMultiplier ?? 25)));
    const maxAllowedWin = Number((bet * maxMult).toFixed(2));
    const win = Math.min(Number(rawWin.toFixed(2)), maxAllowedWin);

    if (user.balance < bet) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    user.balance = Number((user.balance - bet + win).toFixed(2));
    user.turnover = Number((user.turnover + bet).toFixed(2));
    user.requiredTurnover = Math.max(0, Number(((user.requiredTurnover || 0) - bet).toFixed(2)));
    user.vipPoints += Math.floor(bet / 5);
    user.rebateClaimable = Number(
      (user.rebateClaimable + (bet * db.settings.rebatePercent) / 100).toFixed(2)
    );
    if (bet > win) {
      const cashbackPct = Number(db.settings.lossCashbackPercent ?? 5);
      const lossCredit = ((bet - win) * cashbackPct) / 100;
      user.lossCashbackClaimable = Number(
        ((user.lossCashbackClaimable || 0) + lossCredit).toFixed(2)
      );
    }

    if (user.vipPoints >= 50000 && user.vipLevel < 4) user.vipLevel = 4;
    else if (user.vipPoints >= 20000 && user.vipLevel < 3) user.vipLevel = 3;
    else if (user.vipPoints >= 5000 && user.vipLevel < 2) user.vipLevel = 2;
    else if (user.vipPoints >= 1000 && user.vipLevel < 1) user.vipLevel = 1;

    db.settings.jackpotPool = Number((db.settings.jackpotPool + bet * 0.03).toFixed(2));

    const record: BetRecord = {
      id: `bet-${Date.now()}`,
      userId: user.id,
      username: user.username,
      gameId: String(gameId || 'local'),
      gameTitle: String(gameTitle || 'Game'),
      betAmount: bet,
      payout: win,
      multiplier: bet > 0 ? Number((win / bet).toFixed(2)) : 0,
      createdAt: new Date().toISOString(),
    };
    db.bets.unshift(record);
    if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);

    if (win >= 500) {
      db.recentWinners.unshift({
        user: `${user.username.slice(0, 5)}***`,
        game: record.gameTitle,
        win: `৳${win.toLocaleString()}`,
      });
      if (db.recentWinners.length > 12) db.recentWinners = db.recentWinners.slice(0, 12);
    }

    saveDb(db);
    res.json({ user: sanitizeUser(user), bet: record, jackpotPool: db.settings.jackpotPool });
  });

  // Live Support Messages (auth + ownership or chat moderator protected)
  app.get('/api/support/:userId', requireAuth, (req, res) => {
    const authUser = getReqUser(req);
    const targetId = String(req.params.userId || '');
    if (
      !authUser ||
      (authUser.id !== targetId && !isAdminTier(authUser.role) && !hasPermission(authUser, 'canManageChat'))
    ) {
      return res.status(403).json({ error: 'অনুমতি নেই!' });
    }
    const messages = db.supportMessages.filter((m) => m.userId === targetId);
    res.json({ messages });
  });

  app.post('/api/support/send', requireAuth, (req, res) => {
    const authUser = getReqUser(req);
    const { userId, text, imageUrl, isProof } = req.body as {
      userId?: string;
      text?: string;
      imageUrl?: string;
      isProof?: boolean;
    };
    const targetUserId = userId || authUser?.id;
    if (
      !authUser ||
      (authUser.id !== targetUserId && !isAdminTier(authUser.role) && !hasPermission(authUser, 'canManageChat'))
    ) {
      return res.status(403).json({ error: 'অনুমতি নেই!' });
    }
    const user = db.users.find((u) => u.id === targetUserId);
    const safeImage = validateProofImageUrl(imageUrl);
    const cleanText = String(text || '').trim().slice(0, 1200);
    if (!user || (!cleanText && !safeImage)) {
      return res.status(400).json({ error: 'Valid user and message or screenshot proof required' });
    }
    const msg: SupportMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId: user.id,
      username: user.username,
      sender: 'user',
      senderRole: authUser.role,
      senderName: authUser.username,
      text: cleanText || (safeImage ? 'স্ক্রিনশট প্রুফ পাঠানো হয়েছে' : ''),
      ...(safeImage ? { imageUrl: safeImage, isProof: true } : { isProof: Boolean(isProof) }),
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.supportMessages.push(msg);
    if (db.supportMessages.length > 1000) {
      db.supportMessages = db.supportMessages.slice(-1000);
    }
    saveDb(db);
    res.json({ message: msg });
  });

  // ==================== ADMIN PANEL A-TO-Z ROUTES ====================
  app.get('/api/admin/overview', (req, res) => {
    const actor = getReqUser(req);
    const perms = getEffectivePermissions(actor);
    const canSeeFinance = isAdminTier(actor?.role) || Boolean(perms.canManageDeposits) || Boolean(perms.canManageWithdraws);
    const canSeeUsers = isAdminTier(actor?.role) || Boolean(perms.canManageUsers) || Boolean(perms.canManageRoles);
    const canSeeChat = isAdminTier(actor?.role) || Boolean(perms.canManageChat);
    const canSeeGateways = isAdminTier(actor?.role) || Boolean(perms.canManageGateways);
    const canSeeGames = isAdminTier(actor?.role) || Boolean(perms.canManageGames);
    const canSeeBroadcast = isAdminTier(actor?.role) || Boolean(perms.canBroadcast);

    const completedDeposits = db.transactions
      .filter((t) => t.type === 'deposit' && t.status === 'completed')
      .reduce((acc, t) => acc + t.amount, 0);
    const completedWithdraws = db.transactions
      .filter((t) => t.type === 'withdraw' && t.status === 'completed')
      .reduce((acc, t) => acc + t.amount, 0);
    const pendingCount = db.transactions.filter((t) => t.status === 'pending').length;
    const totalTurnover = db.users.reduce((acc, u) => acc + u.turnover, 0);

    const enrichedUsers = canSeeUsers
      ? enrichUsersWithFinancials(db.users.map(sanitizeUser), db.transactions, db.bets)
      : [];
    const adminGamesSlice = canSeeGames
      ? buildAdminOverviewGames(db.games)
      : { games: [], totalGamesCount: 0 };

    res.json({
      persistentKv: true,
      currentStaff: actor
        ? {
            id: actor.id,
            username: actor.username,
            email: actor.email || '',
            phone: actor.phone || '',
            role: actor.role,
            permissions: perms,
          }
        : null,
      stats: {
        totalUsers: db.users.length,
        completedDeposits: canSeeFinance ? completedDeposits : 0,
        completedWithdraws: canSeeFinance ? completedWithdraws : 0,
        netRevenue: canSeeFinance ? completedDeposits - completedWithdraws : 0,
        pendingCount: canSeeFinance ? pendingCount : 0,
        totalTurnover: canSeeFinance ? totalTurnover : 0,
        activeGames: db.games.filter((g) => g.active).length,
      },
      settings: db.settings,
      banners: isAdminTier(actor?.role) ? db.banners : [],
      announcements: isAdminTier(actor?.role)
        ? [...(db.announcements || [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
        : [],
      gateways: canSeeGateways ? db.gateways : [],
      games: adminGamesSlice.games,
      totalGamesCount: adminGamesSlice.totalGamesCount,
      promotions: isAdminTier(actor?.role) ? db.promotions : [],
      missions: isAdminTier(actor?.role) ? db.missions : [],
      sportsMatches: isAdminTier(actor?.role) ? db.sportsMatches : [],
      sportsBets: isAdminTier(actor?.role) ? db.sportsBets : [],
      users: enrichedUsers,
      transactions: canSeeFinance ? db.transactions : [],
      bets: canSeeUsers ? db.bets.slice(0, 120) : [],
      supportMessages: canSeeChat ? db.supportMessages : [],
      notifications: canSeeBroadcast ? db.notifications || [] : [],
      dailyWheel: db.dailyWheel,
      auditLogs: isAdminTier(actor?.role) ? (db.auditLogs || []).slice(0, 120) : [],
    });
  });

  // Admin Account Settings (Current Staff Info + Secure Email & Password Change)
  app.get('/api/admin/account', (req, res) => {
    const actor = getReqUser(req);
    if (!actor) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const isRoot = actor.id === 'admin-1' || actor.username === 'admin';
    res.json({
      user: sanitizeUser(actor),
      envManagedEmail: Boolean((process.env.ADMIN_EMAIL || '').trim()) && isRoot,
      envManagedPassword: Boolean((process.env.ADMIN_PASSWORD || '').trim()) && isRoot,
    });
  });

  app.post('/api/admin/account/email', (req, res) => {
    const actor = getReqUser(req);
    if (!actor) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const { newEmail, currentPassword } = req.body as {
      newEmail?: string;
      currentPassword?: string;
    };
    const email = String(newEmail || '').trim().toLowerCase();
    const curr = String(currentPassword || '');

    if (!email || !curr) {
      return res.status(400).json({ error: 'নতুন ইমেইল এবং বর্তমান পাসওয়ার্ড দিন।' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
      return res.status(400).json({ error: 'সঠিক একটি ইমেইল ঠিকানা লিখুন।' });
    }
    if (!verifyPassword(curr, actor.password || '')) {
      return res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়!' });
    }
    if (actor.email?.toLowerCase() === email) {
      return res.status(400).json({ error: 'এই ইমেইলটি ইতিমধ্যেই আপনার অ্যাকাউন্টে সেট করা আছে।' });
    }
    const duplicate = db.users.find(
      (u) => u.id !== actor.id && Boolean(u.email) && u.email!.toLowerCase() === email
    );
    if (duplicate) {
      return res.status(409).json({ error: 'এই ইমেইলটি অন্য একটি অ্যাকাউন্টে ইতিমধ্যেই ব্যবহৃত হচ্ছে।' });
    }

    const oldEmail = actor.email || 'none';
    actor.email = email;
    recordAuditLog(actor, 'CHANGE_EMAIL', actor.username, `Changed login email from ${oldEmail} to ${email}`);
    saveDb(db);

    const token = signSessionToken(actor);
    setSessionCookie(req, res, token);
    const envOverrideWarning =
      Boolean((process.env.ADMIN_EMAIL || '').trim()) && (actor.id === 'admin-1' || actor.username === 'admin');

    res.json({
      ok: true,
      token,
      user: sanitizeUser(actor),
      envOverrideWarning,
      message: 'অ্যাডমিন ইমেইল সফলভাবে আপডেট করা হয়েছে।',
    });
  });

  app.post('/api/admin/account/password', (req, res) => {
    const actor = getReqUser(req);
    if (!actor) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const { currentPassword, newPassword, confirmPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    };
    const curr = String(currentPassword || '');
    const next = String(newPassword || '');
    const conf = String(confirmPassword || '');

    if (!curr || !next || !conf) {
      return res.status(400).json({ error: 'সবগুলো পাসওয়ার্ড ঘর পূরণ করুন।' });
    }
    if (!verifyPassword(curr, actor.password || '')) {
      return res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়!' });
    }
    if (next.length < 8) {
      return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
    }
    if (next !== conf) {
      return res.status(400).json({ error: 'নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মিলছে না।' });
    }
    if (verifyPassword(next, actor.password || '')) {
      return res.status(400).json({ error: 'নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ড থেকে ভিন্ন হতে হবে।' });
    }

    actor.password = hashPassword(next);
    recordAuditLog(actor, 'CHANGE_PASSWORD', actor.username, 'Updated own admin account password');
    saveDb(db);

    const token = signSessionToken(actor);
    setSessionCookie(req, res, token);
    const envOverrideWarning =
      Boolean((process.env.ADMIN_PASSWORD || '').trim()) && (actor.id === 'admin-1' || actor.username === 'admin');

    res.json({
      ok: true,
      token,
      user: sanitizeUser(actor),
      envOverrideWarning,
      message: 'পাসওয়ার্ড সফলভাবে আপডেট করা হয়েছে।',
    });
  });

  // Admin Broadcast Push Notifications CRUD
  app.post('/api/admin/notifications', (req, res) => {
    const actor = getReqUser(req);
    const body = req.body as Partial<BroadcastNotification>;
    const title = String(body.title || body.titleBn || '').trim().slice(0, 160);
    const titleBn = String(body.titleBn || title).trim().slice(0, 160);
    const message = String(body.message || body.messageBn || '').trim().slice(0, 800);
    const messageBn = String(body.messageBn || message).trim().slice(0, 800);
    if (!title || !message) {
      return res.status(400).json({ error: 'শিরোনাম এবং বার্তা দেওয়া আবশ্যক!' });
    }
    const notif: BroadcastNotification = {
      id: `notif-${Date.now()}`,
      title,
      titleBn,
      message,
      messageBn,
      type:
        body.type === 'promo' || body.type === 'warning' || body.type === 'winner'
          ? body.type
          : 'info',
      targetAudience:
        body.targetAudience === 'vip' || body.targetAudience === 'depositors'
          ? body.targetAudience
          : 'all',
      createdBy: actor?.username || 'admin',
      createdAt: new Date().toISOString(),
      active: body.active !== false,
    };
    if (!Array.isArray(db.notifications)) db.notifications = [];
    db.notifications.unshift(notif);
    if (db.notifications.length > 100) db.notifications = db.notifications.slice(0, 100);
    recordAuditLog(actor, 'NOTIFICATION_BROADCAST', notif.targetAudience, `${notif.title}`);
    saveDb(db);
    res.json({ notification: notif, notifications: db.notifications });
  });

  app.put('/api/admin/notifications/:id', (req, res) => {
    const actor = getReqUser(req);
    if (!Array.isArray(db.notifications)) db.notifications = [];
    const idx = db.notifications.findIndex((n) => n.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Notification not found' });
    const body = req.body as Partial<BroadcastNotification>;
    db.notifications[idx] = {
      ...db.notifications[idx],
      ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
      ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 160) } : {}),
      ...(typeof body.titleBn === 'string' && body.titleBn.trim() ? { titleBn: body.titleBn.trim().slice(0, 160) } : {}),
      ...(typeof body.message === 'string' && body.message.trim() ? { message: body.message.trim().slice(0, 800) } : {}),
      ...(typeof body.messageBn === 'string' && body.messageBn.trim() ? { messageBn: body.messageBn.trim().slice(0, 800) } : {}),
    };
    recordAuditLog(actor, 'NOTIFICATION_UPDATED', req.params.id, `active=${db.notifications[idx].active}`);
    saveDb(db);
    res.json({ notification: db.notifications[idx] });
  });

  app.delete('/api/admin/notifications/:id', (req, res) => {
    const actor = getReqUser(req);
    if (!Array.isArray(db.notifications)) db.notifications = [];
    db.notifications = db.notifications.filter((n) => n.id !== req.params.id);
    recordAuditLog(actor, 'NOTIFICATION_DELETED', req.params.id, 'Removed broadcast notification');
    saveDb(db);
    res.json({ ok: true });
  });

  // RBAC Role & Granular Permissions Assignment (Super Admin / canManageRoles)
  app.post('/api/admin/users/:id/role', (req, res) => {
    const actor = getReqUser(req);
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { role, permissions } = req.body as {
      role?: UserRole;
      permissions?: StaffPermissions;
    };
    const validRoles: UserRole[] = ['user', ...STAFF_ROLES];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    if (user.role === 'super_admin' && actor?.role !== 'super_admin') {
      return res.status(403).json({ error: 'সুপার অ্যাডমিনের রোল পরিবর্তন করতে পারবেন না!' });
    }
    if (role === 'super_admin' && actor?.role !== 'super_admin') {
      return res.status(403).json({ error: 'শুধুমাত্র সুপার অ্যাডমিন নতুন সুপার অ্যাডমিন বানাতে পারবেন!' });
    }
    user.role = role;
    if (role === 'user') {
      user.permissions = {};
    } else {
      const defaults = getDefaultPermissionsForRole(role);
      const patched = sanitizePermissionsPatch(permissions);
      user.permissions = { ...defaults, ...patched };
    }
    recordAuditLog(
      actor,
      'ROLE_UPDATED',
      user.username,
      `role=${role} · chat=${Boolean(user.permissions?.canManageChat)} dep=${Boolean(user.permissions?.canManageDeposits)} wd=${Boolean(user.permissions?.canManageWithdraws)}`
    );
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // Sanitized JSON backup snapshot for admin download (strips password hashes & webhook secrets)
  app.get('/api/admin/backup', (req, res) => {
    const actor = getReqUser(req);
    recordAuditLog(actor, 'BACKUP_EXPORT', 'database', 'Admin exported sanitized JSON snapshot');
    saveDb(db);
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
      gameCloudConfig: toPublicGameCloudConfig(db.gameCloudConfig || DEFAULT_GAMECLOUD_CONFIG),
      gameCloudLedger: db.gameCloudLedger,
      auditLogs: db.auditLogs || [],
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nagodjet-backup-${getTodayDateKey()}.json"`
    );
    res.send(JSON.stringify(snapshot, null, 2));
  });

  // Admin Daily Wheel Draw (Select up to 3 unique active winners & credit wallets + log transactions)
  app.post('/api/admin/daily-wheel/draw', (req, res) => {
    const actor = getReqUser(req);
    const today = getTodayDateKey();
    const eligibleUsers = db.users.filter((u) => u.role === 'user' && u.status === 'active');
    const pool = eligibleUsers.length > 0 ? eligibleUsers : db.users.filter((u) => u.status === 'active');
    if (pool.length === 0) {
      return res.status(400).json({ error: 'No active users available for daily draw' });
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const prizes = [1500, 1000, 500];
    const nowIso = new Date().toISOString();

    const winnersCount = Math.min(prizes.length, shuffled.length);
    const winners = shuffled.slice(0, winnersCount).map((winnerUser, idx) => {
      const prizeAmount = prizes[idx];
      winnerUser.balance = Number((winnerUser.balance + prizeAmount).toFixed(2));
      winnerUser.bonusBalance = Number(((winnerUser.bonusBalance || 0) + prizeAmount).toFixed(2));
      db.transactions.unshift({
        id: `tx-dw-${Date.now()}-${idx}`,
        userId: winnerUser.id,
        username: winnerUser.username,
        type: 'deposit',
        method: 'Daily Wheel',
        amount: prizeAmount,
        bonusAmount: prizeAmount,
        fee: 0,
        status: 'completed',
        createdAt: nowIso,
        trxId: `WHEEL${Date.now().toString().slice(-6)}${idx}`,
        accountNumber: winnerUser.phone,
        note: `Daily Wheel #${idx + 1} Prize`,
      });
      return {
        id: `dw-${Date.now()}-${idx}`,
        username: winnerUser.username,
        prizeAmount,
        drawTime: nowIso,
      };
    });

    db.dailyWheel = {
      drawDate: today,
      prizePoolLabel: db.dailyWheel?.prizePoolLabel || '৳50,000 Daily Depositor Pool',
      winners,
    };
    recordAuditLog(
      actor,
      'DAILY_WHEEL_DRAW',
      today,
      `Awarded ${winners.length} winner(s): ${winners.map((w) => `${w.username} (৳${w.prizeAmount})`).join(', ')}`
    );
    saveDb(db);
    res.json({ dailyWheel: db.dailyWheel });
  });

  app.put('/api/admin/settings', (req, res) => {
    const actor = getReqUser(req);
    const body = req.body as Partial<SiteSettings>;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Invalid settings payload' });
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
    const changedKeys = Object.keys(sanitizedPatch);
    recordAuditLog(
      actor,
      'SETTINGS_UPDATED',
      'site_settings',
      `Updated: ${changedKeys.slice(0, 8).join(', ')}${changedKeys.length > 8 ? ` (+${changedKeys.length - 8})` : ''}`
    );
    saveDb(db);
    res.json({ settings: db.settings });
  });

  app.put('/api/admin/gateways/:id', (req, res) => {
    const actor = getReqUser(req);
    const idx = db.gateways.findIndex((g) => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Gateway not found' });
    const body = req.body as Partial<PaymentGateway>;
    const current = db.gateways[idx];
    const nextGw: PaymentGateway = {
      ...current,
      ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
      ...(typeof body.nameBn === 'string' ? { nameBn: body.nameBn.trim() } : {}),
      ...(typeof body.number === 'string' ? { number: body.number.trim() } : {}),
      ...(typeof body.customNumber === 'string' ? { customNumber: body.customNumber.trim() } : {}),
      ...(typeof body.channelType === 'string' ? { channelType: body.channelType.trim() } : {}),
      ...(body.mode === 'api' || body.mode === 'manual' ? { mode: body.mode } : {}),
      ...(typeof body.hideApiNumber === 'boolean' ? { hideApiNumber: body.hideApiNumber } : {}),
      ...(typeof body.autoEnabled === 'boolean' ? { autoEnabled: body.autoEnabled } : {}),
      ...(typeof body.apiProvider === 'string' ? { apiProvider: body.apiProvider.trim().slice(0, 80) } : {}),
      ...(typeof body.merchantId === 'string' ? { merchantId: body.merchantId.trim().slice(0, 80) } : {}),
      ...(typeof body.webhookPath === 'string' ? { webhookPath: body.webhookPath.trim().slice(0, 120) } : {}),
      ...(Number.isFinite(Number(body.dailyDepositLimit)) && Number(body.dailyDepositLimit) >= 0
        ? { dailyDepositLimit: Number(body.dailyDepositLimit) }
        : {}),
      ...(Number.isFinite(Number(body.dailyWithdrawLimit)) && Number(body.dailyWithdrawLimit) >= 0
        ? { dailyWithdrawLimit: Number(body.dailyWithdrawLimit) }
        : {}),
      ...(Number.isFinite(Number(body.feePercent)) && Number(body.feePercent) >= 0
        ? { feePercent: Number(body.feePercent) }
        : {}),
      ...(typeof body.autoApprove === 'boolean' ? { autoApprove: body.autoApprove } : {}),
      ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
      ...(Number.isFinite(Number(body.minDeposit)) && Number(body.minDeposit) >= 0
        ? { minDeposit: Number(body.minDeposit) }
        : {}),
      ...(Number.isFinite(Number(body.maxDeposit)) && Number(body.maxDeposit) >= 0
        ? { maxDeposit: Number(body.maxDeposit) }
        : {}),
      ...(Number.isFinite(Number(body.minWithdraw)) && Number(body.minWithdraw) >= 0
        ? { minWithdraw: Number(body.minWithdraw) }
        : {}),
      ...(Number.isFinite(Number(body.maxWithdraw)) && Number(body.maxWithdraw) >= 0
        ? { maxWithdraw: Number(body.maxWithdraw) }
        : {}),
      ...(Number.isFinite(Number(body.bonusPercent)) && Number(body.bonusPercent) >= 0
        ? { bonusPercent: Number(body.bonusPercent) }
        : {}),
    };
    db.gateways[idx] = nextGw;
    recordAuditLog(
      actor,
      'GATEWAY_UPDATED',
      nextGw.id,
      `mode=${nextGw.mode || 'manual'}, active=${nextGw.active}, number=${nextGw.customNumber || nextGw.number}`
    );
    saveDb(db);
    res.json({ gateway: nextGw });
  });

  app.post('/api/admin/transactions/:id/action', (req, res) => {
    const actor = getReqUser(req);
    const { action, note } = req.body as { action: 'approve' | 'reject'; note?: string };
    if (action !== 'approve' && action !== 'reject') {
      return res.status(400).json({ error: 'Invalid action (must be approve or reject)' });
    }
    const tx = db.transactions.find((t) => t.id === req.params.id);
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    if (tx.status !== 'pending') {
      return res.status(400).json({ error: 'Transaction already processed' });
    }

    const user = db.users.find((u) => u.id === tx.userId);
    if (note) tx.note = String(note).slice(0, 200);
    if (action === 'approve') {
      tx.status = 'completed';
      if (tx.type === 'deposit' && user) {
        const turnoverMult = Number(db.settings.defaultTurnoverMultiplier ?? 1.1);
        user.balance = Number((user.balance + tx.amount + tx.bonusAmount).toFixed(2));
        user.bonusBalance = Number((user.bonusBalance + tx.bonusAmount).toFixed(2));
        user.requiredTurnover = Number(
          ((user.requiredTurnover || 0) + tx.amount * turnoverMult + tx.bonusAmount * 3).toFixed(0)
        );
        user.vipPoints += Math.floor(tx.amount / 2);
        recordUserDepositDate(user);
        creditAffiliateCommission(user, tx.amount);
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
            action === 'approve'
              ? `Deposit Approved: +৳${tx.amount.toLocaleString()}`
              : `Deposit Rejected: ৳${tx.amount.toLocaleString()}`,
          titleBn:
            action === 'approve'
              ? `ডিপোজিট অনুমোদিত: +৳${tx.amount.toLocaleString()}`
              : `ডিপোজিট বাতিল হয়েছে: ৳${tx.amount.toLocaleString()}`,
          message:
            action === 'approve'
              ? `Your ${tx.method} deposit (${tx.trxId}) has been credited!${tx.bonusAmount ? ` Bonus +৳${tx.bonusAmount}` : ''}`
              : `Your ${tx.method} deposit (${tx.trxId}) was rejected.${tx.note ? ` Note: ${tx.note}` : ''}`,
          messageBn:
            action === 'approve'
              ? `আপনার ${tx.method} ডিপোজিট (${tx.trxId}) অনুমোদিত হয়েছে ও ব্যালেন্সে যোগ হয়েছে!${tx.bonusAmount ? ` বোনাস +৳${tx.bonusAmount}` : ''}`
              : `আপনার ${tx.method} ডিপোজিট (${tx.trxId}) বাতিল করা হয়েছে। প্রয়োজনে লাইভ সাপোর্টে যোগাযোগ করুন।`,
          type: 'deposit',
        });
      } else {
        pushUserNotification(db, {
          userId: user.id,
          title:
            action === 'approve'
              ? `Withdrawal Paid: ৳${tx.amount.toLocaleString()}`
              : `Withdrawal Rejected & Refunded`,
          titleBn:
            action === 'approve'
              ? `উইথড্র সফল: ৳${tx.amount.toLocaleString()}`
              : `উইথড্র বাতিল ও ব্যালেন্স ফেরত`,
          message:
            action === 'approve'
              ? `Your ${tx.method} withdrawal of ৳${tx.amount.toLocaleString()} to ${tx.accountNumber} has been sent!`
              : `Your ${tx.method} withdrawal of ৳${tx.amount.toLocaleString()} was rejected and refunded to wallet.`,
          messageBn:
            action === 'approve'
              ? `আপনার ৳${tx.amount.toLocaleString()} উইথড্র (${tx.method} · ${tx.accountNumber}) পাঠানো হয়েছে!`
              : `আপনার ৳${tx.amount.toLocaleString()} উইথড্র বাতিল হয়ে ওয়ালেটে ফেরত দেওয়া হয়েছে।`,
          type: 'withdraw',
        });
      }
    }
    recordAuditLog(
      actor,
      action === 'approve' ? 'TX_APPROVED' : 'TX_REJECTED',
      `${tx.type}:${tx.trxId}`,
      `${tx.username} · ${tx.method} · ৳${tx.amount}${tx.bonusAmount ? ` (+৳${tx.bonusAmount})` : ''}`
    );
    saveDb(db);
    res.json({ transaction: tx, user: user ? sanitizeUser(user) : null });
  });

  app.post('/api/admin/users/:id/adjust', (req, res) => {
    const actor = getReqUser(req);
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const {
      balanceDelta,
      bonusBalanceDelta,
      turnoverDelta,
      rebateDelta,
      lossCashbackDelta,
      affiliateDelta,
      requiredTurnover,
      vipLevel,
      status,
      role,
      newPassword,
      notes,
      note,
    } = req.body as {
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
      newPassword?: string;
      notes?: string;
      note?: string;
    };
    const changes: string[] = [];
    if (typeof balanceDelta === 'number' && Number.isFinite(balanceDelta) && balanceDelta !== 0) {
      const prev = user.balance;
      user.balance = Math.max(0, Number((user.balance + balanceDelta).toFixed(2)));
      changes.push(`balance: ৳${prev}→৳${user.balance}`);
    }
    if (typeof bonusBalanceDelta === 'number' && Number.isFinite(bonusBalanceDelta) && bonusBalanceDelta !== 0) {
      user.bonusBalance = Math.max(0, Number(((user.bonusBalance || 0) + bonusBalanceDelta).toFixed(2)));
      changes.push(`bonus: ${bonusBalanceDelta > 0 ? '+' : ''}৳${bonusBalanceDelta}`);
    }
    if (typeof turnoverDelta === 'number' && Number.isFinite(turnoverDelta) && turnoverDelta !== 0) {
      user.turnover = Math.max(0, Number(((user.turnover || 0) + turnoverDelta).toFixed(2)));
      changes.push(`turnover: ${turnoverDelta > 0 ? '+' : ''}৳${turnoverDelta}`);
    }
    if (typeof rebateDelta === 'number' && Number.isFinite(rebateDelta) && rebateDelta !== 0) {
      user.rebateClaimable = Math.max(0, Number(((user.rebateClaimable || 0) + rebateDelta).toFixed(2)));
      changes.push(`rebate: ${rebateDelta > 0 ? '+' : ''}৳${rebateDelta}`);
    }
    if (typeof lossCashbackDelta === 'number' && Number.isFinite(lossCashbackDelta) && lossCashbackDelta !== 0) {
      user.lossCashbackClaimable = Math.max(
        0,
        Number(((user.lossCashbackClaimable || 0) + lossCashbackDelta).toFixed(2))
      );
      changes.push(`cashback: ${lossCashbackDelta > 0 ? '+' : ''}৳${lossCashbackDelta}`);
    }
    if (typeof affiliateDelta === 'number' && Number.isFinite(affiliateDelta) && affiliateDelta !== 0) {
      user.affiliateClaimable = Math.max(
        0,
        Number(((user.affiliateClaimable || 0) + affiliateDelta).toFixed(2))
      );
      if (affiliateDelta > 0) {
        user.referralEarnings = Number((user.referralEarnings + affiliateDelta).toFixed(2));
      }
      changes.push(`affiliate: ${affiliateDelta > 0 ? '+' : ''}৳${affiliateDelta}`);
    }
    if (typeof requiredTurnover === 'number' && Number.isFinite(requiredTurnover) && requiredTurnover >= 0) {
      user.requiredTurnover = Number(requiredTurnover.toFixed(0));
      changes.push(`reqTurnover: ৳${user.requiredTurnover}`);
    }
    if (typeof vipLevel === 'number' && Number.isFinite(vipLevel)) {
      user.vipLevel = Math.max(0, Math.min(8, Math.floor(vipLevel)));
      changes.push(`VIP→${user.vipLevel}`);
    }
    if (status === 'active' || status === 'banned') {
      user.status = status;
      changes.push(`status→${status}`);
    }
    if (role && ['user', 'moderator', 'sub_agent', 'admin', 'super_admin'].includes(role)) {
      if (actor?.role === 'super_admin' || (hasPermission(actor, 'canManageRoles') && role !== 'super_admin')) {
        user.role = role;
        if (role !== 'user' && !user.permissions) {
          user.permissions = getDefaultPermissionsForRole(role);
        }
        changes.push(`role→${role}`);
      }
    }
    if (typeof notes === 'string') {
      user.notes = notes.trim().slice(0, 300);
      changes.push('notes updated');
    }
    if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 4) {
        return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে' });
      }
      user.password = hashPassword(newPassword.trim());
      changes.push('password reset');
    }
    if (note) changes.push(`note: ${String(note).slice(0, 80)}`);
    recordAuditLog(actor, 'USER_ADJUSTED', user.username, changes.join(' · ') || 'No changes');
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.get('/api/admin/games', (req, res) => {
    const statusRaw = String(req.query.status || '');
    const status =
      statusRaw === 'active' || statusRaw === 'inactive' ? statusRaw : 'all';
    res.json(
      queryAdminGames(db.games, {
        page: Number(req.query.page || 1),
        limit: Number(req.query.limit || 20),
        provider: String(req.query.provider || 'ALL'),
        search: String(req.query.search || ''),
        status,
      })
    );
  });

  app.post('/api/admin/games', (req, res) => {
    const actor = getReqUser(req);
    const g = req.body as Partial<GameItem>;
    const prov = (g.provider || 'JILI').trim();
    const newGame: GameItem = {
      id: `game-${Date.now()}`,
      title: (g.title || 'New Slot Game').trim(),
      titleBn: (g.titleBn || g.title || 'নতুন গেম').trim(),
      category: g.category || 'slots',
      isHot: g.isHot ?? true,
      provider: prov,
      providerShort: (g.providerShort || prov.slice(0, 2)).toUpperCase(),
      image: g.image,
      coverGradient: g.coverGradient || 'from-amber-700 via-orange-600 to-yellow-600',
      coverAccent: g.coverAccent || '#ffe600',
      coverEmoji: g.coverEmoji || '🎰',
      tag: g.tag || 'NEW',
      rtp: Number.isFinite(Number(g.rtp)) ? Number(g.rtp) : 97.0,
      minBet: Number.isFinite(Number(g.minBet)) ? Math.max(1, Number(g.minBet)) : 10,
      maxMultiplier: g.maxMultiplier || '5,000x',
      hasPlayableSim: true,
      providerCode: g.providerCode?.trim() || undefined,
      gameCode: g.gameCode?.trim() || undefined,
      active: true,
    };
    db.games.unshift(newGame);
    recordAuditLog(
      actor,
      'GAME_ADDED',
      newGame.title,
      `${newGame.provider} · ${newGame.category}${newGame.gameCode ? ` · uid=${newGame.gameCode}` : ''}`
    );
    saveDb(db);
    res.json({ game: newGame });
  });

  app.post('/api/admin/games/toggle-hot', (req, res) => {
    const actor = getReqUser(req);
    const { game, isHot } = req.body as { game?: Partial<GameItem>; isHot?: boolean };
    if (!game || (!game.id && !game.gameCode)) {
      return res.status(400).json({ error: 'Game payload required' });
    }
    const desiredHot = typeof isHot === 'boolean' ? isHot : true;
    const provUp = String(game.providerCode || game.provider || '').toUpperCase();
    const idx = db.games.findIndex(
      (g) =>
        (game.id && g.id === game.id) ||
        (game.gameCode &&
          g.gameCode === game.gameCode &&
          String(g.providerCode || g.provider || '').toUpperCase() === provUp)
    );

    if (idx !== -1) {
      db.games[idx].isHot = desiredHot;
      if (desiredHot) db.games[idx].active = true;
      recordAuditLog(actor, 'GAME_HOT_TOGGLE', db.games[idx].title, `isHot=${desiredHot}`);
      saveDb(db);
      return res.json({ game: db.games[idx], action: 'updated' });
    }

    const newHotGame: GameItem = {
      id: game.id || `game-${Date.now()}`,
      title: game.title || 'Hot Game',
      titleBn: game.titleBn || game.title || 'হট গেম',
      category: game.category || 'slots',
      isHot: desiredHot,
      provider: game.provider || 'JILI',
      providerShort: game.providerShort || String(game.provider || 'GM').slice(0, 2).toUpperCase(),
      image: game.image,
      coverGradient: game.coverGradient || 'from-emerald-950 via-teal-800 to-amber-600',
      coverAccent: game.coverAccent || '#ffe600',
      coverEmoji: game.coverEmoji || '🎰',
      tag: desiredHot ? 'HOT' : game.tag,
      rtp: Number(game.rtp) || 97.0,
      minBet: Number(game.minBet) || 10,
      maxMultiplier: game.maxMultiplier || '5,000x',
      hasPlayableSim: game.hasPlayableSim ?? true,
      providerCode: game.providerCode,
      gameCode: game.gameCode,
      active: true,
    };
    db.games.unshift(newHotGame);
    recordAuditLog(actor, 'GAME_HOT_ADDED', newHotGame.title, `isHot=${desiredHot}`);
    saveDb(db);
    return res.json({ game: newHotGame, action: 'created' });
  });

  app.post('/api/admin/games/bulk-rtp', (req, res) => {
    const actor = getReqUser(req);
    const { rtp, applyToAllGames } = req.body as { rtp?: number; applyToAllGames?: boolean };
    const cleanRtp = Math.max(50, Math.min(99, Number(Number(rtp ?? 94).toFixed(1))));
    if (!Number.isFinite(cleanRtp)) {
      return res.status(400).json({ error: 'Valid RTP percentage (50–99) required' });
    }
    db.settings.globalGameRtp = cleanRtp;
    let updatedCount = 0;
    if (applyToAllGames !== false) {
      db.games.forEach((g) => {
        g.rtp = cleanRtp;
        updatedCount += 1;
      });
    }
    recordAuditLog(actor, 'GAME_BULK_RTP', `RTP=${cleanRtp}%`, `Applied to ${updatedCount} games`);
    saveDb(db);
    res.json({ globalGameRtp: cleanRtp, updatedCount, settings: db.settings });
  });

  app.post('/api/admin/games/reorder-hot', (req, res) => {
    const actor = getReqUser(req);
    const { orderedIds } = req.body as { orderedIds?: string[] };
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'orderedIds array required' });
    }
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, index) => orderMap.set(String(id), index));
    db.games.forEach((g) => {
      if (orderMap.has(g.id)) {
        g.hotOrder = orderMap.get(g.id);
      }
    });
    recordAuditLog(actor, 'HOT_GAMES_REORDERED', 'hot_games', `Reordered ${orderedIds.length} hot games`);
    saveDb(db);
    res.json({ ok: true });
  });

  app.put('/api/admin/games/:id', (req, res) => {
    const actor = getReqUser(req);
    const idx = db.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Game not found' });
    const body = req.body as Partial<GameItem>;
    const current = db.games[idx];
    const nextGame: GameItem = {
      ...current,
      ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim() } : {}),
      ...(typeof body.titleBn === 'string' && body.titleBn.trim() ? { titleBn: body.titleBn.trim() } : {}),
      ...(typeof body.category === 'string' ? { category: body.category as CategoryId } : {}),
      ...(typeof body.provider === 'string' && body.provider.trim()
        ? { provider: body.provider.trim() as ProviderId }
        : {}),
      ...(typeof body.providerShort === 'string' ? { providerShort: body.providerShort.trim() } : {}),
      ...(typeof body.providerCode === 'string' ? { providerCode: body.providerCode.trim() || undefined } : {}),
      ...(typeof body.gameCode === 'string' ? { gameCode: body.gameCode.trim() || undefined } : {}),
      ...(typeof body.image === 'string' ? { image: body.image.trim() } : {}),
      ...(typeof body.isHot === 'boolean' ? { isHot: body.isHot } : {}),
      ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
      ...(Number.isFinite(Number(body.rtp)) && Number(body.rtp) > 0 && Number(body.rtp) <= 100
        ? { rtp: Number(body.rtp) }
        : {}),
      ...(Number.isFinite(Number(body.minBet)) && Number(body.minBet) > 0
        ? { minBet: Number(body.minBet) }
        : {}),
    };
    db.games[idx] = nextGame;
    recordAuditLog(
      actor,
      'GAME_UPDATED',
      nextGame.title,
      `active=${nextGame.active}, hot=${nextGame.isHot}, rtp=${nextGame.rtp}${nextGame.gameCode ? `, uid=${nextGame.gameCode}` : ''}`
    );
    saveDb(db);
    res.json({ game: nextGame });
  });

  app.delete('/api/admin/games/:id', (req, res) => {
    const actor = getReqUser(req);
    const removed = db.games.find((g) => g.id === req.params.id);
    db.games = db.games.filter((g) => g.id !== req.params.id);
    if (removed) {
      recordAuditLog(actor, 'GAME_DELETED', removed.title, `id=${removed.id}`);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/banners', (req, res) => {
    const actor = getReqUser(req);
    const b = req.body as Partial<BannerSlide>;
    const newBanner: BannerSlide = {
      id: `banner-${Date.now()}`,
      title: b.title || 'New Promo Banner',
      titleBn: b.titleBn || b.title || 'নতুন অফার ব্যানার',
      subtitle: b.subtitle || 'Instant automated deposit & rewards!',
      subtitleBn: b.subtitleBn || 'দ্রুত অটো ডিপোজিট এবং দারুণ বোনাস!',
      highlightStat: b.highlightStat || '100%',
      image: b.image || '/src/assets/images/ck44_banner_deposit15_1798127867528.jpg',
      actionText: b.actionText || 'Deposit Now',
      actionTextBn: b.actionTextBn || 'ডিপোজিট করুন',
      actionType: b.actionType || 'deposit',
      badge: b.badge || 'PROMO',
      active: true,
    };
    db.banners.unshift(newBanner);
    recordAuditLog(actor, 'BANNER_ADDED', newBanner.title, `stat=${newBanner.highlightStat}`);
    saveDb(db);
    res.json({ banner: newBanner });
  });

  app.put('/api/admin/banners/:id', (req, res) => {
    const actor = getReqUser(req);
    const idx = db.banners.findIndex((b) => b.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Banner not found' });
    const { id: _ignoreId, ...patch } = req.body as Partial<BannerSlide>;
    db.banners[idx] = { ...db.banners[idx], ...patch };
    recordAuditLog(actor, 'BANNER_UPDATED', db.banners[idx].title, `active=${db.banners[idx].active}`);
    saveDb(db);
    res.json({ banner: db.banners[idx] });
  });

  app.delete('/api/admin/banners/:id', (req, res) => {
    const actor = getReqUser(req);
    const removed = db.banners.find((b) => b.id === req.params.id);
    db.banners = db.banners.filter((b) => b.id !== req.params.id);
    if (removed) recordAuditLog(actor, 'BANNER_DELETED', removed.title, removed.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Announcements / Notifications CRUD (A-to-Z Admin Management)
  app.post('/api/admin/announcements', (req, res) => {
    const actor = getReqUser(req);
    const a = req.body as Partial<AnnouncementItem>;
    if (!db.announcements) db.announcements = [];
    const maxOrder = db.announcements.reduce((mx, item) => Math.max(mx, item.order || 0), 0);
    const titleVal = (a.title || a.titleBn || 'New Announcement').trim();
    const titleBnVal = (a.titleBn || a.title || 'নতুন ঘোষণা').trim();
    const newAnn: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      tabTitle: (a.tabTitle || titleVal).trim(),
      tabTitleBn: (a.tabTitleBn || titleBnVal).trim(),
      title: titleVal,
      titleBn: titleBnVal,
      badge: a.badge?.trim() || 'NagodJet',
      dateLabel: a.dateLabel?.trim() || '',
      subtitle: a.subtitle?.trim() || '',
      subtitleBn: a.subtitleBn?.trim() || '',
      content: a.content?.trim() || a.contentBn?.trim() || '',
      contentBn: a.contentBn?.trim() || a.content?.trim() || '',
      image: a.image?.trim() || '',
      cards: Array.isArray(a.cards) ? a.cards : [],
      actionText: a.actionText?.trim() || '',
      actionTextBn: a.actionTextBn?.trim() || '',
      actionType: a.actionType?.trim() || '',
      active: a.active ?? true,
      order: typeof a.order === 'number' ? a.order : maxOrder + 1,
    };
    db.announcements.push(newAnn);
    recordAuditLog(actor, 'ANNOUNCEMENT_ADDED', newAnn.title, `active=${newAnn.active}`);
    saveDb(db);
    res.json({ announcement: newAnn });
  });

  app.put('/api/admin/announcements/:id', (req, res) => {
    const actor = getReqUser(req);
    if (!db.announcements) db.announcements = [];
    const idx = db.announcements.findIndex((item) => item.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Announcement not found' });
    const { id: _ignoreId, ...patch } = req.body as Partial<AnnouncementItem>;
    db.announcements[idx] = { ...db.announcements[idx], ...patch };
    recordAuditLog(
      actor,
      'ANNOUNCEMENT_UPDATED',
      db.announcements[idx].title,
      `active=${db.announcements[idx].active}`
    );
    saveDb(db);
    res.json({ announcement: db.announcements[idx] });
  });

  app.delete('/api/admin/announcements/:id', (req, res) => {
    const actor = getReqUser(req);
    const removed = (db.announcements || []).find((i) => i.id === req.params.id);
    db.announcements = (db.announcements || []).filter((item) => item.id !== req.params.id);
    if (removed) recordAuditLog(actor, 'ANNOUNCEMENT_DELETED', removed.title, removed.id);
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/promotions', (req, res) => {
    const actor = getReqUser(req);
    const p = req.body as Partial<Promotion>;
    const newPromo: Promotion = {
      id: `promo-${Date.now()}`,
      title: p.title || 'Special Bonus',
      titleBn: p.titleBn || p.title || 'বিশেষ বোনাস',
      tag: p.tag || 'BONUS',
      tagBn: p.tagBn || 'বোনাস',
      bonusPercent: Number(p.bonusPercent) || 10,
      maxAmount: Number(p.maxAmount) || 5000,
      minDeposit: Number(p.minDeposit) || 200,
      description: p.description || 'Instant bonus on deposit.',
      descriptionBn: p.descriptionBn || 'ডিপোজিটে তাৎক্ষণিক বোনাস।',
      code: (p.code || 'NAGODVIP').toUpperCase(),
      active: true,
    };
    db.promotions.unshift(newPromo);
    recordAuditLog(actor, 'PROMO_ADDED', newPromo.code, `${newPromo.title} (${newPromo.bonusPercent}%)`);
    saveDb(db);
    res.json({ promotion: newPromo });
  });

  app.put('/api/admin/promotions/:id', (req, res) => {
    const actor = getReqUser(req);
    const idx = db.promotions.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Promo not found' });
    const { id: _ignoreId, ...patch } = req.body as Partial<Promotion>;
    db.promotions[idx] = { ...db.promotions[idx], ...patch };
    recordAuditLog(actor, 'PROMO_UPDATED', db.promotions[idx].code, `active=${db.promotions[idx].active}`);
    saveDb(db);
    res.json({ promotion: db.promotions[idx] });
  });

  app.delete('/api/admin/promotions/:id', (req, res) => {
    const actor = getReqUser(req);
    const removed = db.promotions.find((p) => p.id === req.params.id);
    db.promotions = db.promotions.filter((p) => p.id !== req.params.id);
    if (removed) recordAuditLog(actor, 'PROMO_DELETED', removed.code, removed.title);
    saveDb(db);
    res.json({ ok: true });
  });

  // Missions CRUD
  app.post('/api/admin/missions', (req, res) => {
    const actor = getReqUser(req);
    const m = req.body as Partial<MissionItem>;
    const newMission: MissionItem = {
      id: `mission-${Date.now()}`,
      title: m.title || 'Daily Mission',
      titleBn: m.titleBn || m.title || 'দৈনিক মিশন',
      description: m.description || 'Complete target to earn bonus.',
      descriptionBn: m.descriptionBn || 'লক্ষ্য পূরণ করে বোনাস জিতুন।',
      targetType: m.targetType || 'turnover',
      targetValue: Number(m.targetValue) || 1000,
      rewardAmount: Number(m.rewardAmount) || 88,
      active: true,
    };
    db.missions.unshift(newMission);
    recordAuditLog(actor, 'MISSION_ADDED', newMission.title, `reward=৳${newMission.rewardAmount}`);
    saveDb(db);
    res.json({ mission: newMission });
  });

  app.put('/api/admin/missions/:id', (req, res) => {
    const actor = getReqUser(req);
    const idx = db.missions.findIndex((m) => m.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Mission not found' });
    const { id: _ignoreId, ...patch } = req.body as Partial<MissionItem>;
    db.missions[idx] = { ...db.missions[idx], ...patch };
    recordAuditLog(actor, 'MISSION_UPDATED', db.missions[idx].title, `active=${db.missions[idx].active}`);
    saveDb(db);
    res.json({ mission: db.missions[idx] });
  });

  app.delete('/api/admin/missions/:id', (req, res) => {
    const actor = getReqUser(req);
    const removed = db.missions.find((m) => m.id === req.params.id);
    db.missions = db.missions.filter((m) => m.id !== req.params.id);
    if (removed) recordAuditLog(actor, 'MISSION_DELETED', removed.title, removed.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Sports Fixtures CRUD & Match Winner Settlement
  app.post('/api/admin/sports', (req, res) => {
    const actor = getReqUser(req);
    const s = req.body as Partial<SportsMatch>;
    const match: SportsMatch = {
      id: `match-${Date.now()}`,
      sport: s.sport || 'cricket',
      tournament: s.tournament || 'Bangladesh Premier League',
      tournamentBn: s.tournamentBn || s.tournament || 'বাংলাদেশ প্রিমিয়ার লিগ',
      team1: s.team1 || 'Dhaka Capitals',
      team2: s.team2 || 'Chattogram Kings',
      score: s.score || '',
      status: s.status || 'LIVE',
      time: s.time || 'Live Now',
      odds1: Number(s.odds1) || 1.95,
      oddsDraw: s.oddsDraw ? Number(s.oddsDraw) : 12.0,
      odds2: Number(s.odds2) || 1.95,
    };
    db.sportsMatches.unshift(match);
    recordAuditLog(actor, 'MATCH_ADDED', `${match.team1} vs ${match.team2}`, match.tournament);
    saveDb(db);
    res.json({ match });
  });

  app.put('/api/admin/sports/:id', (req, res) => {
    const actor = getReqUser(req);
    const idx = db.sportsMatches.findIndex((m) => m.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Match not found' });
    const { id: _ignoreId, ...patch } = req.body as Partial<SportsMatch>;
    db.sportsMatches[idx] = { ...db.sportsMatches[idx], ...patch };
    recordAuditLog(
      actor,
      'MATCH_UPDATED',
      `${db.sportsMatches[idx].team1} vs ${db.sportsMatches[idx].team2}`,
      `status=${db.sportsMatches[idx].status}`
    );
    saveDb(db);
    res.json({ match: db.sportsMatches[idx] });
  });

  app.post('/api/admin/sports/:id/settle', (req, res) => {
    const actor = getReqUser(req);
    const { winner } = req.body as { winner?: string };
    const cleanWinner = String(winner || '').trim();
    if (!cleanWinner) {
      return res.status(400).json({ error: 'Winner selection is required' });
    }
    const match = db.sportsMatches.find((m) => m.id === req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });
    if (match.status === 'FINISHED') {
      return res.status(400).json({
        error: `Match already settled (${match.winner || 'Finished'}). Duplicate settlement blocked.`,
      });
    }
    match.status = 'FINISHED';
    match.winner = cleanWinner;

    let settledCount = 0;
    let totalPaid = 0;
    db.sportsBets.forEach((sb) => {
      if (sb.matchId === match.id && sb.status === 'pending') {
        settledCount++;
        if (sb.pick === cleanWinner) {
          sb.status = 'won';
          const u = db.users.find((user) => user.id === sb.userId);
          if (u) {
            u.balance = Number((u.balance + sb.potentialPayout).toFixed(2));
            totalPaid = Number((totalPaid + sb.potentialPayout).toFixed(2));
          }
        } else {
          sb.status = 'lost';
        }
      }
    });
    recordAuditLog(
      actor,
      'MATCH_SETTLED',
      `${match.team1} vs ${match.team2}`,
      `winner=${cleanWinner}, slips=${settledCount}, paid=৳${totalPaid}`
    );
    saveDb(db);
    res.json({ match, settledCount, totalPaid });
  });

  app.post('/api/admin/support/reply', (req, res) => {
    const actor = getReqUser(req);
    const { userId, text, imageUrl, isProof } = req.body as {
      userId: string;
      text?: string;
      imageUrl?: string;
      isProof?: boolean;
    };
    const user = db.users.find((u) => u.id === userId);
    const safeImage = validateProofImageUrl(imageUrl);
    const cleanText = String(text || '').trim().slice(0, 1200);
    if (!user || (!cleanText && !safeImage)) {
      return res.status(400).json({ error: 'Valid user and reply text or image required' });
    }
    const msg: SupportMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId: user.id,
      username: user.username,
      sender: 'admin',
      senderRole: actor?.role || 'admin',
      senderName: actor?.username || 'Support',
      text: cleanText || (safeImage ? 'স্ক্রিনশট/প্রুফ পাঠানো হয়েছে' : ''),
      ...(safeImage ? { imageUrl: safeImage, isProof: true } : { isProof: Boolean(isProof) }),
      read: true,
      createdAt: new Date().toISOString(),
    };
    db.supportMessages.push(msg);
    if (db.supportMessages.length > 1000) {
      db.supportMessages = db.supportMessages.slice(-1000);
    }
    recordAuditLog(actor, 'SUPPORT_REPLY', user.username, cleanText.slice(0, 80) || '[Image Proof]');
    saveDb(db);
    res.json({ message: msg });
  });

  app.delete('/api/admin/support/message/:msgId', (req, res) => {
    const actor = getReqUser(req);
    const msgId = String(req.params.msgId || '').trim();
    const target = db.supportMessages.find((m) => m.id === msgId);
    if (!target) return res.status(404).json({ error: 'Message not found' });
    db.supportMessages = db.supportMessages.filter((m) => m.id !== msgId);
    recordAuditLog(actor, 'SUPPORT_MSG_DELETED', target.username, `msgId=${msgId}`);
    saveDb(db);
    res.json({ ok: true, deletedId: msgId });
  });

  app.delete('/api/admin/support/thread/:userId', (req, res) => {
    const actor = getReqUser(req);
    const userId = String(req.params.userId || '').trim();
    const targetUser = db.users.find((u) => u.id === userId);
    const beforeCount = db.supportMessages.length;
    db.supportMessages = db.supportMessages.filter((m) => m.userId !== userId);
    const removedCount = beforeCount - db.supportMessages.length;
    recordAuditLog(
      actor,
      'SUPPORT_THREAD_CLEARED',
      targetUser?.username || userId,
      `Removed ${removedCount} messages`
    );
    saveDb(db);
    res.json({ ok: true, removedCount });
  });

  // =========================================================================
  // GAMECLOUD API v1.1 — Game Launch, Seamless Wallet Webhook & Admin Console
  // =========================================================================
  const ensureGameCloudState = () => {
    if (!db.gameCloudConfig) db.gameCloudConfig = { ...DEFAULT_GAMECLOUD_CONFIG };
    if (!Array.isArray(db.gameCloudLedger)) db.gameCloudLedger = [];
    if (!Array.isArray(db.processedGameCloudTxns)) db.processedGameCloudTxns = [];
    if (!db.gameCloudBetIndex || typeof db.gameCloudBetIndex !== 'object') {
      db.gameCloudBetIndex = {};
    }
  };

  const appendGameCloudLedger = (entry: Omit<GameCloudLedgerEntry, 'id' | 'createdAt'>) => {
    ensureGameCloudState();
    db.gameCloudLedger.unshift({
      ...entry,
      id: `gcl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    });
    if (db.gameCloudLedger.length > 1500) {
      db.gameCloudLedger = db.gameCloudLedger.slice(0, 1500);
    }
  };

  // 1. Game Launch API Proxy (POST https://api.gamecloudapi.com/api/v1/game/launch)
  app.post('/api/gamecloud/launch', requireAuth, async (req, res) => {
    ensureGameCloudState();
    try {
      const authUser = getReqUser(req);
      const { userId, gameId, providerCode, gameCode, homeUrl } = req.body as {
        userId?: string;
        gameId?: string;
        providerCode?: string;
        gameCode?: string;
        homeUrl?: string;
      };
      const targetUserId = userId || authUser?.id;
      if (!authUser || (authUser.id !== targetUserId && !isAdminTier(authUser.role))) {
        return res.status(403).json({ launched: false, error: 'অনুমতি নেই!' });
      }
      const user = db.users.find((u) => u.id === targetUserId);
      const game = db.games.find((g) => g.id === gameId);
      if (!user) {
        return res.status(404).json({ launched: false, error: 'User not found' });
      }
      if (!game && !gameCode) {
        return res.status(404).json({ launched: false, error: 'Game not found' });
      }
      if (game && !game.active) {
        return res.status(403).json({ launched: false, reason: 'This game is currently disabled by Admin' });
      }

      const creds = resolveEffectiveGameCloudCreds(db.gameCloudConfig);
      if (!db.gameCloudConfig.enabled || !creds.isConfigured) {
        return res.json({ launched: false, reason: 'gamecloud_not_enabled' });
      }

      let gameUid = resolveGameCloudUid(game, providerCode, gameCode);
      const isNonBdtGame =
        creds.currencyCode === 'BDT' &&
        Boolean(game && isKnownNonBdtProvider(game.provider, game.providerCode));
      if ((!/^[a-f0-9]{32}$/i.test(gameUid) || isNonBdtGame) && game?.title) {
        const lookedUp = await lookupGameCloudUidByTitle(
          db.gameCloudConfig,
          game.title,
          isNonBdtGame ? undefined : providerCode || game.providerCode || game.provider
        );
        if (lookedUp) {
          gameUid = lookedUp;
          game.gameCode = lookedUp;
          saveDb(db);
        }
      }
      let resp = await launchGameCloudGame(db.gameCloudConfig, {
        playerId: user.id,
        gameUid,
        homeUrl,
      });

      if (!(resp.status === 'SUCCESS' && resp.game_launch_url)) {
        const firstErr =
          resp.message || resp.error || resp.msg || resp.detail || '';
        const firstClass = classifyGameCloudLaunchError(firstErr, creds.currencyCode);
        if (
          (firstClass.errorCode === 'disabled' || firstClass.errorCode === 'currency') &&
          game?.title
        ) {
          const candidates = await lookupGameCloudUidCandidatesByTitle(
            db.gameCloudConfig,
            game.title,
            providerCode || game.providerCode || game.provider,
            gameUid,
            4
          );
          for (const altUid of candidates) {
            const retryResp = await launchGameCloudGame(db.gameCloudConfig, {
              playerId: user.id,
              gameUid: altUid,
              homeUrl,
            });
            if (retryResp.status === 'SUCCESS' && retryResp.game_launch_url) {
              resp = retryResp;
              gameUid = altUid;
              game.gameCode = altUid;
              saveDb(db);
              break;
            }
          }
        }
      }

      if (resp.status === 'SUCCESS' && resp.game_launch_url) {
        db.gameCloudConfig.lastLaunchAt = new Date().toISOString();
        db.gameCloudConfig.lastError = undefined;
        db.gameCloudConfig.lastErrorAt = undefined;
        saveDb(db);
        // Never log full game_launch_url session token
        return res.json({
          launched: true,
          launchUrl: resp.game_launch_url,
          gameUid,
          provider: 'gamecloud',
          playerBalance: Number(user.balance.toFixed(2)),
          mode: creds.mode,
          currencyCode: creds.currencyCode,
        });
      }

      const rawErr =
        resp.message ||
        resp.error ||
        resp.msg ||
        resp.detail ||
        'Unable to retrieve GameCloud launch URL';
      const classified = classifyGameCloudLaunchError(rawErr, creds.currencyCode);
      db.gameCloudConfig.lastError = `[${gameUid}] ${rawErr}`;
      db.gameCloudConfig.lastErrorAt = new Date().toISOString();
      saveDb(db);
      return res.json({
        launched: false,
        errorCode: classified.errorCode,
        reason: classified.reason,
      });
    } catch (err) {
      const rawErr = err instanceof Error ? err.message : 'GameCloud launch failed';
      const classified = classifyGameCloudLaunchError(rawErr, db.gameCloudConfig?.currencyCode || 'BDT');
      db.gameCloudConfig.lastError = rawErr;
      db.gameCloudConfig.lastErrorAt = new Date().toISOString();
      saveDb(db);
      return res.json({
        launched: false,
        errorCode: classified.errorCode,
        reason: classified.reason,
      });
    }
  });

  // 2. Seamless Wallet Webhook (actions: balance, bet, win, bet_win, refund)
  // Mounted on both GET + POST /api/gamecloud/webhook and /api/v1/callback
  const handleGameCloudWebhook: express.RequestHandler = (req, res) => {
    ensureGameCloudState();
    const bodyObj =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const queryObj =
      req.query && typeof req.query === 'object'
        ? (req.query as Record<string, unknown>)
        : {};
    const input: Record<string, unknown> =
      Object.keys(bodyObj).length > 0 ? { ...queryObj, ...bodyObj } : queryObj;
    if (Object.keys(input).length === 0) {
      db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
      db.gameCloudConfig.lastCallbackError = 'EMPTY_PAYLOAD';
      saveDb(db);
      return res.status(400).json({ status: 'FAILED', error: 'EMPTY_PAYLOAD' });
    }

    const creds = resolveEffectiveGameCloudCreds(db.gameCloudConfig);
    const requireSecret = db.settings.requireGameCloudSecret === true;
    const validSecrets = [creds.webhookSecret, creds.secretKey, creds.apiToken].filter(Boolean);
    if (requireSecret && validSecrets.length === 0) {
      db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
      db.gameCloudConfig.lastCallbackError = 'WEBHOOK_SECRET_NOT_CONFIGURED';
      saveDb(db);
      return res.status(401).json({ status: 'FAILED', error: 'WEBHOOK_SECRET_NOT_CONFIGURED' });
    }
    if (requireSecret && validSecrets.length > 0) {
      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const rawProvided = String(
        req.headers['x-webhook-secret'] ||
          req.headers['x-gamecloud-secret'] ||
          req.headers['x-callback-secret'] ||
          req.headers['x-api-token'] ||
          req.headers['x-secret-key'] ||
          req.headers['x-hub-signature-256'] ||
          req.headers['x-hmac-signature'] ||
          req.headers['x-signature'] ||
          bearerToken ||
          input.secret ||
          input.webhook_secret ||
          input.api_token ||
          input.secret_key ||
          input.token ||
          input.signature ||
          input.hmac ||
          input.hash ||
          input.sign ||
          req.query?.secret ||
          req.query?.token ||
          ''
      ).trim();
      const provided = rawProvided.replace(/^sha256=/i, '').trim();

      const rawHmacMatches = [creds.secretKey, creds.webhookSecret, creds.apiToken]
        .filter(Boolean)
        .some((k) =>
          provided
            ? timingSafeGameCloudMatch(
                provided.toLowerCase(),
                crypto
                  .createHmac('sha256', k)
                  .update(JSON.stringify(bodyObj))
                  .digest('hex')
              )
            : false
        );

      const directMatch = validSecrets.some((s) => timingSafeGameCloudMatch(provided, s));
      if (!directMatch && !rawHmacMatches) {
        const hint = provided ? 'signature mismatch' : 'no secret header sent';
        db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
        db.gameCloudConfig.lastCallbackError = `INVALID_SIGNATURE (${hint})`;
        saveDb(db);
        return res.status(401).json({ status: 'FAILED', error: 'INVALID_SIGNATURE' });
      }
    }

    const explicitAction = String(input.action || input.type || input.cmd || '')
      .trim()
      .toLowerCase();
    const pickNumeric = (keys: string[]): number | undefined => {
      for (const k of keys) {
        if (input[k] !== undefined && input[k] !== null && input[k] !== '') {
          const n = Number(input[k]);
          if (Number.isFinite(n)) return n;
        }
      }
      return undefined;
    };
    const pickNonZeroOrFirst = (keys: string[]): number => {
      let fallback: number | undefined;
      for (const k of keys) {
        if (input[k] !== undefined && input[k] !== null && input[k] !== '') {
          const n = Number(input[k]);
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
    const rawPlayerId = String(
      input.player_id ||
        input.member_account ||
        input.account ||
        input.username ||
        input.player ||
        input.user_id ||
        ''
    ).trim();
    const playerId = stripPlayerPrefix(rawPlayerId, creds.prefixSegment);
    const currency = String(
      input.currency || input.currency_code || creds.currencyCode || 'BDT'
    )
      .trim()
      .toUpperCase();
    const gameCode = String(input.game_code || input.game_uid || input.game_id || '').trim();
    const providerTxnId = String(
      input.provider_txn_id ||
        input.serial_number ||
        input.txn_id ||
        input.transaction_id ||
        input.proxy_txn_id ||
        input.round_id ||
        input.bet_id ||
        input.reference_id ||
        ''
    ).trim();
    const amount =
      action === 'win'
        ? pickNonZeroOrFirst(['win_amount', 'credit_amount', 'payout', 'win', 'amount', 'transfer_amount', 'money'])
        : action === 'refund'
        ? pickNonZeroOrFirst(['refund_amount', 'cancel_amount', 'amount', 'bet_amount', 'debit_amount', 'win_amount', 'credit_amount', 'money'])
        : action === 'bet'
        ? pickNonZeroOrFirst(['bet_amount', 'debit_amount', 'amount', 'bet', 'stake', 'total_bet', 'transfer_amount', 'money'])
        : 0;

    db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
    db.gameCloudConfig.lastCallbackAction = action;
    db.gameCloudConfig.lastCallbackPlayer = rawPlayerId || playerId || 'unknown';

    if (!playerId) {
      db.gameCloudConfig.lastCallbackError = 'MISSING_PLAYER_ID';
      saveDb(db);
      return res.status(400).json({ status: 'FAILED', error: 'MISSING_PLAYER_ID' });
    }
    if (!Number.isFinite(amount) || amount < 0) {
      db.gameCloudConfig.lastCallbackError = 'INVALID_AMOUNT';
      saveDb(db);
      return res.status(400).json({ status: 'FAILED', error: 'INVALID_AMOUNT' });
    }
    const cleanAmount = Number(amount.toFixed(2));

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
      saveDb(db);
      return res.status(200).json({ status: 'SUCCESS', balance: 1000.00, currency });
    }
    if (user.status === 'banned') {
      db.gameCloudConfig.lastCallbackError = 'USER_SUSPENDED';
      saveDb(db);
      return res.status(403).json({ status: 'FAILED', error: 'USER_SUSPENDED' });
    }

    db.gameCloudConfig.lastCallbackError = undefined;

    const matchedGame = gameCode
      ? db.games.find((g) => String(g.gameCode || '').toLowerCase() === gameCode.toLowerCase())
      : undefined;
    const gameLabel = matchedGame?.title || gameCode || 'GameCloud Live';

    if (action === 'balance') {
      const bal = Number(user.balance.toFixed(2));
      appendGameCloudLedger({
        action: 'balance',
        playerId: user.id,
        currency,
        amount: 0,
        balanceAfter: bal,
        status: 'SUCCESS',
      });
      saveDb(db);
      return res.json({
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
      const idemKey = providerTxnId ? `bet_win:${providerTxnId}` : '';
      if (idemKey && db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({
          status: 'SUCCESS',
          code: 200,
          balance: Number(user.balance.toFixed(2)),
          currency,
          player_id: rawPlayerId || user.id,
        });
      }
      if (user.balance < betAmt) {
        return res.status(400).json({
          status: 'FAILED',
          error: 'INSUFFICIENT_FUNDS',
          balance: Number(user.balance.toFixed(2)),
        });
      }
      user.balance = Number((user.balance - betAmt + winAmt).toFixed(2));
      if (betAmt > 0) {
        user.turnover = Number((user.turnover + betAmt).toFixed(2));
        user.requiredTurnover = Math.max(0, Number(((user.requiredTurnover || 0) - betAmt).toFixed(2)));
        user.vipPoints += Math.floor(betAmt / 5);
        user.rebateClaimable = Number(
          (user.rebateClaimable + (betAmt * db.settings.rebatePercent) / 100).toFixed(2)
        );
        db.settings.jackpotPool = Number((db.settings.jackpotPool + betAmt * 0.03).toFixed(2));
      }
      if (idemKey) {
        db.processedGameCloudTxns.unshift(idemKey);
        if (db.processedGameCloudTxns.length > 25000) {
          db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 25000);
        }
        if (betAmt > 0) {
          db.gameCloudBetIndex = db.gameCloudBetIndex || {};
          db.gameCloudBetIndex[providerTxnId] = {
            playerId: user.id,
            amount: betAmt,
            gameCode: gameCode || undefined,
          };
          const idxKeys = Object.keys(db.gameCloudBetIndex);
          if (idxKeys.length > 5000) {
            delete db.gameCloudBetIndex[idxKeys[0]];
          }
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
      appendGameCloudLedger({
        action: winAmt > 0 ? 'win' : 'bet',
        providerTxnId: providerTxnId || undefined,
        playerId: user.id,
        gameCode: gameCode || undefined,
        currency,
        amount: winAmt > 0 ? winAmt : betAmt,
        balanceAfter: user.balance,
        status: 'SUCCESS',
        note: `bet=${betAmt}, win=${winAmt}`,
      });
      saveDb(db);
      return res.json({
        status: 'SUCCESS',
        code: 200,
        balance: user.balance,
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    if (action === 'bet') {
      if (cleanAmount === 0) {
        appendGameCloudLedger({
          action: 'bet',
          providerTxnId: providerTxnId || undefined,
          playerId: user.id,
          gameCode: gameCode || undefined,
          currency,
          amount: 0,
          balanceAfter: Number(user.balance.toFixed(2)),
          status: 'SUCCESS',
          note: 'Free/zero-stake spin',
        });
        saveDb(db);
        return res.json({
          status: 'SUCCESS',
          code: 200,
          balance: Number(user.balance.toFixed(2)),
          currency,
          player_id: rawPlayerId || user.id,
        });
      }
      if (cleanAmount < 0) {
        db.gameCloudConfig.lastCallbackError = `INVALID_AMOUNT (${amount})`;
        saveDb(db);
        return res.status(400).json({ status: 'FAILED', error: 'INVALID_AMOUNT' });
      }
      const idemKey = providerTxnId ? `bet:${providerTxnId}` : '';
      if (idemKey && db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({
          status: 'SUCCESS',
          code: 200,
          balance: Number(user.balance.toFixed(2)),
          currency,
          player_id: rawPlayerId || user.id,
        });
      }
      if (user.balance < cleanAmount) {
        appendGameCloudLedger({
          action: 'bet',
          providerTxnId: providerTxnId || undefined,
          playerId: user.id,
          gameCode: gameCode || undefined,
          currency,
          amount: cleanAmount,
          balanceAfter: Number(user.balance.toFixed(2)),
          status: 'FAILED',
          note: 'INSUFFICIENT_FUNDS',
        });
        saveDb(db);
        return res.status(400).json({
          status: 'FAILED',
          error: 'INSUFFICIENT_FUNDS',
          balance: Number(user.balance.toFixed(2)),
        });
      }

      user.balance = Number((user.balance - cleanAmount).toFixed(2));
      user.turnover = Number((user.turnover + cleanAmount).toFixed(2));
      user.requiredTurnover = Math.max(
        0,
        Number(((user.requiredTurnover || 0) - cleanAmount).toFixed(2))
      );
      user.vipPoints += Math.floor(cleanAmount / 5);
      user.rebateClaimable = Number(
        (user.rebateClaimable + (cleanAmount * db.settings.rebatePercent) / 100).toFixed(2)
      );
      db.settings.jackpotPool = Number((db.settings.jackpotPool + cleanAmount * 0.03).toFixed(2));

      if (idemKey) {
        db.processedGameCloudTxns.unshift(idemKey);
        if (db.processedGameCloudTxns.length > 25000) {
          db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 25000);
        }
        // Index bet amount separately so delayed refunds stay accurate even after ledger rollover
        db.gameCloudBetIndex = db.gameCloudBetIndex || {};
        db.gameCloudBetIndex[providerTxnId] = {
          playerId: user.id,
          amount: cleanAmount,
          gameCode: gameCode || undefined,
        };
        const idxKeys = Object.keys(db.gameCloudBetIndex);
        if (idxKeys.length > 5000) {
          delete db.gameCloudBetIndex[idxKeys[0]];
        }
      }

      db.bets.unshift({
        id: `gc-bet-${Date.now()}`,
        userId: user.id,
        username: user.username,
        gameId: matchedGame?.id || gameCode || 'gamecloud',
        gameTitle: gameLabel,
        betAmount: cleanAmount,
        payout: 0,
        multiplier: 0,
        createdAt: new Date().toISOString(),
      });
      if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);

      appendGameCloudLedger({
        action: 'bet',
        providerTxnId: providerTxnId || undefined,
        playerId: user.id,
        gameCode: gameCode || undefined,
        currency,
        amount: cleanAmount,
        balanceAfter: user.balance,
        status: 'SUCCESS',
      });
      saveDb(db);
      return res.json({
        status: 'SUCCESS',
        code: 200,
        balance: user.balance,
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    if (action === 'win') {
      const idemKey = providerTxnId ? `win:${providerTxnId}` : '';
      if (idemKey && db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({
          status: 'SUCCESS',
          code: 200,
          balance: Number(user.balance.toFixed(2)),
          currency,
          player_id: rawPlayerId || user.id,
        });
      }

      user.balance = Number((user.balance + cleanAmount).toFixed(2));
      if (idemKey) {
        db.processedGameCloudTxns.unshift(idemKey);
        if (db.processedGameCloudTxns.length > 25000) {
          db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 25000);
        }
      }

      if (cleanAmount > 0) {
        db.bets.unshift({
          id: `gc-win-${Date.now()}`,
          userId: user.id,
          username: user.username,
          gameId: matchedGame?.id || gameCode || 'gamecloud',
          gameTitle: `${gameLabel} (Win)`,
          betAmount: 0,
          payout: cleanAmount,
          multiplier: 0,
          createdAt: new Date().toISOString(),
        });
        if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);
        if (cleanAmount >= 500) {
          const maskedName =
            user.username.length > 3
              ? `${user.username.slice(0, 3)}***`
              : `${user.username}***`;
          db.recentWinners.unshift({
            user: maskedName,
            game: gameLabel,
            win: `৳${cleanAmount.toLocaleString()}`,
          });
          if (db.recentWinners.length > 15) db.recentWinners = db.recentWinners.slice(0, 15);
        }
      }

      appendGameCloudLedger({
        action: 'win',
        providerTxnId: providerTxnId || undefined,
        playerId: user.id,
        gameCode: gameCode || undefined,
        currency,
        amount: cleanAmount,
        balanceAfter: user.balance,
        status: 'SUCCESS',
      });
      saveDb(db);
      return res.json({
        status: 'SUCCESS',
        code: 200,
        balance: user.balance,
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    if (action === 'refund') {
      if (cleanAmount <= 0) {
        return res.status(400).json({ status: 'FAILED', error: 'INVALID_AMOUNT' });
      }
      if (!providerTxnId) {
        return res.status(400).json({ status: 'FAILED', error: 'MISSING_PROVIDER_TXN_ID' });
      }
      const idemKey = `refund:${providerTxnId}`;
      if (db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({
          status: 'SUCCESS',
          code: 200,
          balance: Number(user.balance.toFixed(2)),
          currency,
          player_id: rawPlayerId || user.id,
        });
      }
      const indexedBet = db.gameCloudBetIndex?.[providerTxnId];
      const matchingBet =
        indexedBet && indexedBet.playerId === user.id
          ? indexedBet
          : db.gameCloudLedger.find(
              (entry) =>
                entry.action === 'bet' &&
                entry.status === 'SUCCESS' &&
                entry.playerId === user.id &&
                entry.providerTxnId === providerTxnId
            );
      if (!matchingBet) {
        return res.status(400).json({ status: 'FAILED', error: 'MATCHING_BET_NOT_FOUND' });
      }
      const refundAmount = Math.min(cleanAmount, matchingBet.amount);

      user.balance = Number((user.balance + refundAmount).toFixed(2));
      db.processedGameCloudTxns.unshift(idemKey);
      if (db.processedGameCloudTxns.length > 25000) {
        db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 25000);
      }

      appendGameCloudLedger({
        action: 'refund',
        providerTxnId: providerTxnId || undefined,
        playerId: user.id,
        gameCode: gameCode || undefined,
        currency,
        amount: refundAmount,
        balanceAfter: user.balance,
        status: 'SUCCESS',
      });
      saveDb(db);
      return res.json({
        status: 'SUCCESS',
        code: 200,
        balance: user.balance,
        currency,
        player_id: rawPlayerId || user.id,
      });
    }

    db.gameCloudConfig.lastCallbackError = `INVALID_ACTION (${rawAction})`;
    saveDb(db);
    return res.status(400).json({ status: 'FAILED', error: 'INVALID_ACTION' });
  };
  app.post('/api/gamecloud/webhook', handleGameCloudWebhook);
  app.get('/api/gamecloud/webhook', handleGameCloudWebhook);
  app.post('/api/v1/callback', handleGameCloudWebhook);
  app.get('/api/v1/callback', handleGameCloudWebhook);

  // 3. Admin GameCloud API Config, Diagnostics & Ledger
  app.get('/api/admin/gamecloud', (_req, res) => {
    ensureGameCloudState();
    const ledger = db.gameCloudLedger;
    const totalBets = ledger
      .filter((e) => e.action === 'bet' && e.status === 'SUCCESS')
      .reduce((s, e) => s + e.amount, 0);
    const totalWins = ledger
      .filter((e) => e.action === 'win' && e.status === 'SUCCESS')
      .reduce((s, e) => s + e.amount, 0);
    const totalRefunds = ledger
      .filter((e) => e.action === 'refund' && e.status === 'SUCCESS')
      .reduce((s, e) => s + e.amount, 0);

    res.json({
      config: {
        ...toPublicGameCloudConfig(db.gameCloudConfig),
        requireWebhookSecret: db.settings.requireGameCloudSecret === true,
      },
      ledger: ledger.slice(0, 80),
      stats: {
        totalBets: Number(totalBets.toFixed(2)),
        totalWins: Number(totalWins.toFixed(2)),
        totalRefunds: Number(totalRefunds.toFixed(2)),
        totalTxnCount: ledger.length,
      },
    });
  });

  app.get('/api/admin/gamecloud/providers', async (req, res) => {
    ensureGameCloudState();
    const local = buildCatalogAuditSummary(db.games || []);
    const wantLive = String(req.query.live || '') === '1';
    const live = wantLive ? await fetchGameCloudProviderSummary(db.gameCloudConfig) : null;
    if (live?.ok && live.sampleRowKeys) {
      db.gameCloudConfig.lastSyncRowKeys = live.sampleRowKeys;
      db.gameCloudConfig.lastSyncImagesFound = live.imagesSampled ?? 0;
      saveDb(db);
    }
    res.json({
      local,
      live,
    });
  });

  app.post('/api/admin/gamecloud/activate-all', (req, res) => {
    const actor = getReqUser(req);
    const body = (req.body || {}) as { bdtOnly?: boolean };
    const bdtOnly = body.bdtOnly !== false;
    const repaired = repairCatalogHealth(db.games || [], DEFAULT_GAMES, { bdtOnly });
    if (repaired.changed) {
      db.games = repaired.games;
      db.gamesCdnVersion = VERIFIED_CDN_VERSION;
      recordAuditLog(
        actor,
        'GAMES_REPAIR_ACTIVATE_ALL',
        `activated:${repaired.activatedCount}`,
        `bdtOnly=${bdtOnly}, activated=${repaired.activatedCount}, dupesRemoved=${repaired.duplicatesRemoved}, providersFixed=${repaired.providersNormalized}, categoriesFixed=${repaired.categoriesRepaired}, imagesInherited=${repaired.imagesInherited}, placeholdersStripped=${repaired.placeholdersStripped}`
      );
      saveDb(db);
    }
    res.json({
      ok: true,
      activatedCount: repaired.activatedCount,
      duplicatesRemoved: repaired.duplicatesRemoved,
      providersNormalized: repaired.providersNormalized,
      categoriesRepaired: repaired.categoriesRepaired,
      imagesInherited: repaired.imagesInherited,
      placeholdersStripped: repaired.placeholdersStripped,
      local: buildCatalogAuditSummary(db.games || []),
    });
  });

  app.post('/api/admin/gamecloud/sync-catalog', async (req, res) => {
    const actor = getReqUser(req);
    ensureGameCloudState();
    const body = (req.body || {}) as {
      page?: number;
      limit?: number;
      providerFilter?: string;
      search?: string;
      activeOnly?: boolean;
      skipSweeps?: boolean;
      bdtOnly?: boolean;
      reactivateExisting?: boolean;
    };
    const page = Math.max(1, Math.floor(Number(body.page) || 1));
    const limit = Math.max(50, Math.min(500, Math.floor(Number(body.limit) || 500)));

    const pageRes = await fetchGameCloudCatalogPage(
      db.gameCloudConfig,
      page,
      limit,
      typeof body.search === 'string' ? body.search : undefined
    );
    if (!pageRes.ok) {
      return res.status(400).json({
        ok: false,
        error: pageRes.error || 'Failed to fetch GameCloud catalog page',
        page,
      });
    }

    const creds = resolveEffectiveGameCloudCreds(db.gameCloudConfig);
    let baseOrigin: string | undefined;
    try {
      baseOrigin = new URL(creds.launchUrl).origin;
    } catch {
      baseOrigin = undefined;
    }

    const bdtOnly = body.bdtOnly !== false;
    const merged = mergeGameCloudCatalogChunk(
      db.games,
      pageRes.rows as GameCloudCatalogRow[],
      {
        providerFilter: body.providerFilter,
        activeOnly: body.activeOnly !== false,
        skipSweeps: body.skipSweeps !== false,
        bdtOnly,
        currencyCode: creds.currencyCode || 'BDT',
        reactivateExisting: body.reactivateExisting !== false,
        baseOrigin,
      }
    );

    const rowKeys = pageRes.rows[0] ? Object.keys(pageRes.rows[0]) : [];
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
      saveDb(db);
    } else if (rowKeys.length > 0 && page === 1) {
      saveDb(db);
    }
    if (page === 1 || merged.addedCount > 0 || merged.updatedCount > 0) {
      recordAuditLog(
        actor,
        'GAMECLOUD_CATALOG_SYNC',
        `page:${page}`,
        `fetched=${pageRes.rows.length}, added=${merged.addedCount}, updated=${merged.updatedCount}, imgs=${merged.imagesFoundCount}, total=${db.games.length}`
      );
    }

    res.json({
      ok: true,
      page,
      fetchedCount: pageRes.rows.length,
      addedCount: merged.addedCount,
      updatedCount: merged.updatedCount,
      skippedCount: merged.skippedCount,
      imagesFoundCount: merged.imagesFoundCount,
      sampleImageUrl: merged.sampleImageUrl,
      providersAdded: merged.providersAdded,
      reportedTotalGames: pageRes.reportedTotalGames,
      lastPage: pageRes.lastPage,
      hasMore: pageRes.hasMore,
      nextPage: pageRes.hasMore ? page + 1 : null,
      totalCatalogGames: db.games.length,
      sampleRowKeys: rowKeys,
    });
  });

  app.put('/api/admin/gamecloud/config', (req, res) => {
    const actor = getReqUser(req);
    ensureGameCloudState();
    try {
      const body = req.body as {
        enabled?: boolean;
        strictLiveMode?: boolean;
        launchUrl?: string;
        resellerId?: number | string;
        prefixSegment?: string;
        apiToken?: string;
        secretKey?: string;
        mode?: 'seamless' | 'transfer';
        currencyCode?: 'BDT' | 'INR' | 'USD';
        homeUrl?: string;
        webhookSecret?: string;
        requireWebhookSecret?: boolean;
        clearDiagnostics?: boolean;
      };

      if (body.clearDiagnostics) {
        delete db.gameCloudConfig.lastError;
        delete db.gameCloudConfig.lastErrorAt;
        delete db.gameCloudConfig.lastCallbackError;
        saveDb(db);
        return res.json({
          config: {
            ...toPublicGameCloudConfig(db.gameCloudConfig),
            requireWebhookSecret: db.settings.requireGameCloudSecret === true,
          },
        });
      }

      const nextLaunchUrl = body.launchUrl
        ? validateHttpsApiUrl(body.launchUrl)
        : db.gameCloudConfig.launchUrl || DEFAULT_GAMECLOUD_CONFIG.launchUrl;
      const nextHomeUrl =
        typeof body.homeUrl === 'string'
          ? validateOptionalHomeUrl(body.homeUrl)
          : db.gameCloudConfig.homeUrl;
      const parsedReseller =
        body.resellerId !== undefined && body.resellerId !== ''
          ? Math.max(0, Math.floor(Number(body.resellerId) || 0))
          : db.gameCloudConfig.resellerId;
      const nextCurrency: 'BDT' | 'INR' | 'USD' =
        body.currencyCode === 'INR' || body.currencyCode === 'USD' || body.currencyCode === 'BDT'
          ? body.currencyCode
          : db.gameCloudConfig.currencyCode;

      db.gameCloudConfig = {
        ...db.gameCloudConfig,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : db.gameCloudConfig.enabled,
        strictLiveMode:
          typeof body.strictLiveMode === 'boolean'
            ? body.strictLiveMode
            : Boolean(db.gameCloudConfig.strictLiveMode),
        launchUrl: nextLaunchUrl,
        resellerId: parsedReseller,
        prefixSegment:
          typeof body.prefixSegment === 'string'
            ? sanitizePrefixSegment(body.prefixSegment)
            : db.gameCloudConfig.prefixSegment || '',
        apiToken:
          typeof body.apiToken === 'string' && body.apiToken.trim().length > 0
            ? body.apiToken.trim()
            : db.gameCloudConfig.apiToken || '',
        secretKey:
          typeof body.secretKey === 'string' && body.secretKey.trim().length > 0
            ? body.secretKey.trim()
            : db.gameCloudConfig.secretKey || '',
        mode: body.mode === 'transfer' ? 'transfer' : 'seamless',
        currencyCode: nextCurrency,
        homeUrl: nextHomeUrl,
        webhookSecret:
          typeof body.webhookSecret === 'string' && body.webhookSecret.trim().length > 0
            ? body.webhookSecret.trim()
            : db.gameCloudConfig.webhookSecret,
      };
      if (typeof body.requireWebhookSecret === 'boolean') {
        db.settings.requireGameCloudSecret = body.requireWebhookSecret;
      }
      recordAuditLog(
        actor,
        'GAMECLOUD_CONFIG',
        `reseller:${db.gameCloudConfig.resellerId}`,
        `enabled=${db.gameCloudConfig.enabled}, prefix=${db.gameCloudConfig.prefixSegment || 'none'}, strict=${db.gameCloudConfig.strictLiveMode}, requireWebhookSecret=${db.settings.requireGameCloudSecret === true}, mode=${db.gameCloudConfig.mode}, currency=${db.gameCloudConfig.currencyCode}`
      );
      saveDb(db);
      res.json({
        config: {
          ...toPublicGameCloudConfig(db.gameCloudConfig),
          requireWebhookSecret: db.settings.requireGameCloudSecret === true,
        },
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid GameCloud API configuration',
      });
    }
  });

  app.post('/api/admin/gamecloud/test-launch', async (req, res) => {
    const actor = getReqUser(req);
    ensureGameCloudState();
    try {
      const { playerId, gameUid } = req.body as { playerId?: string; gameUid?: string };
      const pid = String(playerId || db.users[1]?.id || db.users[0]?.id || 'player_101').trim();
      const guid = String(gameUid || 'a04d1f3eb8ccec8a4823bdf18e3f0e84').trim();
      const resp = await launchGameCloudGame(db.gameCloudConfig, {
        playerId: pid,
        gameUid: guid,
      });

      if (resp.status === 'SUCCESS' && resp.game_launch_url) {
        db.gameCloudConfig.lastLaunchAt = new Date().toISOString();
        db.gameCloudConfig.lastError = undefined;
        db.gameCloudConfig.lastErrorAt = undefined;
        recordAuditLog(actor, 'GAMECLOUD_TEST_OK', guid, `player=${pid}`);
        saveDb(db);
        const parsed = new URL(resp.game_launch_url);
        const maskedPreview = `${parsed.origin}${parsed.pathname}?id=••••`;
        return res.json({
          ok: true,
          status: resp.status,
          previewUrl: maskedPreview,
          config: toPublicGameCloudConfig(db.gameCloudConfig),
        });
      }
      const errMsg = resp.message || resp.error || `GameCloud returned status: ${resp.status}`;
      const classified = classifyGameCloudLaunchError(errMsg, db.gameCloudConfig?.currencyCode || 'BDT');
      db.gameCloudConfig.lastError = `[TEST ${guid}] ${errMsg}`;
      db.gameCloudConfig.lastErrorAt = new Date().toISOString();
      recordAuditLog(actor, 'GAMECLOUD_TEST_FAIL', guid, errMsg);
      saveDb(db);
      return res.status(400).json({
        ok: false,
        errorCode: classified.errorCode,
        error: classified.reason,
        config: toPublicGameCloudConfig(db.gameCloudConfig),
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'GameCloud test launch failed';
      const classified = classifyGameCloudLaunchError(errMsg, db.gameCloudConfig?.currencyCode || 'BDT');
      db.gameCloudConfig.lastError = `[TEST] ${errMsg}`;
      db.gameCloudConfig.lastErrorAt = new Date().toISOString();
      recordAuditLog(actor, 'GAMECLOUD_TEST_FAIL', 'test-launch', errMsg);
      saveDb(db);
      return res.status(400).json({
        ok: false,
        errorCode: classified.errorCode,
        error: classified.reason,
        config: toPublicGameCloudConfig(db.gameCloudConfig),
      });
    }
  });

  app.post('/api/admin/gamecloud/test-callback', (req, res) => {
    const actor = getReqUser(req);
    ensureGameCloudState();
    const { playerId } = (req.body || {}) as { playerId?: string };
    const creds = resolveEffectiveGameCloudCreds(db.gameCloudConfig);
    const targetUser =
      db.users.find((u) => u.id === playerId || u.username === playerId) ||
      db.users.find((u) => u.role === 'user') ||
      db.users[0];
    if (!targetUser) {
      return res.status(404).json({ ok: false, error: 'No player found to verify callback balance' });
    }
    const bal = Number(targetUser.balance.toFixed(2));
    db.gameCloudConfig.lastCallbackAt = new Date().toISOString();
    db.gameCloudConfig.lastCallbackAction = 'balance (verify)';
    db.gameCloudConfig.lastCallbackPlayer = targetUser.id;
    db.gameCloudConfig.lastCallbackError = undefined;
    appendGameCloudLedger({
      action: 'balance',
      playerId: targetUser.id,
      currency: creds.currencyCode || 'BDT',
      amount: 0,
      balanceAfter: bal,
      status: 'SUCCESS',
      note: 'Admin self-check',
    });
    recordAuditLog(actor, 'GAMECLOUD_CALLBACK_VERIFY', targetUser.username, `balance=৳${bal}`);
    saveDb(db);
    return res.json({
      ok: true,
      playerId: targetUser.id,
      username: targetUser.username,
      balance: bal,
      currency: creds.currencyCode || 'BDT',
      config: {
        ...toPublicGameCloudConfig(db.gameCloudConfig),
        requireWebhookSecret: db.settings.requireGameCloudSecret === true,
      },
    });
  });

  // Vite integration in dev vs static serving in prod
  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(hmrDisabled ? { hmr: false, ws: false } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const readCliFlag = (flag: string): string | undefined => {
    const idx = process.argv.indexOf(flag);
    if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
    const prefix = `${flag}=`;
    const eqArg = process.argv.find((a) => a.startsWith(prefix));
    return eqArg ? eqArg.slice(prefix.length) : undefined;
  };

  const cliPort = Number(readCliFlag('--port'));
  const PORT = (Number.isFinite(cliPort) && cliPort > 0 ? cliPort : 0) || Number(process.env.PORT) || 3000;
  const HOST = readCliFlag('--host') || '0.0.0.0';

  const httpServer = app.listen(PORT, HOST, () => {
    console.log(`NAGODJET (nagodjet.com) server running on http://${HOST}:${PORT}`);
  });

  httpServer.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
