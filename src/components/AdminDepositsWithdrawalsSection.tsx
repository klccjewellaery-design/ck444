import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle,
  Clock,
  List,
  Search,
  XCircle,
} from 'lucide-react';
import type { Transaction, UserAccount } from '../types';
import { PaymentLogo } from './PaymentLogo';

interface Props {
  transactions: Transaction[];
  users: UserAccount[];
  busyId: string | null;
  onAction: (txId: string, action: 'approve' | 'reject', note?: string) => Promise<void>;
  onQuickAdjustUser: (userId: string, delta: number, label: string) => Promise<void>;
  lockedView?: 'deposits' | 'withdrawals';
  isBangla: boolean;
}

type SubView = 'deposits' | 'withdrawals' | 'recent';

export const AdminDepositsWithdrawalsSection: React.FC<Props> = ({
  transactions,
  users,
  busyId,
  onAction,
  onQuickAdjustUser,
  lockedView,
  isBangla,
}) => {
  const [subView, setSubView] = useState<SubView>(lockedView || 'deposits');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [quickAmount, setQuickAmount] = useState<Record<string, string>>({});

  useEffect(() => {
    if (lockedView) {
      setSubView(lockedView);
    }
  }, [lockedView]);

  const userMap = useMemo(() => {
    const m = new Map<string, UserAccount>();
    users.forEach((u) => m.set(u.id, u));
    return m;
  }, [users]);

  const stats = useMemo(() => {
    const depCompleted = transactions
      .filter((t) => t.type === 'deposit' && t.status === 'completed')
      .reduce((a, t) => a + t.amount, 0);
    const wdCompleted = transactions
      .filter((t) => t.type === 'withdraw' && t.status === 'completed')
      .reduce((a, t) => a + t.amount, 0);
    const depPending = transactions.filter((t) => t.type === 'deposit' && t.status === 'pending').length;
    const wdPending = transactions.filter((t) => t.type === 'withdraw' && t.status === 'pending').length;
    return {
      depCompleted,
      wdCompleted,
      netFlow: depCompleted - wdCompleted,
      depPending,
      wdPending,
    };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (subView === 'deposits' && t.type !== 'deposit') return false;
        if (subView === 'withdrawals' && t.type !== 'withdraw') return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (!q) return true;
        const u = userMap.get(t.userId);
        return (
          t.username.toLowerCase().includes(q) ||
          t.userId.toLowerCase().includes(q) ||
          t.trxId.toLowerCase().includes(q) ||
          t.accountNumber.toLowerCase().includes(q) ||
          (u?.phone || '').toLowerCase().includes(q) ||
          t.method.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transactions, subView, statusFilter, search, userMap]);

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#002632] border border-emerald-500/30 rounded-2xl p-3.5">
          <div className="text-[11px] text-emerald-300 font-bold flex items-center gap-1.5">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>{isBangla ? 'মোট ডিপোজিট' : 'Total Deposits'}</span>
          </div>
          <div className="text-lg font-black text-white font-mono mt-1">
            ৳{stats.depCompleted.toLocaleString()}
          </div>
          <div className="text-[10px] text-amber-300 mt-0.5">
            {stats.depPending} {isBangla ? 'টি পেন্ডিং' : 'pending'}
          </div>
        </div>
        <div className="bg-[#002632] border border-rose-500/30 rounded-2xl p-3.5">
          <div className="text-[11px] text-rose-300 font-bold flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{isBangla ? 'মোট উইথড্র' : 'Total Withdrawals'}</span>
          </div>
          <div className="text-lg font-black text-white font-mono mt-1">
            ৳{stats.wdCompleted.toLocaleString()}
          </div>
          <div className="text-[10px] text-amber-300 mt-0.5">
            {stats.wdPending} {isBangla ? 'টি পেন্ডিং' : 'pending'}
          </div>
        </div>
        <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5">
          <div className="text-[11px] text-[#23ffc8] font-bold">
            {isBangla ? 'নেট ফ্লো (লাভ/ক্ষতি)' : 'Net Cash Flow'}
          </div>
          <div
            className={`text-lg font-black font-mono mt-1 ${
              stats.netFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {stats.netFlow >= 0 ? '+' : ''}৳{stats.netFlow.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#002632] border border-amber-500/30 rounded-2xl p-3.5">
          <div className="text-[11px] text-amber-300 font-bold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{isBangla ? 'মোট পেন্ডিং' : 'Pending Requests'}</span>
          </div>
          <div className="text-lg font-black text-[#ffe600] font-mono mt-1">
            {stats.depPending + stats.wdPending}
          </div>
        </div>
      </div>

      {/* Dedicated Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#002632] border border-[#0b5d66] rounded-2xl p-2.5">
        {lockedView ? (
          <div className="flex items-center gap-2">
            <span
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                lockedView === 'deposits'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {lockedView === 'deposits' ? (
                <>
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>{isBangla ? 'ডিপোজিট সেকশন (আলাদা)' : 'Dedicated Deposit Section'}</span>
                  {stats.depPending > 0 && (
                    <span className="px-1.5 rounded-full bg-slate-950/25 text-[10px]">
                      {stats.depPending}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <ArrowUpRight className="w-4 h-4" />
                  <span>{isBangla ? 'উইথড্র সেকশন (আলাদা)' : 'Dedicated Withdrawal Section'}</span>
                  {stats.wdPending > 0 && (
                    <span className="px-1.5 rounded-full bg-black/25 text-[10px]">
                      {stats.wdPending}
                    </span>
                  )}
                </>
              )}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSubView('deposits')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                subView === 'deposits'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'bg-[#001c25] text-slate-300 hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>{isBangla ? 'ডিপোজিট সেকশন' : 'Deposits'}</span>
              {stats.depPending > 0 && (
                <span className="px-1.5 rounded-full bg-slate-950/30 text-[10px]">
                  {stats.depPending}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSubView('withdrawals')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                subView === 'withdrawals'
                  ? 'bg-rose-500 text-white shadow'
                  : 'bg-[#001c25] text-slate-300 hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{isBangla ? 'উইথড্র সেকশন' : 'Withdrawals'}</span>
              {stats.wdPending > 0 && (
                <span className="px-1.5 rounded-full bg-black/30 text-[10px]">
                  {stats.wdPending}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSubView('recent')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                subView === 'recent'
                  ? 'bg-[#ffe600] text-[#002632] shadow'
                  : 'bg-[#001c25] text-slate-300 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{isBangla ? 'রিসেন্ট A-to-Z' : 'Recent A-to-Z'}</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <div className="flex items-center gap-1.5 bg-[#001c25] border border-[#0b5d66] rounded-xl px-2.5 py-1.5 flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBangla ? 'নম্বর, ID, ইউজার, TrxID...' : 'Phone, ID, user, TrxID...'}
              className="w-full bg-transparent text-xs text-white focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-2.5 py-1.5 rounded-xl bg-[#001c25] border border-[#0b5d66] text-xs text-white"
          >
            <option value="all">{isBangla ? 'সব স্ট্যাটাস' : 'All Status'}</option>
            <option value="pending">{isBangla ? 'পেন্ডিং' : 'Pending'}</option>
            <option value="completed">{isBangla ? 'সম্পন্ন' : 'Completed'}</option>
            <option value="rejected">{isBangla ? 'বাতিল' : 'Rejected'}</option>
          </select>
        </div>
      </div>

      {/* Ledger Cards */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-8 text-center text-xs text-slate-400">
            {isBangla ? 'কোনো ট্রানজেকশন পাওয়া যায়নি' : 'No matching transactions found'}
          </div>
        ) : (
          filtered.slice(0, 120).map((tx) => {
            const owner = userMap.get(tx.userId);
            const busy = busyId === tx.id;
            return (
              <div
                key={tx.id}
                className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#001c25] border border-[#0b5d66] flex items-center justify-center shrink-0">
                    <PaymentLogo id={tx.method} size="sm" variant="square" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-white">{tx.username}</span>
                      <span className="text-[10px] font-mono text-[#23ffc8] bg-[#001c25] px-1.5 py-0.5 rounded">
                        ID: {tx.userId}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          tx.type === 'deposit'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {tx.type}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          tx.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : tx.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>{tx.method}</span>
                      <span>TrxID: {tx.trxId}</span>
                      <span>
                        {isBangla ? 'নম্বর' : 'Acc'}: {tx.accountNumber || owner?.phone || '-'}
                      </span>
                      <span className="text-slate-400">
                        {new Date(tx.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {tx.note && (
                      <div className="text-[11px] text-amber-200">Note: {tx.note}</div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                  <div className="text-right pr-2">
                    <div className="text-base font-black text-[#ffe600] font-mono">
                      ৳{tx.amount.toLocaleString()}
                    </div>
                    {tx.bonusAmount > 0 && (
                      <div className="text-[10px] text-emerald-400 font-mono">
                        +৳{tx.bonusAmount} bonus
                      </div>
                    )}
                  </div>

                  {tx.status === 'pending' ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <input
                        type="text"
                        value={notes[tx.id] || ''}
                        onChange={(e) => setNotes((p) => ({ ...p, [tx.id]: e.target.value }))}
                        placeholder={isBangla ? 'নোট (ঐচ্ছিক)' : 'Note...'}
                        className="px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-[11px] text-white w-28"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onAction(tx.id, 'approve', notes[tx.id])}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{isBangla ? 'অনুমোদন' : 'Approve'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onAction(tx.id, 'reject', notes[tx.id])}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isBangla ? 'বাতিল' : 'Reject'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={quickAmount[tx.id] || ''}
                        onChange={(e) =>
                          setQuickAmount((p) => ({ ...p, [tx.id]: e.target.value }))
                        }
                        placeholder="+/- ৳"
                        className="px-2 py-1 rounded-lg bg-[#001c25] border border-[#0b5d66] text-[11px] text-white w-20 font-mono"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const amt = Number(quickAmount[tx.id]);
                          if (!Number.isFinite(amt) || amt === 0) return;
                          await onQuickAdjustUser(tx.userId, amt, `Adj from ${tx.trxId}`);
                          setQuickAmount((p) => ({ ...p, [tx.id]: '' }));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#013941] hover:bg-[#06525d] border border-[#0b5d66] text-[11px] text-[#23ffc8] font-bold"
                      >
                        {isBangla ? 'সমন্বয়' : 'Adjust'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
