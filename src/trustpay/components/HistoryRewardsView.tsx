import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Gift,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { formatINR } from '../data';
import { RewardScratchCard, TransactionRecord } from '../types';

interface HistoryRewardsViewProps {
  transactions: TransactionRecord[];
  rewards: RewardScratchCard[];
  onScratchReward: (rewardId: string) => void;
  onRepeatScanPay: () => void;
}

type HistoryFilter = 'all' | 'debit' | 'credit' | 'bills' | 'insurance';

export function HistoryRewardsView({
  transactions,
  rewards,
  onScratchReward,
  onRepeatScanPay,
}: HistoryRewardsViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const filtered = transactions.filter((tx) => {
    const matchesSearch =
      tx.title.toLowerCase().includes(query.toLowerCase()) ||
      tx.utr.includes(query) ||
      tx.recipientUpi.toLowerCase().includes(query.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'debit') return tx.direction === 'debit';
    if (filter === 'credit') return tx.direction === 'credit';
    if (filter === 'bills') return tx.category === 'bill' || tx.category === 'recharge';
    if (filter === 'insurance') return tx.category === 'insurance';
    return true;
  });

  const totalSpent = transactions
    .filter((t) => t.direction === 'debit')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalReceived = transactions
    .filter((t) => t.direction === 'credit')
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 8 Cols: Passbook & Transaction History */}
      <section className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Transaction Passbook</h2>
              <p className="text-xs text-slate-500">
                Total Outgoing {formatINR(totalSpent)} · Received {formatINR(totalReceived)}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search merchant or UTR..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-[#5F259F] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all' as const, label: 'All Activity' },
              { id: 'debit' as const, label: 'Paid' },
              { id: 'credit' as const, label: 'Received' },
              { id: 'bills' as const, label: 'Bills & Recharges' },
              { id: 'insurance' as const, label: 'Insurance' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  filter === tab.id
                    ? 'bg-[#5F259F] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-800">No matching transactions</p>
            <p className="text-xs text-slate-500">
              Try clearing your filter or make a payment via Scan &amp; Pay.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((tx) => {
              const Icon =
                tx.category === 'scan'
                  ? QrCode
                  : tx.category === 'insurance'
                  ? ShieldCheck
                  : tx.category === 'recharge'
                  ? Smartphone
                  : tx.direction === 'credit'
                  ? ArrowDownLeft
                  : ArrowUpRight;
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="w-full px-5 py-4 hover:bg-slate-50 text-left flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.direction === 'credit'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#F3ECFA] text-[#5F259F]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{tx.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {tx.subtitle} · {tx.timestamp}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-extrabold font-mono tabular-nums ${
                        tx.direction === 'credit' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {tx.direction === 'credit' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </p>
                    <p className="text-[11px] text-slate-500">{tx.accountLabel}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Right 4 Cols: Cashback & Scratch Cards */}
      <aside className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">TrustPay Rewards</h3>
            <p className="text-xs text-slate-500">Tap any purple card to claim instant wallet cashback</p>
          </div>
          <Gift className="w-5 h-5 text-[#5F259F]" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {rewards.map((card) =>
            card.scratched ? (
              <div
                key={card.id}
                className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex flex-col justify-between min-h-[124px]"
              >
                <span className="text-[11px] font-semibold text-emerald-700">Credited</span>
                <div>
                  <p className="text-xl font-extrabold text-emerald-800 font-mono tabular-nums">
                    +{formatINR(card.amount)}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                    {card.earnedFrom}
                  </p>
                </div>
              </div>
            ) : (
              <button
                key={card.id}
                type="button"
                onClick={() => onScratchReward(card.id)}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-[#5F259F] to-[#7C3AED] hover:brightness-110 text-white text-left flex flex-col justify-between min-h-[124px] shadow-md transition-all active:scale-[0.98]"
              >
                <Sparkles className="w-5 h-5 text-amber-300" />
                <div>
                  <p className="text-xs font-bold leading-snug">{card.title}</p>
                  <p className="text-[11px] text-purple-200 mt-1">Tap to Scratch</p>
                </div>
              </button>
            )
          )}
        </div>
      </aside>

      {/* Transaction Receipt Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-emerald-600 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6" />
                <div>
                  <p className="text-xs text-emerald-100">Transaction {selectedTx.status}</p>
                  <h4 className="text-xl font-extrabold font-mono tabular-nums">
                    {formatINR(selectedTx.amount)}
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              {[
                ['Paid / Received', selectedTx.title],
                ['UPI Handle', selectedTx.recipientUpi],
                ['Account', selectedTx.accountLabel],
                ['UTR Reference', selectedTx.utr],
                ['Date & Time', selectedTx.timestamp],
                ['Note', selectedTx.note || '—'],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-4 py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-bold text-slate-900 font-mono text-right">{val}</span>
                </div>
              ))}
              <div className="pt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTx(null);
                    onRepeatScanPay();
                  }}
                  className="h-11 rounded-xl bg-[#F3ECFA] text-[#5F259F] font-bold"
                >
                  Pay Again
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="h-11 rounded-xl bg-[#5F259F] text-white font-bold"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
