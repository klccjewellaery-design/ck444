import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Wrench } from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { HeroBanner } from './components/HeroBanner';
import { JackpotShowcase } from './components/JackpotShowcase';
import { GameCatalog } from './components/GameCatalog';
import { SportsSection } from './components/SportsSection';
import { Footer } from './components/Footer';
import { BottomNav } from './components/BottomNav';
import { FloatingDock } from './components/FloatingDock';
import { AviatorSimulator } from './components/AviatorSimulator';
import { SlotSimulator } from './components/SlotSimulator';
import { GenericGameModal } from './components/GenericGameModal';
import { DepositModal } from './components/DepositModal';
import { WithdrawModal } from './components/WithdrawModal';
import { AuthModal, AuthSuccessMeta } from './components/AuthModal';
import { VipModal } from './components/VipModal';
import { LuckySpinModal } from './components/LuckySpinModal';
import { AppDownloadModal } from './components/AppDownloadModal';
import { LiveChatModal } from './components/LiveChatModal';
import { PromotionsModal } from './components/PromotionsModal';
import { AgentModal, ReferredFriend } from './components/AgentModal';
import { MyRewardsModal } from './components/MyRewardsModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AdminLoginGate } from './components/AdminLoginGate';
import { LiveGamePlayerModal } from './components/LiveGamePlayerModal';
import { SevenUpDownModal } from './components/SevenUpDownModal';
import { DailyWheelModal } from './components/DailyWheelModal';
import { AnnouncementModal } from './components/AnnouncementModal';
import { UserDashboardModal } from './components/UserDashboardModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { usePWAInstall } from './hooks/usePWAInstall';
import { resolveFaviconUrl } from './config/brandLogo';

import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_BANNERS,
  DEFAULT_GAMES,
  DEFAULT_GATEWAYS,
  DEFAULT_MISSIONS,
  DEFAULT_PROMOTIONS,
  DEFAULT_SITE_SETTINGS,
  SPORTS_FIXTURES,
} from './data/mockData';
import type { PublicCatalogSummary } from './utils/gameCloudCatalogMapper';
import {
  AnnouncementItem,
  BannerSlide,
  BetRecord,
  BroadcastNotification,
  CategoryId,
  GameItem,
  MissionItem,
  PaymentGateway,
  Promotion,
  SiteSettings,
  SportsBetRecord,
  SportsMatch,
  Transaction,
  UserAccount,
  UserNotification,
} from './types';
import { clearSessionToken, authFetch } from './utils/authSession';
import { isStaffRole } from './utils/rbac';
import { testFirestoreConnection } from './firebase';

const isAdminRoutePath = () =>
  typeof window !== 'undefined' && /^\/admin(\/|$)/i.test(window.location.pathname);

