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

export interface NexusPublicProvider {
  code: string;
  name: string;
  type: string;
  status: number;
  games: number | null;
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
  active: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  phone: string;
  password?: string;
  role: 'user' | 'admin';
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
  lastSpinAt?: string;
  lastVipClaimAt?: string;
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
  text: string;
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

export interface NexusConfigPublic {
  enabled: boolean;
  apiUrl: string;
  agentCode: string;
  hasAgentToken: boolean;
  tokenPreview: string;
  usingEnvSecrets: boolean;
  walletMode: 'seamless' | 'transfer';
  defaultLang: 'en' | 'bn';
  lastSyncedAt?: string;
  agentBalance?: number;
}

export interface NexusBonusRecord {
  id: string;
  bonusId: string;
  userId: string;
  username: string;
  providerCode: string;
  gameCode: string;
  amount: number;
  maxBet: number;
  payout: number;
  status: 'active' | 'completed' | 'cancelled' | 'local_pending';
  upstreamSynced: boolean;
  note?: string;
  createdAt: string;
}

export interface NexusTourRecord {
  id: string;
  tourId: string;
  userId: string;
  username: string;
  providerCode: string;
  gameCode: string;
  spinCount: number;
  betLevel: number;
  amount: number;
  realWin: number;
  expirationTime: string;
  status: 'active' | 'completed' | 'cancelled' | 'local_pending';
  upstreamSynced: boolean;
  createdAt: string;
}

export interface NexusProviderItem {
  code: string;
  name: string;
  type: string;
  status: number;
}

export interface GameCloudConfigPublic {
  enabled: boolean;
  launchUrl: string;
  resellerId: number;
  mode: 'seamless' | 'transfer';
  currencyCode: 'BDT' | 'INR' | 'USD';
  homeUrl: string;
  hasWebhookSecret: boolean;
  secretPreview: string;
  usingEnvSecrets: boolean;
  lastLaunchAt?: string;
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
