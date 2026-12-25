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
  AnnouncementItem,
  BannerSlide,
  BetRecord,
  CategoryId,
  DailyWheelState,
  GameCloudLedgerEntry,
  GameItem,
  MissionItem,
  NexusBonusRecord,
  NexusTourRecord,
  PaymentGateway,
  Promotion,
  ProviderId,
  SiteSettings,
  SportsBetRecord,
  SportsMatch,
  SupportMessage,
  Transaction,
  UserAccount,
} from './src/types';
import {
  DEFAULT_NEXUS_CONFIG,
  NexusServerConfig,
  postNexusMethod,
  resolveEffectiveNexusCreds,
  timingSafeSecretMatch,
  toPublicNexusConfig,
  validateNexusApiUrl,
} from './server/nexusService';
import {
  DEFAULT_GAMECLOUD_CONFIG,
  GameCloudServerConfig,
  launchGameCloudGame,
  resolveEffectiveGameCloudCreds,
  resolveGameCloudUid,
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
  nexusConfig: NexusServerConfig;
  nexusBonuses: NexusBonusRecord[];
  nexusTours: NexusTourRecord[];
  processedSeamlessTxns: string[];
  gameCloudConfig: GameCloudServerConfig;
  gameCloudLedger: GameCloudLedgerEntry[];
  processedGameCloudTxns: string[];
}

const CURRENT_SCHEMA_VERSION = 12;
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

function createInitialDb(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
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
        role: 'admin',
        balance: 50000,
        bonusBalance: 0,
        turnover: 120000,
        rebateClaimable: 450,
        vipLevel: 8,
        vipPoints: 2500000,
        favorites: ['nxs-jili-super-ace', 'nxs-spribe-aviator', 'nxs-jili-fortune-gems-3'],
        claimedMissions: [],
        referralCode: 'CK44ADMIN',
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
        text: 'আসসালামু আলাইকুম! CK44 ২৪/৭ ভিআইপি সাপোর্টে স্বাগতম। আপনার ডিপোজিট, উইথড্র বা বোনাস সংক্রান্ত যেকোনো সাহায্য এখানে পাবেন।',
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
    nexusConfig: { ...DEFAULT_NEXUS_CONFIG },
    nexusBonuses: [],
    nexusTours: [],
    processedSeamlessTxns: [],
    gameCloudConfig: { ...DEFAULT_GAMECLOUD_CONFIG },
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
    // Auto-migrate older schema versions so new banners, game artworks, NexusGGR codes, and settings apply cleanly
    if (!parsed.schemaVersion || parsed.schemaVersion < CURRENT_SCHEMA_VERSION) {
      const fresh = createInitialDb();
      const adminCreatedGames = (parsed.games || []).filter(
        (pg) => pg.id.startsWith('game-') || pg.id.startsWith('nxs-sync-')
      );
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
          brandRight:
            parsed.settings?.brandRight === 'wintk' ? 'PRO' : parsed.settings?.brandRight || 'PRO',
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
        games: [...DEFAULT_GAMES, ...adminCreatedGames],
        sportsBets: parsed.sportsBets || [],
        dailyWheel: parsed.dailyWheel || fresh.dailyWheel,
        nexusConfig: { ...DEFAULT_NEXUS_CONFIG, ...(parsed.nexusConfig || {}) },
        nexusBonuses: parsed.nexusBonuses || [],
        nexusTours: parsed.nexusTours || [],
        processedSeamlessTxns: parsed.processedSeamlessTxns || [],
        gameCloudConfig: { ...DEFAULT_GAMECLOUD_CONFIG, ...(parsed.gameCloudConfig || {}) },
        gameCloudLedger: parsed.gameCloudLedger || [],
        processedGameCloudTxns: parsed.processedGameCloudTxns || [],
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
      fs.writeFileSync(DB_FILE, JSON.stringify(upgraded, null, 2));
      return upgraded;
    }
    return parsed as DatabaseSchema;
  } catch {
    return createInitialDb();
  }
}

function saveDb(db: DatabaseSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (err) {
    console.error('Failed to persist db:', err);
  }
}