export default function App() {
  const [isBangla, setIsBangla] = useState(true);
  const [urlRefCode, setUrlRefCode] = useState<string | undefined>(undefined);

  // Admin-controlled A-to-Z live site data
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [banners, setBanners] = useState<BannerSlide[]>(DEFAULT_BANNERS);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(DEFAULT_ANNOUNCEMENTS);
  const [gateways, setGateways] = useState<PaymentGateway[]>(DEFAULT_GATEWAYS);
  const [games, setGames] = useState<GameItem[]>(DEFAULT_GAMES);
  const [promotions, setPromotions] = useState<Promotion[]>(DEFAULT_PROMOTIONS);
  const [missions, setMissions] = useState<MissionItem[]>(DEFAULT_MISSIONS);
  const [sportsMatches, setSportsMatches] = useState<SportsMatch[]>(SPORTS_FIXTURES);
  const [notifications, setNotifications] = useState<BroadcastNotification[]>([]);

  // Authenticated user & personal records
  const [user, setUser] = useState<UserAccount | null>(null);
  const [userTransactions, setUserTransactions] = useState<Transaction[]>([]);
  const [userBets, setUserBets] = useState<BetRecord[]>([]);
  const [userSportsBets, setUserSportsBets] = useState<SportsBetRecord[]>([]);
  const [referredFriends, setReferredFriends] = useState<ReferredFriend[]>([]);
  const [activeReferrals, setActiveReferrals] = useState<number>(0);
  const [userNotifications, setUserNotifications] = useState<UserNotification[]>([]);
  const alertedNotifIdsRef = useRef<Set<string>>(new Set());
  const [gameCloudStatus, setGameCloudStatus] = useState<{
    enabled: boolean;
    strictLiveMode?: boolean;
    configured: boolean;
    mode: string;
    currencyCode: string;
    lastError?: string;
  }>({ enabled: false, strictLiveMode: false, configured: false, mode: 'seamless', currencyCode: 'BDT' });
  const [catalogSummary, setCatalogSummary] = useState<PublicCatalogSummary | null>(null);

  // Navigation & Layout states
  const [activeCategory, setActiveCategory] = useState<CategoryId>('hot');
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Active Game Launch state
  const [launchedGame, setLaunchedGame] = useState<GameItem | null>(null);
  const [liveLaunchUrl, setLiveLaunchUrl] = useState<string | null>(null);

  // Modals state
  const [showDeposit, setShowDeposit] = useState(false);
  const [selectedPromoCode, setSelectedPromoCode] = useState<string | undefined>(undefined);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showAuth, setShowAuth] = useState<{ open: boolean; mode: 'login' | 'register' }>({
    open: false,
    mode: 'login',
  });
  const [showVip, setShowVip] = useState(false);
  const [showLuckySpin, setShowLuckySpin] = useState(false);
  const [showAppDownload, setShowAppDownload] = useState(false);
  const [showLiveChat, setShowLiveChat] = useState(false);
  const [showPromos, setShowPromos] = useState(false);
  const [showAgent, setShowAgent] = useState(false);
  const [rewardsTab, setRewardsTab] = useState<
    'rewards' | 'rebate' | 'missions' | 'history' | 'profile' | null
  >(null);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminRoutePath());
  const [showAdmin, setShowAdmin] = useState<boolean>(() => isAdminRoutePath());
  const [showDailyWheel, setShowDailyWheel] = useState(false);
  const [showAnnouncementPopup, setShowAnnouncementPopup] = useState(false);
  const [showUserDashboard, setShowUserDashboard] = useState(false);
  const [externalProviderCode, setExternalProviderCode] = useState<string | null>(null);

  const { isInstallable: isPWAInstallable, install: triggerPWAInstall } = usePWAInstall();

  const handleOpenAppDownload = useCallback(async () => {
    if (isPWAInstallable) {
      const outcome = await triggerPWAInstall();
      if (outcome === 'accepted') {
        showToastNotification(
          isBangla
            ? 'NagodJet অ্যাপ ইনস্টল শুরু হয়েছে!'
            : 'NagodJet App install started!'
        );
        return;
      }
    }
    setShowAppDownload(true);
  }, [isPWAInstallable, triggerPWAInstall, isBangla]);

  const [toast, setToast] = useState<string | null>(null);

  const showToastNotification = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await authFetch('/api/bootstrap');
      if (!res.ok) return;
      const json = await res.json();
      if (json.settings) {
        setSettings(json.settings);
      }
      if (Array.isArray(json.banners)) setBanners(json.banners);
      const nextAnnouncements = Array.isArray(json.announcements)
        ? json.announcements
        : DEFAULT_ANNOUNCEMENTS;
      if (Array.isArray(json.announcements)) setAnnouncements(json.announcements);
      if (Array.isArray(json.gateways)) setGateways(json.gateways);
      if (Array.isArray(json.games)) setGames(json.games);
      if (json.catalogSummary) setCatalogSummary(json.catalogSummary);
      if (Array.isArray(json.promotions)) setPromotions(json.promotions);
      if (Array.isArray(json.missions)) setMissions(json.missions);
      if (Array.isArray(json.sportsMatches)) setSportsMatches(json.sportsMatches);
      if (Array.isArray(json.notifications)) setNotifications(json.notifications);
      if (json.gameCloudStatus) setGameCloudStatus(json.gameCloudStatus);

      // Show multi-tab announcement popup automatically on first site visit (Admin controlled)
      const autoShow = json.settings?.showAnnouncementOnVisit !== false;
      const activeList = nextAnnouncements.filter((a: AnnouncementItem) => a.active);
      if (
        autoShow &&
        activeList.length > 0 &&
        !isAdminRoutePath() &&
        !sessionStorage.getItem('ck44_announcement_seen')
      ) {
        sessionStorage.setItem('ck44_announcement_seen', '1');
        setShowAnnouncementPopup(true);
      }
    } catch {
      // Fallback gracefully to seed defaults
    }
  }, []);

  const fetchUserState = useCallback(async (userId: string) => {
    try {
      const res = await authFetch(`/api/user/${userId}`);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          clearSessionToken();
          localStorage.removeItem('ck44_user_id');
          setUser(null);
        }
        return;
      }
      const json = await res.json();
      if (json.user) setUser(json.user);
      if (Array.isArray(json.transactions)) setUserTransactions(json.transactions);
      if (Array.isArray(json.bets)) setUserBets(json.bets);
      if (Array.isArray(json.sportsBets)) setUserSportsBets(json.sportsBets);
      if (Array.isArray(json.referredFriends)) {
        setReferredFriends(json.referredFriends);
        const computedActive = json.referredFriends.filter(
          (f: ReferredFriend) => f.isActive || Number(f.turnover || 0) > 0
        ).length;
        setActiveReferrals(
          typeof json.activeReferrals === 'number' ? json.activeReferrals : computedActive
        );
      }
      if (Array.isArray(json.userNotifications)) {
        const list = json.userNotifications as UserNotification[];
        setUserNotifications(list);
        const firstUnread = list.find(
          (n) => !n.read && !alertedNotifIdsRef.current.has(n.id)
        );
        for (const item of list) {
          alertedNotifIdsRef.current.add(item.id);
        }
        if (firstUnread) {
          showToastNotification(
            isBangla
              ? firstUnread.messageBn || firstUnread.message
              : firstUnread.message
          );
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }, [isBangla]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('r');
    if (r) {
      setUrlRefCode(r);
    }

    void fetchBootstrap();
    void testFirestoreConnection().then((status) => {
      if (status.offline) {
        console.warn('Firestore startup check:', status.message);
      }
    });
    // Restore verified session via HttpOnly cookie (/api/auth/me)
    void (async () => {
      try {
        const res = await authFetch('/api/auth/me');
        if (res.ok) {
          const json = await res.json();
          if (json.user?.id) {
            setUser(json.user);
            await fetchUserState(json.user.id);
            return;
          }
        }
      } catch {
        // Ignore transient errors
      }
      localStorage.removeItem('ck44_user_id');
      if (r && !isAdminRoutePath()) {
        setShowAuth({ open: true, mode: 'register' });
      }
    })();

    const handlePopState = () => {
      const adminNow = isAdminRoutePath();
      setIsAdminRoute(adminNow);
      setShowAdmin(adminNow);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [fetchBootstrap, fetchUserState]);

  useEffect(() => {
    const activeUserId = user?.id;
    if (!activeUserId) return;
    let lastRefreshAt = Date.now();
    const syncIfStale = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastRefreshAt < 15_000) return;
      lastRefreshAt = now;
      void fetchUserState(activeUserId);
    };
    window.addEventListener('focus', syncIfStale);
    document.addEventListener('visibilitychange', syncIfStale);
    return () => {
      window.removeEventListener('focus', syncIfStale);
      document.removeEventListener('visibilitychange', syncIfStale);
    };
  }, [user?.id, fetchUserState]);

  const openAdminRoute = useCallback(() => {
    if (typeof window !== 'undefined' && !isAdminRoutePath()) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    setShowAdmin(true);
  }, []);

  const closeAdminRoute = useCallback(() => {
    if (typeof window !== 'undefined' && isAdminRoutePath()) {
      window.history.replaceState({}, '', '/');
    }
    setIsAdminRoute(false);
    setShowAdmin(false);
  }, []);

  const handleSyncFrontend = useCallback(async () => {
    await fetchBootstrap();
    if (user?.id) {
      await fetchUserState(user.id);
    }
  }, [fetchBootstrap, fetchUserState, user?.id]);

  const handleLoginSuccess = async (loggedInUser: UserAccount, meta?: AuthSuccessMeta) => {
    localStorage.setItem('ck44_user_id', loggedInUser.id);
    setUser(loggedInUser);
    await fetchUserState(loggedInUser.id);
    if (meta?.isNewUser) {
      const bonusTxt = meta.bonusAwarded ? ` · বোনাস +৳${meta.bonusAwarded}` : '';
      const bonusEn = meta.bonusAwarded ? ` · Bonus +৳${meta.bonusAwarded}` : '';
      showToastNotification(
        isBangla
          ? `নিবন্ধন সফল হয়েছে! স্বাগতম ${loggedInUser.username}${bonusTxt}`
          : `Registration successful! Welcome ${loggedInUser.username}${bonusEn}`
      );
    } else {
      showToastNotification(
        isBangla
          ? `লগইন সফল হয়েছে! স্বাগতম ${loggedInUser.username}`
          : `Login successful! Welcome back, ${loggedInUser.username}`
      );
    }
  };

  const handleLogout = () => {
    void authFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    clearSessionToken();
    localStorage.removeItem('ck44_user_id');
    setUser(null);
    setUserTransactions([]);
    setUserBets([]);
    setUserSportsBets([]);
    setReferredFriends([]);
    setActiveReferrals(0);
    setUserNotifications([]);
    alertedNotifIdsRef.current.clear();
    showToastNotification(isBangla ? 'লগআউট সম্পন্ন হয়েছে' : 'Logged out');
  };

  const handleAdminLogout = () => {
    void authFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    clearSessionToken();
    localStorage.removeItem('ck44_user_id');
    setUser(null);
    setUserTransactions([]);
    setUserBets([]);
    setUserSportsBets([]);
    setReferredFriends([]);
    setActiveReferrals(0);
    setUserNotifications([]);
    alertedNotifIdsRef.current.clear();
    setShowAdmin(true);
    setIsAdminRoute(true);
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    showToastNotification(isBangla ? 'অ্যাডমিন লগআউট সম্পন্ন হয়েছে' : 'Admin logged out');
  };

  useEffect(() => {
    const iconUrl = resolveFaviconUrl(settings.siteLogoUrl);
    if (!iconUrl) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== iconUrl) {
      link.setAttribute('href', iconUrl);
      if (iconUrl.endsWith('.svg')) {
        link.setAttribute('type', 'image/svg+xml');
      } else {
        link.removeAttribute('type');
      }
    }
  }, [settings.siteLogoUrl]);

  const handleMarkUserNotificationsRead = async () => {
    if (!user) return;
    setUserNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await authFetch(`/api/user/${user.id}/notifications-read`, { method: 'POST' });
    } catch {
      // ignore network errors
    }
  };

  const requireAuthThen = (action: () => void) => {
    if (!user) {
      showToastNotification(
        isBangla ? 'অনুগ্রহ করে প্রথমে লগইন বা নিবন্ধন করুন' : 'Please login or register first'
      );
      setShowAuth({ open: true, mode: 'login' });
      return;
    }
    action();
  };

  const handleToggleFavorite = async (gameId: string) => {
    if (!user) {
      setShowAuth({ open: true, mode: 'login' });
      return;
    }
    try {
      const res = await authFetch(`/api/user/${user.id}/favorite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId }),
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.favorites)) {
        setUser((prev) => (prev ? { ...prev, favorites: json.favorites } : prev));
      }
    } catch {
      // Ignore
    }
  };

  const handleRecordBet = async (
    gameId: string,
    gameTitle: string,
    betAmount: number,
    payout: number
  ) => {
    if (!user) {
      setShowAuth({ open: true, mode: 'login' });
      return;
    }
    try {
      const res = await authFetch('/api/games/bet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          gameId,
          gameTitle,
          betAmount,
          payout,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearSessionToken();
        localStorage.removeItem('ck44_user_id');
        setUser(null);
        setShowAuth({ open: true, mode: 'login' });
        showToastNotification(
          isBangla
            ? 'সেশনের মেয়াদ শেষ হয়েছে — অনুগ্রহ করে আবার লগইন করুন'
            : 'Session expired — please login again'
        );
        return;
      }
      if (!res.ok) {
        showToastNotification(json.error || (isBangla ? 'বেট সম্পন্ন হয়নি' : 'Bet failed'));
        void fetchUserState(user.id);
        return;
      }
      if (json.user) setUser(json.user);
      if (json.bet) setUserBets((prev) => [json.bet, ...prev.slice(0, 29)]);
    } catch {
      showToastNotification(
        isBangla ? 'নেটওয়ার্ক সমস্যা — পরে আবার চেষ্টা করুন' : 'Network error — please try again'
      );
    }
  };

  const handlePlaceSportsBet = async (
    matchId: string,
    pick: string,
    odds: number,
    stake: number
  ) => {
    if (!user) {
      setShowAuth({ open: true, mode: 'login' });
      return;
    }
    try {
      const res = await authFetch('/api/sports/bet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          matchId,
          pick,
          odds,
          stake,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearSessionToken();
        localStorage.removeItem('ck44_user_id');
        setUser(null);
        setShowAuth({ open: true, mode: 'login' });
        showToastNotification(
          isBangla
            ? 'সেশনের মেয়াদ শেষ হয়েছে — অনুগ্রহ করে আবার লগইন করুন'
            : 'Session expired — please login again'
        );
        return;
      }
      if (!res.ok) {
        showToastNotification(json.error || (isBangla ? 'স্পোর্টস বেট সম্পন্ন হয়নি' : 'Bet failed'));
        return;
      }
      if (json.user) setUser(json.user);
      if (json.sportsBet) setUserSportsBets((prev) => [json.sportsBet, ...prev]);
    } catch {
      showToastNotification(
        isBangla ? 'নেটওয়ার্ক সমস্যা — পরে আবার চেষ্টা করুন' : 'Network error — please try again'
      );
    }
  };

  const handleSpinRequest = async (): Promise<{
    ok: boolean;
    winningIndex?: number;
    prize?: { label: string; value: number; type: 'cash' | 'vip' };
    error?: string;
  }> => {
    if (!user) return { ok: false, error: isBangla ? 'প্রথমে লগইন করুন' : 'Please login first' };
    try {
      const res = await authFetch(`/api/user/${user.id}/spin`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || 'Unable to spin right now' };
      }
      if (json.user) setUser(json.user);
      const prize = json.prize as { label: string; value: number; type: 'cash' | 'vip' } | undefined;
      if (prize) {
        setTimeout(() => {
          showToastNotification(
            prize.type === 'cash'
              ? isBangla
                ? `লাকি হুইল থেকে আপনি ৳${prize.value} জিতেছেন!`
                : `You won ৳${prize.value} from the Lucky Wheel!`
              : isBangla
              ? `লাকি হুইল থেকে ${prize.value} ভিআইপি পয়েন্ট পেয়েছেন!`
              : `Earned ${prize.value} VIP Points from the Lucky Wheel!`
          );
        }, 4600);
      }
      return { ok: true, winningIndex: json.winningIndex, prize };
    } catch {
      return { ok: false, error: isBangla ? 'সার্ভার এরর' : 'Network error' };
    }
  };

  const handleClaimVipBonus = async (): Promise<{
    ok: boolean;
    reward?: number;
    error?: string;
  }> => {
    if (!user) return { ok: false, error: isBangla ? 'প্রথমে লগইন করুন' : 'Please login first' };
    try {
      const res = await authFetch(`/api/user/${user.id}/claim-vip`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || 'Not eligible for VIP bonus yet' };
      }
      if (json.user) setUser(json.user);
      showToastNotification(
        isBangla
          ? `সাপ্তাহিক ভিআইপি বোনাস ৳${json.reward} যোগ হয়েছে!`
          : `Weekly VIP bonus ৳${json.reward} credited!`
      );
      return { ok: true, reward: json.reward };
    } catch {
      return { ok: false, error: isBangla ? 'সার্ভার এরর' : 'Network error' };
    }
  };

  const handleClaimAppBonus = async (): Promise<{
    ok: boolean;
    claimed?: number;
    error?: string;
  }> => {
    if (!user) {
      setShowAuth({ open: true, mode: 'register' });
      return { ok: false, error: isBangla ? 'প্রথমে লগইন বা নিবন্ধন করুন' : 'Please login first' };
    }
    try {
      const res = await authFetch(`/api/user/${user.id}/claim-app-bonus`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || 'App bonus not eligible yet' };
      }
      if (json.user) setUser(json.user);
      showToastNotification(
        isBangla
          ? `৳${json.claimed} অ্যাপ বোনাস আপনার অ্যাকাউন্টে যোগ হয়েছে!`
          : `৳${json.claimed} App Bonus added to balance!`
      );
      return { ok: true, claimed: json.claimed };
    } catch {
      return { ok: false, error: isBangla ? 'সার্ভার এরর' : 'Network error' };
    }
  };

  const handleHeroAction = (actionType: string) => {
    switch (actionType) {
      case 'deposit':
        requireAuthThen(() => setShowDeposit(true));
        break;
      case 'withdraw':
        requireAuthThen(() => setShowWithdraw(true));
        break;
      case 'lucky_spin':
        requireAuthThen(() => setShowLuckySpin(true));
        break;
      case 'vip':
        requireAuthThen(() => setShowVip(true));
        break;
      case 'agent':
        setShowAgent(true);
        break;
      case 'app_download':
        void handleOpenAppDownload();
        break;
      case 'live_chat':
        setShowLiveChat(true);
        break;
      case 'game_aviator': {
        const avi = games.find(
          (g) => g.id === 'nxs-spribe-aviator' || g.gameCode === 'aviator' || g.category === 'crash'
        );
        if (avi) void handleLaunchGame(avi);
        break;
      }
      case 'game_slot': {
        const slot = games.find(
          (g) => g.id === 'nxs-jili-super-ace' || g.gameCode === 'jl.fullhouse' || g.category === 'slots'
        );
        if (slot) void handleLaunchGame(slot);
        break;
      }
      case 'category_sports':
      case 'category_cricket':
        setActiveCategory('cricket');
        break;
      case 'daily_wheel':
        setShowDailyWheel(true);
        break;
      case 'promos':
      default:
        setShowPromos(true);
        break;
    }
  };

  const handleLaunchGame = async (game: GameItem) => {
    if (!user) {
      showToastNotification(
        isBangla ? 'খেলতে অনুগ্রহ করে লগইন বা ডেমো অ্যাকাউন্ট নিন' : 'Please login or use Demo to play'
      );
      setShowAuth({ open: true, mode: 'login' });
      return;
    }

    setLiveLaunchUrl(null);
    const isInHouseOriginal =
      game.id.startsWith('my-') ||
      String(game.providerCode || '').toUpperCase() === 'MY_ORIGINALS';

    if (!isInHouseOriginal && gameCloudStatus.enabled && gameCloudStatus.configured) {
      try {
        const res = await authFetch('/api/gamecloud/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            gameId: game.id,
            providerCode: game.providerCode,
            gameCode: game.gameCode,
            homeUrl: window.location.origin,
          }),
        });
        if (res.status === 401) {
          clearSessionToken();
          localStorage.removeItem('ck44_user_id');
          setUser(null);
          setShowAuth({ open: true, mode: 'login' });
          showToastNotification(
            isBangla
              ? 'সেশনের মেয়াদ শেষ হয়েছে — গেম খেলতে আবার লগইন করুন'
              : 'Session expired — please login again to play'
          );
          return;
        }
        const rawText = await res.text();
        let json: {
          launched?: boolean;
          launchUrl?: string;
          playerBalance?: number;
          errorCode?: 'ggr_low' | 'disabled' | 'currency' | 'other';
          reason?: string;
          error?: string;
          message?: string;
          msg?: string;
        } = {};
        try {
          json = rawText ? JSON.parse(rawText) : {};
        } catch {
          json = {};
        }
        if (typeof json.playerBalance === 'number' && Number.isFinite(json.playerBalance)) {
          setUser((prev) => (prev ? { ...prev, balance: json.playerBalance as number } : prev));
        }
        if (res.ok && json.launched && typeof json.launchUrl === 'string') {
          setLiveLaunchUrl(json.launchUrl);
          setLaunchedGame(game);
          return;
        }
        const isValidJsonObj = typeof json.launched === 'boolean' || Boolean(json.reason || json.error || json.message || json.msg);
        const rawSnippet =
          !isValidJsonObj && rawText
            ? rawText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)
            : '';
        let failReason =
          json.reason ||
          json.error ||
          json.message ||
          json.msg ||
          (rawSnippet
            ? `HTTP ${res.status}: ${rawSnippet}`
            : !res.ok
            ? `HTTP ${res.status} server error`
            : 'GameCloud API could not start this game');
        if (failReason === 'gamecloud_not_enabled') {
          failReason = isBangla
            ? 'এই সার্ভারে GameCloud API সেটআপ/সক্রিয় করা নেই'
            : 'GameCloud API is not enabled/configured on this server';
        }
        if (gameCloudStatus.strictLiveMode) {
          showToastNotification(
            isBangla
              ? `লাইভ গেম চালু করা যায়নি: ${failReason}`
              : `Live game launch failed: ${failReason}`
          );
          return;
        }
        if (json.errorCode === 'ggr_low') {
          showToastNotification(
            isBangla
              ? 'লাইভ API সাময়িকভাবে GGR ব্যালেন্সের কারণে বিরতিতে — রিয়েল-ব্যালেন্স গেম মোড চালু হয়েছে'
              : 'Live API paused pending GGR recharge — opening real-balance game mode'
          );
        } else if (json.errorCode === 'disabled') {
          showToastNotification(
            isBangla
              ? 'প্রোভাইডারে গেমটি বন্ধ রয়েছে — রিয়েল-ব্যালেন্স গেম মোড চালু হয়েছে'
              : 'Game disabled on upstream provider — opening real-balance game mode'
          );
        } else if (json.errorCode === 'currency') {
          showToastNotification(
            isBangla
              ? 'লাইভ প্রোভাইডারটি বর্তমানে BDT-তে অস্থায়ীভাবে বন্ধ — রিয়েল-ব্যালেন্স গেম মোড চালু হয়েছে'
              : 'Live provider unavailable in BDT — opening real-balance game mode'
          );
        } else {
          showToastNotification(
            isBangla
              ? `${failReason} — রিয়েল-ব্যালেন্স গেম মোড চালু হয়েছে`
              : `${failReason} — opening real-balance game mode`
          );
        }
      } catch {
        if (gameCloudStatus.strictLiveMode) {
          showToastNotification(
            isBangla
              ? 'সার্ভার সংযোগ সমস্যা! অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Network error launching live game. Please try again.'
          );
          return;
        }
      }
    }
    setLaunchedGame(game);
  };

  // Maintenance lock screen controlled by Admin A-to-Z Panel
  if (settings.maintenanceMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center text-[#e0fff7]">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[#002830] border-2 border-[#0b5d66] shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[#ffe600] mx-auto">
            <Wrench className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white font-display">
            {settings.brandLeft} | {settings.brandRight}
          </h1>
          <p className="text-sm text-[#23ffc8] font-bold">
            {isBangla
              ? 'সার্ভার আপগ্রেড ও রক্ষণাবেক্ষণ কাজ চলছে'
              : 'Scheduled System Maintenance in Progress'}
          </p>
          <p className="text-xs text-slate-300">
            {isBangla
              ? 'আমরা শীঘ্রই ফিরে আসছি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
              : 'We will be back online shortly. Please check back soon.'}
          </p>
        </div>

        {(showAdmin || isAdminRoute) &&
          (isStaffRole(user?.role) ? (
            <AdminPanelModal
              onClose={closeAdminRoute}
              onSyncFrontend={handleSyncFrontend}
              onAuthExpired={handleAdminLogout}
              onAdminLogout={handleAdminLogout}
              isBangla={isBangla}
            />
          ) : (
            <AdminLoginGate
              brandName={`${settings.brandLeft} | ${settings.brandRight}`}
              currentUser={user}
              onAdminAuthenticated={async (adminUser) => {
                await handleLoginSuccess(adminUser);
                setShowAdmin(true);
              }}
              onBackHome={closeAdminRoute}
              isBangla={isBangla}
            />
          ))}
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen text-[#e0fff7] flex flex-col font-sans ${
        settings.showMobileBottomNav ? 'pb-16 md:pb-0' : ''
      } selection:bg-[#ffe600] selection:text-[#002632]`}
    >
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:top-20 sm:right-4 z-[100] max-w-[92vw] sm:max-w-sm px-4 py-3 rounded-2xl bg-gradient-to-r from-[#003a32] to-[#002832] border-2 border-[#23ffc8] text-white text-xs font-bold shadow-[0_12px_36px_rgba(0,0,0,0.6),0_0_24px_rgba(35,255,200,0.28)] flex items-center gap-2.5 backdrop-blur-md">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ffe600] animate-ping shrink-0" />
          <span className="leading-snug flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-300 hover:text-white text-xs px-1 shrink-0"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      {/* Offline Connectivity Indicator (PWA) */}
      <OfflineIndicator isBangla={isBangla} />

      {/* Top Sticky Bar NagodJet (nagodjet.com) */}
      <Header
        user={user}
        settings={settings}
        notifications={notifications}
        userNotifications={userNotifications}
        onMarkUserNotificationsRead={() => void handleMarkUserNotificationsRead()}
        onToggleSidebar={() => {
          if (window.innerWidth >= 1024) {
            setIsDesktopSidebarOpen((prev) => !prev);
          } else {
            setIsMobileSidebarOpen((prev) => !prev);
          }
        }}
        onGoHome={() => {
          setActiveCategory('hot');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenDeposit={() => requireAuthThen(() => setShowDeposit(true))}
        onOpenWithdraw={() => requireAuthThen(() => setShowWithdraw(true))}
        onOpenAuth={(mode = 'login') => setShowAuth({ open: true, mode })}
        onOpenDashboard={() => requireAuthThen(() => setShowUserDashboard(true))}
        onOpenAdmin={openAdminRoute}
        onRefreshUser={() => {
          void handleSyncFrontend();
          showToastNotification(isBangla ? 'ব্যালেন্স আপডেট হয়েছে' : 'Wallet synced');
        }}
        isBangla={isBangla}
      />

      {/* Main Layout: Left 2-col 8-row Sidebar + Fluid Content Area */}
      <div className="flex flex-1 w-full">
        <LeftSidebar
          isOpenDesktop={isDesktopSidebarOpen}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          activeCategory={activeCategory}
          settings={settings}
          onSelectCategory={(cat) => {
            if (cat === 'daily_wheel') {
              setShowDailyWheel(true);
              return;
            }
            setActiveCategory(cat);
            window.scrollTo({ top: 280, behavior: 'smooth' });
          }}
          onOpenInvite={() => setShowAgent(true)}
          onOpenPromos={() => setShowPromos(true)}
          onOpenRewards={(tab) => requireAuthThen(() => setRewardsTab(tab))}
          onOpenVip={() => requireAuthThen(() => setShowVip(true))}
          onToggleLanguage={() => {
            setIsBangla((prev) => !prev);
            showToastNotification(isBangla ? 'Switched to English' : 'বাংলা ভাষা চালু হয়েছে');
          }}
          onOpenAppDownload={() => void handleOpenAppDownload()}
          onOpenAdmin={openAdminRoute}
          isBangla={isBangla}
          favoritesCount={user?.favorites.length ?? 0}
          rebateClaimable={user?.rebateClaimable ?? 0}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 w-full px-3 sm:px-6 pt-3 pb-6">
            <HeroBanner
              banners={banners}
              settings={settings}
              activeCategory={activeCategory}
              jackpotSlot={
                settings.showJackpotTicker !== false ? (
                  <JackpotShowcase
                    jackpotPool={settings.jackpotPool}
                    games={games}
                    favorites={user?.favorites ?? []}
                    onToggleFavorite={handleToggleFavorite}
                    onLaunchGame={handleLaunchGame}
                    onViewAll={() => setActiveCategory('slots')}
                    isBangla={isBangla}
                  />
                ) : null
              }
              onSelectCategory={(cat) => {
                if (cat === 'daily_wheel') {
                  setShowDailyWheel(true);
                  return;
                }
                setActiveCategory(cat);
              }}
              onAction={handleHeroAction}
              onOpenAnnouncements={() => setShowAnnouncementPopup(true)}
              isBangla={isBangla}
            />

            {(activeCategory === 'cricket' ||
              activeCategory === 'sports' ||
              activeCategory === 'esports') && (
              <SportsSection
                matches={sportsMatches}
                sportsBets={userSportsBets}
                userBalance={user?.balance ?? 0}
                onPlaceSportsBet={handlePlaceSportsBet}
                isBangla={isBangla}
              />
            )}

            <GameCatalog
              games={games}
              catalogSummary={catalogSummary}
              settings={settings}
              activeCategory={activeCategory}
              favorites={user?.favorites ?? []}
              externalProviderCode={externalProviderCode}
              onExternalProviderHandled={() => setExternalProviderCode(null)}
              onSelectCategory={(cat) => {
                if (cat === 'daily_wheel') {
                  setShowDailyWheel(true);
                  return;
                }
                setActiveCategory(cat);
              }}
              onToggleFavorite={handleToggleFavorite}
              onLaunchGame={handleLaunchGame}
              isBangla={isBangla}
            />
          </main>

          <Footer
            settings={settings}
            gateways={gateways}
            isBangla={isBangla}
            activeFooterNav={
              showDeposit
                ? 'deposit'
                : showPromos
                ? 'offers'
                : showLuckySpin || showDailyWheel
                ? 'spin'
                : rewardsTab
                ? 'rewards'
                : 'home'
            }
            onSelectHome={() => {
              setActiveCategory('hot');
              setExternalProviderCode(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenOffers={() => setShowPromos(true)}
            onOpenDeposit={() => requireAuthThen(() => setShowDeposit(true))}
            onOpenSpin={() => requireAuthThen(() => setShowLuckySpin(true))}
            onOpenRewards={() => requireAuthThen(() => setRewardsTab('rewards'))}
            onOpenLiveChat={() => setShowLiveChat(true)}
            onOpenAppDownload={() => void handleOpenAppDownload()}
            onOpenAgent={() => setShowAgent(true)}
            onOpenAdmin={openAdminRoute}
            onSelectProvider={(code) => setExternalProviderCode(code)}
          />
        </div>
      </div>

      {/* Floating Right Dock NagodJet (nagodjet.com) */}
      <FloatingDock
        settings={settings}
        onOpenSupport={() => setShowLiveChat(true)}
        onOpenFeatured={() => requireAuthThen(() => setShowLuckySpin(true))}
      />

      {/* Mobile Sticky Bottom Bar (Controlled by Admin) */}
      {settings.showMobileBottomNav && (
        <BottomNav
          activeCategory={activeCategory}
          onSelectHome={() => {
            setActiveCategory('hot');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenDeposit={() => requireAuthThen(() => setShowDeposit(true))}
          onOpenPromos={() => setShowPromos(true)}
          onOpenLuckySpin={() => requireAuthThen(() => setShowLuckySpin(true))}
          onOpenAccount={() => requireAuthThen(() => setShowUserDashboard(true))}
          isBangla={isBangla}
        />
      )}

      {/* Interactive Game Simulators / Live GameCloud Player */}
      {launchedGame && user && (() => {
        const effectiveRtp = Math.max(
          50,
          Math.min(
            99,
            Math.min(launchedGame.rtp || 94, settings.globalGameRtp ?? launchedGame.rtp ?? 94)
          )
        );
        return (
          <>
            {liveLaunchUrl ? (
              <LiveGamePlayerModal
                game={launchedGame}
                launchUrl={liveLaunchUrl}
                userBalance={user.balance}
                onRefreshBalance={() => fetchUserState(user.id)}
                onOpenDeposit={() => setShowDeposit(true)}
                onSwitchToLocalWallet={() => {
                  setLiveLaunchUrl(null);
                  showToastNotification(
                    isBangla
                      ? `সরাসরি ওয়েবসাইট ওয়ালেট ব্যালেন্স (৳${user.balance.toLocaleString()}) দিয়ে গেম চালু হয়েছে`
                      : `Switched to Website Wallet Mode (৳${user.balance.toLocaleString()})`
                  );
                }}
                onClose={() => {
                  setLiveLaunchUrl(null);
                  setLaunchedGame(null);
                  void fetchUserState(user.id);
                }}
                isBangla={isBangla}
              />
            ) : launchedGame.id === 'my-7up7down' ? (
              <SevenUpDownModal
                onClose={() => setLaunchedGame(null)}
                userBalance={user.balance}
                rtp={effectiveRtp}
                onRecordBet={handleRecordBet}
                isBangla={isBangla}
              />
            ) : launchedGame.id === 'nxs-spribe-aviator' ||
              launchedGame.id === 'my-aviator' ||
              launchedGame.id === 'my-flyx' ||
              launchedGame.gameCode === 'aviator' ||
              launchedGame.category === 'crash' ? (
              <AviatorSimulator
                onClose={() => setLaunchedGame(null)}
                userBalance={user.balance}
                rtp={effectiveRtp}
                gameId={launchedGame.id}
                gameTitle={isBangla ? launchedGame.titleBn : launchedGame.title}
                onRecordBet={handleRecordBet}
                isBangla={isBangla}
              />
            ) : launchedGame.category === 'slots' ? (
              <SlotSimulator
                game={launchedGame}
                rtp={effectiveRtp}
                onClose={() => setLaunchedGame(null)}
                userBalance={user.balance}
                onRecordBet={handleRecordBet}
                isBangla={isBangla}
              />
            ) : (
              <GenericGameModal
                game={launchedGame}
                rtp={effectiveRtp}
                onClose={() => setLaunchedGame(null)}
                userBalance={user.balance}
                onRecordBet={handleRecordBet}
                isBangla={isBangla}
              />
            )}
          </>
        );
      })()}

      {/* Deposit Modal */}
      {showDeposit && user && (
        <DepositModal
          userId={user.id}
          userPhone={user.phone}
          gateways={gateways}
          promotions={promotions}
          settings={settings}
          initialPromoCode={selectedPromoCode}
          onClose={() => {
            setShowDeposit(false);
            setSelectedPromoCode(undefined);
          }}
          onSuccess={(res) => {
            setUser(res.user);
            setUserTransactions((prev) => [res.transaction, ...prev]);
            showToastNotification(
              res.autoApproved
                ? isBangla
                  ? `৳${res.transaction.amount.toLocaleString()} অটো ডিপোজিট সম্পন্ন!`
                  : `Auto deposit ৳${res.transaction.amount.toLocaleString()} credited!`
                : isBangla
                ? 'ডিপোজিট পেন্ডিং — অ্যাডমিন অনুমোদনের অপেক্ষায়'
                : 'Deposit queued for Admin approval'
            );
          }}
          isBangla={isBangla}
        />
      )}

      {/* Withdraw Modal */}
      {showWithdraw && user && (
        <WithdrawModal
          userId={user.id}
          userPhone={user.phone}
          boundWallet={user.boundWallet}
          userBalance={user.balance}
          requiredTurnover={user.requiredTurnover || 0}
          gateways={gateways}
          onClose={() => setShowWithdraw(false)}
          onSuccess={(res) => {
            setUser(res.user);
            setUserTransactions((prev) => [res.transaction, ...prev]);
            showToastNotification(
              res.autoApproved
                ? isBangla
                  ? `৳${res.transaction.amount.toLocaleString()} অটো উত্তোলন সম্পন্ন!`
                  : `Auto withdrawal ৳${res.transaction.amount.toLocaleString()} completed!`
                : isBangla
                ? 'উত্তোলন অনুরোধ প্রক্রিয়াধীন!'
                : 'Withdrawal queued for Admin approval!'
            );
          }}
          isBangla={isBangla}
        />
      )}

      {/* Auth Modal */}
      {showAuth.open && (
        <AuthModal
          initialMode={showAuth.mode}
          signupBonus={settings.signupBonus}
          defaultRefCode={urlRefCode}
          allowDemoLogin={settings.allowDemoLogin !== false}
          showAdminQuickFill={settings.showAdminQuickFill === true}
          onClose={() => setShowAuth({ open: false, mode: 'login' })}
          onLoginSuccess={handleLoginSuccess}
          isBangla={isBangla}
        />
      )}

      {/* My Rewards, Rebate, Missions, History & Profile Modal */}
      {rewardsTab && user && (
        <MyRewardsModal
          initialTab={rewardsTab}
          user={user}
          missions={missions}
          transactions={userTransactions}
          bets={userBets}
          sportsBets={userSportsBets}
          settings={settings}
          onClose={() => setRewardsTab(null)}
          onUserUpdate={(updated) => setUser(updated)}
          onOpenLuckySpin={() => setShowLuckySpin(true)}
          onOpenVip={() => setShowVip(true)}
          isBangla={isBangla}
        />
      )}

      {/* VIP Club Modal */}
      {showVip && user && (
        <VipModal
          onClose={() => setShowVip(false)}
          vipLevel={user.vipLevel}
          vipPoints={user.vipPoints}
          userTurnover={user.turnover}
          lastVipClaimAt={user.lastVipClaimAt}
          minTurnoverRequired={settings.vipMinTurnoverForWeekly ?? 1000}
          onClaimReward={handleClaimVipBonus}
          isBangla={isBangla}
        />
      )}

      {/* Lucky Spin Modal */}
      {showLuckySpin && user && (
        <LuckySpinModal
          onClose={() => setShowLuckySpin(false)}
          onSpinRequest={handleSpinRequest}
          spinEnabled={settings.spinEnabled !== false}
          spinFreeForAll={settings.spinFreeForAll !== false}
          spinCooldownHours={settings.spinCooldownHours ?? 24}
          spinMinDeposit={settings.spinMinDeposit ?? 100}
          lastSpinAt={user.lastSpinAt}
          isBangla={isBangla}
        />
      )}

      {/* App Download Modal */}
      {showAppDownload && (
        <AppDownloadModal
          onClose={() => setShowAppDownload(false)}
          isBangla={isBangla}
          appBonusAmount={settings.appBonusAmount ?? 88}
          appBonusMinDeposit={settings.appBonusMinDeposit ?? 100}
          alreadyClaimed={Boolean(user?.claimedMissions?.includes('app-download-bonus'))}
          onClaimAppBonus={handleClaimAppBonus}
        />
      )}

      {/* 24/7 Live Support Chat Modal */}
      {showLiveChat && (
        <LiveChatModal
          user={user}
          settings={settings}
          onClose={() => setShowLiveChat(false)}
          isBangla={isBangla}
        />
      )}

      {/* Promotions Modal */}
      {showPromos && (
        <PromotionsModal
          promotions={promotions}
          onClose={() => setShowPromos(false)}
          onSelectPromo={(promo: Promotion) => {
            setShowPromos(false);
            setSelectedPromoCode(promo.code);
            requireAuthThen(() => setShowDeposit(true));
          }}
          isBangla={isBangla}
        />
      )}

      {/* Agent & Invite Friends Affiliate Hub */}
      {showAgent && (
        <AgentModal
          onClose={() => setShowAgent(false)}
          user={user}
          referredFriends={referredFriends}
          activeReferrals={activeReferrals}
          referralBonus={settings.referralBonus}
          affiliateCommissionPercent={settings.affiliateCommissionPercent}
          onUserUpdate={(updated) => setUser(updated)}
          onRequireAuth={() => {
            setShowAgent(false);
            setShowAuth({ open: true, mode: 'login' });
          }}
          isBangla={isBangla}
        />
      )}

      {/* Daily Wheel Championship Modal */}
      {showDailyWheel && (
        <DailyWheelModal
          user={user}
          spinEnabled={settings.spinEnabled !== false}
          spinFreeForAll={settings.spinFreeForAll !== false}
          spinCooldownHours={settings.spinCooldownHours ?? 24}
          spinMinDeposit={settings.spinMinDeposit ?? 100}
          onClose={() => setShowDailyWheel(false)}
          onSpinRequest={handleSpinRequest}
          onRequireAuth={() => {
            setShowDailyWheel(false);
            setShowAuth({ open: true, mode: 'login' });
          }}
          isBangla={isBangla}
        />
      )}

      {/* Unique Full User Dashboard Modal (opened from top-right man/profile icon) */}
      {showUserDashboard && user && (
        <UserDashboardModal
          user={user}
          settings={settings}
          onClose={() => setShowUserDashboard(false)}
          onRefreshUser={() => {
            void handleSyncFrontend();
            showToastNotification(isBangla ? 'ব্যালেন্স আপডেট হয়েছে' : 'Wallet synced');
          }}
          onOpenDeposit={() => setShowDeposit(true)}
          onOpenWithdraw={() => setShowWithdraw(true)}
          onOpenDailyWheel={() => setShowDailyWheel(true)}
          onOpenLuckySpin={() => setShowLuckySpin(true)}
          onOpenRewards={(tab) => setRewardsTab(tab)}
          onOpenVip={() => setShowVip(true)}
          onOpenAgent={() => setShowAgent(true)}
          onOpenPromos={() => setShowPromos(true)}
          onOpenSupport={() => setShowLiveChat(true)}
          onOpenAppDownload={() => void handleOpenAppDownload()}
          onOpenAdmin={openAdminRoute}
          onLogout={handleLogout}
          activeReferrals={activeReferrals}
          isBangla={isBangla}
        />
      )}

      {/* First-Visit Multi-Tab Announcement Popup (ঘোষণা) — A-to-Z Admin Managed */}
      {showAnnouncementPopup && (
        <AnnouncementModal
          announcements={announcements}
          brandName={`${settings.brandLeft} ${settings.brandRight}`}
          onClose={() => setShowAnnouncementPopup(false)}
          onAction={handleHeroAction}
          isBangla={isBangla}
        />
      )}

      {/* Master Admin Control Center (accessible only via /admin or signed-in admin role) */}
      {(showAdmin || isAdminRoute) &&
        (isStaffRole(user?.role) ? (
          <AdminPanelModal
            onClose={closeAdminRoute}
            onSyncFrontend={handleSyncFrontend}
            onAuthExpired={handleAdminLogout}
            onAdminLogout={handleAdminLogout}
            isBangla={isBangla}
          />
        ) : (
          <AdminLoginGate
            brandName={`${settings.brandLeft} | ${settings.brandRight}`}
            currentUser={user}
            onAdminAuthenticated={async (adminUser) => {
              await handleLoginSuccess(adminUser);
              setShowAdmin(true);
            }}
            onBackHome={closeAdminRoute}
            isBangla={isBangla}
          />
        ))}
    </div>
  );
}
