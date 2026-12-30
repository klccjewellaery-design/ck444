import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  BroadcastNotification,
  PaymentGateway,
  SupportMessage,
  Transaction,
  UserAccount,
} from '../types';

export const FIREBASE_INITIAL_ADMIN_EMAIL = 'klccjewellaery@gmail.com';

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  if (user.emailVerified && user.email?.toLowerCase() === FIREBASE_INITIAL_ADMIN_EMAIL) {
    try {
      await setDoc(
        doc(db, 'admins', user.uid),
        {
          email: user.email.toLowerCase(),
          role: 'super_admin',
          createdAt: new Date().toISOString(),
          serverTs: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Non-fatal if doc already exists or rules evaluate via email claim
    }
  }
  return user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeActiveNotifications(
  onUpdate: (items: BroadcastNotification[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'notifications'),
    where('active', '==', true),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: BroadcastNotification[] = snapshot.docs.map((d) => ({
        ...(d.data() as BroadcastNotification),
        id: d.id,
      }));
      onUpdate(items);
    },
    (err) => {
      console.error('Firestore notifications listener error:', err);
      if (onError) onError(err);
    }
  );
}

export function subscribeSupportMessages(
  userId: string,
  onUpdate: (items: SupportMessage[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const q = query(
    collection(db, 'supportThreads', safeId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SupportMessage[] = snapshot.docs.map((d) => ({
        ...(d.data() as SupportMessage),
        id: d.id,
      }));
      onUpdate(items);
    },
    (err) => {
      console.error(`Firestore supportMessages (${safeId}) listener error:`, err);
      if (onError) onError(err);
    }
  );
}

export interface CloudflareSyncPayload {
  users: UserAccount[];
  transactions: Transaction[];
  gateways: PaymentGateway[];
  notifications: BroadcastNotification[];
  supportMessages: SupportMessage[];
  syncedBy: string;
}

export interface SyncResult {
  snapshotId: string;
  userCount: number;
  txCount: number;
  gatewayCount: number;
  notificationCount: number;
  messageCount: number;
  syncedAt: string;
}

function safeDocId(raw: string): string {
  return String(raw || 'item')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 100);
}

export async function pushCloudflareSnapshotToFirestore(
  payload: CloudflareSyncPayload
): Promise<SyncResult> {
  if (!auth.currentUser) {
    throw new Error('Please sign in with Google in Firebase Sync before syncing.');
  }

  const nowIso = new Date().toISOString();
  const snapshotId = `sync_${Date.now()}`;

  // Chunk writes into safe batches of <= 350 operations
  const ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];

  for (const u of payload.users.slice(0, 150)) {
    const uid = safeDocId(u.id);
    ops.push({
      ref: doc(db, 'users', uid),
      data: {
        userId: u.id,
        username: String(u.username || 'player').slice(0, 64),
        role: u.role || 'user',
        status: u.status || 'active',
        vipLevel: Number(u.vipLevel || 0),
        balance: Number(u.balance || 0),
        bonusBalance: Number(u.bonusBalance || 0),
        turnover: Number(u.turnover || 0),
        requiredTurnover: Number(u.requiredTurnover || 0),
        totalDeposit: Number(u.totalDeposit || 0),
        totalWithdraw: Number(u.totalWithdraw || 0),
        totalBet: Number(u.totalBet || 0),
        totalWin: Number(u.totalWin || 0),
        netProfitLoss: Number(u.netProfitLoss || 0),
        updatedAt: nowIso,
      },
    });
    ops.push({
      ref: doc(db, 'users', uid, 'private', 'info'),
      data: {
        userId: u.id,
        phone: String(u.phone || '').slice(0, 32),
        boundWallet: String(u.boundWallet || '').slice(0, 40),
        registeredIp: String(u.registeredIp || '').slice(0, 64),
        deviceId: String(u.deviceId || '').slice(0, 100),
        notes: String(u.notes || '').slice(0, 300),
        updatedAt: nowIso,
      },
    });

    if (u.role !== 'user') {
      ops.push({
        ref: doc(db, 'staffRoles', uid),
        data: {
          staffId: u.id,
          username: String(u.username || 'staff').slice(0, 64),
          role: u.role,
          active: u.status !== 'banned',
          canManageChat: Boolean(u.permissions?.canManageChat ?? true),
          canViewProofs: Boolean(u.permissions?.canViewProofs ?? true),
          canManageDeposits: Boolean(u.permissions?.canManageDeposits ?? false),
          canManageWithdraws: Boolean(u.permissions?.canManageWithdraws ?? false),
          canManageUsers: Boolean(u.permissions?.canManageUsers ?? false),
          canManageGateways: Boolean(u.permissions?.canManageGateways ?? false),
          canBroadcast: Boolean(u.permissions?.canBroadcast ?? false),
          canManageGames: Boolean(u.permissions?.canManageGames ?? false),
          canManageRoles: Boolean(u.permissions?.canManageRoles ?? false),
          canSyncFirebase: Boolean(u.permissions?.canSyncFirebase ?? false),
          updatedAt: nowIso,
        },
      });
    }
  }

  for (const tx of payload.transactions.slice(0, 200)) {
    const id = safeDocId(tx.id);
    ops.push({
      ref: doc(db, 'transactions', id),
      data: {
        id: tx.id,
        userId: tx.userId,
        username: String(tx.username || 'player').slice(0, 64),
        type: tx.type,
        method: String(tx.method || 'bKash').slice(0, 32),
        amount: Number(tx.amount || 0),
        bonusAmount: Number(tx.bonusAmount || 0),
        fee: Number(tx.fee || 0),
        status: tx.status,
        trxId: String(tx.trxId || '').slice(0, 80),
        accountNumber: String(tx.accountNumber || '').slice(0, 40),
        note: String(tx.note || '').slice(0, 200),
        createdAt: tx.createdAt || nowIso,
      },
    });
  }

  for (const gw of payload.gateways) {
    const id = safeDocId(gw.id);
    ops.push({
      ref: doc(db, 'gateways', id),
      data: {
        id: gw.id,
        name: String(gw.name || gw.id).slice(0, 40),
        mode: gw.mode === 'api' ? 'api' : 'manual',
        autoEnabled: Boolean(gw.autoEnabled),
        autoApprove: Boolean(gw.autoApprove),
        minDeposit: Number(gw.minDeposit || 0),
        maxDeposit: Number(gw.maxDeposit || 0),
        minWithdraw: Number(gw.minWithdraw || 0),
        maxWithdraw: Number(gw.maxWithdraw || 0),
        bonusPercent: Number(gw.bonusPercent || 0),
        active: Boolean(gw.active),
        updatedAt: nowIso,
      },
    });
  }

  for (const n of payload.notifications.slice(0, 50)) {
    const id = safeDocId(n.id);
    ops.push({
      ref: doc(db, 'notifications', id),
      data: {
        id: n.id,
        title: String(n.title || '').slice(0, 120),
        titleBn: String(n.titleBn || n.title || '').slice(0, 160),
        message: String(n.message || '').slice(0, 600),
        messageBn: String(n.messageBn || n.message || '').slice(0, 800),
        type: n.type || 'info',
        targetAudience: n.targetAudience || 'all',
        createdBy: String(n.createdBy || payload.syncedBy).slice(0, 64),
        active: Boolean(n.active),
        createdAt: n.createdAt || nowIso,
      },
    });
  }

  const threadMap = new Map<string, SupportMessage[]>();
  for (const msg of payload.supportMessages.slice(-200)) {
    const key = safeDocId(msg.userId);
    const list = threadMap.get(key) || [];
    list.push(msg);
    threadMap.set(key, list);

    // Keep base64 proof images strictly under 350KB for Firestore's 1MB doc limit
    const safeImage =
      msg.imageUrl && msg.imageUrl.length <= 360_000 ? msg.imageUrl : '';

    ops.push({
      ref: doc(db, 'supportThreads', key, 'messages', safeDocId(msg.id)),
      data: {
        id: msg.id,
        userId: msg.userId,
        username: String(msg.username || 'player').slice(0, 64),
        sender: msg.sender === 'admin' ? 'admin' : 'user',
        senderRole: String(msg.senderRole || msg.sender).slice(0, 32),
        senderName: String(msg.senderName || msg.username).slice(0, 64),
        text: String(msg.text || '').slice(0, 1200),
        imageUrl: safeImage,
        isProof: Boolean(msg.isProof || safeImage),
        createdAt: msg.createdAt || nowIso,
      },
    });
  }

  threadMap.forEach((msgs, threadId) => {
    const last = msgs[msgs.length - 1];
    ops.push({
      ref: doc(db, 'supportThreads', threadId),
      data: {
        userId: last.userId,
        username: String(last.username || 'player').slice(0, 64),
        lastMessage: String(last.text || (last.imageUrl ? '[Screenshot Proof]' : '')).slice(0, 200),
        lastSender: last.sender,
        hasProof: msgs.some((m) => Boolean(m.imageUrl || m.isProof)),
        unreadCount: msgs.filter((m) => m.sender === 'user' && !m.read).length,
        updatedAt: last.createdAt || nowIso,
      },
    });
  });

  ops.push({
    ref: doc(db, 'syncSnapshots', snapshotId),
    data: {
      snapshotId,
      source: 'cloudflare_kv',
      userCount: Math.min(payload.users.length, 150),
      txCount: Math.min(payload.transactions.length, 200),
      messageCount: Math.min(payload.supportMessages.length, 200),
      notificationCount: Math.min(payload.notifications.length, 50),
      syncedBy: String(payload.syncedBy || auth.currentUser.email || 'admin').slice(0, 80),
      createdAt: nowIso,
    },
  });

  try {
    for (let i = 0; i < ops.length; i += 350) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + 350)) {
        batch.set(op.ref, op.data, { merge: true });
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'syncSnapshots/' + snapshotId);
  }

  return {
    snapshotId,
    userCount: Math.min(payload.users.length, 150),
    txCount: Math.min(payload.transactions.length, 200),
    gatewayCount: payload.gateways.length,
    notificationCount: Math.min(payload.notifications.length, 50),
    messageCount: Math.min(payload.supportMessages.length, 200),
    syncedAt: nowIso,
  };
}

export async function fetchFirestoreSyncStats(): Promise<{
  users: number;
  transactions: number;
  notifications: number;
  threads: number;
  snapshots: number;
  lastSyncedAt?: string;
}> {
  try {
    const [usersSnap, txSnap, notifSnap, threadsSnap, snapsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'transactions'), limit(200))),
      getDocs(query(collection(db, 'notifications'), limit(50))),
      getDocs(query(collection(db, 'supportThreads'), limit(100))),
      getDocs(query(collection(db, 'syncSnapshots'), orderBy('createdAt', 'desc'), limit(20))),
    ]);
    const lastSnap = snapsSnap.docs[0]?.data() as { createdAt?: string } | undefined;
    return {
      users: usersSnap.size,
      transactions: txSnap.size,
      notifications: notifSnap.size,
      threads: threadsSnap.size,
      snapshots: snapsSnap.size,
      lastSyncedAt: lastSnap?.createdAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}
