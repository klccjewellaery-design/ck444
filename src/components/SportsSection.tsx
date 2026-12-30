import React, { useState } from 'react';
import { Trophy, CheckCircle2, Ticket, X, Award } from 'lucide-react';
import { SportsBetRecord, SportsMatch } from '../types';
import { sound } from '../utils/soundEffects';

interface SportsProps {
  matches: SportsMatch[];
  sportsBets?: SportsBetRecord[];
  userBalance: number;
  onPlaceSportsBet: (
    matchId: string,
    pick: string,
    odds: number,
    stake: number
  ) => Promise<void>;
  isBangla: boolean;
}

interface BetSlipItem {
  match: SportsMatch;
  selection: string;
  odds: number;
}

export const SportsSection: React.FC<SportsProps> = ({
  matches,
  sportsBets = [],
  userBalance,
  onPlaceSportsBet,
  isBangla,
}) => {
  const [selectedBet, setSelectedBet] = useState<BetSlipItem | null>(null);
  const [betStakeStr, setBetStakeStr] = useState<string>('100');
  const betStake = parseInt(betStakeStr, 10) || 0;
  const [betPlaced, setBetPlaced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSelectOdds = (match: SportsMatch, selection: string, odds: number) => {
    if (match.status === 'FINISHED') return;
    sound.playClick();
    setSelectedBet({ match, selection, odds });
    setBetPlaced(false);
    setError('');
  };

  const handlePlaceBet = async () => {
    if (!selectedBet || submitting) return;
    if (betStake > userBalance) {
      setError(isBangla ? 'অপর্যাপ্ত ব্যালেন্স!' : 'Insufficient balance!');
      return;
    }
    if (betStake < 50) {
      setError(isBangla ? 'সর্বনিম্ন বেট ৳৫০' : 'Minimum bet is ৳50');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onPlaceSportsBet(
        selectedBet.match.id,
        selectedBet.selection,
        selectedBet.odds,
        betStake
      );
      sound.playWin();
      setBetPlaced(true);
      setTimeout(() => {
        setSelectedBet(null);
        setBetPlaced(false);
      }, 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bet failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="my-7 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#23ffc8] font-display flex items-center gap-2">
              <span>{isBangla ? 'লাইভ স্পোর্টস বেটিং' : 'Live Sportsbook & Cricket'}</span>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-red-500/20 text-red-400 font-bold tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                LIVE
              </span>
            </h3>
            <p className="text-xs text-slate-300">
              {isBangla
                ? 'বিপিএল ও আন্তর্জাতিক ক্রিকেটে সেরা লাইভ অডস'
                : 'Top odds on BPL Cricket, IPL & Football matches'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {matches.map((match) => {
          const isFinished = match.status === 'FINISHED';
          return (
            <div
              key={match.id}
              className="p-4 rounded-2xl bg-[#002830]/90 border border-[#0b5d66] hover:border-[#23ffc8] transition-all shadow-md flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 pb-2 border-b border-[#075a51] mb-3">
                  <span className="font-semibold text-[#e0fff7] truncate max-w-[70%]">
                    {isBangla ? match.tournamentBn : match.tournament}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      match.status === 'LIVE'
                        ? 'bg-red-500/20 text-red-400'
                        : isFinished
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-[#013941] text-slate-400'
                    }`}
                  >
                    {match.status}
                  </span>
                </div>

                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white flex items-center gap-1.5">
                      <span>{match.team1}</span>
                      {match.winner === match.team1 && (
                        <Award className="w-3.5 h-3.5 text-[#ffe600]" />
                      )}
                    </span>
                    {match.score && (
                      <span className="text-xs font-mono font-bold text-[#ffe600]">
                        {match.score.split('vs')[0]?.trim()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white flex items-center gap-1.5">
                      <span>{match.team2}</span>
                      {match.winner === match.team2 && (
                        <Award className="w-3.5 h-3.5 text-[#ffe600]" />
                      )}
                    </span>
                    {match.score && (
                      <span className="text-xs font-mono font-bold text-slate-400">
                        {match.score.split('vs')[1]?.trim() || ''}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono mt-1">
                    <span className="text-[#23ffc8]">{match.time}</span>
                    {match.winner && (
                      <span className="text-[#ffe600] font-bold">
                        Winner: {match.winner}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#075a51]">
                <button
                  disabled={isFinished}
                  onClick={() => handleSelectOdds(match, match.team1, match.odds1)}
                  className={`py-2 px-1 rounded-xl border text-center transition-all disabled:opacity-50 ${
                    selectedBet?.match.id === match.id && selectedBet.selection === match.team1
                      ? 'border-[#ffe600] bg-[#ffe600] text-[#002632] font-black'
                      : 'border-[#075a51] bg-[#013941] hover:bg-[#004e56]'
                  }`}
                >
                  <span className="text-[10px] opacity-80 block truncate">
                    1 ({match.team1.slice(0, 3)})
                  </span>
                  <span className="text-xs font-mono font-bold">{match.odds1}</span>
                </button>

                <button
                  disabled={isFinished}
                  onClick={() => handleSelectOdds(match, 'Draw', match.oddsDraw || 3.0)}
                  className={`py-2 px-1 rounded-xl border text-center transition-all disabled:opacity-50 ${
                    selectedBet?.match.id === match.id && selectedBet.selection === 'Draw'
                      ? 'border-[#ffe600] bg-[#ffe600] text-[#002632] font-black'
                      : 'border-[#075a51] bg-[#013941] hover:bg-[#004e56]'
                  }`}
                >
                  <span className="text-[10px] opacity-80 block">Draw</span>
                  <span className="text-xs font-mono font-bold">{match.oddsDraw || '—'}</span>
                </button>

                <button
                  disabled={isFinished}
                  onClick={() => handleSelectOdds(match, match.team2, match.odds2)}
                  className={`py-2 px-1 rounded-xl border text-center transition-all disabled:opacity-50 ${
                    selectedBet?.match.id === match.id && selectedBet.selection === match.team2
                      ? 'border-[#ffe600] bg-[#ffe600] text-[#002632] font-black'
                      : 'border-[#075a51] bg-[#013941] hover:bg-[#004e56]'
                  }`}
                >
                  <span className="text-[10px] opacity-80 block truncate">
                    2 ({match.team2.slice(0, 3)})
                  </span>
                  <span className="text-xs font-mono font-bold">{match.odds2}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* User's Active & Settled Sports Bet Slips */}
      {sportsBets.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-[#002229]/90 border border-[#0b5d66]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#ffe600] flex items-center gap-1.5">
              <Ticket className="w-4 h-4" />
              {isBangla ? 'আপনার স্পোর্টস বেট স্লিপ' : 'Your Active & Settled Sports Bets'}
            </span>
            <span className="text-[11px] text-[#23ffc8] font-mono">{sportsBets.length} slips</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {sportsBets.slice(0, 6).map((sb) => (
              <div
                key={sb.id}
                className="min-w-[220px] p-2.5 rounded-xl bg-[#013941] border border-[#075a51] text-[11px] shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white truncate">{sb.matchTitle}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      sb.status === 'won'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : sb.status === 'lost'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {sb.status}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 font-mono text-slate-300">
                  <span>
                    {sb.pick} @{sb.odds}
                  </span>
                  <span className="text-[#ffe600] font-bold">
                    ৳{sb.stake} → ৳{sb.potentialPayout}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedBet && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-40 w-[92vw] sm:w-80 bg-[#002632] border-2 border-[#0b5d66] rounded-2xl shadow-2xl p-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-center justify-between pb-2 border-b border-[#075a51] mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Ticket className="w-4 h-4 text-amber-400" />
              <span>{isBangla ? 'বেট স্লিপ' : 'Single Bet Slip'}</span>
            </div>
            <button onClick={() => setSelectedBet(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {betPlaced ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2 animate-bounce" />
              <p className="text-xs font-bold text-white">
                {isBangla ? 'বেট সফলভাবে নিশ্চিত হয়েছে!' : 'Bet Placed Successfully!'}
              </p>
              <p className="text-[11px] text-[#ffe600] font-mono mt-1">
                Potential Return: ৳{(betStake * selectedBet.odds).toFixed(0)} BDT
              </p>
            </div>
          ) : (
            <div>
              <div className="text-xs mb-2">
                <span className="text-slate-400 block">
                  {selectedBet.match.team1} vs {selectedBet.match.team2}
                </span>
                <div className="flex items-center justify-between font-bold text-white mt-0.5">
                  <span>Pick: {selectedBet.selection}</span>
                  <span className="font-mono text-amber-400">@{selectedBet.odds}</span>
                </div>
              </div>

              <div className="space-y-2 mt-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Stake (BDT):</span>
                  <span>Wallet: ৳{userBalance.toLocaleString()}</span>
                </div>
                <div className="flex items-center bg-[#001c25] border border-[#075a51] rounded-xl px-2.5 py-1.5">
                  <span className="text-amber-400 font-bold mr-1 text-xs">৳</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="50"
                    value={betStakeStr}
                    onChange={(e) => setBetStakeStr(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full bg-transparent font-mono text-sm font-bold text-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-400">Est. Payout:</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">
                    ৳{(betStake * selectedBet.odds).toFixed(0)}
                  </span>
                </div>

                {error && <p className="text-[11px] text-red-400">{error}</p>}

                <button
                  onClick={handlePlaceBet}
                  disabled={submitting}
                  className="w-full ck-gold-btn py-2.5 text-xs shadow-md mt-1 disabled:opacity-50"
                >
                  {submitting
                    ? isBangla
                      ? 'প্রসেস হচ্ছে...'
                      : 'Placing...'
                    : isBangla
                    ? 'বেট প্লেস করুন'
                    : 'Place Bet'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
