import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
import { LiveTeamStanding } from '../types/auction';
import { formatLakhs } from '../lib/format';

interface LiveLeaderboardProps {
  teams: LiveTeamStanding[];
  loading: boolean;
  readOnly?: boolean;
  onRefresh: () => void;
}

type SortKey = 'id' | 'wallet' | 'startups' | 'spent';

export function LiveLeaderboard({
  teams,
  loading,
  readOnly = false,
  onRefresh,
}: LiveLeaderboardProps) {
  const [sortBy, setSortBy] = useState<SortKey>('startups');
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);

  const sortedTeams = useMemo(() => {
    const copy = [...teams];
    copy.sort((a, b) => {
      if (sortBy === 'id') return a.id - b.id;
      if (sortBy === 'wallet') return b.walletLakhs - a.walletLakhs || a.id - b.id;
      if (sortBy === 'spent')
        return b.totalSpentLakhs - a.totalSpentLakhs || a.id - b.id;
      return (
        b.startupsCount - a.startupsCount ||
        b.walletLakhs - a.walletLakhs ||
        a.id - b.id
      );
    });
    return copy;
  }, [teams, sortBy]);

  const totals = useMemo(() => {
    const totalSpent = teams.reduce((s, t) => s + t.totalSpentLakhs, 0);
    const totalWallet = teams.reduce((s, t) => s + t.walletLakhs, 0);
    const totalPenalties = teams.reduce((s, t) => s + t.penaltyLakhs, 0);
    const totalStartups = teams.reduce((s, t) => s + t.startupsCount, 0);
    return { totalSpent, totalWallet, totalPenalties, totalStartups };
  }, [teams]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EEEAE2]">
            Live Leaderboard
          </h1>
          <p className="text-sm text-[#C7B29C]">
            Real-time team wallets, acquisitions, and overbid penalties. Credit scores remain sealed until Final Leaderboard reveal.
          </p>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#2A1822] border border-[#C7B29C]/15 rounded-lg">
              {(
                [
                  ['startups', 'Acquisitions'],
                  ['wallet', 'Wallet'],
                  ['spent', 'Spent'],
                  ['id', 'Team #'],
                ] as Array<[SortKey, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSortBy(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortBy === key
                      ? 'bg-[#6C2933] text-[#F2F5D8]'
                      : 'text-[#C7B29C] hover:text-[#EEEAE2]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh live leaderboard"
              className="min-h-[36px] px-3 py-1.5 bg-[#1E161F] hover:bg-[#3B1B23] border border-[#C7B29C]/20 rounded-lg text-xs font-medium text-[#E5D7C5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-5">
          <p className="text-xs font-medium text-[#C7B29C]">Startups Sold</p>
          <p className="font-mono text-2xl font-bold text-[#F2F5D8] tabular-nums mt-1">
            {totals.totalStartups}
          </p>
        </div>
        <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-5">
          <p className="text-xs font-medium text-[#C7B29C]">Total Capital Spent</p>
          <p className="font-mono text-2xl font-bold text-[#EEEAE2] tabular-nums mt-1">
            {formatLakhs(totals.totalSpent)}
          </p>
        </div>
        <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-5">
          <p className="text-xs font-medium text-[#C7B29C]">Remaining Pool</p>
          <p className="font-mono text-2xl font-bold text-[#E5D7C5] tabular-nums mt-1">
            {formatLakhs(totals.totalWallet)}
          </p>
        </div>
        <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-5">
          <p className="text-xs font-medium text-[#C7B29C]">Overbid Penalties</p>
          <p className="font-mono text-2xl font-bold text-red-300 tabular-nums mt-1">
            {formatLakhs(totals.totalPenalties)}
          </p>
        </div>
      </div>

      {/* Standings Table */}
      <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#C7B29C]/15 bg-[#2A1822] text-xs font-semibold text-[#E5D7C5]">
                {!readOnly && (
                  <th className="py-3.5 px-5 w-10" aria-label="Expand row" />
                )}
                <th className={readOnly ? 'py-3.5 px-5' : 'py-3.5 px-4'}>Team</th>
                <th className="py-3.5 px-4 text-right">Remaining Wallet</th>
                <th className="py-3.5 px-4 text-right">Startups Acquired</th>
                <th className="py-3.5 px-4 text-right">Total Spent</th>
                <th className="py-3.5 px-5 text-right">Penalties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C7B29C]/10 text-sm">
              {loading && teams.length === 0
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-4 px-5" colSpan={readOnly ? 5 : 6}>
                        <div className="h-4 bg-[#3B1B23]/60 rounded w-full" />
                      </td>
                    </tr>
                  ))
                : sortedTeams.map((team) => {
                    const isExpanded = !readOnly && expandedTeamId === team.id;
                    const walletRatio = Math.max(
                      0,
                      Math.min(100, (team.walletLakhs / 1000) * 100)
                    );

                    return (
                      <React.Fragment key={team.id}>
                        <tr
                          onClick={
                            readOnly
                              ? undefined
                              : () =>
                                  setExpandedTeamId(isExpanded ? null : team.id)
                          }
                          className={
                            readOnly
                              ? 'transition-colors'
                              : 'hover:bg-[#3B1B23]/35 transition-colors cursor-pointer'
                          }
                        >
                          {!readOnly && (
                            <td className="py-3.5 px-5 text-[#9B6471]">
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </td>
                          )}
                          <td className={readOnly ? 'py-3.5 px-5' : 'py-3.5 px-4'}>
                            <div className="font-semibold text-[#EEEAE2]">
                              {team.name}
                            </div>
                            {readOnly && team.acquiredStartups.length > 0 && (
                              <div className="text-xs text-[#C7B29C] mt-1 leading-relaxed">
                                {team.acquiredStartups
                                  .map((item) => `${item.code} ${item.name}`)
                                  .join(' · ')}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="font-mono font-semibold text-[#F2F5D8] tabular-nums">
                              {formatLakhs(team.walletLakhs)}
                            </div>
                            <div className="mt-1 ml-auto w-28 h-1 bg-[#3B1B23] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#C7B29C]"
                                style={{ width: `${walletRatio}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-medium text-[#EEEAE2] tabular-nums">
                            {team.startupsCount}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-[#E5D7C5] tabular-nums">
                            {formatLakhs(team.totalSpentLakhs)}
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                            <span
                              className={
                                team.penaltyLakhs > 0
                                  ? 'text-red-300 font-semibold'
                                  : 'text-[#9B6471]'
                              }
                            >
                              {team.penaltyLakhs > 0
                                ? `-${formatLakhs(team.penaltyLakhs)}`
                                : '₹0 Lakh'}
                            </span>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-[#24161F]">
                            <td colSpan={6} className="px-8 py-4">
                              {team.acquiredStartups.length === 0 ? (
                                <p className="text-xs text-[#C7B29C]">
                                  No startups acquired by {team.name} yet.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  <p className="text-xs font-semibold text-[#E5D7C5]">
                                    Portfolio ({team.acquiredStartups.length}{' '}
                                    {team.acquiredStartups.length === 1
                                      ? 'startup'
                                      : 'startups'}
                                    )
                                  </p>
                                  <div className="divide-y divide-[#C7B29C]/15 border-t border-[#C7B29C]/15">
                                    {team.acquiredStartups.map((item) => (
                                      <div
                                        key={item.id}
                                        className="py-2 flex items-center justify-between gap-4 text-xs"
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="font-mono text-[#F2F5D8] shrink-0 tabular-nums">
                                            {item.code}
                                          </span>
                                          <span className="font-medium text-[#EEEAE2] truncate">
                                            {item.name}
                                          </span>
                                        </div>
                                        <div className="font-mono text-[#E5D7C5] shrink-0 tabular-nums">
                                          Bought for {formatLakhs(item.soldPriceLakhs)}{' '}
                                          <span className="text-[#9B6471]">
                                            (Base {formatLakhs(item.basePriceLakhs)})
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
