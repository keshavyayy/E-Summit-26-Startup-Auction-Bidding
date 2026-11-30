import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { TransactionRecord } from '../types/auction';
import { formatLakhs, formatTimestamp } from '../lib/format';

interface TransactionsLogProps {
  transactions: TransactionRecord[];
  loading: boolean;
  onRefresh: () => void;
}

export function TransactionsLog({
  transactions,
  loading,
  onRefresh,
}: TransactionsLogProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'purchase' | 'overbid_penalty'>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (teamFilter !== 'all' && String(tx.teamId) !== teamFilter) return false;
      return true;
    });
  }, [transactions, typeFilter, teamFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EEEAE2]">
            Transactions Ledger
          </h1>
          <p className="text-sm text-[#C7B29C]">
            Complete chronological audit of every startup purchase and overbid penalty.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#2A1822] border border-[#C7B29C]/15 rounded-lg">
            {(
              [
                ['all', 'All'],
                ['purchase', 'Purchases'],
                ['overbid_penalty', 'Penalties'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === key
                    ? 'bg-[#6C2933] text-[#F2F5D8]'
                    : 'text-[#C7B29C] hover:text-[#EEEAE2]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by team"
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="min-h-[36px] px-3 py-1.5 bg-[#1E161F] border border-[#C7B29C]/20 rounded-lg text-xs font-medium text-[#E5D7C5] focus:outline-none focus:border-[#F2F5D8]/70"
          >
            <option value="all">All Teams</option>
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={String(num)}>
                Team {num}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[36px] px-3 py-1.5 bg-[#1E161F] hover:bg-[#3B1B23] border border-[#C7B29C]/20 rounded-lg text-xs font-medium text-[#E5D7C5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl overflow-hidden">
        {loading && transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#C7B29C]">
            Loading transaction ledger...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-1">
            <p className="text-sm font-semibold text-[#EEEAE2]">
              No transactions recorded
            </p>
            <p className="text-xs text-[#C7B29C]">
              Confirmed bids and overbid penalties from the bidding floor will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C7B29C]/15 bg-[#2A1822] text-xs font-semibold text-[#E5D7C5]">
                  <th className="py-3.5 px-5">Time</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Team</th>
                  <th className="py-3.5 px-4">Startup Lot</th>
                  <th className="py-3.5 px-4 text-right">Bid Entered</th>
                  <th className="py-3.5 px-5 text-right">Deducted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7B29C]/10 text-sm">
                {filtered.map((tx) => {
                  const isPenalty = tx.type === 'overbid_penalty';
                  return (
                    <tr key={tx.id} className="hover:bg-[#3B1B23]/30">
                      <td className="py-3.5 px-5 font-mono text-xs text-[#9B6471] whitespace-nowrap tabular-nums">
                        {formatTimestamp(tx.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                        <span
                          className={
                            isPenalty ? 'text-red-300' : 'text-emerald-300'
                          }
                        >
                          {isPenalty ? 'Overbid Penalty' : 'Purchase'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#EEEAE2] whitespace-nowrap">
                        {tx.teamName}
                      </td>
                      <td className="py-3.5 px-4 text-[#E5D7C5]">
                        <span className="font-mono text-xs text-[#F2F5D8] mr-2 tabular-nums">
                          {tx.startupCode}
                        </span>
                        <span className="font-medium text-[#EEEAE2]">
                          {tx.startupName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#E5D7C5] tabular-nums whitespace-nowrap">
                        {formatLakhs(tx.bidAmountLakhs)}
                      </td>
                      <td
                        className={`py-3.5 px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isPenalty ? 'text-red-300' : 'text-[#F2F5D8]'
                        }`}
                      >
                        -{formatLakhs(tx.amountDeductedLakhs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
