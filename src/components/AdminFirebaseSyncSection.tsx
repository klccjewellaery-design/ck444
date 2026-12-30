import React, { useEffect, useState } from 'react';
import {
  CloudUpload,
  Database,
  LogIn,
  LogOut,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  testFirestoreConnection,
} from '../firebase';
import {
  fetchFirestoreSyncStats,
  pushCloudflareSnapshotToFirestore,
  signInAdminWithGoogle,
  signOutFirebase,
  type SyncResult,
} from '../services/firebaseSyncService';
import type {
  BroadcastNotification,
  PaymentGateway,
  SupportMessage,
  Transaction,
  UserAccount,
} from '../types';

interface Props {
  users: UserAccount[];
  transactions: Transaction[];
  gateways: PaymentGateway[];
  notifications: BroadcastNotification[];
  supportMessages: SupportMessage[];
  syncedBy: string;
  isBangla: boolean;
}

export const AdminFirebaseSyncSection: React.FC<Props> = ({
  users,
  transactions,
  gateways,
  notifications,
  supportMessages,
  syncedBy,
  isBangla,
}) => {
  const [fbUser, setFbUser] = useState<User | null>(auth.currentUser);
  const [connStatus, setConnStatus] = useState<{ connected: boolean; message: string } | null>(
    null
  );
  const [stats, setStats] = useState<{
    users: number;
    transactions: number;
    notifications: number;
    threads: number;
    snapshots: number;
    lastSyncedAt?: string;
  } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFbUser(u);
    });
    void testFirestoreConnection().then(setConnStatus);
    return () => unsub();
  }, []);

  const formatSyncError = (err: unknown, fallback: string): string => {
    const raw = err instanceof Error ? err.message : String(err || fallback);
    try {
      const parsed = JSON.parse(raw) as { error?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        return parsed.path ? `${parsed.error} (${parsed.path})` : parsed.error;
      }
    } catch {
      // Non-JSON error message
    }
    return raw || fallback;
  };

  const refreshStats = async () => {
    if (!auth.currentUser) return;
    try {
      setError('');
      const s = await fetchFirestoreSyncStats();
      setStats(s);
    } catch (err) {
      setError(formatSyncError(err, 'Unable to fetch Firestore stats.'));
    }
  };

  useEffect(() => {
    if (fbUser) {
      void refreshStats();
    } else {
      setStats(null);
    }
  }, [fbUser?.uid]);

  const handleGoogleSignIn = async () => {
    setError('');
    try {
      await signInAdminWithGoogle();
      await refreshStats();
    } catch (err) {
      setError(formatSyncError(err, 'Google sign-in failed.'));
    }
  };

  const handleSyncNow = async () => {
    setError('');
    setSyncing(true);
    try {
      const res = await pushCloudflareSnapshotToFirestore({
        users,
        transactions,
        gateways,
        notifications,
        supportMessages,
        syncedBy,
      });
      setLastResult(res);
      await refreshStats();
    } catch (err) {
      setError(formatSyncError(err, 'Firebase sync failed.'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-[#00352f] via-[#013941] to-[#002632] border border-[#0b5d66] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-[#ffe600]" />
            <span>
              {isBangla
                ? 'Cloudflare ↔ Firebase Firestore সিঙ্ক'
                : 'Cloudflare ↔ Firebase Firestore Sync'}
            </span>
          </h3>
          <p className="text-xs text-[#a4e8df] mt-1">
            {isBangla
              ? 'আপনার nagodjet.com Cloudflare KV এর ইউজার, ডিপোজিট, উইথড্র, লাইভ চ্যাট প্রুফ ও নোটিফিকেশন সরাসরি Firebase Firestore-এ ব্যাকআপ ও সিঙ্ক করুন।'
              : 'Mirror NagodJet Cloudflare KV users, deposits, withdrawals, support proofs, gateways, and notifications directly into Firebase Firestore.'}
          </p>
          <div className="text-[10px] font-mono text-slate-400 mt-1.5">
            Project: {FIREBASE_PROJECT_ID} · DB: {FIRESTORE_DATABASE_ID.slice(0, 28)}...
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {fbUser ? (
            <>
              <div className="text-right">
                <div className="text-xs font-bold text-white">{fbUser.email}</div>
                <div className="text-[10px] text-emerald-400">
                  {fbUser.emailVerified ? 'Verified Google Auth' : 'Signed In'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => signOutFirebase()}
                className="px-3 py-2 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isBangla ? 'লগআউট' : 'Sign Out'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="ck-gold-btn px-4 py-2 text-xs flex items-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>
                {isBangla ? 'Google দিয়ে Firebase কানেক্ট করুন' : 'Connect Firebase (Google)'}
              </span>
            </button>
          )}
        </div>
      </div>

      {connStatus && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs flex items-center gap-2 ${
            connStatus.connected
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          {connStatus.connected ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{connStatus.message}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 rounded-xl border bg-rose-500/10 border-rose-500/40 text-rose-300 text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400">Cloudflare Users</div>
          <div className="text-lg font-black text-white font-mono">{users.length}</div>
          {stats && <div className="text-[10px] text-[#23ffc8]">Firestore: {stats.users}</div>}
        </div>
        <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400">Transactions</div>
          <div className="text-lg font-black text-white font-mono">{transactions.length}</div>
          {stats && (
            <div className="text-[10px] text-[#23ffc8]">Firestore: {stats.transactions}</div>
          )}
        </div>
        <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400">Gateways</div>
          <div className="text-lg font-black text-white font-mono">{gateways.length}</div>
        </div>
        <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400">Notifications</div>
          <div className="text-lg font-black text-white font-mono">{notifications.length}</div>
          {stats && (
            <div className="text-[10px] text-[#23ffc8]">Firestore: {stats.notifications}</div>
          )}
        </div>
        <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400">Support Messages</div>
          <div className="text-lg font-black text-white font-mono">{supportMessages.length}</div>
          {stats && <div className="text-[10px] text-[#23ffc8]">Threads: {stats.threads}</div>}
        </div>
      </div>

      <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-300">
          {lastResult ? (
            <span className="text-emerald-300 font-mono">
              Last Sync OK: {lastResult.userCount} users, {lastResult.txCount} tx,{' '}
              {lastResult.messageCount} msgs ({new Date(lastResult.syncedAt).toLocaleTimeString()})
            </span>
          ) : stats?.lastSyncedAt ? (
            <span className="text-[#23ffc8] font-mono">
              Last Firestore Snapshot: {new Date(stats.lastSyncedAt).toLocaleString()}
            </span>
          ) : (
            <span>
              {isBangla
                ? 'Cloudflare এর সব ডেটা Firestore-এ সিঙ্ক করতে নিচের বাটনে ক্লিক করুন।'
                : 'Push current Cloudflare KV data snapshot to Firebase Firestore.'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!fbUser}
            onClick={refreshStats}
            className="px-3.5 py-2 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs font-bold text-[#23ffc8] flex items-center gap-1.5 disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isBangla ? 'স্ট্যাটাস রিফ্রেশ' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            disabled={!fbUser || syncing}
            onClick={handleSyncNow}
            className="ck-gold-btn px-4 py-2 text-xs flex items-center gap-2 disabled:opacity-40"
          >
            <CloudUpload className="w-4 h-4" />
            <span>
              {syncing
                ? isBangla
                  ? 'সিঙ্ক হচ্ছে...'
                  : 'Syncing...'
                : isBangla
                  ? 'এখনই Firebase-এ সিঙ্ক করুন'
                  : 'Sync Cloudflare → Firestore'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
