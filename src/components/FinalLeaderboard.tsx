import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Search,
  Trophy,
} from 'lucide-react';
import { FinalLeaderboardResponse } from '../types/auction';
import { formatLakhs } from '../lib/format';

interface FinalLeaderboardProps {
  data: FinalLeaderboardResponse | null;
  loading: boolean;
  revealed: boolean;
  onReveal: () => Promise<void>;
  onHide: () => void;
}

export function FinalLeaderboard({
  data,
  loading,
  revealed,
  onReveal,
  onHide,
}: FinalLeaderboardProps) {
  const [activeTab, setActiveTab] = useState<'standings' | 'startups'>(
    'standings'
  );
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStartups = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.startupScores;
    return data.startupScores.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  if (!revealed) {
    return (
      <div className="bg-[#1E161F] border border-[#6C2933]/50 rounded-xl p-10 max-w-2xl mx-auto text-center space-y-6 my-8">
        <div className="w-12 h-12 rounded-xl bg-[#6C2933] text-[#F2F5D8] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-[#EEEAE2]">
            Final Leaderboard Sealed
          </h1>
          <p className="text-sm text-[#C7B29C] max-w-lg mx-auto leading-relaxed">
            Startup credit scores are stored strictly on the backend and have not been requested yet. Click below only when you are ready to unseal all hidden credit scores and reveal the final team rankings.
          </p>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={onReveal}
            disabled={loading}
            className="min-h-[46px] px-6 py-3 bg-[#6C2933] hover:bg-[#82323E] text-[#F2F5D8] border border-[#F2F5D8]/20 text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>
              {loading ? 'Unsealing Credit Scores...' : 'Reveal Final Leaderboard'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-10 text-center text-sm text-[#C7B29C]">
        Computing final team credit scores...
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const topThree = data.rankings.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EEEAE2]">
            Final Leaderboard
          </h1>
          <p className="text-sm text-[#C7B29C]">
            Ranked by total credit score of acquired startups, with remaining wallet as tie-breaker.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#2A1822] border border-[#C7B29C]/15 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('standings')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'standings'
                  ? 'bg-[#6C2933] text-[#F2F5D8]'
                  : 'text-[#C7B29C] hover:text-[#EEEAE2]'
              }`}
            >
              Team Standings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('startups')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'startups'
                  ? 'bg-[#6C2933] text-[#F2F5D8]'
                  : 'text-[#C7B29C] hover:text-[#EEEAE2]'
              }`}
            >
              All Startup Scores ({data.startupScores.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onHide}
            className="min-h-[36px] px-3 py-1.5 bg-[#1E161F] hover:bg-[#3B1B23] border border-[#C7B29C]/20 rounded-lg text-xs font-medium text-[#E5D7C5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Re-seal Scores</span>
          </button>
        </div>
      </div>

      {activeTab === 'standings' ? (
        <>
          {/* Top 3 Podium Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((team, idx) => (
              <div
                key={team.id}
                className={`rounded-xl p-6 border ${
                  idx === 0
                    ? 'bg-gradient-to-br from-[#6C2933] to-[#3B1B23] text-[#F2F5D8] border-[#F2F5D8]/35'
                    : 'bg-[#1E161F] text-[#EEEAE2] border-[#C7B29C]/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs font-semibold ${
                      idx === 0 ? 'text-[#F2F5D8]' : 'text-[#C7B29C]'
                    }`}
                  >
                    Rank #{team.rank}
                  </span>
                  {idx === 0 && (
                    <Trophy
                      className="w-4 h-4 text-[#F2F5D8]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="font-display text-2xl font-bold mt-2">
                  {team.name}
                </p>
                <div className="mt-4 pt-4 border-t border-[#F2F5D8]/15 flex items-baseline justify-between">
                  <span
                    className={`text-xs ${
                      idx === 0 ? 'text-[#E5D7C5]' : 'text-[#C7B29C]'
                    }`}
                  >
                    Total Credit Score
                  </span>
                  <span className="font-mono text-2xl font-bold text-[#F2F5D8] tabular-nums">
                    {team.totalCreditScore}
                  </span>
                </div>
                <p
                  className={`text-xs mt-2 font-mono tabular-nums ${
                    idx === 0 ? 'text-[#E5D7C5]/90' : 'text-[#C7B29C]'
                  }`}
                >
                  {team.startupsCount} startups · {formatLakhs(team.walletLakhs)} left
                </p>
              </div>
            ))}
          </div>

          {/* Full 12-Team Ranking Table */}
          <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C7B29C]/15 bg-[#2A1822] text-xs font-semibold text-[#E5D7C5]">
                    <th className="py-3.5 px-5 w-10" aria-label="Expand row" />
                    <th className="py-3.5 px-4 w-20">Rank</th>
                    <th className="py-3.5 px-4">Team</th>
                    <th className="py-3.5 px-4 text-right">Total Credit Score</th>
                    <th className="py-3.5 px-4 text-right">Startups</th>
                    <th className="py-3.5 px-4 text-right">Spent</th>
                    <th className="py-3.5 px-4 text-right">Wallet Left</th>
                    <th className="py-3.5 px-4 text-right">Penalties</th>
                    <th className="py-3.5 px-5 text-right">Score / ₹1 Cr</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C7B29C]/10 text-sm">
                  {data.rankings.map((team) => {
                    const isExpanded = expandedTeamId === team.id;
                    return (
                      <React.Fragment key={team.id}>
                        <tr
                          onClick={() =>
                            setExpandedTeamId(isExpanded ? null : team.id)
                          }
                          className="hover:bg-[#3B1B23]/35 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-5 text-[#9B6471]">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-[#F2F5D8] tabular-nums">
                            #{team.rank}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#EEEAE2]">
                            {team.name}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-base font-bold text-[#F2F5D8] tabular-nums">
                            {team.totalCreditScore}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-[#E5D7C5] tabular-nums">
                            {team.startupsCount}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-[#E5D7C5] tabular-nums">
                            {formatLakhs(team.totalSpentLakhs)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-[#E5D7C5] tabular-nums">
                            {formatLakhs(team.walletLakhs)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            <span
                              className={
                                team.penaltyLakhs > 0
                                  ? 'text-red-300 font-semibold'
                                  : 'text-[#9B6471]'
                              }
                            >
                              {team.penaltyLakhs > 0
                                ? `-${formatLakhs(team.penaltyLakhs)}`
                                : '₹0L'}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono text-[#C7B29C] tabular-nums">
                            {team.scorePer100Lakhs.toFixed(1)}
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-[#24161F]">
                            <td colSpan={9} className="px-8 py-4">
                              {team.acquiredStartups.length === 0 ? (
                                <p className="text-xs text-[#C7B29C]">
                                  No startups acquired by {team.name}.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  <p className="text-xs font-semibold text-[#E5D7C5]">
                                    Revealed Startup Credit Scores for {team.name}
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
                                        <div className="flex items-center gap-5 shrink-0 font-mono tabular-nums">
                                          <span className="text-[#C7B29C]">
                                            Paid {formatLakhs(item.soldPriceLakhs)}
                                          </span>
                                          <span className="font-bold text-[#F2F5D8]">
                                            Credit Score: {item.creditScore} / 10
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
        </>
      ) : (
        /* Revealed Startup Score Sheet */
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search
              className="w-4 h-4 text-[#9B6471] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lot code or startup name..."
              className="w-full min-h-[40px] pl-10 pr-4 py-2 bg-[#1E161F] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] placeholder:text-[#9B6471] focus:outline-none focus:border-[#F2F5D8]/70"
            />
          </div>

          <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C7B29C]/15 bg-[#2A1822] text-xs font-semibold text-[#E5D7C5]">
                    <th className="py-3.5 px-5 w-24">Code</th>
                    <th className="py-3.5 px-4">Startup</th>
                    <th className="py-3.5 px-4 text-right">Base Price</th>
                    <th className="py-3.5 px-4 text-right">Credit Score</th>
                    <th className="py-3.5 px-4">Outcome</th>
                    <th className="py-3.5 px-5 text-right">Sold Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C7B29C]/10 text-sm">
                  {filteredStartups.map((item) => (
                    <tr key={item.id} className="hover:bg-[#3B1B23]/30">
                      <td className="py-3 px-5 font-mono text-xs text-[#C7B29C] tabular-nums">
                        {item.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#EEEAE2]">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#C7B29C]">
                          {item.tagline}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#E5D7C5] tabular-nums">
                        {formatLakhs(item.basePriceLakhs)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#F2F5D8] tabular-nums">
                        {item.creditScore} / 10
                      </td>
                      <td className="py-3 px-4 text-xs text-[#C7B29C]">
                        {item.status === 'sold' && item.soldToTeamId
                          ? `Sold to Team ${item.soldToTeamId}`
                          : item.status === 'skipped'
                            ? 'Skipped'
                            : 'Pending'}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-[#EEEAE2] tabular-nums">
                        {item.soldPriceLakhs !== null
                          ? formatLakhs(item.soldPriceLakhs)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