let db = loadDb();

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
  app.use(express.json({ limit: '5mb' }));

  // Public bootstrap data controlled A-to-Z by Admin
  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      settings: db.settings,
      banners: db.banners.filter((b) => b.active),
      announcements: (db.announcements || [])
        .filter((a) => a.active)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
      gateways: db.gateways.filter((g) => g.active),
      games: db.games.filter((g) => g.active),
      promotions: db.promotions.filter((p) => p.active),
      missions: db.missions.filter((m) => m.active),
      sportsMatches: db.sportsMatches,
      recentWinners: db.recentWinners,
      nexusStatus: {
        enabled: db.nexusConfig.enabled,
        configured: resolveEffectiveNexusCreds(db.nexusConfig).isConfigured,
        walletMode: db.nexusConfig.walletMode,
      },
      gameCloudStatus: {
        enabled: db.gameCloudConfig?.enabled ?? false,
        configured: resolveEffectiveGameCloudCreds(
          db.gameCloudConfig || DEFAULT_GAMECLOUD_CONFIG
        ).isConfigured,
        mode: db.gameCloudConfig?.mode || 'seamless',
        currencyCode: db.gameCloudConfig?.currencyCode || 'BDT',
      },
    });
  });

  const normalizePhone = (raw?: string): string => {
    const cleaned = String(raw || '').replace(/[^\d+]/g, '');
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

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password } = req.body as { identifier?: string; password?: string };
    if (!identifier || !password) {
      return res.status(400).json({ error: 'ফোন নম্বর/ইউজারনেম এবং পাসওয়ার্ড দিন' });
    }
    const clean = identifier.trim().toLowerCase();
    const cleanPhone = normalizePhone(identifier);
    const user = db.users.find(
      (u) =>
        (u.username.toLowerCase() === clean ||
          u.phone === identifier.trim() ||
          (cleanPhone.length >= 8 && normalizePhone(u.phone) === cleanPhone)) &&
        u.password === password
    );
    if (!user) {
      return res.status(401).json({ error: 'ভুল ফোন নম্বর/ইউজারনেম অথবা পাসওয়ার্ড!' });
    }
    if (user.status === 'banned') {
      return res.status(403).json({ error: 'Account suspended by administrator' });
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Auth: Register (Normalized Phone + Resilient OTP Verification + IP/Device Audit + Optional ৳10 Promo)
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

    // Verify OTP cleanly (normalizes whitespace; tolerates in-memory store reset across restarts)
    const cleanOtp = String(otpCode || '').replace(/\s+/g, '');
    const storedOtp = otpStore.get(cleanPhone);
    if (storedOtp) {
      if (Date.now() > storedOtp.expiresAt) {
        otpStore.delete(cleanPhone);
        return res.status(400).json({ error: 'ভেরিফিকেশন কোডের মেয়াদ শেষ হয়েছে। পুনরায় OTP নিন।' });
      }
      if (cleanOtp && storedOtp.code !== cleanOtp) {
        return res.status(400).json({ error: 'ভেরিফিকেশন কোড (OTP) সঠিক নয়!' });
      }
      otpStore.delete(cleanPhone);
    }

    // Record client IP / device for admin risk auditing (do not falsely block shared Wi-Fi, mobile CGNAT, or preview proxy users)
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
      password,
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
      referralCode: `CK${cleanPhone.slice(-4)}`,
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
    res.json({ user: sanitizeUser(newUser) });
  });

  // Auth: 1-Click Demo
  app.post('/api/auth/demo', (_req, res) => {
    const demoUser = db.users.find((u) => u.id === 'user-1') || db.users[0];
    res.json({ user: sanitizeUser(demoUser) });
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

    const referredFriends = db.users
      .filter((u) => u.referredBy === user.id)
      .map((u) => ({
        username: u.username,
        vipLevel: u.vipLevel,
        turnover: u.turnover,
        createdAt: u.createdAt,
      }));

    const messages = db.supportMessages.filter((m) => m.userId === user.id);
    const nexusBonuses = db.nexusBonuses.filter((b) => b.userId === user.id);
    const nexusTours = db.nexusTours.filter((t) => t.userId === user.id);

    res.json({
      user: sanitizeUser(user),
      transactions,
      bets,
      sportsBets,
      referredFriends,
      messages,
      nexusBonuses,
      nexusTours,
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
      user.password = newPassword;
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

  // 3-Day Consecutive Deposit Daily Login Bonus (৳20/day without extra deposit)
  app.post('/api/user/:id/claim-daily-login', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const dates = Array.isArray(user.depositDates) ? user.depositDates : [];
    if (dates.length < 3) {
      return res.status(400).json({
        error: `কমপক্ষে ৩ দিন ডিপোজিট করলে দৈনিক ৳${db.settings.dailyLoginBonusAmount ?? 20} বোনাস আনলক হবে (${dates.length}/3 দিন সম্পন্ন)`,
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

  // Redeem Promo Code (e.g. WELCOME10 -> ৳10 with 10x turnover)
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
    if (code === 'WELCOME10' || code === 'CK44FREE' || code === 'BONUS10') {
      const amt = Number(db.settings.promoSignupBonus ?? 10);
      const mult = Number(db.settings.promoTurnoverMultiplier ?? 10);
      user.balance = Number((user.balance + amt).toFixed(2));
      user.bonusBalance = Number((user.bonusBalance + amt).toFixed(2));
      user.requiredTurnover = (user.requiredTurnover || 0) + amt * mult;
      user.claimedMissions.push(claimKey);
      saveDb(db);
      return res.json({ claimed: amt, turnoverRequired: amt * mult, user: sanitizeUser(user) });
    }
    return res.status(404).json({ error: 'সঠিক প্রোমো কোড নয় (চেষ্টা করুন: WELCOME10)' });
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

    const user = db.users.find((u) => u.id === userId);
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
    if (bonusType === 'welcome') bonusAmount = Math.min(numAmount, 20000);
    else if (bonusType === 'reload') bonusAmount = Math.min(Math.floor(numAmount * 0.1), 5000);
    else if (bonusType === 'instant15') bonusAmount = Math.floor((numAmount * gateway.bonusPercent) / 100);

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

    const user = db.users.find((u) => u.id === userId);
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
    saveDb(db);
    res.json({ transaction: tx, user: sanitizeUser(user), autoApproved: isAuto });
  });

  // Sportsbook place bet
  app.post('/api/sports/bet', (req, res) => {
    const { userId, matchId, pick, odds, stake } = req.body as {
      userId: string;
      matchId: string;
      pick: string;
      odds: number;
      stake: number;
    };
    const user = db.users.find((u) => u.id === userId);
    const match = db.sportsMatches.find((m) => m.id === matchId);
    if (!user || !match) return res.status(404).json({ error: 'User or match not found' });

    const betStake = Math.max(10, Number(stake) || 0);
    if (user.balance < betStake) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    user.balance -= betStake;
    user.turnover += betStake;
    user.requiredTurnover = Math.max(0, (user.requiredTurnover || 0) - betStake);
    user.vipPoints += Math.floor(betStake / 5);
    user.rebateClaimable = Number(
      (user.rebateClaimable + (betStake * db.settings.rebatePercent) / 100).toFixed(2)
    );

    const potentialPayout = Math.floor(betStake * Number(odds));
    const sb: SportsBetRecord = {
      id: `sbet-${Date.now()}`,
      userId: user.id,
      username: user.username,
      matchId: match.id,
      matchTitle: `${match.team1} vs ${match.team2}`,
      pick,
      odds: Number(odds),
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
      gameTitle: `${match.team1} vs ${match.team2} (${pick})`,
      betAmount: betStake,
      payout: 0,
      multiplier: Number(odds),
      createdAt: new Date().toISOString(),
    });

    saveDb(db);
    res.json({ user: sanitizeUser(user), sportsBet: sb });
  });

  // Record game bet / simulator outcome (updates turnover, rebate, loss cashback, VIP points, jackpot)
  app.post('/api/games/bet', (req, res) => {
    const { userId, gameId, gameTitle, betAmount, payout } = req.body as {
      userId: string;
      gameId: string;
      gameTitle: string;
      betAmount: number;
      payout: number;
    };

    const user = db.users.find((u) => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const bet = Math.max(0, Number(betAmount) || 0);
    const win = Math.max(0, Number(payout) || 0);

    if (user.balance < bet) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    user.balance = user.balance - bet + win;
    user.turnover += bet;
    user.requiredTurnover = Math.max(0, (user.requiredTurnover || 0) - bet);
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
      gameId,
      gameTitle,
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
        game: gameTitle,
        win: `৳${win.toLocaleString()}`,
      });
      if (db.recentWinners.length > 12) db.recentWinners = db.recentWinners.slice(0, 12);
    }

    saveDb(db);
    res.json({ user: sanitizeUser(user), bet: record, jackpotPool: db.settings.jackpotPool });
  });

  // Live Support Messages
  app.get('/api/support/:userId', (req, res) => {
    const messages = db.supportMessages.filter((m) => m.userId === req.params.userId);
    res.json({ messages });
  });

  app.post('/api/support/send', (req, res) => {
    const { userId, text } = req.body as { userId: string; text: string };
    const user = db.users.find((u) => u.id === userId);
    if (!user || !text?.trim()) {
      return res.status(400).json({ error: 'Valid user and message required' });
    }
    const msg: SupportMessage = {
      id: `msg-${Date.now()}`,
      userId: user.id,
      username: user.username,
      sender: 'user',
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    db.supportMessages.push(msg);
    saveDb(db);
    res.json({ message: msg });
  });

  // ==================== ADMIN PANEL A-TO-Z ROUTES ====================
  app.get('/api/admin/overview', (_req, res) => {
    const completedDeposits = db.transactions
      .filter((t) => t.type === 'deposit' && t.status === 'completed')
      .reduce((acc, t) => acc + t.amount, 0);
    const completedWithdraws = db.transactions
      .filter((t) => t.type === 'withdraw' && t.status === 'completed')
      .reduce((acc, t) => acc + t.amount, 0);
    const pendingCount = db.transactions.filter((t) => t.status === 'pending').length;
    const totalTurnover = db.users.reduce((acc, u) => acc + u.turnover, 0);

    res.json({
      stats: {
        totalUsers: db.users.length,
        completedDeposits,
        completedWithdraws,
        netRevenue: completedDeposits - completedWithdraws,
        pendingCount,
        totalTurnover,
        activeGames: db.games.filter((g) => g.active).length,
      },
      settings: db.settings,
      banners: db.banners,
      announcements: [...(db.announcements || [])].sort(
        (a, b) => (a.order ?? 99) - (b.order ?? 99)
      ),
      gateways: db.gateways,
      games: db.games,
      promotions: db.promotions,
      missions: db.missions,
      sportsMatches: db.sportsMatches,
      sportsBets: db.sportsBets,
      users: db.users.map(sanitizeUser),
      transactions: db.transactions,
      bets: db.bets.slice(0, 60),
      supportMessages: db.supportMessages,
      dailyWheel: db.dailyWheel,
      nexusConfig: toPublicNexusConfig(db.nexusConfig),
      nexusBonuses: db.nexusBonuses,
      nexusTours: db.nexusTours,
    });
  });

  // Admin Daily Wheel Draw (Select 3 Daily Prize Winners & Credit Wallets)
  app.post('/api/admin/daily-wheel/draw', (_req, res) => {
    const today = getTodayDateKey();
    const eligibleUsers = db.users.filter((u) => u.role === 'user' && u.status === 'active');
    const pool = eligibleUsers.length > 0 ? eligibleUsers : db.users;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const prizes = [1500, 1000, 500];
    const nowIso = new Date().toISOString();

    const winners = prizes.map((prizeAmount, idx) => {
      const winnerUser = shuffled[idx % shuffled.length];
      winnerUser.balance += prizeAmount;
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
    saveDb(db);
    res.json({ dailyWheel: db.dailyWheel });
  });

  app.put('/api/admin/settings', (req, res) => {
    db.settings = { ...db.settings, ...req.body };
    saveDb(db);
    res.json({ settings: db.settings });
  });

  app.put('/api/admin/gateways/:id', (req, res) => {
    const idx = db.gateways.findIndex((g) => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Gateway not found' });
    db.gateways[idx] = { ...db.gateways[idx], ...req.body };
    saveDb(db);
    res.json({ gateway: db.gateways[idx] });
  });

  app.post('/api/admin/transactions/:id/action', (req, res) => {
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
    if (note) tx.note = note;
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
    saveDb(db);
    res.json({ transaction: tx, user: user ? sanitizeUser(user) : null });
  });

  app.post('/api/admin/users/:id/adjust', (req, res) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { balanceDelta, affiliateDelta, vipLevel, status, role } = req.body as {
      balanceDelta?: number;
      affiliateDelta?: number;
      vipLevel?: number;
      status?: 'active' | 'banned';
      role?: 'user' | 'admin';
    };
    if (typeof balanceDelta === 'number' && !isNaN(balanceDelta)) {
      user.balance = Math.max(0, user.balance + balanceDelta);
    }
    if (typeof affiliateDelta === 'number' && !isNaN(affiliateDelta)) {
      user.affiliateClaimable = Math.max(0, (user.affiliateClaimable || 0) + affiliateDelta);
      if (affiliateDelta > 0) user.referralEarnings += affiliateDelta;
    }
    if (typeof vipLevel === 'number') {
      user.vipLevel = Math.max(0, Math.min(8, vipLevel));
    }
    if (status) user.status = status;
    if (role) user.role = role;
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/games', (req, res) => {
    const g = req.body as Partial<GameItem>;
    const newGame: GameItem = {
      id: `game-${Date.now()}`,
      title: g.title || 'New Slot Game',
      titleBn: g.titleBn || g.title || 'নতুন গেম',
      category: g.category || 'slots',
      isHot: g.isHot ?? true,
      provider: g.provider || 'JILI',
      providerShort: g.providerShort || 'JL',
      image: g.image,
      coverGradient: g.coverGradient || 'from-amber-700 via-orange-600 to-yellow-600',
      coverAccent: g.coverAccent || '#ffe600',
      coverEmoji: g.coverEmoji || '🎰',
      tag: g.tag || 'NEW',
      rtp: Number(g.rtp) || 97.0,
      minBet: Number(g.minBet) || 10,
      maxMultiplier: g.maxMultiplier || '5,000x',
      hasPlayableSim: true,
      active: true,
    };
    db.games.unshift(newGame);
    publicCatalogCache.allGames = undefined;
    saveDb(db);
    res.json({ game: newGame });
  });

  app.post('/api/admin/games/toggle-hot', (req, res) => {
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
      publicCatalogCache.allGames = undefined;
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
    publicCatalogCache.allGames = undefined;
    saveDb(db);
    return res.json({ game: newHotGame, action: 'created' });
  });

  app.put('/api/admin/games/:id', (req, res) => {
    const idx = db.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Game not found' });
    db.games[idx] = { ...db.games[idx], ...req.body };
    publicCatalogCache.allGames = undefined;
    saveDb(db);
    res.json({ game: db.games[idx] });
  });

  app.delete('/api/admin/games/:id', (req, res) => {
    db.games = db.games.filter((g) => g.id !== req.params.id);
    publicCatalogCache.allGames = undefined;
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/banners', (req, res) => {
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
    saveDb(db);
    res.json({ banner: newBanner });
  });

  app.put('/api/admin/banners/:id', (req, res) => {
    const idx = db.banners.findIndex((b) => b.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Banner not found' });
    db.banners[idx] = { ...db.banners[idx], ...req.body };
    saveDb(db);
    res.json({ banner: db.banners[idx] });
  });

  app.delete('/api/admin/banners/:id', (req, res) => {
    db.banners = db.banners.filter((b) => b.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Announcements / Notifications CRUD (A-to-Z Admin Management)
  app.post('/api/admin/announcements', (req, res) => {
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
      badge: a.badge?.trim() || 'CK44 PRO',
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
    saveDb(db);
    res.json({ announcement: newAnn });
  });

  app.put('/api/admin/announcements/:id', (req, res) => {
    if (!db.announcements) db.announcements = [];
    const idx = db.announcements.findIndex((item) => item.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Announcement not found' });
    db.announcements[idx] = { ...db.announcements[idx], ...req.body };
    saveDb(db);
    res.json({ announcement: db.announcements[idx] });
  });

  app.delete('/api/admin/announcements/:id', (req, res) => {
    db.announcements = (db.announcements || []).filter((item) => item.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/promotions', (req, res) => {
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
      code: p.code || 'CK44VIP',
      active: true,
    };
    db.promotions.unshift(newPromo);
    saveDb(db);
    res.json({ promotion: newPromo });
  });

  app.put('/api/admin/promotions/:id', (req, res) => {
    const idx = db.promotions.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Promo not found' });
    db.promotions[idx] = { ...db.promotions[idx], ...req.body };
    saveDb(db);
    res.json({ promotion: db.promotions[idx] });
  });

  app.delete('/api/admin/promotions/:id', (req, res) => {
    db.promotions = db.promotions.filter((p) => p.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Missions CRUD
  app.post('/api/admin/missions', (req, res) => {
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
    saveDb(db);
    res.json({ mission: newMission });
  });

  app.put('/api/admin/missions/:id', (req, res) => {
    const idx = db.missions.findIndex((m) => m.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Mission not found' });
    db.missions[idx] = { ...db.missions[idx], ...req.body };
    saveDb(db);
    res.json({ mission: db.missions[idx] });
  });

  app.delete('/api/admin/missions/:id', (req, res) => {
    db.missions = db.missions.filter((m) => m.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Sports Fixtures CRUD & Match Winner Settlement
  app.post('/api/admin/sports', (req, res) => {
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
    saveDb(db);
    res.json({ match });
  });

  app.put('/api/admin/sports/:id', (req, res) => {
    const idx = db.sportsMatches.findIndex((m) => m.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Match not found' });
    db.sportsMatches[idx] = { ...db.sportsMatches[idx], ...req.body };
    saveDb(db);
    res.json({ match: db.sportsMatches[idx] });
  });

  app.post('/api/admin/sports/:id/settle', (req, res) => {
    const { winner } = req.body as { winner: string };
    const match = db.sportsMatches.find((m) => m.id === req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });
    match.status = 'FINISHED';
    match.winner = winner;

    let settledCount = 0;
    db.sportsBets.forEach((sb) => {
      if (sb.matchId === match.id && sb.status === 'pending') {
        settledCount++;
        if (sb.pick === winner) {
          sb.status = 'won';
          const u = db.users.find((user) => user.id === sb.userId);
          if (u) {
            u.balance += sb.potentialPayout;
          }
        } else {
          sb.status = 'lost';
        }
      }
    });
    saveDb(db);
    res.json({ match, settledCount });
  });

  app.post('/api/admin/support/reply', (req, res) => {
    const { userId, text } = req.body as { userId: string; text: string };
    const user = db.users.find((u) => u.id === userId);
    if (!user || !text?.trim()) {
      return res.status(400).json({ error: 'Valid user and reply text required' });
    }
    const msg: SupportMessage = {
      id: `msg-${Date.now()}`,
      userId: user.id,
      username: user.username,
      sender: 'admin',
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    db.supportMessages.push(msg);
    saveDb(db);
    res.json({ message: msg });
  });

  // ==================== NEXUSGGR API INTEGRATION ROUTES ====================
  const NEXUS_PROVIDER_META: Record<
    string,
    { name: string; short: string; category: CategoryId; emoji: string }
  > = {
    PRAGMATIC: { name: 'Pragmatic Play', short: 'PP', category: 'slots', emoji: '🔱' },
    PGSOFT: { name: 'PG Soft', short: 'PG', category: 'slots', emoji: '🀄' },
    JILI: { name: 'JILI', short: 'JL', category: 'slots', emoji: '👑' },
    SPRIBE: { name: 'Spribe', short: 'SP', category: 'crash', emoji: '✈️' },
    EVOLUTION: { name: 'Evolution', short: 'EV', category: 'live', emoji: '🎡' },
    PP_LIVE_PRO: { name: 'Pragmatic Play Live', short: 'PL', category: 'live', emoji: '🎴' },
    FISHHUNTER: { name: 'Fish Hunter', short: 'FH', category: 'fishing', emoji: '🐉' },
    FACHAI: { name: 'FaChai', short: 'FC', category: 'slots', emoji: '🏮' },
    HACKSAW: { name: 'Hacksaw Gaming', short: 'HS', category: 'slots', emoji: '⚔️' },
    REELKINGDOM: { name: 'Reel Kingdom', short: 'RK', category: 'slots', emoji: '🎣' },
    SPADEGAMING: { name: 'Spadegaming', short: 'SG', category: 'slots', emoji: '8️⃣' },
    JOKERGAMING: { name: 'Joker Gaming', short: 'JG', category: 'slots', emoji: '🃏' },
    CQ9: { name: 'CQ9', short: 'CQ', category: 'slots', emoji: '⚡' },
    HABANERO: { name: 'Habanero', short: 'HB', category: 'slots', emoji: '🔥' },
    PLAYNGO: { name: "Play'n GO", short: 'PN', category: 'slots', emoji: '🎰' },
    NOLIMITCITY: { name: 'Nolimit City', short: 'NL', category: 'slots', emoji: '💀' },
    NETENT: { name: 'NetEnt', short: 'NE', category: 'slots', emoji: '💎' },
    REDTIGER: { name: 'Red Tiger', short: 'RT', category: 'slots', emoji: '🐯' },
    BIGTIMEGAMING: { name: 'Big Time Gaming', short: 'BT', category: 'slots', emoji: '⚡' },
    BOOONGO: { name: 'Booongo', short: 'BG', category: 'slots', emoji: '🪙' },
    PLAYSON: { name: 'Playson', short: 'PS', category: 'slots', emoji: '👑' },
    EVOPLAY: { name: 'Evoplay', short: 'EP', category: 'slots', emoji: '🎮' },
    TOPTREND: { name: 'TopTrend Gaming', short: 'TT', category: 'slots', emoji: '🐉' },
    DREAMTECH: { name: 'DreamTech', short: 'DT', category: 'slots', emoji: '✨' },
    FATPANDA: { name: 'Fat Panda', short: 'FP', category: 'slots', emoji: '🐼' },
    AMUSNET: { name: 'Amusnet', short: 'AM', category: 'slots', emoji: '🍓' },
    EGT: { name: 'EGT Digital', short: 'EG', category: 'slots', emoji: '👑' },
    FASTSPIN: { name: 'FastSpin', short: 'FS', category: 'slots', emoji: '⚡' },
    RUBYPLAY: { name: 'RubyPlay', short: 'RP', category: 'slots', emoji: '💎' },
    AMATIC: { name: 'Amatic', short: 'AT', category: 'slots', emoji: '🍒' },
    NEXTSPIN: { name: 'NextSpin', short: 'NS', category: 'slots', emoji: '🎰' },
    ROYALGAMING: { name: 'RoyalGaming', short: 'RG', category: 'slots', emoji: '👑' },
    NOVOMATIC: { name: 'Novomatic', short: 'NV', category: 'slots', emoji: '📚' },
    SPORTSBOOK: { name: 'Sportsbook', short: 'SB', category: 'sports', emoji: '🏏' },
    LOTTERY: { name: 'Lottery', short: 'LT', category: 'lottery', emoji: '🎟️' },
  };

  const publicCatalogCache: {
    providers?: { ts: number; data: Array<{ code: string; name: string; type: string; status: number; games: number | null }> };
    games: Record<string, { ts: number; data: GameItem[] }>;
    allGames?: { ts: number; data: GameItem[] };
  } = { games: {} };

  async function fetchPublicNexusProviders() {
    const cached = publicCatalogCache.providers;
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) {
      return cached.data;
    }
    const resp = await fetch('https://nexusggr.games/api/providers', {
      headers: { Accept: 'application/json' },
    });
    const json = (await resp.json()) as {
      status?: number;
      data?: Array<{ code: string; name: string; type: string; status: number; games: number | null }>;
    };
    if (json.status === 1 && Array.isArray(json.data)) {
      publicCatalogCache.providers = { ts: Date.now(), data: json.data };
      return json.data;
    }
    return [];
  }

  async function fetchPublicNexusGames(providerCode: string): Promise<GameItem[]> {
    const cleanCode = providerCode.trim().toUpperCase();
    if (!/^[A-Z0-9_]{2,24}$/.test(cleanCode)) {
      throw new Error('Invalid providerCode');
    }

    const cached = publicCatalogCache.games[cleanCode];
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) {
      return cached.data;
    }

    if (cleanCode === 'SPORTSBOOK' || cleanCode === 'LOTTERY') {
      const lobbyGames = DEFAULT_GAMES.filter((g) => g.providerCode === cleanCode);
      publicCatalogCache.games[cleanCode] = { ts: Date.now(), data: lobbyGames };
      return lobbyGames;
    }

    const resp = await fetch('https://nexusggr.games/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ providerCode: cleanCode, region: 'as' }),
    });
    const json = (await resp.json()) as {
      status?: number;
      data?: Array<{
        game_code?: string;
        game_name?: string;
        banner?: string;
        banners?: { portrait?: string; landscape?: string };
        status?: number;
      }>;
    };

    const meta = NEXUS_PROVIDER_META[cleanCode] || {
      name: cleanCode,
      short: cleanCode.slice(0, 2),
      category: 'slots' as CategoryId,
      emoji: '🎰',
    };

    const rawList = Array.isArray(json.data) ? json.data : [];
    const mapped: GameItem[] = rawList
      .filter((item) => item.game_code && Number(item.status ?? 1) === 1)
      .map((item, idx) => {
        const gCode = String(item.game_code);
        const rawTitle = String(item.game_name || gCode).replace(/_/g, ' ');
        const rawImg = item.banners?.portrait || item.banner || '';
        const safeImg =
          rawImg && !rawImg.includes(' ') && rawImg.startsWith('https://') ? rawImg : undefined;

        let inferredCategory: CategoryId = meta.category;
        if (
          cleanCode === 'PP_LIVE_PRO' ||
          cleanCode === 'EVOLUTION' ||
          /baccarat|roulette|blackjack|sic.?bo|dragon.?tiger|crazy time|monopoly|mega wheel|dream catcher|candyland|andar bahar|teen patti|lightning/i.test(
            rawTitle
          )
        ) {
          inferredCategory =
            /poker|hold.?em|bac bo|teen patti|andar bahar|hi-?lo|7.?up/i.test(rawTitle)
              ? 'poker'
              : 'live';
        }
        if (
          cleanCode === 'FISHHUNTER' ||
          /fishing|fish hunter|ocean king|bombing fishing|mega fishing|royal fishing|happy fishing|jackpot fishing|dinosaur tycoon|boom legend|all-star fishing|dragon fortune|fortune king/i.test(
            rawTitle
          )
        ) {
          inferredCategory = 'fishing';
        }
        if (
          cleanCode === 'SPRIBE' ||
          /aviator|spaceman|big bass crash|high flyer|crash|limbo|mines|plinko/i.test(rawTitle)
        ) {
          inferredCategory = /poker|hi-?lo|dice|mini roulette/i.test(rawTitle)
            ? 'poker'
            : /keno/i.test(rawTitle)
            ? 'lottery'
            : /goal|hotline/i.test(rawTitle)
            ? 'esports'
            : 'crash';
        }
        if (/poker|blackjack|video poker|jacks or better|deuces wild|texas hold/i.test(rawTitle) && cleanCode !== 'PP_LIVE_PRO' && cleanCode !== 'EVOLUTION') {
          inferredCategory = 'poker';
        }
        if (/keno|bingo|lotto|lottery|super bingo|fortune bingo|jackpot bingo/i.test(rawTitle)) {
          inferredCategory = 'lottery';
        }
        if (/football studio|penalty|virtual sport|cricket/i.test(rawTitle) && cleanCode !== 'PRAGMATIC') {
          inferredCategory = cleanCode === 'EVOLUTION' ? 'sports' : 'esports';
        }

        return {
          id: `nxs-${cleanCode.toLowerCase()}-${gCode}`.replace(/[^a-z0-9-_]/gi, '-'),
          title: rawTitle,
          titleBn: rawTitle,
          category: inferredCategory,
          isHot: false,
          provider: meta.name,
          providerShort: meta.short,
          image: safeImg,
          coverGradient: 'from-emerald-950 via-teal-800 to-amber-600',
          coverAccent: '#ffe600',
          coverEmoji: meta.emoji,
          tag: idx < 2 ? 'HOT' : undefined,
          rtp: 97.0,
          minBet: 10,
          maxMultiplier: '5,000x',
          hasPlayableSim: true,
          providerCode: cleanCode,
          gameCode: gCode,
          active: true,
        };
      });

    publicCatalogCache.games[cleanCode] = { ts: Date.now(), data: mapped };
    return mapped;
  }

  let allGamesInFlight: Promise<GameItem[]> | null = null;

  async function fetchAllPublicNexusGames(): Promise<GameItem[]> {
    const cached = publicCatalogCache.allGames;
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000 && cached.data.length > 100) {
      return cached.data;
    }
    if (allGamesInFlight) {
      return allGamesInFlight;
    }

    allGamesInFlight = (async () => {
      try {
        const providers = await fetchPublicNexusProviders();
        const activeCodes = providers
          .filter((p) => Number(p.status ?? 1) === 1)
          .map((p) => String(p.code).toUpperCase());

        const chunks = await Promise.all(
          activeCodes.map((code) => fetchPublicNexusGames(code).catch(() => [] as GameItem[]))
        );

        // Merge curated db.games first (keeps localized titles & admin edits), then append every remaining live NexusGGR game
        const seen = new Set<string>();
        const merged: GameItem[] = [];

        for (const g of db.games) {
          if (!g.active) continue;
          const key = `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode || g.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(g);
          }
        }

        for (const list of chunks) {
          for (const g of list) {
            const key = `${(g.providerCode || g.provider).toUpperCase()}:${g.gameCode || g.id}`;
            if (!seen.has(key)) {
              seen.add(key);
              merged.push(g);
            }
          }
        }

        publicCatalogCache.allGames = { ts: Date.now(), data: merged };
        return merged;
      } finally {
        allGamesInFlight = null;
      }
    })();

    return allGamesInFlight;
  }

  // Public NexusGGR Catalog Proxy (shows ALL 4,175+ live nexusggr.games providers & games even before API keys are added)
  app.get('/api/nexus/public-providers', async (_req, res) => {
    try {
      const providers = await fetchPublicNexusProviders();
      res.json({ ok: true, providers });
    } catch {
      res.json({ ok: false, providers: [] });
    }
  });

  app.get('/api/nexus/public-games', async (req, res) => {
    try {
      const providerCode = String(req.query.providerCode || '').trim().toUpperCase();
      if (!providerCode) {
        return res.status(400).json({ ok: false, games: [], error: 'providerCode required' });
      }
      const games = await fetchPublicNexusGames(providerCode);
      res.json({ ok: true, providerCode, total: games.length, games });
    } catch (err) {
      res.status(400).json({
        ok: false,
        games: [],
        error: err instanceof Error ? err.message : 'Unable to load provider games',
      });
    }
  });

  app.get('/api/nexus/public-all-games', async (_req, res) => {
    try {
      const games = await fetchAllPublicNexusGames();
      res.json({ ok: true, total: games.length, games });
    } catch (err) {
      res.status(500).json({
        ok: false,
        total: db.games.length,
        games: db.games,
        error: err instanceof Error ? err.message : 'Unable to load full NexusGGR catalog',
      });
    }
  });

  app.post('/api/admin/nexus/sync-public', async (req, res) => {
    try {
      const { providerCode, limit } = req.body as { providerCode?: string; limit?: number };
      const cleanProv = String(providerCode || 'JILI').trim().toUpperCase();
      const fetched =
        cleanProv === 'ALL' ? await fetchAllPublicNexusGames() : await fetchPublicNexusGames(cleanProv);
      const maxCount =
        cleanProv === 'ALL'
          ? fetched.length
          : Math.min(800, Math.max(5, Number(limit) || fetched.length));
      let addedCount = 0;
      let updatedCount = 0;

      for (const item of fetched.slice(0, maxCount)) {
        const provUp = (item.providerCode || cleanProv).toUpperCase();
        const existing = db.games.find(
          (g) => g.gameCode === item.gameCode && (g.providerCode || '').toUpperCase() === provUp
        );
        if (existing) {
          existing.title = item.title;
          if (item.image) existing.image = item.image;
          updatedCount++;
        } else {
          db.games.push({
            ...item,
            id: `nxs-sync-${provUp.toLowerCase()}-${item.gameCode}`.replace(/[^a-z0-9-_]/gi, '-'),
          });
          addedCount++;
        }
      }
      publicCatalogCache.allGames = undefined;
      saveDb(db);
      res.json({ ok: true, addedCount, updatedCount, totalFetched: fetched.length });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Public catalog sync failed',
      });
    }
  });

  // 1. Live Player Game Launch (Proxy to NexusGGR game_launch when enabled & configured)
  app.post('/api/nexus/game-launch', async (req, res) => {
    try {
      const { userId, gameId, providerCode: bodyProvider, gameCode: bodyGameCode, rtp, lang } =
        req.body as {
          userId?: string;
          gameId?: string;
          providerCode?: string;
          gameCode?: string;
          rtp?: number;
          lang?: 'en' | 'bn';
        };
      const user = db.users.find((u) => u.id === userId);
      const game = db.games.find((g) => g.id === gameId);
      if (!user) {
        return res.status(404).json({ launched: false, error: 'User not found' });
      }
      if (!game && (!bodyProvider || !bodyGameCode)) {
        return res.status(404).json({ launched: false, error: 'Game not found' });
      }

      const creds = resolveEffectiveNexusCreds(db.nexusConfig);
      if (!db.nexusConfig.enabled || !creds.isConfigured) {
        return res.json({
          launched: false,
          reason: 'nexus_not_enabled',
        });
      }

      const providerCode =
        bodyProvider ||
        game?.providerCode ||
        (game?.provider || '').toUpperCase().replace(/\s+/g, '');
      const gameCode = bodyGameCode || game?.gameCode || game?.id || '';

      // Ensure user exists on NexusGGR (especially important in transfer mode)
      try {
        await postNexusMethod(db.nexusConfig, 'user_create', {
          user_code: user.username,
        });
      } catch {
        // User may already exist on NexusGGR; continue cleanly
      }

      const resp = await postNexusMethod(db.nexusConfig, 'game_launch', {
        user_code: user.username,
        provider_code: providerCode,
        game_code: gameCode,
        lang: lang || db.nexusConfig.defaultLang || 'en',
        rtp: Number(rtp) || game?.rtp || 97.0,
      });

      const launchUrl = String(resp.launch_url || resp.url || '');
      if (resp.status === 1 && launchUrl) {
        return res.json({ launched: true, launchUrl, providerCode, gameCode });
      }

      return res.json({
        launched: false,
        reason: resp.msg || 'Unable to retrieve live launch URL',
      });
    } catch (err) {
      return res.json({
        launched: false,
        reason: err instanceof Error ? err.message : 'NexusGGR launch failed',
      });
    }
  });

  // 2. NexusGGR Seamless Wallet Gold API Callbacks (user_balance & transaction)
  const handleGoldApiCallback = (req: express.Request, res: express.Response) => {
    const body = req.body as Record<string, unknown>;
    const creds = resolveEffectiveNexusCreds(db.nexusConfig);

    // Verify agent credentials using timing-safe comparison when configured
    if (creds.isConfigured) {
      const providedCode = String(body.agent_code || '');
      const providedSecret = String(body.agent_secret || body.agent_token || '');
      if (
        !timingSafeSecretMatch(providedCode, creds.agentCode) ||
        !timingSafeSecretMatch(providedSecret, creds.agentToken)
      ) {
        return res.status(401).json({ status: 0, msg: 'INVALID_AGENT_CREDENTIALS' });
      }
    }

    const method = String(
      body.method || (req.path.includes('user_balance') ? 'user_balance' : 'transaction')
    );
    const userCode = String(body.user_code || '').trim();
    const user = db.users.find(
      (u) => u.username.toLowerCase() === userCode.toLowerCase() || u.id === userCode
    );

    if (!user) {
      return res.json({ status: 0, msg: 'INVALID_USER' });
    }
    if (user.status === 'banned') {
      return res.json({ status: 0, msg: 'USER_SUSPENDED' });
    }

    if (method === 'user_balance') {
      return res.json({
        status: 1,
        user_balance: Number(user.balance.toFixed(2)),
      });
    }

    if (method === 'transaction' || req.path.includes('game_callback')) {
      const slotData = (body.slot && typeof body.slot === 'object' ? body.slot : {}) as Record<
        string,
        unknown
      >;
      const txnId = String(slotData.txn_id || body.txn_id || '');
      const betMoney = Math.max(0, Number(slotData.bet_money ?? body.bet ?? 0) || 0);
      const winMoney = Math.max(0, Number(slotData.win_money ?? body.win ?? 0) || 0);
      const gameCode = String(slotData.game_code || body.game_code || 'nexus-slot');
      const providerCode = String(slotData.provider_code || body.provider_code || 'NEXUS');

      if (txnId && db.processedSeamlessTxns.includes(txnId)) {
        return res.json({ status: 1, user_balance: Number(user.balance.toFixed(2)) });
      }

      if (user.balance < betMoney) {
        return res.json({ status: 0, msg: 'INSUFFICIENT_USER_FUNDS' });
      }

      user.balance = Number((user.balance - betMoney + winMoney).toFixed(2));
      user.turnover += betMoney;
      user.vipPoints += Math.floor(betMoney / 5);
      user.rebateClaimable = Number(
        (user.rebateClaimable + (betMoney * db.settings.rebatePercent) / 100).toFixed(2)
      );

      if (txnId) {
        db.processedSeamlessTxns.unshift(txnId);
        if (db.processedSeamlessTxns.length > 1000) {
          db.processedSeamlessTxns = db.processedSeamlessTxns.slice(0, 1000);
        }
      }

      db.bets.unshift({
        id: `nxs-bet-${Date.now()}`,
        userId: user.id,
        username: user.username,
        gameId: gameCode,
        gameTitle: `${providerCode} · ${gameCode}`,
        betAmount: betMoney,
        payout: winMoney,
        multiplier: betMoney > 0 ? Number((winMoney / betMoney).toFixed(2)) : 0,
        createdAt: new Date().toISOString(),
      });
      if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);

      saveDb(db);
      return res.json({
        status: 1,
        user_balance: user.balance,
      });
    }

    return res.json({ status: 0, msg: 'UNSUPPORTED_METHOD' });
  };

  app.post('/api/nexus/gold_api', handleGoldApiCallback);
  app.post('/api/nexus/gold_api/user_balance', handleGoldApiCallback);
  app.post('/api/nexus/gold_api/game_callback', handleGoldApiCallback);

  // 3. Admin NexusGGR Config, Diagnostics, Provider/Game Sync, Bonus API & FreeSpin Tour API
  app.get('/api/admin/nexus', (_req, res) => {
    res.json({
      config: toPublicNexusConfig(db.nexusConfig),
      bonuses: db.nexusBonuses,
      tours: db.nexusTours,
    });
  });

  app.put('/api/admin/nexus/config', (req, res) => {
    try {
      const body = req.body as {
        enabled?: boolean;
        apiUrl?: string;
        agentCode?: string;
        agentToken?: string;
        walletMode?: 'seamless' | 'transfer';
        defaultLang?: 'en' | 'bn';
      };

      const nextUrl = body.apiUrl
        ? validateNexusApiUrl(body.apiUrl)
        : db.nexusConfig.apiUrl || DEFAULT_NEXUS_CONFIG.apiUrl;

      db.nexusConfig = {
        ...db.nexusConfig,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : db.nexusConfig.enabled,
        apiUrl: nextUrl,
        agentCode:
          typeof body.agentCode === 'string' ? body.agentCode.trim() : db.nexusConfig.agentCode,
        agentToken:
          typeof body.agentToken === 'string' && body.agentToken.trim().length > 0
            ? body.agentToken.trim()
            : db.nexusConfig.agentToken,
        walletMode: body.walletMode || db.nexusConfig.walletMode,
        defaultLang: body.defaultLang || db.nexusConfig.defaultLang,
      };
      saveDb(db);
      res.json({ config: toPublicNexusConfig(db.nexusConfig) });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid NexusGGR configuration',
      });
    }
  });

  app.post('/api/admin/nexus/test', async (_req, res) => {
    try {
      const resp = await postNexusMethod(db.nexusConfig, 'money_info', {});
      const agentObj = (resp.agent && typeof resp.agent === 'object'
        ? resp.agent
        : resp) as Record<string, unknown>;
      const balance = Number(agentObj.balance ?? resp.balance ?? 0);
      if (!isNaN(balance)) {
        db.nexusConfig.agentBalance = balance;
        db.nexusConfig.lastSyncedAt = new Date().toISOString();
        saveDb(db);
      }
      res.json({
        ok: resp.status === 1,
        balance,
        raw: resp,
        config: toPublicNexusConfig(db.nexusConfig),
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Connection test failed',
      });
    }
  });

  app.post('/api/admin/nexus/providers', async (_req, res) => {
    try {
      const resp = await postNexusMethod(db.nexusConfig, 'provider_list', {});
      const providers = Array.isArray(resp.providers) ? resp.providers : [];
      res.json({ ok: resp.status === 1, providers, raw: resp });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to fetch providers',
      });
    }
  });

  app.post('/api/admin/nexus/sync-games', async (req, res) => {
    try {
      const { providerCode, category } = req.body as {
        providerCode: string;
        category?: CategoryId;
      };
      if (!providerCode?.trim()) {
        return res.status(400).json({ error: 'provider_code is required' });
      }
      const cleanProv = providerCode.trim().toUpperCase();
      const resp = await postNexusMethod(db.nexusConfig, 'game_list', {
        provider_code: cleanProv,
        lang: db.nexusConfig.defaultLang || 'en',
      });

      const rawGames = Array.isArray(resp.games) ? (resp.games as Array<Record<string, unknown>>) : [];
      if (resp.status !== 1) {
        return res.status(400).json({ error: resp.msg || 'NexusGGR returned error', raw: resp });
      }

      const providerLabelMap: Record<string, { name: ProviderId; short: string }> = {
        JILI: { name: 'JILI', short: 'JL' },
        PGSOFT: { name: 'PG Soft', short: 'PG' },
        PRAGMATIC: { name: 'Pragmatic Play', short: 'PP' },
        EVOLUTION: { name: 'Evolution', short: 'EV' },
        SPRIBE: { name: 'Spribe', short: 'SP' },
        JDB: { name: 'JDB', short: 'JD' },
        FC: { name: 'FC', short: 'FC' },
        SEXY: { name: 'Sexy', short: 'SX' },
      };
      const mappedProv = providerLabelMap[cleanProv] || {
        name: 'JILI' as ProviderId,
        short: cleanProv.slice(0, 2),
      };

      let addedCount = 0;
      let updatedCount = 0;
      for (const item of rawGames.slice(0, 40)) {
        const gCode = String(item.game_code || item.code || '');
        const gName = String(item.game_name || item.name || gCode);
        if (!gCode) continue;

        const existing = db.games.find(
          (g) => g.gameCode === gCode && (g.providerCode || '').toUpperCase() === cleanProv
        );
        if (existing) {
          existing.title = gName;
          if (item.banner) existing.image = String(item.banner);
          updatedCount++;
        } else {
          db.games.push({
            id: `nxs-${cleanProv.toLowerCase()}-${gCode}`.replace(/[^a-z0-9-_]/gi, ''),
            title: gName,
            titleBn: gName,
            category: category || (cleanProv === 'EVOLUTION' || cleanProv === 'SEXY' ? 'live' : 'slots'),
            isHot: addedCount < 3,
            provider: mappedProv.name,
            providerShort: mappedProv.short,
            image: item.banner ? String(item.banner) : undefined,
            coverGradient: 'from-emerald-950 via-teal-800 to-amber-600',
            coverAccent: '#ffe600',
            coverEmoji: '🎰',
            tag: 'NEW',
            rtp: 97.0,
            minBet: 10,
            maxMultiplier: '5,000x',
            hasPlayableSim: true,
            providerCode: cleanProv,
            gameCode: gCode,
            active: Number(item.status ?? 1) === 1,
          });
          addedCount++;
        }
      }

      db.nexusConfig.lastSyncedAt = new Date().toISOString();
      saveDb(db);
      res.json({ ok: true, addedCount, updatedCount, totalFetched: rawGames.length });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Game sync failed',
      });
    }
  });

  // Bonus API: bonus_create, bonus_cancel, bonus_history (my.nexusggr.com/app/docs/integration/bonus-api)
  app.post('/api/admin/nexus/bonus/create', async (req, res) => {
    const { userId, providerCode, gameCode, amount, maxBet, bonusId } = req.body as {
      userId: string;
      providerCode: string;
      gameCode: string;
      amount: number;
      maxBet: number;
      bonusId?: string;
    };

    const user = db.users.find((u) => u.id === userId);
    if (!user) return res.status(404).json({ error: 'Player not found' });

    const cleanProv = (providerCode || 'PRAGMATIC').trim().toUpperCase();
    const cleanGame = (gameCode || 'vs20fruitsw').trim();
    const bonusAmount = Math.max(10, Number(amount) || 100);
    const maxBetLimit = Math.max(5, Number(maxBet) || 50);
    const finalBonusId = (bonusId || `BN-${Date.now().toString(36).toUpperCase()}`).trim();

    let upstreamSynced = false;
    let upstreamNote = 'Saved locally (configure NexusGGR Agent Code & Token for live push)';
    const creds = resolveEffectiveNexusCreds(db.nexusConfig);

    if (creds.isConfigured) {
      try {
        const resp = await postNexusMethod(db.nexusConfig, 'bonus_create', {
          user_code: user.username,
          provider_code: cleanProv,
          game_code: cleanGame,
          amount: bonusAmount,
          max_bet: maxBetLimit,
          bonus_id: finalBonusId,
        });
        if (resp.status !== 1) {
          return res.status(400).json({ error: resp.msg || 'NexusGGR bonus_create rejected', raw: resp });
        }
        upstreamSynced = true;
        upstreamNote = String(resp.msg || 'Synced with NexusGGR Bonus API');
      } catch (err) {
        return res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed calling NexusGGR bonus_create',
        });
      }
    }

    const record: NexusBonusRecord = {
      id: `nxb-${Date.now()}`,
      bonusId: finalBonusId,
      userId: user.id,
      username: user.username,
      providerCode: cleanProv,
      gameCode: cleanGame,
      amount: bonusAmount,
      maxBet: maxBetLimit,
      payout: 0,
      status: upstreamSynced ? 'active' : 'local_pending',
      upstreamSynced,
      note: upstreamNote,
      createdAt: new Date().toISOString(),
    };

    db.nexusBonuses.unshift(record);
    saveDb(db);
    res.json({ ok: true, bonus: record });
  });

  app.post('/api/admin/nexus/bonus/cancel', async (req, res) => {
    const { bonusId } = req.body as { bonusId: string };
    const record = db.nexusBonuses.find((b) => b.bonusId === bonusId || b.id === bonusId);
    if (!record) return res.status(404).json({ error: 'Bonus record not found' });

    const creds = resolveEffectiveNexusCreds(db.nexusConfig);
    if (creds.isConfigured && record.upstreamSynced) {
      try {
        const resp = await postNexusMethod(db.nexusConfig, 'bonus_cancel', {
          user_code: record.username,
          bonus_id: record.bonusId,
        });
        if (resp.status !== 1) {
          return res.status(400).json({ error: resp.msg || 'NexusGGR bonus_cancel failed', raw: resp });
        }
      } catch (err) {
        return res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed calling bonus_cancel',
        });
      }
    }

    record.status = 'cancelled';
    saveDb(db);
    res.json({ ok: true, bonus: record });
  });

  app.post('/api/admin/nexus/bonus/history', async (req, res) => {
    const { userCode } = req.body as { userCode?: string };
    const creds = resolveEffectiveNexusCreds(db.nexusConfig);
    if (!creds.isConfigured) {
      return res.json({ ok: true, source: 'local', bonuses: db.nexusBonuses });
    }
    try {
      const resp = await postNexusMethod(db.nexusConfig, 'bonus_history', {
        ...(userCode ? { user_code: userCode } : {}),
      });
      res.json({ ok: resp.status === 1, source: 'nexusggr', raw: resp, bonuses: db.nexusBonuses });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed calling bonus_history',
      });
    }
  });

  // FreeSpin Tour API: tour_create, tour_cancel, tour_history
  app.post('/api/admin/nexus/tour/create', async (req, res) => {
    const { userId, providerCode, gameCode, spinCount, betLevel, amount, hoursValid } = req.body as {
      userId: string;
      providerCode: string;
      gameCode: string;
      spinCount: number;
      betLevel: number;
      amount: number;
      hoursValid?: number;
    };

    const user = db.users.find((u) => u.id === userId);
    if (!user) return res.status(404).json({ error: 'Player not found' });

    const tourId = `TR-${Date.now().toString(36).toUpperCase()}`;
    const cleanProv = (providerCode || 'PRAGMATIC').trim().toUpperCase();
    const cleanGame = (gameCode || 'vs20fruitsw').trim();
    const spins = Math.max(1, Number(spinCount) || 10);
    const level = Math.max(1, Number(betLevel) || 1);
    const totalAmt = Math.max(10, Number(amount) || 100);
    const expirationTime = new Date(
      Date.now() + Math.max(1, Number(hoursValid) || 24) * 3600000
    ).toISOString();

    let upstreamSynced = false;
    let realWin = 0;
    const creds = resolveEffectiveNexusCreds(db.nexusConfig);
    if (creds.isConfigured) {
      try {
        const resp = await postNexusMethod(db.nexusConfig, 'tour_create', {
          user_code: user.username,
          provider_code: cleanProv,
          game_code: cleanGame,
          spin_count: spins,
          bet_level: level,
          amount: totalAmt,
          expiration_time: expirationTime,
          tour_id: tourId,
        });
        if (resp.status !== 1) {
          return res.status(400).json({ error: resp.msg || 'NexusGGR tour_create failed', raw: resp });
        }
        upstreamSynced = true;
        realWin = Number(resp.real_win || 0);
      } catch (err) {
        return res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed calling tour_create',
        });
      }
    }

    const tour: NexusTourRecord = {
      id: `nxt-${Date.now()}`,
      tourId,
      userId: user.id,
      username: user.username,
      providerCode: cleanProv,
      gameCode: cleanGame,
      spinCount: spins,
      betLevel: level,
      amount: totalAmt,
      realWin,
      expirationTime,
      status: upstreamSynced ? 'active' : 'local_pending',
      upstreamSynced,
      createdAt: new Date().toISOString(),
    };
    db.nexusTours.unshift(tour);
    saveDb(db);
    res.json({ ok: true, tour });
  });

  app.post('/api/admin/nexus/tour/cancel', async (req, res) => {
    const { tourId } = req.body as { tourId: string };
    const tour = db.nexusTours.find((t) => t.tourId === tourId || t.id === tourId);
    if (!tour) return res.status(404).json({ error: 'Tour not found' });

    const creds = resolveEffectiveNexusCreds(db.nexusConfig);
    if (creds.isConfigured && tour.upstreamSynced) {
      try {
        const resp = await postNexusMethod(db.nexusConfig, 'tour_cancel', {
          user_code: tour.username,
          tour_id: tour.tourId,
        });
        if (resp.status !== 1) {
          return res.status(400).json({ error: resp.msg || 'NexusGGR tour_cancel failed' });
        }
      } catch (err) {
        return res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed calling tour_cancel',
        });
      }
    }

    tour.status = 'cancelled';
    saveDb(db);
    res.json({ ok: true, tour });
  });

  // Transfer Wallet Tools (user_create, user_deposit, user_withdraw)
  app.post('/api/admin/nexus/transfer', async (req, res) => {
    const { action, userId, amount } = req.body as {
      action: 'user_create' | 'user_deposit' | 'user_withdraw';
      userId: string;
      amount?: number;
    };
    const user = db.users.find((u) => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    try {
      const payload: Record<string, unknown> = { user_code: user.username };
      if (action === 'user_deposit' || action === 'user_withdraw') {
        payload.amount = Math.max(1, Number(amount) || 0);
      }
      const resp = await postNexusMethod(db.nexusConfig, action, payload);
      if (resp.status !== 1) {
        return res.status(400).json({ error: resp.msg || `${action} rejected`, raw: resp });
      }
      res.json({ ok: true, raw: resp });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : `Failed calling ${action}`,
      });
    }
  });

  // =========================================================================
  // GAMECLOUD API v1.1 — Game Launch, Seamless Wallet Webhook & Admin Console
  // =========================================================================
  const ensureGameCloudState = () => {
    if (!db.gameCloudConfig) db.gameCloudConfig = { ...DEFAULT_GAMECLOUD_CONFIG };
    if (!Array.isArray(db.gameCloudLedger)) db.gameCloudLedger = [];
    if (!Array.isArray(db.processedGameCloudTxns)) db.processedGameCloudTxns = [];
  };

  const appendGameCloudLedger = (entry: Omit<GameCloudLedgerEntry, 'id' | 'createdAt'>) => {
    ensureGameCloudState();
    db.gameCloudLedger.unshift({
      ...entry,
      id: `gcl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    });
    if (db.gameCloudLedger.length > 500) {
      db.gameCloudLedger = db.gameCloudLedger.slice(0, 500);
    }
  };

  // 1. Game Launch API Proxy (POST https://api.gamecloudapi.com/api/v1/game/launch)
  app.post('/api/gamecloud/launch', async (req, res) => {
    ensureGameCloudState();
    try {
      const { userId, gameId, providerCode, gameCode, homeUrl } = req.body as {
        userId?: string;
        gameId?: string;
        providerCode?: string;
        gameCode?: string;
        homeUrl?: string;
      };
      const user = db.users.find((u) => u.id === userId);
      const game = db.games.find((g) => g.id === gameId);
      if (!user) {
        return res.status(404).json({ launched: false, error: 'User not found' });
      }
      if (!game && !gameCode) {
        return res.status(404).json({ launched: false, error: 'Game not found' });
      }

      const creds = resolveEffectiveGameCloudCreds(db.gameCloudConfig);
      if (!db.gameCloudConfig.enabled || !creds.isConfigured) {
        return res.json({ launched: false, reason: 'gamecloud_not_enabled' });
      }

      const gameUid = resolveGameCloudUid(game, providerCode, gameCode);
      const resp = await launchGameCloudGame(db.gameCloudConfig, {
        playerId: user.id,
        gameUid,
        homeUrl,
      });

      if (resp.status === 'SUCCESS' && resp.game_launch_url) {
        db.gameCloudConfig.lastLaunchAt = new Date().toISOString();
        saveDb(db);
        // Never log full game_launch_url session token
        return res.json({
          launched: true,
          launchUrl: resp.game_launch_url,
          gameUid,
          provider: 'gamecloud',
        });
      }

      return res.json({
        launched: false,
        reason: resp.message || resp.error || 'Unable to retrieve GameCloud launch URL',
      });
    } catch (err) {
      return res.json({
        launched: false,
        reason: err instanceof Error ? err.message : 'GameCloud launch failed',
      });
    }
  });

  // 2. Seamless Wallet Webhook (actions: balance, bet, win, refund)
  app.post('/api/gamecloud/webhook', (req, res) => {
    ensureGameCloudState();
    const input = req.body as Record<string, unknown> | undefined;
    if (!input || typeof input !== 'object' || Object.keys(input).length === 0) {
      return res.status(400).json({ status: 'FAILED', error: 'EMPTY_PAYLOAD' });
    }

    const creds = resolveEffectiveGameCloudCreds(db.gameCloudConfig);
    if (creds.webhookSecret) {
      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const provided = String(
        req.headers['x-webhook-secret'] ||
          req.headers['x-gamecloud-secret'] ||
          req.headers['x-signature'] ||
          bearerToken ||
          input.secret ||
          ''
      ).trim();

      if (!timingSafeGameCloudMatch(provided, creds.webhookSecret)) {
        return res.status(401).json({ status: 'FAILED', error: 'INVALID_SIGNATURE' });
      }
    }

    const action = String(input.action || '').trim().toLowerCase();
    const playerId = String(input.player_id || '').trim();
    const currency = String(input.currency || creds.currencyCode || 'BDT').trim().toUpperCase();
    const gameCode = String(input.game_code || '').trim();
    const providerTxnId = String(input.provider_txn_id || '').trim();
    const rawAmount = input.amount;
    const amount = rawAmount === undefined || rawAmount === null ? 0 : Number(rawAmount);

    if (!playerId) {
      return res.status(400).json({ status: 'FAILED', error: 'MISSING_PLAYER_ID' });
    }
    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({ status: 'FAILED', error: 'INVALID_AMOUNT' });
    }
    const cleanAmount = Number(amount.toFixed(2));

    const user = db.users.find(
      (u) => u.id === playerId || u.username.toLowerCase() === playerId.toLowerCase()
    );
    if (!user) {
      return res.status(400).json({ status: 'FAILED', error: 'PLAYER_NOT_FOUND' });
    }
    if (user.status === 'banned') {
      return res.status(403).json({ status: 'FAILED', error: 'USER_SUSPENDED' });
    }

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
      return res.json({ status: 'SUCCESS', balance: bal });
    }

    if (action === 'bet') {
      if (cleanAmount <= 0) {
        return res.status(400).json({ status: 'FAILED', error: 'INVALID_AMOUNT' });
      }
      const idemKey = providerTxnId ? `bet:${providerTxnId}` : '';
      if (idemKey && db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({ status: 'SUCCESS', balance: Number(user.balance.toFixed(2)) });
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
        return res.status(400).json({ status: 'FAILED', error: 'INSUFFICIENT_FUNDS' });
      }

      user.balance = Number((user.balance - cleanAmount).toFixed(2));
      user.turnover = Number((user.turnover + cleanAmount).toFixed(2));
      user.vipPoints += Math.floor(cleanAmount / 5);
      user.rebateClaimable = Number(
        (user.rebateClaimable + (cleanAmount * db.settings.rebatePercent) / 100).toFixed(2)
      );
      db.settings.jackpotPool = Number((db.settings.jackpotPool + cleanAmount * 0.03).toFixed(2));

      if (idemKey) {
        db.processedGameCloudTxns.unshift(idemKey);
        if (db.processedGameCloudTxns.length > 5000) {
          db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 5000);
        }
      }

      db.bets.unshift({
        id: `gc-bet-${Date.now()}`,
        userId: user.id,
        username: user.username,
        gameId: gameCode || 'gamecloud',
        gameTitle: gameCode || 'GameCloud Live',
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
      return res.json({ status: 'SUCCESS', balance: user.balance });
    }

    if (action === 'win') {
      const idemKey = providerTxnId ? `win:${providerTxnId}` : '';
      if (idemKey && db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({ status: 'SUCCESS', balance: Number(user.balance.toFixed(2)) });
      }

      user.balance = Number((user.balance + cleanAmount).toFixed(2));
      if (idemKey) {
        db.processedGameCloudTxns.unshift(idemKey);
        if (db.processedGameCloudTxns.length > 5000) {
          db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 5000);
        }
      }

      if (cleanAmount > 0) {
        db.bets.unshift({
          id: `gc-win-${Date.now()}`,
          userId: user.id,
          username: user.username,
          gameId: gameCode || 'gamecloud',
          gameTitle: gameCode || 'GameCloud Win',
          betAmount: 0,
          payout: cleanAmount,
          multiplier: 0,
          createdAt: new Date().toISOString(),
        });
        if (db.bets.length > 300) db.bets = db.bets.slice(0, 300);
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
      return res.json({ status: 'SUCCESS', balance: user.balance });
    }

    if (action === 'refund') {
      if (cleanAmount <= 0) {
        return res.status(400).json({ status: 'FAILED', error: 'INVALID_AMOUNT' });
      }
      const idemKey = providerTxnId ? `refund:${providerTxnId}` : '';
      if (idemKey && db.processedGameCloudTxns.includes(idemKey)) {
        return res.json({ status: 'SUCCESS', balance: Number(user.balance.toFixed(2)) });
      }

      user.balance = Number((user.balance + cleanAmount).toFixed(2));
      if (idemKey) {
        db.processedGameCloudTxns.unshift(idemKey);
        if (db.processedGameCloudTxns.length > 5000) {
          db.processedGameCloudTxns = db.processedGameCloudTxns.slice(0, 5000);
        }
      }

      appendGameCloudLedger({
        action: 'refund',
        providerTxnId: providerTxnId || undefined,
        playerId: user.id,
        gameCode: gameCode || undefined,
        currency,
        amount: cleanAmount,
        balanceAfter: user.balance,
        status: 'SUCCESS',
      });
      saveDb(db);
      return res.json({ status: 'SUCCESS', balance: user.balance });
    }

    return res.status(400).json({ status: 'FAILED', error: 'INVALID_ACTION' });
  });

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
      config: toPublicGameCloudConfig(db.gameCloudConfig),
      ledger: ledger.slice(0, 80),
      stats: {
        totalBets: Number(totalBets.toFixed(2)),
        totalWins: Number(totalWins.toFixed(2)),
        totalRefunds: Number(totalRefunds.toFixed(2)),
        totalTxnCount: ledger.length,
      },
    });
  });

  app.put('/api/admin/gamecloud/config', (req, res) => {
    ensureGameCloudState();
    try {
      const body = req.body as {
        enabled?: boolean;
        launchUrl?: string;
        resellerId?: number | string;
        mode?: 'seamless' | 'transfer';
        currencyCode?: 'BDT' | 'INR' | 'USD';
        homeUrl?: string;
        webhookSecret?: string;
      };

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
        launchUrl: nextLaunchUrl,
        resellerId: parsedReseller,
        mode: body.mode === 'transfer' ? 'transfer' : 'seamless',
        currencyCode: nextCurrency,
        homeUrl: nextHomeUrl,
        webhookSecret:
          typeof body.webhookSecret === 'string' && body.webhookSecret.trim().length > 0
            ? body.webhookSecret.trim()
            : db.gameCloudConfig.webhookSecret,
      };
      saveDb(db);
      res.json({ config: toPublicGameCloudConfig(db.gameCloudConfig) });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid GameCloud API configuration',
      });
    }
  });

  app.post('/api/admin/gamecloud/test-launch', async (req, res) => {
    ensureGameCloudState();
    try {
      const { playerId, gameUid } = req.body as { playerId?: string; gameUid?: string };
      const pid = String(playerId || db.users[1]?.id || db.users[0]?.id || 'player_101').trim();
      const guid = String(gameUid || 'spribe_aviator').trim();
      const resp = await launchGameCloudGame(db.gameCloudConfig, {
        playerId: pid,
        gameUid: guid,
      });

      if (resp.status === 'SUCCESS' && resp.game_launch_url) {
        db.gameCloudConfig.lastLaunchAt = new Date().toISOString();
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
      return res.status(400).json({
        ok: false,
        error: resp.message || resp.error || `GameCloud returned status: ${resp.status}`,
      });
    } catch (err) {
      return res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'GameCloud test launch failed',
      });
    }
  });

  // Vite integration in dev vs static serving in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CK44 | wintk server running on http://0.0.0.0:${PORT}`);
    // Prewarm full 4,175+ NexusGGR catalog cache cleanly in background
    void fetchAllPublicNexusGames().catch(() => {});
  });
}

startServer();
