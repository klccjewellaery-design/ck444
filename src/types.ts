export type CategoryId =
  | 'hot'
  | 'favorites'
  | 'slots'
  | 'live'
  | 'cricket'
  | 'poker'
  | 'fishing'
  | 'sports'
  | 'esports'
  | 'lottery'
  | 'my_games'
  | 'daily_wheel'
  | 'crash';

export type ProviderId = string;

export type UserRole = 'user' | 'moderator' | 'sub_agent' | 'admin' | 'super_admin';

export interface StaffPermissions {
  canManageChat?: boolean;
  canViewProofs?: boolean;
  canManageDeposits?: boolean;
  canManageWithdraws?: boolean;
  canManageUsers?: boolean;
  canManageGateways?: boolean;
  canBroadcast?: boolean;
  canManageGames?: boolean;
  canManageRoles?: boolean;
  canSyncFirebase?: boolean;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  titleBn: string;
  message: string;
  messageBn: string;
  type: 'info' | 'promo' | 'warning' | 'winner';
  targetAudience: 'all' | 'vip' | 'depositors';
  createdBy: string;
  createdAt: string;
  active: boolean;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  titleBn: string;
  message: string;
  messageBn: string;
  type: 'deposit' | 'withdraw' | 'bonus' | 'system';
  read?: boolean;
  createdAt: string;
}

export interface CategoryMenuItem {
  id: CategoryId;
  labelBn: string;
  labelEn: string;
  enabled: boolean;
}

export interface GameItem {
  id: string;
  title: string;
  titleBn: string;
  category: CategoryId;
  isHot?: boolean;
  provider: ProviderId;
  providerShort: string;
  image?: string;
  coverGradient: string;
  coverAccent: string;
  coverEmoji: string;
  tag?: 'HOT' | 'NEW' | 'TOP' | 'JACKPOT';
  rtp: number;
  minBet: number;
  maxMultiplier: string;
  hasPlayableSim?: boolean;
  providerCode?: string;
  gameCode?: string;
  hotOrder?: number;
  active: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  email?: string;
  phone: string;
  password?: string;
  role: UserRole;
  permissions?: StaffPermissions;
  balance: number;
  bonusBalance: number;
  turnover: number;
  requiredTurnover?: number;
  rebateClaimable: number;
  lossCashbackClaimable?: number;
  vipLevel: number;
  vipPoints: number;
  favorites: string[];
  claimedMissions: string[];
  referralCode: string;
  referredBy?: string;
  referredCount: number;
  referralEarnings: number;
  affiliateClaimable: number;
  boundWallet?: string;
  verified?: boolean;
  registeredIp?: string;
  deviceId?: string;
  depositDates?: string[];
  lastDailyLoginClaimDate?: string;
  status: 'active' | 'banned';
  createdAt: string;
  lastLoginAt?: string;
  lastSpinAt?: string;
  lastVipClaimAt?: string;
  notes?: string;
  // Computed financial metrics returned by Admin overview
  totalDeposit?: number;
  totalWithdraw?: number;
  totalBet?: number;
  totalWin?: number;
  netProfitLoss?: number;
}

export interface PaymentGateway {
  id: 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'USDT';
  name: string;
  nameBn: string;
  badge: string;
  color: string;
  number: string;
  customNumber?: string;
  mode?: 'api' | 'manual';
  hideApiNumber?: boolean;
  autoEnabled?: boolean;
  apiProvider?: string;
  merchantId?: string;
  webhookPath?: string;
  dailyDepositLimit?: number;
  dailyWithdrawLimit?: number;
  feePercent?: number;
  channelType: string;
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  maxWithdraw: number;
  bonusPercent: number;
  autoApprove: boolean;
  active: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  username: string;
  type: 'deposit' | 'withdraw';
  method: string;
  amount: number;
  bonusAmount: number;
  fee: number;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
  trxId: string;
  accountNumber: string;
  note?: string;
}

export interface BetRecord {
  id: string;
  userId: string;
  username: string;
  gameId: string;
  gameTitle: string;
  betAmount: number;
  payout: number;
  multiplier: number;
  createdAt: string;
}

export interface SportsBetRecord {
  id: string;
  userId: string;
  username: string;
  matchId: string;
  matchTitle: string;
  pick: string;
  odds: number;
  stake: number;
  potentialPayout: number;
  status: 'pending' | 'won' | 'lost';
  createdAt: string;
}

export interface BannerSlide {
  id: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  highlightStat: string;
  image: string;
  actionText: string;
  actionTextBn: string;
  actionType: string;
  badge: string;
  active: boolean;
}

