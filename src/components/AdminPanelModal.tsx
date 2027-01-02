import { authFetch } from '../utils/authSession';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  ShieldCheck,
  LayoutDashboard,
  CreditCard,
  Users,
  Gamepad2,
  Image,
  MessageSquare,
  Settings,
  CheckCircle,
  XCircle,
  Plus,
  Trash2,
  Send,
  RefreshCw,
  Save,
  Ban,
  Unlock,
  Search,
  Trophy,
  Smartphone,
  Activity,
  Target,
  Plug,
  Bell,
  Pencil,
  Upload,
  Menu,
  Crown,
  Sparkles,
  Flame,
  AlertTriangle,
  TrendingUp,
  History,
  Download,
  KeyRound,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  RotateCcw,
  LogOut,
} from 'lucide-react';
import {
  AdminAuditLog,
  AnnouncementItem,
  BannerSlide,
  BetRecord,
  BroadcastNotification,
  CategoryId,
  CategoryMenuItem,
  DailyWheelState,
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
  UserRole,
} from '../types';
import { DEFAULT_CATEGORY_MENU } from '../data/mockData';
import { sound } from '../utils/soundEffects';
import { isAdminTier, isStaffRole } from '../utils/rbac';
import { PaymentLogo } from './PaymentLogo';
import { GameCloudAdminSection } from './GameCloudAdminSection';
import { AdminAnnouncementsSection } from './AdminAnnouncementsSection';
import { AdminHotGamesPicker } from './AdminHotGamesPicker';
import { AdminDepositsWithdrawalsSection } from './AdminDepositsWithdrawalsSection';
import { AdminAutoGatewaySection } from './AdminAutoGatewaySection';
import { AdminUsersControlSection } from './AdminUsersControlSection';
import { AdminNotificationsSection } from './AdminNotificationsSection';
import { AdminRolesAccessSection } from './AdminRolesAccessSection';
import { AdminSupportChatSection } from './AdminSupportChatSection';
import { AdminFirebaseSyncSection } from './AdminFirebaseSyncSection';
import { AdminAccountSettingsSection } from './AdminAccountSettingsSection';

interface AdminPanelProps {
  onClose: () => void;
  onSyncFrontend: () => void;
  onAuthExpired?: () => void;
  onAdminLogout?: () => void;
  isBangla: boolean;
}

interface AdminOverview {
  persistentKv?: boolean;
  stats: {
    totalUsers: number;
    completedDeposits: number;
    completedWithdraws: number;
    netRevenue: number;
    pendingCount: number;
    totalTurnover: number;
    activeGames: number;
  };
  settings: SiteSettings;
  banners: BannerSlide[];
  announcements?: AnnouncementItem[];
  gateways: PaymentGateway[];
  games: GameItem[];
  totalGamesCount?: number;
  promotions: Promotion[];
  missions: MissionItem[];
  sportsMatches: SportsMatch[];
  sportsBets: SportsBetRecord[];
  users: UserAccount[];
  transactions: Transaction[];
  bets: BetRecord[];
  supportMessages: SupportMessage[];
  notifications?: BroadcastNotification[];
  currentStaff?: {
    id: string;
    username: string;
    email?: string;
    phone?: string;
    role: UserRole;
    permissions: StaffPermissions;
  } | null;
  dailyWheel?: DailyWheelState;
  auditLogs?: AdminAuditLog[];
}

type AdminTab =
  | 'overview'
  | 'dw_desk'
  | 'deposits_desk'
  | 'withdrawals_desk'
  | 'auto_gateways'
  | 'payments'
  | 'users_control'
  | 'users'
  | 'games'
  | 'gamecloud'
  | 'announcements'
  | 'push_notifications'
  | 'marketing'
  | 'support'
  | 'roles_access'
  | 'firebase_sync'
  | 'settings'
  | 'account'
  | 'audit';

const BANNER_PRESET_IMAGES = [
  { label: 'CK44 1.5% Glam Host', url: '/src/assets/images/ck44_banner_deposit15_1798127867528.jpg' },
  { label: 'VIP Royal Panda', url: '/src/assets/images/ck44_banner_vip_panda_1798127867287.jpg' },
  { label: 'Cricket & Winter Prize', url: '/src/assets/images/ck44_banner_cricket_prize_1798127870227.jpg' },
  { label: 'Aviator 10,000x', url: '/src/assets/images/ck44_crash_aviator_1798117452235.jpg' },
  { label: '1.1.1.1 Fast DNS Guide', url: '/src/assets/images/ann_dns_1111_1798181800329.jpg' },
  { label: 'Delay Compensation Bonus', url: '/src/assets/images/ann_delay_bonus_1798181799507.jpg' },
  { label: 'Personal MFS Deposit Guide', url: '/src/assets/images/ann_personal_deposit_1798181801194.jpg' },
  { label: 'FAST PAYMENT Recharge', url: '/src/assets/images/ann_fast_payment_1798181801448.jpg' },
  { label: 'Daily Wheel Prize Pool', url: '/src/assets/images/ann_daily_wheel_1798181800715.jpg' },
  { label: 'Official Link & Security', url: '/src/assets/images/ann_link_security_1798181800122.jpg' },
];

const GAME_PRESET_IMAGES = [
  { label: 'Super Ace', url: '/src/assets/images/game_super_ace_1798127869268.jpg' },
  { label: 'Mega Ace', url: '/src/assets/images/game_mega_ace_1798137866805.jpg' },
  { label: 'Mahjong Ways 2', url: '/src/assets/images/game_mahjong_ways_2_1798137863856.jpg' },
  { label: 'Charge Buffalo', url: '/src/assets/images/game_charge_buffalo_1798137867111.jpg' },
  { label: 'Sugar Rush 1000', url: '/src/assets/images/game_sugar_rush_1000_1798137865497.jpg' },
  { label: 'Wild Bounty Showdown', url: '/src/assets/images/game_wild_bounty_1798127870670.jpg' },
  { label: 'Royal Lion Delights', url: '/src/assets/images/game_royal_lion_1798127870676.jpg' },
  { label: 'Super Elements 2', url: '/src/assets/images/game_super_elements_1798127872069.jpg' },
  { label: 'Fortune Gems 3', url: '/src/assets/images/game_fortune_gems_1798127872055.jpg' },
  { label: 'Money Coming', url: '/src/assets/images/game_money_coming_1798127893236.jpg' },
  { label: 'Boxing King', url: '/src/assets/images/game_boxing_king_1798127895263.jpg' },
  { label: 'Sweet Bonanza', url: '/src/assets/images/game_sweet_bonanza_1798133862457.jpg' },
  { label: 'Lightning Roulette', url: '/src/assets/images/game_lightning_roulette_1798133861971.jpg' },
  { label: 'Dragon Tiger Live', url: '/src/assets/images/game_dragon_tiger_1798133863234.jpg' },
  { label: 'Andar Bahar', url: '/src/assets/images/game_andar_bahar_1798133863111.jpg' },
  { label: 'Mega Fishing', url: '/src/assets/images/game_mega_fishing_1798127899865.jpg' },
  { label: 'Jackpot Fishing', url: '/src/assets/images/game_jackpot_fishing_1798137868227.jpg' },
  { label: 'Happy Fishing', url: '/src/assets/images/game_happy_fishing_1798133864664.jpg' },
  { label: 'Teen Patti 20-20', url: '/src/assets/images/game_teen_patti_1798127896273.jpg' },
  { label: 'Lucky 6D Lottery', url: '/src/assets/images/game_lucky_lottery_1798133862978.jpg' },
  { label: 'Aviator', url: '/src/assets/images/ck44_crash_aviator_1798117452235.jpg' },
  { label: 'Crazy Time Live', url: '/src/assets/images/ck44_live_casino_1798117451658.jpg' },
];

