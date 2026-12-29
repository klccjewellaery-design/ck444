import type { BetRecord, StaffPermissions, Transaction, UserAccount, UserRole } from '../types';

export const STAFF_ROLES: UserRole[] = ['super_admin', 'admin', 'sub_agent', 'moderator'];

export const ALL_PERMISSION_KEYS: Array<keyof StaffPermissions> = [
  'canManageChat',
  'canViewProofs',
  'canManageDeposits',
  'canManageWithdraws',
  'canManageUsers',
  'canManageGateways',
  'canBroadcast',
  'canManageGames',
  'canManageRoles',
  'canSyncFirebase',
];

export const ROLE_LABELS: Record<UserRole, { en: string; bn: string; color: string }> = {
  super_admin: { en: 'Super Admin', bn: 'সুপার অ্যাডমিন', color: 'rose' },
  admin: { en: 'Admin', bn: 'অ্যাডমিন', color: 'amber' },
  sub_agent: { en: 'Sub-Agent', bn: 'সাব-এজেন্ট', color: 'sky' },
  moderator: { en: 'Moderator', bn: 'মডারেটর', color: 'emerald' },
  user: { en: 'Player', bn: 'প্লেয়ার', color: 'slate' },
};

export function getDefaultPermissionsForRole(role: UserRole): StaffPermissions {
  switch (role) {
    case 'super_admin':
      return {
        canManageChat: true,
        canViewProofs: true,
        canManageDeposits: true,
        canManageWithdraws: true,
        canManageUsers: true,
        canManageGateways: true,
        canBroadcast: true,
        canManageGames: true,
        canManageRoles: true,
        canSyncFirebase: true,
      };
    case 'admin':
      return {
        canManageChat: true,
        canViewProofs: true,
        canManageDeposits: true,
        canManageWithdraws: true,
        canManageUsers: true,
        canManageGateways: true,
        canBroadcast: true,
        canManageGames: true,
        canManageRoles: false,
        canSyncFirebase: true,
      };
    case 'sub_agent':
      return {
        canManageChat: true,
        canViewProofs: true,
        canManageDeposits: true,
        canManageWithdraws: true,
        canManageUsers: false,
        canManageGateways: false,
        canBroadcast: false,
        canManageGames: false,
        canManageRoles: false,
        canSyncFirebase: false,
      };
    case 'moderator':
      return {
        canManageChat: true,
        canViewProofs: true,
        canManageDeposits: false,
        canManageWithdraws: false,
        canManageUsers: false,
        canManageGateways: false,
        canBroadcast: false,
        canManageGames: false,
        canManageRoles: false,
        canSyncFirebase: false,
      };
    default:
      return {};
  }
}

export function isStaffRole(role?: string): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'sub_agent' || role === 'moderator';
}

export function isAdminTier(role?: string): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function getEffectivePermissions(user?: Pick<UserAccount, 'role' | 'permissions'> | null): StaffPermissions {
  if (!user) return {};
  if (user.role === 'super_admin') return getDefaultPermissionsForRole('super_admin');
  const defaults = getDefaultPermissionsForRole(user.role);
  if (!user.permissions) return defaults;
  return {
    ...defaults,
    ...user.permissions,
  };
}

export function hasPermission(
  user: Pick<UserAccount, 'role' | 'permissions' | 'status'> | null | undefined,
  perm: keyof StaffPermissions
): boolean {
  if (!user || user.status === 'banned') return false;
  if (user.role === 'super_admin') return true;
  const eff = getEffectivePermissions(user);
  return Boolean(eff[perm]);
}

export function sanitizePermissionsPatch(raw: unknown): StaffPermissions {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: StaffPermissions = {};
  for (const key of ALL_PERMISSION_KEYS) {
    if (typeof obj[key] === 'boolean') {
      out[key] = obj[key] as boolean;
    }
  }
  return out;
}

export function validateProofImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 360_000) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1000);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function enrichUsersWithFinancials(
  users: UserAccount[],
  transactions: Transaction[],
  bets: BetRecord[]
): UserAccount[] {
  const txMap = new Map<string, { dep: number; wd: number }>();
  for (const t of transactions) {
    if (t.status !== 'completed') continue;
    const prev = txMap.get(t.userId) || { dep: 0, wd: 0 };
    if (t.type === 'deposit') prev.dep += Number(t.amount || 0);
    else if (t.type === 'withdraw') prev.wd += Number(t.amount || 0);
    txMap.set(t.userId, prev);
  }
  const betMap = new Map<string, { bet: number; win: number }>();
  for (const b of bets) {
    const prev = betMap.get(b.userId) || { bet: 0, win: 0 };
    prev.bet += Number(b.betAmount || 0);
    prev.win += Number(b.payout || 0);
    betMap.set(b.userId, prev);
  }

  return users.map((u) => {
    const tx = txMap.get(u.id) || { dep: 0, wd: 0 };
    const bt = betMap.get(u.id) || { bet: 0, win: 0 };
    const totalDeposit = Number(tx.dep.toFixed(2));
    const totalWithdraw = Number(tx.wd.toFixed(2));
    const totalBet = Number(bt.bet.toFixed(2));
    const totalWin = Number(bt.win.toFixed(2));
    const netProfitLoss = Number((totalWin - totalBet).toFixed(2));
    return {
      ...u,
      totalDeposit,
      totalWithdraw,
      totalBet,
      totalWin,
      netProfitLoss,
    };
  });
}