export interface Promotion {
  id: string;
  title: string;
  titleBn: string;
  tag: string;
  tagBn: string;
  bonusPercent: number;
  maxAmount: number;
  minDeposit: number;
  description: string;
  descriptionBn: string;
  code: string;
  active: boolean;
}

export interface MissionItem {
  id: string;
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  targetType: 'turnover' | 'deposit' | 'bets';
  targetValue: number;
  rewardAmount: number;
  active: boolean;
}

export interface SupportMessage {
  id: string;
  userId: string;
  username: string;
  sender: 'user' | 'admin';
  senderRole?: string;
  senderName?: string;
  text: string;
  imageUrl?: string;
  isProof?: boolean;
  read?: boolean;
  createdAt: string;
}

export interface DailyWheelWinner {
  id: string;
  username: string;
  prizeAmount: number;
  drawTime: string;
}

export interface DailyWheelState {
  drawDate: string;
  prizePoolLabel: string;
  winners: DailyWheelWinner[];
}

export interface AnnouncementCard {
  number?: string;
  title: string;
  body: string;
}

export interface AnnouncementItem {
  id: string;
  tabTitle: string;
  tabTitleBn: string;
  title: string;
  titleBn: string;
  badge?: string;
  dateLabel?: string;
  subtitle?: string;
  subtitleBn?: string;
  content: string;
  contentBn: string;
  image?: string;
  cards?: AnnouncementCard[];
  actionText?: string;
  actionTextBn?: string;
  actionType?: string;
  active: boolean;
  order: number;
}

export interface SiteSettings {
  brandLeft: string;
  brandRight: string;
  siteLogoUrl?: string;
  announcementBn: string;
  announcementEn: string;
  showAnnouncementOnVisit?: boolean;
  signupBonus: number;
  referralBonus: number;
  affiliateCommissionPercent: number;
  rebatePercent: number;
  minRebateClaim?: number;
  lossCashbackPercent?: number;
  lossCashbackMinClaim?: number;
  vipMinTurnoverForWeekly?: number;
  spinEnabled?: boolean;
  spinFreeForAll?: boolean;
  spinCooldownHours?: number;
  spinMinDeposit?: number;
  appBonusAmount?: number;
  appBonusMinDeposit?: number;
  defaultTurnoverMultiplier?: number;
  promoSignupBonus?: number;
  promoTurnoverMultiplier?: number;
  dailyLoginBonusAmount?: number;
  paymentGatewayMode?: 'api' | 'manual';
  autoDepositApproval: boolean;
  autoWithdrawApproval: boolean;
  whatsappUrl: string;
  telegramUrl: string;
  facebookUrl: string;
  maintenanceMode: boolean;
  jackpotPool: number;
  showMobileBottomNav: boolean;
  showFeaturedWidget: boolean;
  showJackpotTicker: boolean;
  defaultLanguage: 'bn' | 'en';
  allowDemoLogin?: boolean;
  showAdminQuickFill?: boolean;
  sportsBettingEnabled?: boolean;
  localGamesEnabled?: boolean;
  welcomeBonusOncePerUser?: boolean;
  strictConsecutiveLoginDays?: boolean;
  requireGameCloudSecret?: boolean;
  maxLocalGamePayoutMultiplier?: number;
  globalGameRtp?: number;
  categoryMenu?: CategoryMenuItem[];
}

export interface SportsMatch {
  id: string;
  sport: 'cricket' | 'football' | 'esports';
  tournament: string;
  tournamentBn: string;
  team1: string;
  team2: string;
  score?: string;
  status: 'LIVE' | 'UPCOMING' | 'FINISHED';
  winner?: string;
  time: string;
  odds1: number;
  oddsDraw?: number;
  odds2: number;
}

export interface GameCloudConfigPublic {
  enabled: boolean;
  strictLiveMode?: boolean;
  launchUrl: string;
  resellerId: number;
  prefixSegment?: string;
  mode: 'seamless' | 'transfer';
  currencyCode: 'BDT' | 'INR' | 'USD';
  homeUrl: string;
  hasApiToken?: boolean;
  tokenPreview?: string;
  hasSecretKey?: boolean;
  secretKeyPreview?: string;
  hasWebhookSecret: boolean;
  requireWebhookSecret?: boolean;
  secretPreview: string;
  usingEnvSecrets: boolean;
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

export interface GameCloudLedgerEntry {
  id: string;
  action: 'balance' | 'bet' | 'win' | 'refund';
  providerTxnId?: string;
  playerId: string;
  gameCode?: string;
  currency: string;
  amount: number;
  balanceAfter: number;
  status: 'SUCCESS' | 'FAILED';
  note?: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}
