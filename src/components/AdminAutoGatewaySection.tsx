import React, { useState } from 'react';
import { Check, Save, Zap, Shield, Link2 } from 'lucide-react';
import type { PaymentGateway } from '../types';
import { PaymentLogo } from './PaymentLogo';

interface Props {
  gateways: PaymentGateway[];
  onSaveGateway: (id: PaymentGateway['id'], patch: Partial<PaymentGateway>) => Promise<void>;
  isBangla: boolean;
}

export const AdminAutoGatewaySection: React.FC<Props> = ({
  gateways,
  onSaveGateway,
  isBangla,
}) => {
  const [drafts, setDrafts] = useState<Record<string, Partial<PaymentGateway>>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const getDraft = (gw: PaymentGateway): PaymentGateway => ({
    ...gw,
    ...(drafts[gw.id] || {}),
  });

  const updateField = (id: string, key: keyof PaymentGateway, value: unknown) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [key]: value },
    }));
  };

  const handleSave = async (gw: PaymentGateway) => {
    setSavingId(gw.id);
    try {
      const merged = getDraft(gw);
      await onSaveGateway(gw.id, {
        mode: merged.mode,
        autoEnabled: Boolean(merged.autoEnabled),
        autoApprove: Boolean(merged.autoApprove),
        active: Boolean(merged.active),
        apiProvider: merged.apiProvider || '',
        merchantId: merged.merchantId || '',
        webhookPath: merged.webhookPath || `/api/payments/webhook/${gw.id.toLowerCase()}`,
        minDeposit: Number(merged.minDeposit || 0),
        maxDeposit: Number(merged.maxDeposit || 0),
        minWithdraw: Number(merged.minWithdraw || 0),
        maxWithdraw: Number(merged.maxWithdraw || 0),
        dailyDepositLimit: Number(merged.dailyDepositLimit || 0),
        dailyWithdrawLimit: Number(merged.dailyWithdrawLimit || 0),
        bonusPercent: Number(merged.bonusPercent || 0),
        feePercent: Number(merged.feePercent || 0),
      });
      setSavedId(gw.id);
      setTimeout(() => setSavedId(null), 2000);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-[#00352f] via-[#013941] to-[#002632] border border-[#0b5d66] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#ffe600]" />
            <span>
              {isBangla
                ? 'অটো পেমেন্ট গেটওয়ে ম্যানেজমেন্ট (Deposit & Withdraw)'
                : 'Auto Payment Gateways (Deposit & Withdraw)'}
            </span>
          </h3>
          <p className="text-xs text-[#a4e8df] mt-1">
            {isBangla
              ? 'এপিআই ভিত্তিক অটো ডিপোজিট/উইথড্র লিমিট, ডেইলি লিমিট, বোনাস % ও ফি এখান থেকে আলাদাভাবে নিয়ন্ত্রণ করুন।'
              : 'Configure automated API deposit/withdrawal limits, daily caps, fees, bonus %, and webhook paths separately from manual numbers.'}
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-[11px] text-amber-200 flex items-center gap-1.5 shrink-0">
          <Shield className="w-3.5 h-3.5" />
          <span>
            {isBangla
              ? 'গোপন API Secret শুধু Cloudflare Secrets-এ রাখুন'
              : 'Store API secrets only in server/Cloudflare secrets'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {gateways.map((gw) => {
          const d = getDraft(gw);
          const isAuto = d.mode === 'api' || Boolean(d.autoEnabled);
          return (
            <div
              key={gw.id}
              className="bg-[#002632] border border-[#0b5d66] rounded-2xl p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#001c25] border border-[#0b5d66] flex items-center justify-center">
                    <PaymentLogo id={gw.id} size="sm" variant="square" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-white flex items-center gap-2">
                      <span>{gw.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isAuto
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {isAuto ? 'AUTO API' : 'MANUAL'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">{gw.channelType}</div>
                  </div>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#e0fff7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(d.autoEnabled)}
                    onChange={(e) => {
                      updateField(gw.id, 'autoEnabled', e.target.checked);
                      updateField(gw.id, 'mode', e.target.checked ? 'api' : 'manual');
                    }}
                    className="accent-[#23ffc8]"
                  />
                  <span>{isBangla ? 'অটো চালু' : 'Auto ON'}</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    {isBangla ? 'API প্রোভাইডার' : 'API Provider'}
                  </label>
                  <input
                    type="text"
                    value={d.apiProvider || ''}
                    onChange={(e) => updateField(gw.id, 'apiProvider', e.target.value)}
                    placeholder="e.g. PayStation / bKash PGW"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    {isBangla ? 'মার্চেন্ট ID' : 'Merchant ID'}
                  </label>
                  <input
                    type="text"
                    value={d.merchantId || ''}
                    onChange={(e) => updateField(gw.id, 'merchantId', e.target.value)}
                    placeholder="MID-XXXX"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-emerald-300 block mb-1">Min Deposit</label>
                  <input
                    type="number"
                    value={d.minDeposit}
                    onChange={(e) => updateField(gw.id, 'minDeposit', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-emerald-300 block mb-1">Max Deposit</label>
                  <input
                    type="number"
                    value={d.maxDeposit}
                    onChange={(e) => updateField(gw.id, 'maxDeposit', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-rose-300 block mb-1">Min Withdraw</label>
                  <input
                    type="number"
                    value={d.minWithdraw}
                    onChange={(e) => updateField(gw.id, 'minWithdraw', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-rose-300 block mb-1">Max Withdraw</label>
                  <input
                    type="number"
                    value={d.maxWithdraw}
                    onChange={(e) => updateField(gw.id, 'maxWithdraw', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Daily Dep Cap</label>
                  <input
                    type="number"
                    value={d.dailyDepositLimit ?? 500000}
                    onChange={(e) => updateField(gw.id, 'dailyDepositLimit', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Daily WD Cap</label>
                  <input
                    type="number"
                    value={d.dailyWithdrawLimit ?? 300000}
                    onChange={(e) => updateField(gw.id, 'dailyWithdrawLimit', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-amber-300 block mb-1">Bonus %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={d.bonusPercent}
                    onChange={(e) => updateField(gw.id, 'bonusPercent', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Fee %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={d.feePercent ?? 0}
                    onChange={(e) => updateField(gw.id, 'feePercent', Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#001c25] border border-[#0b5d66] text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] bg-[#001c25] border border-[#0b5d66] rounded-xl px-2.5 py-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#23ffc8] shrink-0" />
                <span className="text-slate-400 shrink-0">Webhook:</span>
                <input
                  type="text"
                  value={d.webhookPath || `/api/payments/webhook/${gw.id.toLowerCase()}`}
                  onChange={(e) => updateField(gw.id, 'webhookPath', e.target.value)}
                  className="w-full bg-transparent text-[#23ffc8] font-mono focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(d.autoApprove)}
                    onChange={(e) => updateField(gw.id, 'autoApprove', e.target.checked)}
                    className="accent-emerald-400"
                  />
                  <span>{isBangla ? 'অটো অ্যাপ্রুভাল' : 'Auto Approve'}</span>
                </label>
                <button
                  type="button"
                  disabled={savingId === gw.id}
                  onClick={() => handleSave(gw)}
                  className="ck-gold-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savedId === gw.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isBangla ? 'সেভ হয়েছে' : 'Saved'}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{isBangla ? 'সেভ করুন' : 'Save Gateway'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