export const AdminPanelModal: React.FC<AdminPanelProps> = ({
  onClose,
  onSyncFrontend,
  onAuthExpired,
  onAdminLogout,
  isBangla,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [liveSync, setLiveSync] = useState(true);
  const [toast, setToast] = useState('');
  const [txBusyId, setTxBusyId] = useState<string | null>(null);

  // Editable & filter states
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [txFilter, setTxFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');
  const [txSearch, setTxSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [balanceInputs, setBalanceInputs] = useState<Record<string, string>>({});
  const [affiliateInputs, setAffiliateInputs] = useState<Record<string, string>>({});
  const [turnoverInputs, setTurnoverInputs] = useState<Record<string, string>>({});
  const [passwordInputs, setPasswordInputs] = useState<Record<string, string>>({});
  const [auditSearch, setAuditSearch] = useState('');
  const [selectedChatUserId, setSelectedChatUserId] = useState<string>('');
  const [adminReplyText, setAdminReplyText] = useState('');

  // New game form
  const [newGameTitle, setNewGameTitle] = useState('');
  const [newGameCategory, setNewGameCategory] = useState<CategoryId>('slots');
  const [newGameProvider, setNewGameProvider] = useState<ProviderId>('JILI');
  const [newGameImage, setNewGameImage] = useState(GAME_PRESET_IMAGES[0].url);
  const [newGameRtpStr, setNewGameRtpStr] = useState('94');
  const [newGameCode, setNewGameCode] = useState('');
  const [globalRtpStr, setGlobalRtpStr] = useState('94');
  const [rtpBulkBusy, setRtpBulkBusy] = useState(false);
  const [menuSaving, setMenuSaving] = useState(false);

  // Paginated Admin Games List state (prevents 16k-card DOM freeze)
  const [adminGamePage, setAdminGamePage] = useState(1);
  const [adminGameSearch, setAdminGameSearch] = useState('');
  const [adminGameProvider, setAdminGameProvider] = useState('ALL');
  const [adminGameStatus, setAdminGameStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [pagedGamesState, setPagedGamesState] = useState<{
    games: GameItem[];
    total: number;
    totalCatalog: number;
    page: number;
    totalPages: number;
    providers: Array<{ name: string; count: number }>;
    loading: boolean;
  }>({
    games: [],
    total: 0,
    totalCatalog: 0,
    page: 1,
    totalPages: 1,
    providers: [],
    loading: false,
  });

  // New sports match form
  const [newMatchTournament, setNewMatchTournament] = useState('Bangladesh Premier League');
  const [newMatchTeam1, setNewMatchTeam1] = useState('');
  const [newMatchTeam2, setNewMatchTeam2] = useState('');
  const [newMatchOdds1, setNewMatchOdds1] = useState(1.9);
  const [newMatchOdds2, setNewMatchOdds2] = useState(1.9);

  // New banner, promo & mission forms
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerStat, setNewBannerStat] = useState('100%');
  const [newBannerImage, setNewBannerImage] = useState(BANNER_PRESET_IMAGES[0].url);
  const [editingBanner, setEditingBanner] = useState<BannerSlide | null>(null);
  const [newPromoTitle, setNewPromoTitle] = useState('');
  const [newPromoCode, setNewPromoCode] = useState('VIP50');
  const [newPromoPercent, setNewPromoPercent] = useState(50);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionTarget, setNewMissionTarget] = useState(5000);
  const [newMissionReward, setNewMissionReward] = useState(188);

  const settingsDraftRef = useRef<SiteSettings | null>(null);
  settingsDraftRef.current = settingsDraft;
  const selectedChatUserIdRef = useRef<string>('');
  selectedChatUserIdRef.current = selectedChatUserId;
  const overviewInFlightRef = useRef(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const fetchOverview = useCallback(
    async (syncDraft = false) => {
      if (overviewInFlightRef.current && !syncDraft) return;
      overviewInFlightRef.current = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await authFetch('/api/admin/overview', {
          signal: controller.signal,
        });
        const json = (await res.json().catch(() => ({}))) as Partial<AdminOverview> & { error?: string };
        if (res.status === 401 || res.status === 403) {
          const msg =
            json.error ||
            (isBangla
              ? 'অ্যাডমিন সেশন মেয়াদোত্তীর্ণ হয়েছে। পুনরায় লগইন করুন।'
              : 'Admin session expired or unauthorized. Please sign in again.');
          setLoadError(msg);
          notify(msg);
          onAuthExpired?.();
          return;
        }
        if (!res.ok || !Array.isArray(json.users)) {
          const msg =
            json.error ||
            (res.status === 405
              ? 'Admin API unreachable (HTTP 405)'
              : `Failed to load admin overview (HTTP ${res.status})`);
          setLoadError(msg);
          notify(msg);
          return;
        }
        const overview = json as AdminOverview;
        setLoadError('');
        setData(overview);
        if (syncDraft || !settingsDraftRef.current) {
          setSettingsDraft(overview.settings);
          setGlobalRtpStr(String(overview.settings?.globalGameRtp ?? 94));
        }
        // Auto-land non-admin staff (e.g. chat-only Moderator) straight on their permitted tab
        if (syncDraft && overview.currentStaff && !isAdminTier(overview.currentStaff.role)) {
          const p = overview.currentStaff.permissions || {};
          if (p.canManageChat && !p.canManageDeposits && !p.canManageWithdraws) {
            setTab('support');
          } else if (p.canManageDeposits && !p.canManageWithdraws) {
            setTab('deposits_desk');
          } else if (!p.canManageDeposits && p.canManageWithdraws) {
            setTab('withdrawals_desk');
          } else if (p.canManageDeposits || p.canManageWithdraws) {
            setTab('dw_desk');
          }
        }
        if (!selectedChatUserIdRef.current && overview.users.length > 0) {
          const firstNonAdmin = overview.users.find((u) => !isAdminTier(u.role)) || overview.users[0];
          setSelectedChatUserId(firstNonAdmin.id);
        }
      } catch (err) {
        console.error('Admin overview failed:', err);
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        setLoadError(
          isTimeout
            ? isBangla
              ? 'সার্ভার রেসপন্স করতে বেশি সময় নিচ্ছে। অনুগ্রহ করে Retry চাপুন।'
              : 'Admin database took too long to respond. Please click Retry.'
            : isBangla
            ? 'সার্ভারে সংযোগ করা যায়নি। পুনরায় চেষ্টা করুন।'
            : 'Unable to reach admin API. Please retry.'
        );
      } finally {
        clearTimeout(timeoutId);
        overviewInFlightRef.current = false;
        setLoading(false);
      }
    },
    [isBangla, onAuthExpired]
  );

  useEffect(() => {
    void fetchOverview(true);
  }, [fetchOverview]);

  useEffect(() => {
    if (!liveSync) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void fetchOverview(false);
    }, 10000);
    return () => clearInterval(timer);
  }, [liveSync, fetchOverview]);

  const fetchPagedAdminGames = useCallback(async () => {
    setPagedGamesState((prev) => ({ ...prev, loading: true }));
    try {
      const qs = new URLSearchParams({
        page: String(adminGamePage),
        limit: '20',
        provider: adminGameProvider,
        search: adminGameSearch.trim(),
        status: adminGameStatus,
      });
      const res = await authFetch(`/api/admin/games?${qs.toString()}`);
      const json = (await res.json().catch(() => ({}))) as {
        games?: GameItem[];
        total?: number;
        totalCatalog?: number;
        page?: number;
        totalPages?: number;
        providers?: Array<{ name: string; count: number }>;
      };
      if (res.ok && Array.isArray(json.games)) {
        setPagedGamesState({
          games: json.games,
          total: Number(json.total ?? json.games.length),
          totalCatalog: Number(json.totalCatalog ?? json.total ?? json.games.length),
          page: Number(json.page ?? adminGamePage),
          totalPages: Number(json.totalPages ?? 1),
          providers: Array.isArray(json.providers) ? json.providers : [],
          loading: false,
        });
        return;
      }
    } catch {
      // Fallback gracefully on transient error
    }
    setPagedGamesState((prev) => ({ ...prev, loading: false }));
  }, [adminGamePage, adminGameProvider, adminGameSearch, adminGameStatus]);

  useEffect(() => {
    if (tab !== 'games') return;
    const timer = setTimeout(() => {
      void fetchPagedAdminGames();
    }, adminGameSearch ? 220 : 0);
    return () => clearTimeout(timer);
  }, [tab, adminGameSearch, fetchPagedAdminGames]);

  const handleUploadImageFile = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select a valid image file (PNG/JPG/WEBP/SVG)');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify('Image must be smaller than 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
        notify('Image loaded — click Save to apply live!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async () => {
    if (!settingsDraft) return;
    sound.playClick();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsDraft),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      notify(err.error || 'Failed to save settings');
      return;
    }
    notify('All Site, Logo, Banner & Rule Settings Applied Live!');
    await fetchOverview(true);
    onSyncFrontend();
  };

  const handleToggleSettingBool = async (key: keyof SiteSettings, val: boolean) => {
    if (!settingsDraft) return;
    const prev = settingsDraft;
    const next = { ...settingsDraft, [key]: val };
    setSettingsDraft(next);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: val }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setSettingsDraft(prev);
        notify(err.error || 'Failed to update setting');
        return;
      }
      sound.playClick();
      notify('Live Rule Updated!');
      await fetchOverview(true);
      onSyncFrontend();
    } catch {
      setSettingsDraft(prev);
      notify('Network error updating setting');
    }
  };

  const handleDownloadBackup = async () => {
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/backup');
      if (!res.ok) {
        notify('Backup download failed');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nagodjet-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Sanitized backup JSON downloaded!');
      await fetchOverview(false);
    } catch {
      notify('Network error exporting backup');
    }
  };

  const handleRunDailyWheelDraw = async () => {
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/daily-wheel/draw', {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Draw failed');
        return;
      }
      sound.playWin();
      const count = json.dailyWheel?.winners?.length || 0;
      notify(`Daily Wheel Draw Complete! ${count} Winners Credited!`);
      await fetchOverview(false);
      onSyncFrontend();
    } catch {
      notify('Network error during draw');
    }
  };

  const handleTxAction = async (txId: string, action: 'approve' | 'reject', note?: string) => {
    if (txBusyId) return;
    sound.playClick();
    setTxBusyId(txId);
    try {
      const res = await authFetch(`/api/admin/transactions/${txId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...(note?.trim() ? { note: note.trim() } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Transaction action failed');
        return;
      }
      sound.playWin();
      notify(
        action === 'approve'
          ? 'Transaction approved & balance updated!'
          : json.transaction?.type === 'withdraw'
          ? 'Withdrawal rejected & balance refunded!'
          : 'Deposit rejected!'
      );
      await fetchOverview(false);
      onSyncFrontend();
    } catch {
      notify('Network error processing transaction');
    } finally {
      setTxBusyId(null);
    }
  };

  const handleUpdateGateway = async (gw: PaymentGateway, patch: Partial<PaymentGateway>) => {
    sound.playClick();
    try {
      const res = await authFetch(`/api/admin/gateways/${gw.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || `Failed to update ${gw.name}`);
        return;
      }
      notify(`${gw.name} gateway updated!`);
      await fetchOverview(false);
      onSyncFrontend();
    } catch {
      notify(`Network error updating ${gw.name}`);
    }
  };

  const handleAdjustUser = async (
    userId: string,
    payload: {
      balanceDelta?: number;
      affiliateDelta?: number;
      requiredTurnover?: number;
      vipLevel?: number;
      status?: 'active' | 'banned';
      role?: UserRole;
      newPassword?: string;
      note?: string;
    }
  ) => {
    sound.playClick();
    try {
      const res = await authFetch(`/api/admin/users/${userId}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to update member');
        return;
      }
      if (payload.newPassword) {
        setPasswordInputs((prev) => ({ ...prev, [userId]: '' }));
        notify('Member password reset successfully!');
      } else {
        notify('Member account updated!');
      }
      await fetchOverview(false);
      onSyncFrontend();
    } catch {
      notify('Network error updating member');
    }
  };

  const handleUpdateGame = async (gameId: string, patch: Partial<GameItem>) => {
    sound.playClick();
    try {
      const res = await authFetch(`/api/admin/games/${gameId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Failed to update game');
        return;
      }
      notify('Game updated live!');
      await Promise.all([fetchOverview(false), fetchPagedAdminGames()]);
      onSyncFrontend();
    } catch {
      notify('Network error updating game');
    }
  };

  const handleAddGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameTitle.trim()) return;
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newGameTitle.trim(),
          titleBn: newGameTitle.trim(),
          category: newGameCategory,
          provider: newGameProvider,
          providerShort: newGameProvider.slice(0, 2).toUpperCase(),
          gameCode: newGameCode.trim() || undefined,
          image: newGameImage,
          rtp: Math.max(50, Math.min(99, parseFloat(newGameRtpStr) || 94)),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        notify(err.error || 'Failed to add game');
        return;
      }
      setNewGameTitle('');
      setNewGameCode('');
      notify('New game published to catalog!');
      await Promise.all([fetchOverview(false), fetchPagedAdminGames()]);
      onSyncFrontend();
    } catch {
      notify('Network error adding game');
    }
  };

  const handleDeleteGame = async (id: string) => {
    sound.playClick();
    const res = await authFetch(`/api/admin/games/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      notify('Failed to remove game');
      return;
    }
    notify('Game removed');
    await Promise.all([fetchOverview(false), fetchPagedAdminGames()]);
    onSyncFrontend();
  };

  const handleAddSportsMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatchTeam1.trim() || !newMatchTeam2.trim()) return;
    sound.playClick();
    const res = await authFetch('/api/admin/sports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sport: 'cricket',
        tournament: newMatchTournament,
        tournamentBn: newMatchTournament,
        team1: newMatchTeam1.trim(),
        team2: newMatchTeam2.trim(),
        odds1: newMatchOdds1,
        odds2: newMatchOdds2,
        status: 'LIVE',
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      notify(err.error || 'Failed to create match');
      return;
    }
    setNewMatchTeam1('');
    setNewMatchTeam2('');
    notify('Live match created!');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleSettleMatch = async (matchId: string, winner: string) => {
    sound.playClick();
    const res = await authFetch(`/api/admin/sports/${matchId}/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winner }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(json.error || 'Match settlement failed');
      return;
    }
    sound.playWin();
    notify(`Match settled (${winner}) · ${json.settledCount || 0} slips paid!`);
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBannerTitle.trim()) return;
    await authFetch('/api/admin/banners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newBannerTitle.trim(),
        titleBn: newBannerTitle.trim(),
        highlightStat: newBannerStat || '100%',
        image: newBannerImage,
      }),
    });
    setNewBannerTitle('');
    notify('Carousel banner published!');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleToggleBanner = async (b: BannerSlide) => {
    await authFetch(`/api/admin/banners/${b.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !b.active }),
    });
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleSaveBannerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner) return;
    sound.playClick();
    const res = await authFetch(`/api/admin/banners/${editingBanner.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingBanner),
    });
    if (!res.ok) {
      notify('Failed to update banner');
      return;
    }
    setEditingBanner(null);
    notify('Banner updated live!');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleDeleteBanner = async (id: string) => {
    await authFetch(`/api/admin/banners/${id}`, { method: 'DELETE' });
    if (editingBanner?.id === id) setEditingBanner(null);
    notify('Banner deleted');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoTitle.trim()) return;
    await authFetch('/api/admin/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newPromoTitle.trim(),
        titleBn: newPromoTitle.trim(),
        code: newPromoCode.trim().toUpperCase() || 'NAGOD',
        bonusPercent: newPromoPercent,
      }),
    });
    setNewPromoTitle('');
    notify('Promotion added!');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleTogglePromo = async (p: Promotion) => {
    await authFetch(`/api/admin/promotions/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !p.active }),
    });
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleAddMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMissionTitle.trim()) return;
    await authFetch('/api/admin/missions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newMissionTitle.trim(),
        titleBn: newMissionTitle.trim(),
        targetType: 'turnover',
        targetValue: newMissionTarget,
        rewardAmount: newMissionReward,
      }),
    });
    setNewMissionTitle('');
    notify('Daily Mission published!');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleToggleMission = async (m: MissionItem) => {
    await authFetch(`/api/admin/missions/${m.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !m.active }),
    });
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleDeleteMission = async (id: string) => {
    await authFetch(`/api/admin/missions/${id}`, { method: 'DELETE' });
    notify('Mission removed');
    await fetchOverview(false);
    onSyncFrontend();
  };

  const handleSendAdminReply = async (customText?: string) => {
    const txt = (customText ?? adminReplyText).trim();
    if (!selectedChatUserId || !txt) return;
    sound.playClick();
    const res = await authFetch('/api/admin/support/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: selectedChatUserId, text: txt }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      notify(err.error || 'Failed to send reply');
      return;
    }
    if (!customText) setAdminReplyText('');
    notify('Reply sent to user!');
    await fetchOverview(false);
  };

  const handleSaveGlobalRtp = async (applyToAllGames: boolean) => {
    if (!settingsDraft || rtpBulkBusy) return;
    const parsed = parseFloat(globalRtpStr);
    const clampedRtp = Number.isFinite(parsed)
      ? Math.max(50, Math.min(99, Math.round(parsed * 10) / 10))
      : 94;
    setGlobalRtpStr(String(clampedRtp));
    setRtpBulkBusy(true);
    sound.playClick();
    try {
      const settingsRes = await authFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ globalGameRtp: clampedRtp }),
      });
      if (!settingsRes.ok) {
        const err = await settingsRes.json().catch(() => ({}));
        notify(err.error || 'Failed to save global RTP%');
        return;
      }
      setSettingsDraft((prev) => (prev ? { ...prev, globalGameRtp: clampedRtp } : prev));
      if (applyToAllGames) {
        const bulkRes = await authFetch('/api/admin/games/bulk-rtp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rtp: clampedRtp, applyToAllGames: true }),
        });
        const bulkJson = await bulkRes.json().catch(() => ({}));
        if (!bulkRes.ok) {
          notify(bulkJson.error || 'Failed to apply RTP to games');
          return;
        }
        notify(`All games RTP updated to ${clampedRtp}%!`);
      } else {
        notify(`Global Game RTP saved at ${clampedRtp}%!`);
      }
      await fetchOverview(true);
      onSyncFrontend();
    } catch {
      notify('Network error updating RTP%');
    } finally {
      setRtpBulkBusy(false);
    }
  };

  const currentCategoryMenu: CategoryMenuItem[] =
    settingsDraft?.categoryMenu && settingsDraft.categoryMenu.length > 0
      ? settingsDraft.categoryMenu
      : DEFAULT_CATEGORY_MENU;

  const updateDraftCategoryMenu = (nextMenu: CategoryMenuItem[]) => {
    setSettingsDraft((prev) => (prev ? { ...prev, categoryMenu: nextMenu } : prev));
  };

  const moveCategoryMenuItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= currentCategoryMenu.length) return;
    const next = [...currentCategoryMenu];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateDraftCategoryMenu(next);
  };

  const handleSaveCategoryMenu = async (overrideMenu?: CategoryMenuItem[]) => {
    if (!settingsDraft || menuSaving) return;
    const menuToSave = overrideMenu || currentCategoryMenu;
    setMenuSaving(true);
    sound.playClick();
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryMenu: menuToSave }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        notify(err.error || 'Failed to save category menu');
        return;
      }
      setSettingsDraft((prev) => (prev ? { ...prev, categoryMenu: menuToSave } : prev));
      notify(isBangla ? 'ক্যাটাগরি মেনু সেভ হয়েছে!' : 'Game Category Menu saved!');
      await fetchOverview(true);
      onSyncFrontend();
    } catch {
      notify('Network error saving category menu');
    } finally {
      setMenuSaving(false);
    }
  };

  const staffRole = data?.currentStaff?.role || 'super_admin';
  const staffPerms = data?.currentStaff?.permissions || {};
  const isFullAdmin = isAdminTier(staffRole);
  const canSeeFinance = isFullAdmin || Boolean(staffPerms.canManageDeposits) || Boolean(staffPerms.canManageWithdraws);
  const canSeeUsers = isFullAdmin || Boolean(staffPerms.canManageUsers);
  const canSeeGateways = isFullAdmin || Boolean(staffPerms.canManageGateways);
  const canSeeGames = isFullAdmin || Boolean(staffPerms.canManageGames);
  const canSeeBroadcast = isFullAdmin || Boolean(staffPerms.canBroadcast);
  const canSeeChat = isFullAdmin || Boolean(staffPerms.canManageChat);
  const canSeeRoles = staffRole === 'super_admin' || Boolean(staffPerms.canManageRoles);
  const canSeeFirebase = isFullAdmin || Boolean(staffPerms.canSyncFirebase);

  const canSeeDeposits = isFullAdmin || Boolean(staffPerms.canManageDeposits);
  const canSeeWithdraws = isFullAdmin || Boolean(staffPerms.canManageWithdraws);
  const depPendingCount = (data?.transactions || []).filter(
    (t) => t.type === 'deposit' && t.status === 'pending'
  ).length;
  const wdPendingCount = (data?.transactions || []).filter(
    (t) => t.type === 'withdraw' && t.status === 'pending'
  ).length;

  const navGroupsRaw: Array<{
    group: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: React.ReactNode;
      badge?: number;
      badgeTone?: string;
      visible: boolean;
    }>;
  }> = [
    {
      group: isBangla ? 'ড্যাশবোর্ড' : 'Dashboard',
      items: [
        {
          id: 'overview',
          label: isBangla ? 'ওভারভিউ ও রিস্ক' : 'Overview & Risk',
          icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
          visible: isFullAdmin,
        },
      ],
    },
    {
      group: isBangla ? 'ডিপোজিট ও ফাইন্যান্স' : 'Finance & Gateways',
      items: [
        {
          id: 'deposits_desk',
          label: isBangla ? 'ডিপোজিট সেকশন' : 'Deposit Section',
          icon: <ArrowDownLeft className="w-4 h-4 shrink-0 text-emerald-400" />,
          badge: depPendingCount || undefined,
          badgeTone: 'bg-emerald-500 text-slate-950',
          visible: canSeeDeposits,
        },
        {
          id: 'withdrawals_desk',
          label: isBangla ? 'উইথড্র সেকশন' : 'Withdrawal Section',
          icon: <ArrowUpRight className="w-4 h-4 shrink-0 text-rose-400" />,
          badge: wdPendingCount || undefined,
          badgeTone: 'bg-rose-600 text-white',
          visible: canSeeWithdraws,
        },
        {
          id: 'dw_desk',
          label: isBangla ? 'সকল লেনদেন (A-Z)' : 'All Finance Ledger',
          icon: <TrendingUp className="w-4 h-4 shrink-0" />,
          badge: data?.stats.pendingCount || undefined,
          badgeTone: 'bg-amber-500 text-slate-950',
          visible: canSeeFinance,
        },
        {
          id: 'auto_gateways',
          label: isBangla ? 'অটো পেমেন্ট গেটওয়ে' : 'Auto Payment Gateways',
          icon: <Sparkles className="w-4 h-4 shrink-0" />,
          visible: canSeeGateways,
        },
        {
          id: 'payments',
          label: isBangla ? 'ম্যানুয়াল পেমেন্ট নম্বর' : 'Manual Numbers',
          icon: <CreditCard className="w-4 h-4 shrink-0" />,
          visible: canSeeGateways,
        },
      ],
    },
    {
      group: isBangla ? 'প্লেয়ার ও P/L কন্ট্রোল' : 'Users & Risk Control',
      items: [
        {
          id: 'users_control',
          label: isBangla ? 'ইউজার সার্চ, P/L ও টার্নওভার' : 'Users, P/L & Turnover',
          icon: <Users className="w-4 h-4 shrink-0" />,
          badge: data?.users.filter((u) => u.status === 'banned').length || undefined,
          badgeTone: 'bg-amber-500 text-slate-950',
          visible: canSeeUsers,
        },
        {
          id: 'users',
          label: isBangla ? 'ইউজার তালিকা (ক্লাসিক)' : 'Classic Users List',
          icon: <Users className="w-4 h-4 shrink-0" />,
          visible: isFullAdmin,
        },
      ],
    },
    {
      group: isBangla ? 'সাপোর্ট ও নোটিফিকেশন' : 'Support & Push',
      items: [
        {
          id: 'support',
          label: isBangla ? 'মডারেটর লাইভ চ্যাট ও প্রুফ' : 'Live Chat & SS Proofs',
          icon: <MessageSquare className="w-4 h-4 shrink-0" />,
          visible: canSeeChat,
        },
        {
          id: 'push_notifications',
          label: isBangla ? 'পুশ নোটিফিকেশন পাঠান' : 'Push Notifications',
          icon: <Bell className="w-4 h-4 shrink-0" />,
          badge: data?.notifications?.filter((n) => n.active).length || undefined,
          badgeTone: 'bg-amber-500 text-slate-950',
          visible: canSeeBroadcast,
        },
        {
          id: 'announcements',
          label: isBangla ? 'নোটিশ / পপআপ' : 'Notices / Popups',
          icon: <Bell className="w-4 h-4 shrink-0" />,
          badge: data?.announcements?.filter((a) => a.active).length || undefined,
          badgeTone: 'bg-cyan-500 text-slate-950',
          visible: isFullAdmin,
        },
        {
          id: 'marketing',
          label: isBangla ? 'ব্যানার ও মিশন' : 'Banners & Missions',
          icon: <Image className="w-4 h-4 shrink-0" />,
          visible: isFullAdmin,
        },
      ],
    },
    {
      group: isBangla ? 'গেম ও এপিআই' : 'Games & API',
      items: [
        {
          id: 'games',
          label: isBangla ? 'গেম ও স্পোর্টস' : 'Games & Sports',
          icon: <Gamepad2 className="w-4 h-4 shrink-0" />,
          visible: canSeeGames,
        },
        {
          id: 'gamecloud',
          label: 'GameCloud API',
          icon: <Plug className="w-4 h-4 shrink-0" />,
          visible: canSeeGames,
        },
      ],
    },
    {
      group: isBangla ? 'সিস্টেম, রোল ও ফায়ারবেস' : 'System, Roles & Firebase',
      items: [
        {
          id: 'roles_access',
          label: isBangla ? 'রোল ও অ্যাক্সেস রুলস' : 'Roles & Access Rules',
          icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
          visible: canSeeRoles,
        },
        {
          id: 'firebase_sync',
          label: isBangla ? 'Firebase সিঙ্ক' : 'Firebase Sync',
          icon: <Flame className="w-4 h-4 shrink-0" />,
          visible: canSeeFirebase,
        },
        {
          id: 'settings',
          label: isBangla ? 'সাইট ও A-Z সেটিংস' : 'Site & A-Z Settings',
          icon: <Settings className="w-4 h-4 shrink-0" />,
          visible: isFullAdmin,
        },
        {
          id: 'account',
          label: isBangla ? 'অ্যাকাউন্ট ও নিরাপত্তা' : 'Account & Security',
          icon: <KeyRound className="w-4 h-4 shrink-0 text-[#ffe600]" />,
          visible: true,
        },
        {
          id: 'audit',
          label: isBangla ? 'অডিট লগ ও ব্যাকআপ' : 'Audit Log & Backup',
          icon: <History className="w-4 h-4 shrink-0" />,
          badge: data?.auditLogs?.length || undefined,
          badgeTone: 'bg-teal-600 text-white',
          visible: isFullAdmin,
        },
      ],
    },
  ];
  const navGroups = navGroupsRaw
    .map((g) => ({ ...g, items: g.items.filter((i) => i.visible) }))
    .filter((g) => g.items.length > 0);
  const activeTabLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.id === tab)?.label || 'Admin';

  const filteredTx = (data?.transactions || []).filter((tx) => {
    if (txFilter !== 'all' && tx.status !== txFilter) return false;
    if (txSearch.trim()) {
      const q = txSearch.toLowerCase();
      return (
        tx.username.toLowerCase().includes(q) ||
        tx.trxId.toLowerCase().includes(q) ||
        tx.accountNumber.toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredUsers = (data?.users || []).filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      u.referralCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 bg-black/88 backdrop-blur-md">
      <div className="relative w-full max-w-[1440px] h-full sm:h-[94vh] bg-[#001b22] sm:border-2 border-[#0e6b73] sm:rounded-3xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col">
        {/* Top Admin Header */}
        <div className="px-3 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-[#00352f] via-[#013941] to-[#002830] border-b border-[#0b5d66] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl bg-[#05444d] hover:bg-[#095964] text-[#ffe600] shrink-0"
              aria-label="Toggle admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500/30 to-amber-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300 shrink-0 shadow">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white font-display truncate">
                {settingsDraft?.brandLeft || 'NAGOD'} | {settingsDraft?.brandRight || 'JET'} — Master Back-Office
              </h2>
              <p className="text-[10px] sm:text-[11px] text-[#23ffc8] truncate">
                {activeTabLabel} ·{' '}
                {isBangla
                  ? 'পেমেন্ট, রিস্ক মনিটর, গেম, জ্যাকপট ও GameCloud API'
                  : 'Payments, Risk Monitor, Games, Jackpot & GameCloud API'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {toast && (
              <span className="hidden xl:inline-block px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                {toast}
              </span>
            )}
            <button
              onClick={() => setLiveSync((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold flex items-center gap-1 border transition-colors ${
                liveSync
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#05444d] border-[#0b5d66] text-slate-300'
              }`}
              title="Toggle 5-second live polling"
            >
              <Activity className={`w-3.5 h-3.5 ${liveSync ? 'animate-pulse' : ''}`} />
              <span className="hidden sm:inline">{liveSync ? 'Live Sync' : 'Paused'}</span>
            </button>
            <button
              onClick={() => void fetchOverview(false)}
              className="p-2 rounded-lg bg-[#05444d] hover:bg-[#095964] text-[#23ffc8]"
              title="Refresh Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (onAdminLogout) onAdminLogout();
                else if (onAuthExpired) onAuthExpired();
                else onClose();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-rose-700/80 hover:bg-rose-600 border border-rose-400/40 text-white text-[10px] sm:text-xs font-bold flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600]"
              title={isBangla ? 'লগআউট' : 'Logout'}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isBangla ? 'লগআউট' : 'Logout'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-[#05444d] hover:bg-rose-600 text-white transition-colors"
              aria-label="Close Admin Panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Toast */}
        {toast && (
          <div className="xl:hidden px-3 py-1.5 bg-emerald-950/90 border-b border-emerald-500 text-emerald-200 text-[11px] font-bold text-center shrink-0">
            {toast}
          </div>
        )}

        {/* Body Layout: Fixed Left Vertical Sidebar + Independently Scrollable Main Content */}
        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {/* Mobile Backdrop for Drawer */}
          {mobileNavOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black/65 z-20"
              onClick={() => setMobileNavOpen(false)}
            />
          )}

          {/* Left Vertical Navigation Sidebar (NO horizontal clipping!) */}
          <aside
            className={`${
              mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
            } lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-30 w-60 xl:w-64 shrink-0 bg-[#00242c] border-r border-[#0b5d66] flex flex-col transition-transform duration-200 ease-out pt-14 lg:pt-0`}
          >
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {navGroups.map((group) => (
                <div key={group.group} className="space-y-1">
                  <div className="px-2.5 text-[10px] font-black uppercase tracking-widest text-[#23ffc8]/70">
                    {group.group}
                  </div>
                  {group.items.map((item) => {
                    const isActive = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setTab(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-[#ffe600] to-[#ffbe00] text-[#3b1500] shadow-[0_3px_0_#9a4e00,0_6px_14px_rgba(255,200,0,0.25)]'
                            : 'text-[#d9fff6] hover:bg-[#04414a] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {item.icon}
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black shrink-0 ${
                              isActive
                                ? 'bg-[#3b1500] text-[#ffe600]'
                                : item.badgeTone || 'bg-rose-600 text-white'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Sidebar Mini Live Status Card */}
            {data && (
              <div className="p-3 border-t border-[#0b5d66] bg-[#001b22] space-y-2 shrink-0 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Jackpot Pool</span>
                  <span className="font-mono font-black text-[#ffe600]">
                    ৳{Math.floor((settingsDraft?.jackpotPool || 0) / 1000000)}M+
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Pending Queue</span>
                  <span
                    className={`font-mono font-black ${
                      data.stats.pendingCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {data.stats.pendingCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Active Games</span>
                  <span className="font-mono font-bold text-[#23ffc8]">
                    {data.stats.activeGames}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (onAdminLogout) onAdminLogout();
                    else if (onAuthExpired) onAuthExpired();
                    else onClose();
                  }}
                  className="w-full mt-1 py-2 px-3 rounded-xl bg-rose-900/50 hover:bg-rose-700 border border-rose-500/40 text-rose-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe600] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isBangla ? 'অ্যাডমিন লগআউট' : 'Admin Logout'}</span>
                </button>
              </div>
            )}
          </aside>

          {/* Main Independently Scrollable Content Area */}
          <div className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-5 lg:p-6 space-y-5">
            {loading || !data || !settingsDraft ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-4">
                {loadError ? (
                  <>
                    <p className="text-sm font-bold text-rose-400">{loadError}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLoading(true);
                          setLoadError('');
                          void fetchOverview(true);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#013941] hover:bg-[#054c56] border border-[#23ffc8]/50 text-xs font-bold text-[#23ffc8] cursor-pointer"
                      >
                        {isBangla ? 'পুনরায় লোড করুন' : 'Retry'}
                      </button>
                      {onAuthExpired && (
                        <button
                          type="button"
                          onClick={onAuthExpired}
                          className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-xs font-bold text-white cursor-pointer"
                        >
                          {isBangla ? 'আবার লগইন করুন' : 'Re-Login'}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 rounded-full border-2 border-[#23ffc8]/30 border-t-[#23ffc8] animate-spin" />
                    <div className="text-sm text-[#23ffc8]">Loading live database...</div>
                    <button
                      type="button"
                      onClick={() => void fetchOverview(true)}
                      className="px-3 py-1.5 rounded-lg bg-[#013941] hover:bg-[#054c56] border border-[#0b5d66] text-[11px] font-bold text-slate-300"
                    >
                      {isBangla ? 'রিলোড করুন' : 'Retry Now'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {data.persistentKv === false && (
                  <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/60 text-amber-200 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      {isBangla
                        ? 'Cloudflare KV স্টোরেজ (NAGODJET_KV) বাইন্ড করা নেই — স্থায়ী ডেটা সংরক্ষণের জন্য Cloudflare Pages Settings থেকে NAGODJET_KV যুক্ত করুন।'
                        : 'Persistent KV storage (NAGODJET_KV) is not bound on this deployment — attach NAGODJET_KV in Cloudflare Pages Settings to persist changes across edge isolates.'}
                    </span>
                  </div>
                )}
                {/* 1. OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
                    <div className="p-3.5 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                      <span className="text-[11px] text-slate-300 block">Total Users</span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-white">
                        {data.stats.totalUsers}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                      <span className="text-[11px] text-slate-300 block">Total Deposits</span>
                      <span className="text-lg sm:text-xl font-black font-mono text-emerald-400">
                        ৳{data.stats.completedDeposits.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                      <span className="text-[11px] text-slate-300 block">Withdrawals</span>
                      <span className="text-lg sm:text-xl font-black font-mono text-amber-400">
                        ৳{data.stats.completedWithdraws.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                      <span className="text-[11px] text-slate-300 block">Net Cashflow</span>
                      <span className="text-lg sm:text-xl font-black font-mono text-[#23ffc8]">
                        ৳{data.stats.netRevenue.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                      <span className="text-[11px] text-slate-300 block">Pending Queue</span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-rose-400">
                        {data.stats.pendingCount}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#013941] border border-[#0b5d66]">
                      <span className="text-[11px] text-slate-300 block">Total Turnover</span>
                      <span className="text-lg sm:text-xl font-black font-mono text-[#ffe600]">
                        ৳{data.stats.totalTurnover.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Quick Automation & Mobile Switches */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <h3 className="text-xs sm:text-sm font-bold text-[#ffe600] uppercase tracking-wider">
                      Quick Master Automation & Frontend Controls
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'autoDepositApproval',
                            !settingsDraft.autoDepositApproval
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.autoDepositApproval
                            ? 'bg-emerald-950/50 border-emerald-500 text-emerald-300'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Auto Deposit Approval</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.autoDepositApproval ? 'ON (Instant Credit)' : 'OFF (Manual)'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'autoWithdrawApproval',
                            !settingsDraft.autoWithdrawApproval
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.autoWithdrawApproval
                            ? 'bg-emerald-950/50 border-emerald-500 text-emerald-300'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Auto Withdraw Approval</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.autoWithdrawApproval ? 'ON (Instant Payout)' : 'OFF (Admin Queue)'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'showMobileBottomNav',
                            !settingsDraft.showMobileBottomNav
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.showMobileBottomNav
                            ? 'bg-cyan-950/50 border-cyan-500 text-cyan-200'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-400'
                        }`}
                      >
                        <div className="text-xs font-bold">Mobile Bottom Nav Bar</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.showMobileBottomNav ? 'VISIBLE ON MOBILE' : 'HIDDEN'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool('maintenanceMode', !settingsDraft.maintenanceMode)
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.maintenanceMode
                            ? 'bg-rose-950/60 border-rose-500 text-rose-300'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Site Maintenance Mode</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.maintenanceMode ? 'ACTIVE (Locked)' : 'LIVE (Open)'}
                        </div>
                      </button>

                      <button
                        onClick={async () => {
                          const nextMode =
                            settingsDraft.paymentGatewayMode === 'manual' ? 'api' : 'manual';
                          setSettingsDraft({ ...settingsDraft, paymentGatewayMode: nextMode });
                          await authFetch('/api/admin/settings', {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ paymentGatewayMode: nextMode }),
                          });
                          sound.playClick();
                          notify(`Global Payment Mode set to ${nextMode.toUpperCase()}!`);
                          await fetchOverview(true);
                          onSyncFrontend();
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.paymentGatewayMode === 'manual'
                            ? 'bg-amber-950/50 border-amber-500 text-amber-200'
                            : 'bg-emerald-950/50 border-emerald-500 text-emerald-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Global Gateway Mode</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.paymentGatewayMode === 'manual'
                            ? 'MANUAL (Custom Number)'
                            : 'AUTO API GATEWAY'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'showAnnouncementOnVisit',
                            settingsDraft.showAnnouncementOnVisit === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.showAnnouncementOnVisit !== false
                            ? 'bg-amber-950/40 border-[#ffe600]/60 text-[#ffe600]'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-400'
                        }`}
                      >
                        <div className="text-xs font-bold">First-Visit Notice Popup</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.showAnnouncementOnVisit !== false
                            ? 'ON (Auto Show)'
                            : 'OFF (Hidden)'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'showJackpotTicker',
                            settingsDraft.showJackpotTicker === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.showJackpotTicker !== false
                            ? 'bg-amber-950/50 border-[#ffe600] text-[#ffe600]'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-400'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          <Crown className="w-3.5 h-3.5" />
                          Jackpot Banner & Ticker
                        </div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.showJackpotTicker !== false
                            ? 'VISIBLE ON HOME'
                            : 'HIDDEN'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'spinEnabled',
                            settingsDraft.spinEnabled === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.spinEnabled !== false
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                            : 'bg-rose-950/50 border-rose-500 text-rose-300'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Daily Spin Wheel
                        </div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.spinEnabled !== false
                            ? settingsDraft.spinFreeForAll !== false
                              ? 'ON (FREE DAILY)'
                              : 'ON (DEPOSIT REQ)'
                            : 'PAUSED (OFF)'}
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Security, Auth & Betting Rules Control Panel */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-[#23ffc8] flex items-center gap-2 uppercase tracking-wider">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        Security, Auth & Betting Rules (Admin Controls)
                      </h3>
                      <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-0.5 rounded-full">
                        scrypt + Signed Session Active
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'sportsBettingEnabled',
                            settingsDraft.sportsBettingEnabled === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.sportsBettingEnabled !== false
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                            : 'bg-rose-950/50 border-rose-500 text-rose-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Sports Betting</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.sportsBettingEnabled !== false ? 'ON (OPEN)' : 'OFF (PAUSED)'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'localGamesEnabled',
                            settingsDraft.localGamesEnabled === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.localGamesEnabled !== false
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                            : 'bg-rose-950/50 border-rose-500 text-rose-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Local Simulator Games</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.localGamesEnabled !== false ? 'ON (OPEN)' : 'OFF (PAUSED)'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'welcomeBonusOncePerUser',
                            settingsDraft.welcomeBonusOncePerUser === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.welcomeBonusOncePerUser !== false
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                            : 'bg-amber-950/50 border-amber-400 text-amber-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Welcome Bonus Rule</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.welcomeBonusOncePerUser !== false
                            ? '1ST DEPOSIT ONLY'
                            : 'UNLIMITED'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'strictConsecutiveLoginDays',
                            settingsDraft.strictConsecutiveLoginDays === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.strictConsecutiveLoginDays !== false
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                            : 'bg-amber-950/50 border-amber-400 text-amber-300'
                        }`}
                      >
                        <div className="text-xs font-bold">3-Day Login Bonus</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.strictConsecutiveLoginDays !== false
                            ? 'STRICT STREAK'
                            : 'ANY 3 DAYS'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'allowDemoLogin',
                            settingsDraft.allowDemoLogin === false
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.allowDemoLogin !== false
                            ? 'bg-cyan-950/50 border-cyan-400 text-cyan-300'
                            : 'bg-[#013941] border-[#0b5d66] text-slate-400'
                        }`}
                      >
                        <div className="text-xs font-bold">1-Click Demo Login</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.allowDemoLogin !== false ? 'ENABLED' : 'DISABLED'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'showAdminQuickFill',
                            !settingsDraft.showAdminQuickFill
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.showAdminQuickFill
                            ? 'bg-rose-950/50 border-rose-400 text-rose-300'
                            : 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Admin Quick-Fill Btn</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.showAdminQuickFill ? 'VISIBLE (DEV)' : 'HIDDEN (SAFE)'}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          handleToggleSettingBool(
                            'requireGameCloudSecret',
                            settingsDraft.requireGameCloudSecret !== true
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          settingsDraft.requireGameCloudSecret === true
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300'
                            : 'bg-amber-950/50 border-amber-500 text-amber-300'
                        }`}
                      >
                        <div className="text-xs font-bold">GameCloud Secret Gate</div>
                        <div className="text-sm font-black font-mono mt-1">
                          {settingsDraft.requireGameCloudSecret === true
                            ? 'REQUIRED (STRICT)'
                            : 'OPEN (SPEC DEFAULT)'}
                        </div>
                      </button>

                      <div className="p-3 rounded-xl border border-[#0b5d66] bg-[#013941] flex flex-col justify-between gap-1.5">
                        <label className="text-[11px] font-bold text-[#23ffc8]">
                          Max Local Payout Mult (x)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={2}
                            max={200}
                            value={settingsDraft.maxLocalGamePayoutMultiplier ?? 25}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                maxLocalGamePayoutMultiplier: Math.max(
                                  2,
                                  Math.min(200, Number(e.target.value) || 25)
                                ),
                              })
                            }
                            className="w-full px-2.5 py-1 rounded-lg bg-[#001d24] border border-[#0b5d66] text-xs font-mono font-bold text-[#ffe600] focus:outline-none focus:border-[#23ffc8]"
                          />
                          <button
                            type="button"
                            onClick={handleSaveSettings}
                            className="px-2.5 py-1 rounded-lg bg-[#ffe600] text-[#421700] text-[10px] font-black shrink-0 hover:brightness-105"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Real Casino Risk Monitor + Live Bets Activity Feed */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                    {/* Live Bets Feed */}
                    <div className="xl:col-span-7 p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs sm:text-sm font-bold text-[#23ffc8] flex items-center gap-2 uppercase tracking-wider">
                          <Flame className="w-4 h-4 text-[#ff9100]" />
                          Live Bets & Payout Feed ({data.bets.length})
                        </h3>
                        <span className="text-[10px] font-mono text-slate-400">
                          Latest 10 rounds
                        </span>
                      </div>
                      <div className="overflow-x-auto max-h-64 overflow-y-auto rounded-xl border border-[#0b5d66]">
                        <table className="w-full text-[11px] text-left">
                          <thead className="bg-[#013941] text-[#23ffc8] uppercase sticky top-0">
                            <tr>
                              <th className="px-3 py-2">Player</th>
                              <th className="px-3 py-2">Game</th>
                              <th className="px-3 py-2">Bet</th>
                              <th className="px-3 py-2">Payout</th>
                              <th className="px-3 py-2">Mult</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#07444d] bg-[#001d24]">
                            {data.bets.slice(0, 10).map((b) => (
                              <tr key={b.id}>
                                <td className="px-3 py-2 font-bold text-white">{b.username}</td>
                                <td className="px-3 py-2 text-slate-300 truncate max-w-[140px]">
                                  {b.gameTitle}
                                </td>
                                <td className="px-3 py-2 font-mono text-amber-300">
                                  ৳{b.betAmount.toLocaleString()}
                                </td>
                                <td
                                  className={`px-3 py-2 font-mono font-bold ${
                                    b.payout > 0 ? 'text-emerald-400' : 'text-slate-400'
                                  }`}
                                >
                                  ৳{b.payout.toLocaleString()}
                                </td>
                                <td className="px-3 py-2 font-mono text-[#ffe600]">
                                  {b.multiplier > 0 ? `${b.multiplier}x` : '—'}
                                </td>
                              </tr>
                            ))}
                            {data.bets.length === 0 && (
                              <tr>
                                <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                                  No bets recorded yet
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Risk & High-Balance Players + Action Center */}
                    <div className="xl:col-span-5 p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs sm:text-sm font-bold text-[#ffe600] flex items-center gap-2 uppercase tracking-wider">
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                          Risk & Top Balance Players
                        </h3>
                        <button
                          type="button"
                          onClick={() => setTab('users')}
                          className="text-[10px] font-bold text-[#23ffc8] hover:underline"
                        >
                          Manage All →
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setTab('payments')}
                          className="p-2.5 rounded-xl bg-[#013941] hover:bg-[#054d58] border border-rose-500/40 text-left transition"
                        >
                          <div className="text-slate-300">Pending Txns</div>
                          <div className="text-lg font-black font-mono text-rose-400">
                            {data.stats.pendingCount}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('users')}
                          className="p-2.5 rounded-xl bg-[#013941] hover:bg-[#054d58] border border-amber-500/40 text-left transition"
                        >
                          <div className="text-slate-300">Banned Users</div>
                          <div className="text-lg font-black font-mono text-amber-300">
                            {data.users.filter((u) => u.status === 'banned').length}
                          </div>
                        </button>
                      </div>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {[...data.users]
                          .sort((a, b) => b.balance - a.balance)
                          .slice(0, 5)
                          .map((u) => (
                            <div
                              key={u.id}
                              className="p-2.5 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white flex items-center gap-1.5 truncate">
                                  <TrendingUp className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
                                  <span className="truncate">{u.username}</span>
                                  {u.status === 'banned' && (
                                    <span className="px-1.5 py-0.2 rounded bg-rose-600/30 text-rose-300 text-[9px] font-black">
                                      BANNED
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  VIP {u.vipLevel} · TO: ৳{Math.floor(u.turnover).toLocaleString()}
                                </div>
                              </div>
                              <span className="font-mono font-black text-[#ffe600] shrink-0">
                                ৳{u.balance.toLocaleString()}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Daily Wheel 3-Winner Draw Control */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#ffe600] flex items-center gap-2">
                          <Trophy className="w-4 h-4" />
                          <span>Daily Wheel 3-Winner Championship Draw</span>
                        </h3>
                        <p className="text-[11px] text-slate-300">
                          Selects 3 winners from active depositors/players & credits instant cash prizes.
                        </p>
                      </div>
                      <button
                        onClick={() => void handleRunDailyWheelDraw()}
                        className="ck-gold-btn px-4 py-2 text-xs shrink-0"
                      >
                        Run Today&apos;s 3-Winner Draw
                      </button>
                    </div>
                    {data.dailyWheel?.winners && data.dailyWheel.winners.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {data.dailyWheel.winners.map((w, idx) => (
                          <div
                            key={`${w.id}-${idx}`}
                            className="p-2.5 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-white">
                              #{idx + 1} {w.username}
                            </span>
                            <span className="font-mono font-black text-[#ffe600]">
                              +৳{w.prizeAmount.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Live Bet Feed */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66]">
                    <h3 className="text-sm font-bold text-[#23ffc8] mb-3">
                      Recent Player Bets ({data.bets.length})
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[460px]">
                        <thead className="text-slate-400 border-b border-[#075a51]">
                          <tr>
                            <th className="py-2 pr-3">Player</th>
                            <th className="py-2 pr-3">Game / Match</th>
                            <th className="py-2 pr-3">Bet</th>
                            <th className="py-2 pr-3">Payout</th>
                            <th className="py-2">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#075a51]/50">
                          {data.bets.slice(0, 10).map((b) => (
                            <tr key={b.id}>
                              <td className="py-2 pr-3 font-bold text-white">{b.username}</td>
                              <td className="py-2 pr-3 text-slate-300">{b.gameTitle}</td>
                              <td className="py-2 pr-3 font-mono text-amber-300">৳{b.betAmount}</td>
                              <td
                                className={`py-2 pr-3 font-mono font-bold ${
                                  b.payout > 0 ? 'text-emerald-400' : 'text-slate-500'
                                }`}
                              >
                                ৳{b.payout}
                              </td>
                              <td className="py-2 text-slate-400 font-mono">
                                {new Date(b.createdAt).toLocaleTimeString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. PAYMENTS & GATEWAYS AUTOMATION */}
              {tab === 'payments' && (
                <div className="space-y-6">
                  {/* Payment Gateways Config with Authentic Logos */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <h3 className="text-sm font-bold text-[#ffe600]">
                      Official Payment Gateways (bKash, Nagad, Rocket, Upay, USDT)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {data.gateways.map((gw) => (
                        <div
                          key={gw.id}
                          className="p-3.5 rounded-xl bg-[#013941] border border-[#0b5d66] space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <PaymentLogo id={gw.id} size="sm" />
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                onClick={() =>
                                  handleUpdateGateway(gw, {
                                    mode: gw.mode === 'manual' ? 'api' : 'manual',
                                  })
                                }
                                className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  gw.mode === 'manual'
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : 'bg-cyan-500/20 text-[#23ffc8] border border-cyan-500/40'
                                }`}
                              >
                                {gw.mode === 'manual' ? 'Mode: Manual' : 'Mode: API'}
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateGateway(gw, { hideApiNumber: !gw.hideApiNumber })
                                }
                                className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  gw.hideApiNumber
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {gw.hideApiNumber ? 'API No: Hidden' : 'API No: Live'}
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateGateway(gw, { autoApprove: !gw.autoApprove })
                                }
                                className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  gw.autoApprove
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                Auto: {gw.autoApprove ? 'ON' : 'OFF'}
                              </button>
                              <button
                                onClick={() => handleUpdateGateway(gw, { active: !gw.active })}
                                className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  gw.active
                                    ? 'bg-[#ffe600] text-[#421700]'
                                    : 'bg-rose-600 text-white'
                                }`}
                              >
                                {gw.active ? 'Active' : 'Disabled'}
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="space-y-1.5">
                              <div>
                                <span className="text-[10px] text-slate-400 block">
                                  API Agent / Wallet No:
                                </span>
                                <input
                                  type="text"
                                  defaultValue={gw.number}
                                  onBlur={(e) => {
                                    if (e.target.value !== gw.number) {
                                      void handleUpdateGateway(gw, { number: e.target.value });
                                    }
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-white"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] text-amber-300 block">
                                  Custom Override Number (shown if API hidden / manual):
                                </span>
                                <input
                                  type="text"
                                  defaultValue={gw.customNumber || ''}
                                  placeholder="01XXXXXXXXX"
                                  onBlur={(e) => {
                                    if (e.target.value !== (gw.customNumber || '')) {
                                      void handleUpdateGateway(gw, { customNumber: e.target.value });
                                    }
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#001f26] border border-amber-500/40 font-mono text-xs text-[#ffe600]"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5 self-start">
                              <div>
                                <span className="text-[10px] text-slate-400 block">Bonus%</span>
                                <input
                                  type="number"
                                  step="0.5"
                                  defaultValue={gw.bonusPercent}
                                  onBlur={(e) =>
                                    void handleUpdateGateway(gw, {
                                      bonusPercent: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-[#ffe600]"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 block">MinDep</span>
                                <input
                                  type="number"
                                  defaultValue={gw.minDeposit}
                                  onBlur={(e) =>
                                    void handleUpdateGateway(gw, {
                                      minDeposit: parseInt(e.target.value) || 100,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-white"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 block">MinWD</span>
                                <input
                                  type="number"
                                  defaultValue={gw.minWithdraw}
                                  onBlur={(e) =>
                                    void handleUpdateGateway(gw, {
                                      minWithdraw: parseInt(e.target.value) || 500,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-white"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Deposit & Withdrawal Transactions Queue with Search & Filters */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#23ffc8]">
                        Deposits & Withdrawals Queue ({filteredTx.length})
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="TrxID / Phone / User..."
                            value={txSearch}
                            onChange={(e) => setTxSearch(e.target.value)}
                            className="pl-8 pr-3 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white w-44"
                          />
                        </div>
                        {(['all', 'pending', 'completed', 'rejected'] as const).map((f) => (
                          <button
                            key={f}
                            onClick={() => setTxFilter(f)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase ${
                              txFilter === f
                                ? 'bg-[#ffe600] text-[#421700]'
                                : 'bg-[#013941] text-slate-300'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Responsive Card View on Mobile + Table on Desktop */}
                    <div className="space-y-2 md:hidden">
                      {filteredTx.map((tx) => (
                        <div
                          key={tx.id}
                          className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <PaymentLogo id={tx.method} size="sm" showLabel={false} />
                              <div>
                                <div className="font-bold text-white">{tx.username}</div>
                                <div className="text-[10px] font-mono text-slate-300">
                                  {tx.type.toUpperCase()} · {tx.trxId}
                                </div>
                              </div>
                            </div>
                            <div className="text-right font-mono">
                              <div className="font-bold text-[#ffe600]">৳{tx.amount.toLocaleString()}</div>
                              <span
                                className={`text-[10px] font-bold uppercase ${
                                  tx.status === 'completed'
                                    ? 'text-emerald-300'
                                    : tx.status === 'pending'
                                    ? 'text-amber-300'
                                    : 'text-rose-300'
                                }`}
                              >
                                {tx.status}
                              </span>
                            </div>
                          </div>
                          {tx.status === 'pending' && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                disabled={txBusyId === tx.id}
                                onClick={() => handleTxAction(tx.id, 'approve')}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-600 disabled:opacity-50 text-white font-bold"
                              >
                                {txBusyId === tx.id ? '...' : 'Approve'}
                              </button>
                              <button
                                disabled={txBusyId === tx.id}
                                onClick={() => handleTxAction(tx.id, 'reject')}
                                className="flex-1 py-1.5 rounded-lg bg-rose-600 disabled:opacity-50 text-white font-bold"
                              >
                                {txBusyId === tx.id ? '...' : 'Reject'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-400 border-b border-[#075a51]">
                          <tr>
                            <th className="py-2 pr-3">User</th>
                            <th className="py-2 pr-3">Type</th>
                            <th className="py-2 pr-3">Gateway</th>
                            <th className="py-2 pr-3">Amount</th>
                            <th className="py-2 pr-3">TrxID / Wallet</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2 text-right">Admin Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#075a51]/50">
                          {filteredTx.map((tx) => (
                            <tr key={tx.id}>
                              <td className="py-2.5 pr-3 font-bold text-white">{tx.username}</td>
                              <td className="py-2.5 pr-3 uppercase font-bold">
                                <span
                                  className={
                                    tx.type === 'deposit' ? 'text-emerald-400' : 'text-amber-400'
                                  }
                                >
                                  {tx.type}
                                </span>
                              </td>
                              <td className="py-2.5 pr-3">
                                <PaymentLogo id={tx.method} size="sm" />
                              </td>
                              <td className="py-2.5 pr-3 font-mono font-bold text-[#ffe600]">
                                ৳{tx.amount.toLocaleString()}
                                {tx.bonusAmount > 0 && (
                                  <span className="text-[10px] text-emerald-400 ml-1">
                                    (+{tx.bonusAmount})
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 pr-3 font-mono text-slate-300">
                                {tx.trxId} · {tx.accountNumber}
                              </td>
                              <td className="py-2.5 pr-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    tx.status === 'completed'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : tx.status === 'pending'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {tx.status}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                {tx.status === 'pending' ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      disabled={txBusyId === tx.id}
                                      onClick={() => handleTxAction(tx.id, 'approve')}
                                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold flex items-center gap-1"
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />
                                      {txBusyId === tx.id ? '...' : 'Approve'}
                                    </button>
                                    <button
                                      disabled={txBusyId === tx.id}
                                      onClick={() => handleTxAction(tx.id, 'reject')}
                                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold flex items-center gap-1"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      {txBusyId === tx.id ? '...' : 'Reject'}
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-slate-500 text-[11px]">Processed</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. USERS & AFFILIATE MANAGEMENT */}
              {tab === 'users' && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#ffe600]">
                      Members, VIP & Affiliate Control ({filteredUsers.length})
                    </h3>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search username, phone, ref code..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        className="pl-8 pr-3 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white w-full sm:w-64"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="p-3.5 sm:p-4 rounded-xl bg-[#013941] border border-[#0b5d66] flex flex-col gap-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-white text-sm">{u.username}</span>
                              <span className="px-1.5 py-0.5 rounded bg-[#002632] text-[#23ffc8] font-mono text-[10px]">
                                {u.phone}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#ffe600] font-mono text-[10px]">
                                VIP {u.vipLevel}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                                Ref: {u.referralCode} ({u.referredCount})
                              </span>
                              {isStaffRole(u.role) && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                                  {u.role.replace(/_/g, ' ').toUpperCase()}
                                </span>
                              )}
                              {u.status === 'banned' && (
                                <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">
                                  BANNED
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-300 font-mono mt-1">
                              Main: <strong className="text-[#ffe600]">৳{u.balance.toLocaleString()}</strong> ·
                              Affil Claimable: <strong className="text-[#23ffc8]">৳{(u.affiliateClaimable || 0).toLocaleString()}</strong> ·
                              Turnover: ৳{u.turnover.toLocaleString()} ·
                              Req: <strong className="text-amber-300">৳{(u.requiredTurnover || 0).toLocaleString()}</strong>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={u.vipLevel}
                              onChange={(e) =>
                                void handleAdjustUser(u.id, { vipLevel: parseInt(e.target.value) })
                              }
                              className="px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#ffe600] font-bold"
                            >
                              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  VIP {lvl}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() =>
                                void handleAdjustUser(u.id, {
                                  status: u.status === 'active' ? 'banned' : 'active',
                                })
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                                u.status === 'active'
                                  ? 'bg-rose-600/80 hover:bg-rose-600 text-white'
                                  : 'bg-emerald-600 text-white'
                              }`}
                            >
                              {u.status === 'active' ? (
                                <>
                                  <Ban className="w-3.5 h-3.5" /> Ban
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3.5 h-3.5" /> Unban
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Balance, Affiliate, Turnover & Password Reset Bar */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#075a51]/70">
                          <input
                            type="number"
                            placeholder="Main ± ৳"
                            value={balanceInputs[u.id] || ''}
                            onChange={(e) =>
                              setBalanceInputs({ ...balanceInputs, [u.id]: e.target.value })
                            }
                            className="w-24 px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-white"
                          />
                          <button
                            onClick={() => {
                              const amt = parseFloat(balanceInputs[u.id] || '500');
                              if (!isNaN(amt)) void handleAdjustUser(u.id, { balanceDelta: amt });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                          >
                            + Main
                          </button>
                          <button
                            onClick={() => {
                              const amt = parseFloat(balanceInputs[u.id] || '500');
                              if (!isNaN(amt))
                                void handleAdjustUser(u.id, { balanceDelta: -Math.abs(amt) });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                          >
                            - Main
                          </button>

                          <input
                            type="number"
                            placeholder="Affil +৳"
                            value={affiliateInputs[u.id] || ''}
                            onChange={(e) =>
                              setAffiliateInputs({ ...affiliateInputs, [u.id]: e.target.value })
                            }
                            className="w-24 px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-[#23ffc8] sm:ml-2"
                          />
                          <button
                            onClick={() => {
                              const amt = parseFloat(affiliateInputs[u.id] || '250');
                              if (!isNaN(amt)) void handleAdjustUser(u.id, { affiliateDelta: amt });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                          >
                            + Commission
                          </button>

                          <input
                            type="number"
                            min={0}
                            placeholder={`Req TO (${u.requiredTurnover || 0})`}
                            value={turnoverInputs[u.id] ?? ''}
                            onChange={(e) =>
                              setTurnoverInputs({ ...turnoverInputs, [u.id]: e.target.value })
                            }
                            className="w-28 px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] font-mono text-xs text-amber-300 sm:ml-2"
                          />
                          <button
                            onClick={() => {
                              const val = parseFloat(turnoverInputs[u.id] ?? '');
                              if (Number.isFinite(val) && val >= 0) {
                                void handleAdjustUser(u.id, { requiredTurnover: val });
                                setTurnoverInputs((prev) => ({ ...prev, [u.id]: '' }));
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/80 hover:bg-amber-500 text-slate-950 text-xs font-bold"
                          >
                            Set TO
                          </button>

                          <div className="flex items-center gap-1.5 sm:ml-auto">
                            <input
                              type="password"
                              placeholder="New Password"
                              value={passwordInputs[u.id] || ''}
                              onChange={(e) =>
                                setPasswordInputs({ ...passwordInputs, [u.id]: e.target.value })
                              }
                              className="w-32 px-2 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                            />
                            <button
                              onClick={() => {
                                const pw = (passwordInputs[u.id] || '').trim();
                                if (pw.length < 4) {
                                  notify('Password must be at least 4 characters');
                                  return;
                                }
                                void handleAdjustUser(u.id, { newPassword: pw });
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#05444d] hover:bg-[#095964] border border-[#0b5d66] text-[#ffe600] text-xs font-bold flex items-center gap-1"
                              title="Reset User Password"
                            >
                              <KeyRound className="w-3.5 h-3.5" /> Reset PW
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. GAMES, HOT GAMES PICKER, RTP & LIVE SPORTSBOOK CONTROL */}
              {tab === 'games' && (
                <div className="space-y-6">
                  {/* Admin-Selectable & Orderable Hot Games Manager */}
                  <AdminHotGamesPicker
                    dbGames={data.games}
                    totalGamesCount={data.totalGamesCount ?? data.stats.activeGames}
                    onRefresh={async () => {
                      await Promise.all([fetchOverview(false), fetchPagedAdminGames()]);
                    }}
                    onSyncFrontend={onSyncFrontend}
                    notify={notify}
                  />

                  {/* Global Game RTP % Controller & Bulk Apply */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#23ffc8]/40 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#23ffc8] flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-[#ffe600]" />
                          <span>
                            {isBangla
                              ? 'গেম RTP% (উইনিং রেট / কম-বেশি কন্ট্রোল)'
                              : 'Global Game RTP% Controller (House Edge & Win Rate)'}
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-300">
                          {isBangla
                            ? '৫০% থেকে ৯৯% এর মধ্যে সেট করলে গেম সিমুলেটরগুলোতে রিয়েল উইনিং চান্স কমবে বা বাড়বে।'
                            : 'Lower RTP% (e.g. 75%–88%) reduces player payout rate & increases house margin; apply globally or per game.'}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#001f26] border border-[#ffe600]/50 text-xs font-mono font-black text-[#ffe600] self-start sm:self-center">
                        Active RTP: {globalRtpStr || 94}%
                      </span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center gap-3">
                      <input
                        type="range"
                        min={50}
                        max={99}
                        step={0.5}
                        value={Math.max(50, Math.min(99, parseFloat(globalRtpStr) || 94))}
                        onChange={(e) => setGlobalRtpStr(e.target.value)}
                        className="flex-1 accent-[#ffe600] cursor-pointer"
                      />
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center bg-[#001f26] border border-[#0b5d66] rounded-lg px-2.5 py-1.5 w-24">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={globalRtpStr}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                              setGlobalRtpStr(cleaned);
                            }}
                            placeholder="94"
                            className="w-full bg-transparent text-xs font-mono font-bold text-[#ffe600] focus:outline-none"
                          />
                          <span className="text-xs font-bold text-slate-400">%</span>
                        </div>
                        <button
                          type="button"
                          disabled={rtpBulkBusy}
                          onClick={() => void handleSaveGlobalRtp(false)}
                          className="px-3 py-2 rounded-lg bg-[#013941] hover:bg-[#05444d] border border-[#23ffc8]/40 text-xs font-bold text-[#23ffc8] disabled:opacity-50"
                        >
                          {isBangla ? 'গ্লোবাল RTP সেভ' : 'Save Global RTP'}
                        </button>
                        <button
                          type="button"
                          disabled={rtpBulkBusy}
                          onClick={() => void handleSaveGlobalRtp(true)}
                          className="ck-gold-btn px-3.5 py-2 text-xs disabled:opacity-50"
                        >
                          {isBangla ? 'সব গেমে সেট করুন' : 'Apply to All Games'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Category Menu Bar Order & Visibility Manager */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Menu className="w-4 h-4 text-[#23ffc8]" />
                          <span>
                            {isBangla
                              ? 'গেম ক্যাটাগরি মেনু ও সিরিয়াল ম্যানেজার'
                              : 'Game Category Menu Order & Labels'}
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-300">
                          {isBangla
                            ? 'হট গেমস, স্লট, লাইভ ক্যাসিনো, ক্রিকেট, ফিশিং, লটারি, মাই গেমস, ডেইলি হুইল — কোনটার পর কোনটা থাকবে বা হাইড/শো তা কন্ট্রোল করুন।'
                            : 'Reorder, rename, or show/hide category tabs across the top menu bar, sidebar, and homepage grid.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={menuSaving}
                          onClick={() => {
                            updateDraftCategoryMenu(DEFAULT_CATEGORY_MENU);
                            void handleSaveCategoryMenu(DEFAULT_CATEGORY_MENU);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#001f26] hover:bg-[#013941] border border-[#0b5d66] text-xs font-bold text-slate-300 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          disabled={menuSaving}
                          onClick={() => void handleSaveCategoryMenu()}
                          className="ck-gold-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isBangla ? 'মেনু সেভ করুন' : 'Save Menu'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {currentCategoryMenu.map((item, idx) => (
                        <div
                          key={item.id}
                          className={`p-2.5 rounded-xl border flex flex-wrap items-center gap-2 ${
                            item.enabled
                              ? 'bg-[#013941] border-[#0b5d66]'
                              : 'bg-[#001c25] border-slate-700/60 opacity-75'
                          }`}
                        >
                          <span className="text-[11px] font-mono font-black text-[#ffe600] w-5">
                            #{idx + 1}
                          </span>
                          <div className="flex flex-col gap-1 flex-1 min-w-[160px]">
                            <input
                              type="text"
                              value={item.labelBn}
                              onChange={(e) => {
                                const next = currentCategoryMenu.map((m, i) =>
                                  i === idx ? { ...m, labelBn: e.target.value } : m
                                );
                                updateDraftCategoryMenu(next);
                              }}
                              placeholder="Bangla Label"
                              className="w-full px-2 py-1 rounded bg-[#001f26] border border-[#0b5d66] text-xs font-bold text-white"
                            />
                            <input
                              type="text"
                              value={item.labelEn}
                              onChange={(e) => {
                                const next = currentCategoryMenu.map((m, i) =>
                                  i === idx ? { ...m, labelEn: e.target.value } : m
                                );
                                updateDraftCategoryMenu(next);
                              }}
                              placeholder="English Label"
                              className="w-full px-2 py-1 rounded bg-[#001f26] border border-[#0b5d66] text-[11px] text-[#23ffc8]"
                            />
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveCategoryMenuItem(idx, -1)}
                              className="p-1.5 rounded bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] hover:border-[#23ffc8] disabled:opacity-30"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === currentCategoryMenu.length - 1}
                              onClick={() => moveCategoryMenuItem(idx, 1)}
                              className="p-1.5 rounded bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] hover:border-[#23ffc8] disabled:opacity-30"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = currentCategoryMenu.map((m, i) =>
                                  i === idx ? { ...m, enabled: !m.enabled } : m
                                );
                                updateDraftCategoryMenu(next);
                              }}
                              className={`px-2 py-1.5 rounded text-[10px] font-black ${
                                item.enabled
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-700 text-slate-300'
                              }`}
                            >
                              {item.enabled ? 'ON' : 'OFF'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Add Game Form */}
                  <form
                    onSubmit={handleAddGame}
                    className="p-4 rounded-2xl bg-[#002a33] border border-[#0b5d66] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
                  >
                    <div className="lg:col-span-2">
                      <label className="text-[11px] text-slate-300 block mb-1">New Game Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Mega Ace Deluxe"
                        value={newGameTitle}
                        onChange={(e) => setNewGameTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-300 block mb-1">GameCloud game_uid</label>
                      <input
                        type="text"
                        placeholder="e.g. jili_super_ace"
                        value={newGameCode}
                        onChange={(e) => setNewGameCode(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs font-mono text-[#23ffc8]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-300 block mb-1">Category</label>
                      <select
                        value={newGameCategory}
                        onChange={(e) => setNewGameCategory(e.target.value as CategoryId)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      >
                        <option value="slots">Slots</option>
                        <option value="crash">Crash</option>
                        <option value="live">Live Casino</option>
                        <option value="cricket">Cricket</option>
                        <option value="poker">Poker</option>
                        <option value="fishing">Fishing</option>
                        <option value="sports">Sports</option>
                        <option value="lottery">Lottery</option>
                        <option value="my_games">My Games (In-House)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-300 block mb-1">Provider</label>
                      <select
                        value={newGameProvider}
                        onChange={(e) => setNewGameProvider(e.target.value as ProviderId)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      >
                        <option value="JILI">JILI</option>
                        <option value="PG Soft">PG Soft</option>
                        <option value="Pragmatic Play">Pragmatic</option>
                        <option value="Evolution">Evolution</option>
                        <option value="Spribe">Spribe</option>
                        <option value="FC">FC</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-300 block mb-1">Cover Art</label>
                      <select
                        value={newGameImage}
                        onChange={(e) => setNewGameImage(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#23ffc8]"
                      >
                        {GAME_PRESET_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
                      <div className="w-24">
                        <label className="text-[11px] text-slate-300 block mb-1">RTP%</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={newGameRtpStr}
                          onChange={(e) => setNewGameRtpStr(e.target.value.replace(/[^0-9.]/g, ''))}
                          className="w-full px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs font-mono text-[#ffe600]"
                        />
                      </div>
                      <button type="submit" className="self-end ck-gold-btn px-5 py-2 text-xs flex items-center justify-center gap-1">
                        <Plus className="w-4 h-4" />
                        Add Game
                      </button>
                    </div>
                  </form>

                  {/* Paginated Games Catalog Manager (20 per page) */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#ffe600]">
                          {isBangla ? 'গেম ক্যাটালগ ও RTP ম্যানেজার' : 'Game Catalog & UID Manager'}
                        </h3>
                        <p className="text-[11px] text-slate-300">
                          {pagedGamesState.totalCatalog > 0
                            ? `${pagedGamesState.total.toLocaleString()} / ${pagedGamesState.totalCatalog.toLocaleString()} games · Page ${pagedGamesState.page} of ${pagedGamesState.totalPages}`
                            : `${(data.totalGamesCount ?? data.games.length).toLocaleString()} games`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={adminGameSearch}
                          onChange={(e) => {
                            setAdminGameSearch(e.target.value);
                            setAdminGamePage(1);
                          }}
                          placeholder={isBangla ? 'গেম বা UID খুঁজুন...' : 'Search game or UID...'}
                          className="px-3 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white w-44 sm:w-52"
                        />
                        <select
                          value={adminGameProvider}
                          onChange={(e) => {
                            setAdminGameProvider(e.target.value);
                            setAdminGamePage(1);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#23ffc8] font-bold"
                        >
                          <option value="ALL">All Providers</option>
                          {pagedGamesState.providers.map((p) => (
                            <option key={p.name} value={p.name}>
                              {p.name} ({p.count})
                            </option>
                          ))}
                        </select>
                        <select
                          value={adminGameStatus}
                          onChange={(e) => {
                            setAdminGameStatus(e.target.value as 'all' | 'active' | 'inactive');
                            setAdminGamePage(1);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="inactive">Hidden</option>
                        </select>
                      </div>
                    </div>

                    {pagedGamesState.totalCatalog > 0 && !pagedGamesState.loading && pagedGamesState.games.length === 0 ? (
                      <div className="p-6 rounded-xl bg-[#001f26] border border-[#0b5d66] text-center text-xs text-slate-300">
                        {isBangla ? 'কোনো ম্যাচিং গেম পাওয়া যায়নি' : 'No games match your search or filter.'}
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(pagedGamesState.totalCatalog > 0 ? pagedGamesState.games : data.games.slice(0, 20)).map((g) => (
                        <div
                          key={g.id}
                          className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {g.image ? (
                                <img
                                  src={g.image}
                                  alt={g.title}
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                  className="w-10 h-12 rounded-lg object-cover border border-[#0b5d66] shrink-0"
                                />
                              ) : (
                                <span className="text-2xl shrink-0">{g.coverEmoji}</span>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{g.title}</div>
                                <div className="text-[10px] text-[#23ffc8] font-mono">
                                  {g.provider} · {g.category} · Min ৳{g.minBet}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                key={`${g.id}-rtp-${g.rtp}`}
                                type="text"
                                inputMode="decimal"
                                defaultValue={String(g.rtp)}
                                onBlur={(e) => {
                                  const parsed = parseFloat(e.target.value);
                                  const nextRtp = Number.isFinite(parsed)
                                    ? Math.max(50, Math.min(99, parsed))
                                    : g.rtp;
                                  if (nextRtp !== g.rtp) {
                                    void handleUpdateGame(g.id, { rtp: nextRtp });
                                  }
                                }}
                                className="w-14 px-1.5 py-1 rounded bg-[#001f26] border border-[#0b5d66] text-[11px] font-mono text-[#ffe600] text-center"
                                title="RTP % (50-99)"
                              />
                              <button
                                onClick={() => void handleUpdateGame(g.id, { isHot: !g.isHot })}
                                className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  g.isHot ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                HOT
                              </button>
                              <button
                                onClick={() => void handleUpdateGame(g.id, { active: !g.active })}
                                className={`px-2 py-1 rounded text-[10px] font-bold ${
                                  g.active ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
                                }`}
                              >
                                {g.active ? 'ON' : 'OFF'}
                              </button>
                              <button
                                onClick={() => void handleDeleteGame(g.id)}
                                className="p-1.5 text-rose-400 hover:text-rose-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 pt-1.5 border-t border-[#075a51]/60 text-[10px]">
                            <span className="text-slate-400 shrink-0 font-mono">game_uid:</span>
                            <input
                              key={`${g.id}-uid-${g.gameCode || ''}`}
                              type="text"
                              defaultValue={g.gameCode || ''}
                              placeholder={`${String(g.provider || '').toLowerCase().replace(/[^a-z0-9]/g, '')}_${g.id.replace(/[^a-z0-9_]/gi, '_')}`}
                              onBlur={(e) => {
                                const nextVal = e.target.value.trim();
                                if (nextVal !== (g.gameCode || '')) {
                                  void handleUpdateGame(g.id, { gameCode: nextVal });
                                }
                              }}
                              className="flex-1 min-w-0 px-2 py-1 rounded bg-[#001f26] border border-[#0b5d66] font-mono text-[#23ffc8]"
                              title="Exact GameCloud API game_uid (saved on blur)"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    )}

                    {pagedGamesState.totalPages > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#075a51]/60 text-xs">
                        <button
                          type="button"
                          disabled={pagedGamesState.page <= 1 || pagedGamesState.loading}
                          onClick={() => setAdminGamePage((p) => Math.max(1, p - 1))}
                          className="px-3 py-1.5 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#23ffc8] font-bold disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <div className="flex items-center gap-1 flex-wrap justify-center">
                          {Array.from(
                            { length: Math.min(7, pagedGamesState.totalPages) },
                            (_, idx) => {
                              const half = 3;
                              let start = Math.max(1, pagedGamesState.page - half);
                              const end = Math.min(pagedGamesState.totalPages, start + 6);
                              start = Math.max(1, end - 6);
                              return start + idx;
                            }
                          )
                            .filter((p) => p <= pagedGamesState.totalPages)
                            .map((p) => (
                              <button
                                key={p}
                                type="button"
                                onClick={() => setAdminGamePage(p)}
                                className={`min-w-[30px] h-7 px-2 rounded-lg font-mono font-bold ${
                                  p === pagedGamesState.page
                                    ? 'bg-[#ffe600] text-[#3d1700]'
                                    : 'bg-[#001f26] border border-[#0b5d66] text-slate-300'
                                }`}
                              >
                                {p}
                              </button>
                            ))}
                        </div>
                        <button
                          type="button"
                          disabled={pagedGamesState.page >= pagedGamesState.totalPages || pagedGamesState.loading}
                          onClick={() =>
                            setAdminGamePage((p) => Math.min(pagedGamesState.totalPages, p + 1))
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#23ffc8] font-bold disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Live Sports Fixtures & Match Settler */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
                    <h3 className="text-sm font-bold text-[#ffe600] flex items-center gap-2">
                      <Trophy className="w-4 h-4" />
                      <span>Sportsbook Match Manager & Result Settler</span>
                    </h3>

                    <form onSubmit={handleAddSportsMatch} className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end">
                      <input
                        type="text"
                        placeholder="Tournament (BPL)"
                        value={newMatchTournament}
                        onChange={(e) => setNewMatchTournament(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Team 1"
                        value={newMatchTeam1}
                        onChange={(e) => setNewMatchTeam1(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Team 2"
                        value={newMatchTeam2}
                        onChange={(e) => setNewMatchTeam2(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                      <input
                        type="number"
                        step="0.05"
                        value={newMatchOdds1}
                        onChange={(e) => setNewMatchOdds1(parseFloat(e.target.value) || 1.9)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#ffe600] font-mono"
                        title="Odds 1"
                      />
                      <input
                        type="number"
                        step="0.05"
                        value={newMatchOdds2}
                        onChange={(e) => setNewMatchOdds2(parseFloat(e.target.value) || 1.9)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#ffe600] font-mono"
                        title="Odds 2"
                      />
                      <button type="submit" className="ck-gold-btn px-3 py-2 text-xs">
                        + Add Match
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {data.sportsMatches.map((m) => (
                        <div
                          key={m.id}
                          className="p-3.5 rounded-xl bg-[#013941] border border-[#0b5d66] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-white">
                              {m.team1} vs {m.team2}{' '}
                              <span className="text-[10px] font-mono text-[#23ffc8] ml-1">
                                ({m.status})
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-300 font-mono">
                              {m.tournament} · Odds: {m.odds1} / {m.odds2}
                              {m.winner && <span className="text-[#ffe600] ml-2">Winner: {m.winner}</span>}
                            </div>
                          </div>

                          {m.status !== 'FINISHED' && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                onClick={() => void handleSettleMatch(m.id, m.team1)}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                              >
                                Win: {m.team1}
                              </button>
                              <button
                                onClick={() => void handleSettleMatch(m.id, 'Draw')}
                                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold"
                              >
                                Draw
                              </button>
                              <button
                                onClick={() => void handleSettleMatch(m.id, m.team2)}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                              >
                                Win: {m.team2}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 5A. ANNOUNCEMENTS / NOTIFICATIONS (ঘোষণা) A-TO-Z CRUD */}
              {tab === 'announcements' && (
                <AdminAnnouncementsSection
                  announcements={data.announcements || []}
                  showOnVisit={settingsDraft.showAnnouncementOnVisit !== false}
                  onToggleShowOnVisit={async (val) => {
                    await handleToggleSettingBool('showAnnouncementOnVisit', val);
                  }}
                  onRefresh={() => fetchOverview(false)}
                  onSyncFrontend={onSyncFrontend}
                  notify={notify}
                  presetImages={BANNER_PRESET_IMAGES}
                />
              )}

              {/* 5. BANNERS, PROMOTIONS & MISSIONS */}
              {tab === 'marketing' && (
                <div className="space-y-6">
                  {/* Banners */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
                    <h3 className="text-sm font-bold text-[#ffe600]">Hero Carousel Banners (Add & Edit)</h3>
                    <form onSubmit={handleAddBanner} className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <input
                          type="text"
                          placeholder="Banner headline (Bangla or English)..."
                          value={newBannerTitle}
                          onChange={(e) => setNewBannerTitle(e.target.value)}
                          className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                        />
                        <select
                          value={BANNER_PRESET_IMAGES.some((p) => p.url === newBannerImage) ? newBannerImage : ''}
                          onChange={(e) => {
                            if (e.target.value) setNewBannerImage(e.target.value);
                          }}
                          className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#23ffc8]"
                        >
                          <option value="">Custom / Uploaded Image</option>
                          {BANNER_PRESET_IMAGES.map((img) => (
                            <option key={img.url} value={img.url}>
                              {img.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="1.5%"
                            value={newBannerStat}
                            onChange={(e) => setNewBannerStat(e.target.value)}
                            className="w-20 px-2.5 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-[#ffe600] font-mono"
                          />
                          <button type="submit" className="flex-1 ck-gold-btn px-3 py-2 text-xs">
                            + Add
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="Or paste custom banner image URL..."
                          value={newBannerImage}
                          onChange={(e) => setNewBannerImage(e.target.value)}
                          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[11px] font-mono text-slate-200"
                        />
                        <label className="px-3 py-1.5 rounded-lg bg-[#013941] hover:bg-[#054c56] border border-[#0b5d66] text-[11px] font-bold text-[#23ffc8] flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Banner</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleUploadImageFile(e.target.files?.[0], (url) =>
                                setNewBannerImage(url)
                              )
                            }
                          />
                        </label>
                      </div>
                    </form>

                    {/* Inline Edit Banner Form */}
                    {editingBanner && (
                      <form
                        onSubmit={handleSaveBannerEdit}
                        className="p-4 rounded-xl bg-[#001f26] border-2 border-[#ffe600]/60 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-[#ffe600]">
                            Editing Banner: {editingBanner.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingBanner(null)}
                            className="text-xs text-slate-400 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">
                              Title (Bangla)
                            </label>
                            <input
                              type="text"
                              value={editingBanner.titleBn}
                              onChange={(e) =>
                                setEditingBanner({
                                  ...editingBanner,
                                  titleBn: e.target.value,
                                  title: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">
                              Subtitle (Bangla)
                            </label>
                            <input
                              type="text"
                              value={editingBanner.subtitleBn}
                              onChange={(e) =>
                                setEditingBanner({
                                  ...editingBanner,
                                  subtitleBn: e.target.value,
                                  subtitle: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">
                              Highlight Stat (e.g. 1.5%, VIP 8)
                            </label>
                            <input
                              type="text"
                              value={editingBanner.highlightStat}
                              onChange={(e) =>
                                setEditingBanner({ ...editingBanner, highlightStat: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#ffe600] font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">
                              Badge Label
                            </label>
                            <input
                              type="text"
                              value={editingBanner.badge}
                              onChange={(e) =>
                                setEditingBanner({ ...editingBanner, badge: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#23ffc8] font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">
                              Button Text (Bangla)
                            </label>
                            <input
                              type="text"
                              value={editingBanner.actionTextBn}
                              onChange={(e) =>
                                setEditingBanner({
                                  ...editingBanner,
                                  actionTextBn: e.target.value,
                                  actionText: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">
                              Button Action
                            </label>
                            <select
                              value={editingBanner.actionType}
                              onChange={(e) =>
                                setEditingBanner({ ...editingBanner, actionType: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-[#23ffc8]"
                            >
                              <option value="deposit">Deposit</option>
                              <option value="vip">VIP Club</option>
                              <option value="daily_wheel">Daily Wheel</option>
                              <option value="lucky_spin">Lucky Spin</option>
                              <option value="category_cricket">Cricket Betting</option>
                              <option value="game_aviator">Play Aviator</option>
                              <option value="promos">Promotions</option>
                              <option value="agent">Invite Friends</option>
                              <option value="app_download">App Download</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editingBanner.image}
                              onChange={(e) =>
                                setEditingBanner({ ...editingBanner, image: e.target.value })
                              }
                              placeholder="Banner image URL"
                              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-[11px] font-mono text-white"
                            />
                            <label className="px-3 py-2 rounded-lg bg-[#013941] hover:bg-[#054c56] border border-[#0b5d66] text-[11px] font-bold text-[#23ffc8] flex items-center gap-1.5 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadImageFile(e.target.files?.[0], (url) =>
                                    setEditingBanner({ ...editingBanner, image: url })
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button type="submit" className="ck-gold-btn px-4 py-2 text-xs flex items-center gap-1.5">
                            <Save className="w-3.5 h-3.5" />
                            Save Banner Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBanner(null)}
                            className="px-4 py-2 rounded-lg bg-[#013941] border border-[#0b5d66] text-xs text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {data.banners.map((b) => (
                        <div
                          key={b.id}
                          className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={b.image}
                              alt={b.title}
                              referrerPolicy="no-referrer"
                              className="w-16 h-10 rounded-lg object-cover border border-[#0b5d66] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{b.titleBn}</div>
                              <div className="text-[10px] text-[#23ffc8] font-mono">
                                Stat: {b.highlightStat} · Badge: {b.badge}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => setEditingBanner({ ...b })}
                              className="px-2.5 py-1 rounded bg-[#002830] hover:bg-[#054c56] border border-[#0b5d66] text-[#ffe600] text-xs font-bold flex items-center gap-1"
                              title="Edit Banner"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => void handleToggleBanner(b)}
                              className={`px-3 py-1 rounded text-xs font-bold ${
                                b.active ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
                              }`}
                            >
                              {b.active ? 'Active' : 'Hidden'}
                            </button>
                            <button
                              onClick={() => void handleDeleteBanner(b.id)}
                              className="p-1.5 text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Promotions */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <h3 className="text-sm font-bold text-[#23ffc8]">Promotions & Bonus Codes</h3>
                    <form onSubmit={handleAddPromo} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="Promo Title..."
                        value={newPromoTitle}
                        onChange={(e) => setNewPromoTitle(e.target.value)}
                        className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Code"
                        value={newPromoCode}
                        onChange={(e) => setNewPromoCode(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs font-mono text-[#ffe600]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={newPromoPercent}
                          onChange={(e) => setNewPromoPercent(parseInt(e.target.value) || 10)}
                          className="w-16 px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs font-mono text-white"
                        />
                        <button type="submit" className="flex-1 ck-gold-btn px-3 py-2 text-xs">
                          + Promo
                        </button>
                      </div>
                    </form>
                    {data.promotions.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{p.titleBn}</div>
                          <div className="text-[10px] text-[#ffe600] font-mono">
                            Code: {p.code} · {p.bonusPercent}% (Max ৳{p.maxAmount})
                          </div>
                        </div>
                        <button
                          onClick={() => void handleTogglePromo(p)}
                          className={`px-3 py-1 rounded text-xs font-bold ${
                            p.active ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {p.active ? 'Active' : 'Paused'}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Missions CRUD */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-3">
                    <h3 className="text-sm font-bold text-[#ffe600] flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      <span>Daily Player Missions</span>
                    </h3>
                    <form onSubmit={handleAddMission} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="Mission Title..."
                        value={newMissionTitle}
                        onChange={(e) => setNewMissionTitle(e.target.value)}
                        className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Turnover Target"
                        value={newMissionTarget}
                        onChange={(e) => setNewMissionTarget(parseInt(e.target.value) || 1000)}
                        className="px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs font-mono text-white"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Reward ৳"
                          value={newMissionReward}
                          onChange={(e) => setNewMissionReward(parseInt(e.target.value) || 88)}
                          className="w-20 px-2 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs font-mono text-[#ffe600]"
                        />
                        <button type="submit" className="flex-1 ck-gold-btn px-3 py-2 text-xs">
                          + Mission
                        </button>
                      </div>
                    </form>
                    {data.missions.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{m.titleBn}</div>
                          <div className="text-[10px] text-[#23ffc8] font-mono">
                            Target: {m.targetValue.toLocaleString()} ({m.targetType}) · Reward: ৳{m.rewardAmount}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => void handleToggleMission(m)}
                            className={`px-3 py-1 rounded text-xs font-bold ${
                              m.active ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {m.active ? 'Active' : 'Paused'}
                          </button>
                          <button
                            onClick={() => void handleDeleteMission(m.id)}
                            className="p-1.5 text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. MODERATOR & ADMIN LIVE SUPPORT INBOX WITH SS PROOFS */}
              {tab === 'support' && (
                <AdminSupportChatSection
                  messages={data.supportMessages}
                  isBangla={isBangla}
                  onReply={async (userId, text, imageUrl) => {
                    const res = await authFetch('/api/admin/support/reply', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ userId, text, imageUrl }),
                    });
                    if (!res.ok) {
                      const err = await res.json().catch(() => ({}));
                      notify(err.error || 'Failed to send reply');
                      return;
                    }
                    notify(isBangla ? 'রিপ্লাই পাঠানো হয়েছে!' : 'Reply sent!');
                    await fetchOverview(false);
                  }}
                  onDeleteMessage={async (msgId) => {
                    const res = await authFetch(`/api/admin/support/message/${encodeURIComponent(msgId)}`, {
                      method: 'DELETE',
                    });
                    if (!res.ok) {
                      const err = await res.json().catch(() => ({}));
                      notify(err.error || 'Failed to delete message');
                      return;
                    }
                    notify(isBangla ? 'চ্যাট মেসেজ ডিলিট হয়েছে!' : 'Message deleted!');
                    await fetchOverview(false);
                  }}
                  onDeleteThread={async (userId) => {
                    const res = await authFetch(`/api/admin/support/thread/${encodeURIComponent(userId)}`, {
                      method: 'DELETE',
                    });
                    if (!res.ok) {
                      const err = await res.json().catch(() => ({}));
                      notify(err.error || 'Failed to clear chat history');
                      return;
                    }
                    notify(isBangla ? 'সম্পূর্ণ চ্যাট হিস্ট্রি ডিলিট হয়েছে!' : 'Chat history cleared!');
                    await fetchOverview(false);
                  }}
                />
              )}

              {/* SEPARATE DEPOSITS, WITHDRAWALS & ALL FINANCE LEDGER */}
              {(tab === 'dw_desk' || tab === 'deposits_desk' || tab === 'withdrawals_desk') && (
                <AdminDepositsWithdrawalsSection
                  transactions={data.transactions}
                  users={data.users}
                  busyId={txBusyId}
                  lockedView={
                    tab === 'deposits_desk'
                      ? 'deposits'
                      : tab === 'withdrawals_desk'
                        ? 'withdrawals'
                        : undefined
                  }
                  isBangla={isBangla}
                  onAction={async (txId, action, note) => {
                    setTxBusyId(txId);
                    try {
                      const res = await authFetch(`/api/admin/transactions/${txId}/action`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action, note }),
                      });
                      const json = await res.json().catch(() => ({}));
                      if (!res.ok) {
                        notify(json.error || 'Action failed');
                        return;
                      }
                      notify(
                        action === 'approve'
                          ? isBangla
                            ? 'অনুমোদিত হয়েছে!'
                            : 'Transaction approved!'
                          : isBangla
                            ? 'বাতিল হয়েছে!'
                            : 'Transaction rejected!'
                      );
                      await fetchOverview(false);
                      onSyncFrontend();
                    } finally {
                      setTxBusyId(null);
                    }
                  }}
                  onQuickAdjustUser={async (userId, delta, label) => {
                    const res = await authFetch(`/api/admin/users/${userId}/adjust`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ balanceDelta: delta, note: label }),
                    });
                    if (res.ok) {
                      notify(isBangla ? 'ব্যালেন্স সমন্বয় সম্পন্ন!' : 'Balance adjusted!');
                      await fetchOverview(false);
                    }
                  }}
                />
              )}

              {/* AUTO PAYMENT GATEWAYS */}
              {tab === 'auto_gateways' && (
                <AdminAutoGatewaySection
                  gateways={data.gateways}
                  isBangla={isBangla}
                  onSaveGateway={async (id, patch) => {
                    const res = await authFetch(`/api/admin/gateways/${id}`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(patch),
                    });
                    if (res.ok) {
                      notify(isBangla ? `${id} অটো গেটওয়ে সেভ হয়েছে!` : `${id} Auto gateway saved!`);
                      await fetchOverview(false);
                      onSyncFrontend();
                    }
                  }}
                />
              )}

              {/* ENHANCED USERS SEARCH, P/L, TURNOVER & BALANCE CONTROL */}
              {tab === 'users_control' && (
                <AdminUsersControlSection
                  users={data.users}
                  isBangla={isBangla}
                  onAdjustUser={async (userId, payload) => {
                    const res = await authFetch(`/api/admin/users/${userId}/adjust`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(payload),
                    });
                    const json = await res.json().catch(() => ({}));
                    if (!res.ok) {
                      notify(json.error || 'Failed to adjust user');
                      return;
                    }
                    notify(isBangla ? 'ইউজারের তথ্য আপডেট হয়েছে!' : 'User updated!');
                    await fetchOverview(false);
                  }}
                />
              )}

              {/* ADMIN BROADCAST PUSH NOTIFICATIONS */}
              {tab === 'push_notifications' && (
                <AdminNotificationsSection
                  notifications={data.notifications || []}
                  isBangla={isBangla}
                  onCreate={async (payload) => {
                    const res = await authFetch('/api/admin/notifications', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(payload),
                    });
                    if (res.ok) {
                      notify(isBangla ? 'পুশ নোটিফিকেশন পাঠানো হয়েছে!' : 'Notification broadcast sent!');
                      await fetchOverview(false);
                      onSyncFrontend();
                    }
                  }}
                  onToggle={async (id, active) => {
                    const res = await authFetch(`/api/admin/notifications/${id}`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ active }),
                    });
                    if (res.ok) {
                      await fetchOverview(false);
                      onSyncFrontend();
                    }
                  }}
                  onDelete={async (id) => {
                    const res = await authFetch(`/api/admin/notifications/${id}`, {
                      method: 'DELETE',
                    });
                    if (res.ok) {
                      notify(isBangla ? 'নোটিফিকেশন মুছে ফেলা হয়েছে' : 'Notification deleted');
                      await fetchOverview(false);
                      onSyncFrontend();
                    }
                  }}
                />
              )}

              {/* RBAC ROLES & ACCESS RULES */}
              {tab === 'roles_access' && (
                <AdminRolesAccessSection
                  users={data.users}
                  currentRole={staffRole}
                  isBangla={isBangla}
                  onUpdateRole={async (userId, role, permissions) => {
                    const res = await authFetch(`/api/admin/users/${userId}/role`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ role, permissions }),
                    });
                    const json = await res.json().catch(() => ({}));
                    if (!res.ok) {
                      notify(json.error || 'Role update failed');
                      return;
                    }
                    notify(isBangla ? 'রোল ও অ্যাক্সেস রুলস আপডেট হয়েছে!' : 'Role & permissions saved!');
                    await fetchOverview(false);
                  }}
                />
              )}

              {/* CLOUDFLARE <-> FIREBASE FIRESTORE SYNC */}
              {tab === 'firebase_sync' && (
                <AdminFirebaseSyncSection
                  users={data.users}
                  transactions={data.transactions}
                  gateways={data.gateways}
                  notifications={data.notifications || []}
                  supportMessages={data.supportMessages}
                  syncedBy={data.currentStaff?.username || 'admin'}
                  isBangla={isBangla}
                />
              )}

              {/* 7. MOBILE & SITE A-TO-Z SETTINGS */}
              {tab === 'settings' && (
                <div className="space-y-5">
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
                    <h3 className="text-sm font-bold text-[#23ffc8] flex items-center gap-2">
                      <Smartphone className="w-4 h-4" />
                      <span>Mobile & Frontend Display Controls</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <label className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between cursor-pointer">
                        <span className="font-bold text-white">Mobile Bottom Nav</span>
                        <input
                          type="checkbox"
                          checked={settingsDraft.showMobileBottomNav}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              showMobileBottomNav: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#ffe600]"
                        />
                      </label>
                      <label className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between cursor-pointer">
                        <span className="font-bold text-white">Featured Games Widget</span>
                        <input
                          type="checkbox"
                          checked={settingsDraft.showFeaturedWidget}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              showFeaturedWidget: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#ffe600]"
                        />
                      </label>
                      <label className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between cursor-pointer">
                        <span className="font-bold text-white">Live Jackpot Ticker</span>
                        <input
                          type="checkbox"
                          checked={settingsDraft.showJackpotTicker}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              showJackpotTicker: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#ffe600]"
                        />
                      </label>
                      <div className="p-3 rounded-xl bg-[#013941] border border-[#0b5d66] flex items-center justify-between">
                        <span className="font-bold text-white">Default Language</span>
                        <select
                          value={settingsDraft.defaultLanguage}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              defaultLanguage: e.target.value as 'bn' | 'en',
                            })
                          }
                          className="px-2 py-1 rounded bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-bold"
                        >
                          <option value="bn">বাংলা</option>
                          <option value="en">English</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] space-y-4">
                    <h3 className="text-sm font-bold text-[#ffe600]">
                      Global Economy, Brand & Social Links (Controlled A-to-Z)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-xl bg-[#013941] border border-[#0b5d66] flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="h-12 w-32 rounded-lg bg-[#001f26] border border-[#0b5d66] flex items-center justify-center overflow-hidden shrink-0 px-2">
                          {settingsDraft.siteLogoUrl?.trim() ? (
                            <img
                              src={settingsDraft.siteLogoUrl}
                              alt="Site Logo Preview"
                              referrerPolicy="no-referrer"
                              className="max-h-10 max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-xs font-black text-[#ffe600]">
                              {settingsDraft.brandLeft} | {settingsDraft.brandRight}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 space-y-1.5 min-w-0">
                          <label className="text-[11px] font-bold text-[#23ffc8] block">
                            Site Logo URL or Upload (Header & Footer)
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <input
                              type="text"
                              placeholder="https://... or upload logo image (leave empty for wordmark)"
                              value={settingsDraft.siteLogoUrl || ''}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, siteLogoUrl: e.target.value })
                              }
                              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono text-[11px]"
                            />
                            <label className="px-3 py-1.5 rounded-lg bg-[#002830] hover:bg-[#054c56] border border-[#0b5d66] text-[#23ffc8] text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadImageFile(e.target.files?.[0], (url) =>
                                    setSettingsDraft({ ...settingsDraft, siteLogoUrl: url })
                                  )
                                }
                              />
                            </label>
                            {settingsDraft.siteLogoUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSettingsDraft({ ...settingsDraft, siteLogoUrl: '' })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[11px] font-bold"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Brand Left Wordmark</label>
                        <input
                          type="text"
                          value={settingsDraft.brandLeft}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, brandLeft: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Brand Right Wordmark</label>
                        <input
                          type="text"
                          value={settingsDraft.brandRight}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, brandRight: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-emerald-400 font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Jackpot Pool (৳ BDT)</label>
                        <input
                          type="number"
                          value={settingsDraft.jackpotPool}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              jackpotPool: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-slate-300 block mb-1">Announcement Marquee (Bangla)</label>
                        <input
                          type="text"
                          value={settingsDraft.announcementBn}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, announcementBn: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-slate-300 block mb-1">Announcement Marquee (English)</label>
                        <input
                          type="text"
                          value={settingsDraft.announcementEn}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, announcementEn: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Signup Bonus (৳ BDT)</label>
                        <input
                          type="number"
                          value={settingsDraft.signupBonus}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              signupBonus: parseInt(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Referral Bonus (৳ BDT)</label>
                        <input
                          type="number"
                          value={settingsDraft.referralBonus}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              referralBonus: parseInt(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Affiliate Commission %</label>
                        <input
                          type="number"
                          value={settingsDraft.affiliateCommissionPercent}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              affiliateCommissionPercent: parseInt(e.target.value) || 35,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Bet Rebate %</label>
                        <input
                          type="number"
                          step="0.1"
                          value={settingsDraft.rebatePercent}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              rebatePercent: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Deposit Turnover Rule (x)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={settingsDraft.defaultTurnoverMultiplier ?? 1.1}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              defaultTurnoverMultiplier: parseFloat(e.target.value) || 1.1,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Promo Bonus (WELCOME10 ৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.promoSignupBonus ?? 10}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              promoSignupBonus: parseInt(e.target.value) || 10,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Promo Turnover Rule (x)</label>
                        <input
                          type="number"
                          value={settingsDraft.promoTurnoverMultiplier ?? 10}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              promoTurnoverMultiplier: parseInt(e.target.value) || 10,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">3-Day Daily Login Bonus (৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.dailyLoginBonusAmount ?? 20}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              dailyLoginBonusAmount: parseInt(e.target.value) || 20,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Loss Recovery Cashback (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={settingsDraft.lossCashbackPercent ?? 5}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              lossCashbackPercent: parseFloat(e.target.value) || 5,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-emerald-400 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Min Rebate Claim (৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.minRebateClaim ?? 10}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              minRebateClaim: Math.max(1, parseInt(e.target.value) || 1),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Min Loss Cashback Claim (৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.lossCashbackMinClaim ?? 20}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              lossCashbackMinClaim: Math.max(1, parseInt(e.target.value) || 1),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-emerald-400 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">VIP Weekly Min Turnover (৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.vipMinTurnoverForWeekly ?? 1000}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              vipMinTurnoverForWeekly: Math.max(0, parseInt(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-xl bg-[#001d24] border border-[#ffe600]/40 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-black text-[#ffe600]">
                              {isBangla ? 'ডেইলি ফ্রি স্পিন ও হুইল কন্ট্রোল' : 'Daily Free Spin & Wheel Controls'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {isBangla
                                ? 'সব ইউজারের জন্য ফ্রি স্পিন চালু/বন্ধ ও কুলডাউন ঘণ্টা নির্ধারণ করুন।'
                                : 'Toggle daily spin availability, free mode vs deposit requirement, and cooldown hours.'}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  spinEnabled: settingsDraft.spinEnabled === false ? true : false,
                                })
                              }
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-black border transition-colors ${
                                settingsDraft.spinEnabled !== false
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : 'bg-rose-950/60 border-rose-500 text-rose-300'
                              }`}
                            >
                              {settingsDraft.spinEnabled !== false
                                ? 'Wheel: ON'
                                : 'Wheel: OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  spinFreeForAll: settingsDraft.spinFreeForAll === false ? true : false,
                                })
                              }
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-black border transition-colors ${
                                settingsDraft.spinFreeForAll !== false
                                  ? 'bg-[#ffe600]/20 border-[#ffe600] text-[#ffe600]'
                                  : 'bg-[#013941] border-[#0b5d66] text-slate-300'
                              }`}
                            >
                              {settingsDraft.spinFreeForAll !== false
                                ? 'Mode: FREE Daily Spin'
                                : 'Mode: Deposit Required'}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-slate-300 block mb-1">Spin Cooldown (Hours)</label>
                            <input
                              type="number"
                              min={1}
                              max={168}
                              value={settingsDraft.spinCooldownHours ?? 24}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  spinCooldownHours: Math.max(1, parseInt(e.target.value) || 24),
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-slate-300 block mb-1">
                              Min Deposit if NOT Free (৳)
                            </label>
                            <input
                              type="number"
                              value={settingsDraft.spinMinDeposit ?? 100}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  spinMinDeposit: Math.max(0, parseInt(e.target.value) || 0),
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                            />
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">App Download Bonus (৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.appBonusAmount ?? 88}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              appBonusAmount: Math.max(0, parseInt(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#23ffc8] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">App Bonus Min Deposit (৳)</label>
                        <input
                          type="number"
                          value={settingsDraft.appBonusMinDeposit ?? 100}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              appBonusMinDeposit: Math.max(0, parseInt(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-[#ffe600] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">WhatsApp Support URL</label>
                        <input
                          type="text"
                          value={settingsDraft.whatsappUrl}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, whatsappUrl: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 block mb-1">Telegram Channel URL</label>
                        <input
                          type="text"
                          value={settingsDraft.telegramUrl}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, telegramUrl: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#001f26] border border-[#0b5d66] text-white font-mono"
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => void handleSaveSettings()}
                      className="ck-gold-btn px-6 py-3 text-xs flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      Save & Push All Settings Live
                    </button>
                  </div>
                </div>
              )}

              {/* 8. GAMECLOUD API v1.1 */}
              {tab === 'gamecloud' && (
                <GameCloudAdminSection
                  users={data.users}
                  onRefreshParent={() => fetchOverview(false)}
                  onSyncFrontend={onSyncFrontend}
                  notify={notify}
                />
              )}

              {/* 9. AUDIT LOG & SAFE BACKUP */}
              {tab === 'audit' && (
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#002a33] border border-[#0b5d66] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black text-[#ffe600] flex items-center gap-2">
                        <History className="w-4 h-4 text-[#23ffc8]" />
                        {isBangla ? 'অ্যাডমিন অডিট লগ ও ব্যাকআপ' : 'Admin Audit Log & Safe Backup'}
                      </h3>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        {isBangla
                          ? 'প্রতিটি অ্যাডমিন পরিবর্তন এখানে স্থায়ীভাবে সংরক্ষিত হয়। ব্যাকআপ ফাইলে কোনো পাসওয়ার্ড বা গোপন চাবি থাকে না।'
                          : 'Every admin change is saved permanently with timestamp and actor. Backup JSON automatically omits passwords & secrets.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDownloadBackup()}
                      className="ck-gold-btn px-4 py-2 text-xs flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      {isBangla ? 'ব্যাকআপ ডাউনলোড (JSON)' : 'Download Backup JSON'}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#013941] border border-[#0b5d66] space-y-3">
                    <div className="relative max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={auditSearch}
                        onChange={(e) => setAuditSearch(e.target.value)}
                        placeholder={isBangla ? 'অ্যাকশন, টার্গেট বা অ্যাডমিন খুঁজুন...' : 'Filter by action, target, or actor...'}
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#001f26] border border-[#0b5d66] text-xs text-white"
                      />
                    </div>

                    <div className="overflow-x-auto max-h-[55vh] overflow-y-auto rounded-xl border border-[#0b5d66]">
                      <table className="w-full text-[11px] text-left">
                        <thead className="bg-[#002632] text-[#23ffc8] uppercase sticky top-0">
                          <tr>
                            <th className="px-3 py-2">Time</th>
                            <th className="px-3 py-2">Admin</th>
                            <th className="px-3 py-2">Action</th>
                            <th className="px-3 py-2">Target</th>
                            <th className="px-3 py-2">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#07444d] bg-[#001d24]">
                          {(data.auditLogs || [])
                            .filter((log) => {
                              if (!auditSearch.trim()) return true;
                              const q = auditSearch.toLowerCase();
                              return (
                                log.action.toLowerCase().includes(q) ||
                                log.target.toLowerCase().includes(q) ||
                                log.actorName.toLowerCase().includes(q) ||
                                log.details.toLowerCase().includes(q)
                              );
                            })
                            .map((log) => (
                              <tr key={log.id} className="hover:bg-[#012d36]">
                                <td className="px-3 py-2 font-mono text-slate-400 whitespace-nowrap">
                                  {new Date(log.createdAt).toLocaleString()}
                                </td>
                                <td className="px-3 py-2 text-white font-bold">{log.actorName}</td>
                                <td className="px-3 py-2">
                                  <span className="px-2 py-0.5 rounded bg-[#05444d] text-[#ffe600] font-mono text-[10px] font-bold">
                                    {log.action}
                                  </span>
                                </td>
                                <td className="px-3 py-2 font-mono text-[#23ffc8]">{log.target}</td>
                                <td className="px-3 py-2 text-slate-200">{log.details}</td>
                              </tr>
                            ))}
                          {(data.auditLogs || []).length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                                {isBangla
                                  ? 'এখনো কোনো অ্যাডমিন অ্যাকশন রেকর্ড হয়নি।'
                                  : 'No admin audit entries recorded yet. Any change you make will appear live here.'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
              {/* 9B. ADMIN ACCOUNT SETTINGS */}
              {tab === 'account' && (
                <AdminAccountSettingsSection
                  currentStaff={data.currentStaff || null}
                  onLogout={() => {
                    if (onAdminLogout) onAdminLogout();
                    else if (onAuthExpired) onAuthExpired();
                    else onClose();
                  }}
                  notify={notify}
                  isBangla={isBangla}
                />
              )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
