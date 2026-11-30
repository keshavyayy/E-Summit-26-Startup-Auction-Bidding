import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  ExecuteTradeResult,
  TradeOwnedStartup,
  TradeRoundData,
} from '../types/auction';
import { formatLakhs, formatTimestamp } from '../lib/format';

interface TradeRoundProps {
  data: TradeRoundData | null;
  loading: boolean;
  submitting: boolean;
  onExecuteTrade: (params: {
    teamAId: number;
    startupAId: number;
    teamBId: number;
    startupBId: number;
  }) => Promise<ExecuteTradeResult | null>;
  onRefresh: () => void;
}

export function TradeRound({
  data,
  loading,
  submitting,
  onExecuteTrade,
  onRefresh,
}: TradeRoundProps) {
  const [teamAId, setTeamAId] = useState<string>('');
  const [startupAId, setStartupAId] = useState<string>('');
  const [teamBId, setTeamBId] = useState<string>('');
  const [startupBId, setStartupBId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [lastExecuted, setLastExecuted] = useState<ExecuteTradeResult | null>(
    null
  );

  const teams = data?.teams ?? [];
  const tradeHistory = data?.trades ?? [];

  const teamA = useMemo(
    () => teams.find((t) => String(t.id) === teamAId) ?? null,
    [teams, teamAId]
  );
  const teamB = useMemo(
    () => teams.find((t) => String(t.id) === teamBId) ?? null,
    [teams, teamBId]
  );

  const startupA: TradeOwnedStartup | null = useMemo(
    () =>
      teamA?.startups.find((s) => String(s.id) === startupAId) ?? null,
    [teamA, startupAId]
  );
  const startupB: TradeOwnedStartup | null = useMemo(
    () =>
      teamB?.startups.find((s) => String(s.id) === startupBId) ?? null,
    [teamB, startupBId]
  );

  const teamsWithStartupsCount = useMemo(
    () => teams.filter((t) => t.startups.length > 0).length,
    [teams]
  );

  const handleTeamAChange = (nextTeamId: string) => {
    setTeamAId(nextTeamId);
    setStartupAId('');
    setFormError(null);
    if (nextTeamId && nextTeamId === teamBId) {
      setTeamBId('');
      setStartupBId('');
    }
  };

  const handleTeamBChange = (nextTeamId: string) => {
    setTeamBId(nextTeamId);
    setStartupBId('');
    setFormError(null);
    if (nextTeamId && nextTeamId === teamAId) {
      setTeamAId('');
      setStartupAId('');
    }
  };

  const handleFlipSides = () => {
    setTeamAId(teamBId);
    setStartupAId(startupBId);
    setTeamBId(teamAId);
    setStartupBId(startupAId);
    setFormError(null);
  };

  const handleClear = () => {
    setTeamAId('');
    setStartupAId('');
    setTeamBId('');
    setStartupBId('');
    setFormError(null);
  };

  const handleConfirmTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!teamA || !teamB) {
      setFormError('Select both teams participating in the exchange.');
      return;
    }
    if (teamA.id === teamB.id) {
      setFormError('Please select two different teams to exchange startups.');
      return;
    }
    if (!startupA) {
      setFormError(`Select a startup owned by ${teamA.name} to give.`);
      return;
    }
    if (!startupB) {
      setFormError(`Select a startup owned by ${teamB.name} to return.`);
      return;
    }

    try {
      const executed = await onExecuteTrade({
        teamAId: teamA.id,
        startupAId: startupA.id,
        teamBId: teamB.id,
        startupBId: startupB.id,
      });

      if (executed) {
        setLastExecuted(executed);
        setStartupAId('');
        setStartupBId('');
      }
    } catch (error: any) {
      setFormError(error?.message || 'Unable to execute startup trade.');
    }
  };

  const canConfirm =
    !submitting &&
    Boolean(teamA) &&
    Boolean(teamB) &&
    teamA?.id !== teamB?.id &&
    Boolean(startupA) &&
    Boolean(startupB);

  const startupANumber = startupA ? startupA.code : '#___';
  const startupBNumber = startupB ? startupB.code : '#___';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EEEAE2]">
            Trade Round
          </h1>
          <p className="text-sm text-[#C7B29C] tabular-nums">
            Exchange acquired startups directly between two teams ·{' '}
            {teamsWithStartupsCount} of 12 teams hold startups ·{' '}
            {tradeHistory.length}{' '}
            {tradeHistory.length === 1 ? 'trade' : 'trades'} completed
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="self-start sm:self-auto min-h-[36px] px-3 py-1.5 bg-[#1E161F] hover:bg-[#3B1B23] border border-[#C7B29C]/20 rounded-lg text-xs font-medium text-[#E5D7C5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Portfolios</span>
        </button>
      </div>

      {/* Executed Trade Confirmation Banner */}
      {lastExecuted && (
        <div
          role="status"
          className="rounded-xl bg-emerald-950/70 border border-emerald-500/45 p-4 flex items-start justify-between gap-4 text-emerald-100"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                Trade Confirmed &amp; Saved
              </p>
              <p className="text-sm leading-relaxed">
                {lastExecuted.statement}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastExecuted(null)}
            aria-label="Dismiss confirmation"
            className="p-1 rounded hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BIG TEXTUAL LIVE TRADE STATEMENT STAGE */}
      <section
        aria-label="Live trade statement"
        className="bg-[#24161F] border border-[#6C2933]/60 rounded-xl p-8 sm:p-10 space-y-5"
      >
        <p className="text-xs font-medium tracking-[0.14em] text-[#C7B29C]">
          LIVE EXCHANGE STATEMENT
        </p>

        <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-bold tracking-tight text-[#EEEAE2] leading-[1.35]">
          <span
            className={
              teamA
                ? 'text-[#EEEAE2] underline decoration-[#C7B29C]/45 decoration-2 underline-offset-4'
                : 'text-[#9B6471] underline decoration-dashed decoration-[#9B6471]/60 underline-offset-4'
            }
          >
            {teamA ? teamA.name : 'Team X'}
          </span>{' '}
          gives their Startup Number{' '}
          <span
            className={`font-mono tabular-nums ${
              startupA
                ? 'text-[#F2F5D8]'
                : 'text-[#9B6471] underline decoration-dashed decoration-[#9B6471]/60 underline-offset-4'
            }`}
          >
            {startupANumber}
          </span>{' '}
          to{' '}
          <span
            className={
              teamB
                ? 'text-[#EEEAE2] underline decoration-[#C7B29C]/45 decoration-2 underline-offset-4'
                : 'text-[#9B6471] underline decoration-dashed decoration-[#9B6471]/60 underline-offset-4'
            }
          >
            {teamB ? teamB.name : 'Team Y'}
          </span>
          , and{' '}
          <span
            className={
              teamB
                ? 'text-[#EEEAE2] underline decoration-[#C7B29C]/45 decoration-2 underline-offset-4'
                : 'text-[#9B6471] underline decoration-dashed decoration-[#9B6471]/60 underline-offset-4'
            }
          >
            {teamB ? teamB.name : 'Team Y'}
          </span>{' '}
          returns with Startup Number{' '}
          <span
            className={`font-mono tabular-nums ${
              startupB
                ? 'text-[#F2F5D8]'
                : 'text-[#9B6471] underline decoration-dashed decoration-[#9B6471]/60 underline-offset-4'
            }`}
          >
            {startupBNumber}
          </span>
          .
        </h2>

        {(startupA || startupB) && (
          <div className="pt-4 border-t border-[#C7B29C]/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#C7B29C]">
            <span>
              <span className="font-mono font-semibold text-[#F2F5D8] tabular-nums">
                {startupA ? startupA.code : '—'}
              </span>{' '}
              {startupA ? startupA.name : 'Pending selection'}
            </span>
            <ArrowLeftRight
              className="w-4 h-4 text-[#9B6471] shrink-0"
              aria-hidden="true"
            />
            <span>
              <span className="font-mono font-semibold text-[#F2F5D8] tabular-nums">
                {startupB ? startupB.code : '—'}
              </span>{' '}
              {startupB ? startupB.name : 'Pending selection'}
            </span>
          </div>
        )}
      </section>

      {/* AUCTIONEER TRADE CONTROLS */}
      <form
        onSubmit={handleConfirmTrade}
        className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-6 sm:p-8 space-y-6"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg bg-[#3B1B23] border border-red-400/60 px-4 py-3 flex items-center gap-2.5 text-sm text-red-100"
          >
            <AlertTriangle
              className="w-4 h-4 text-red-400 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-11 gap-6 items-start">
          {/* Team X Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-[#EEEAE2]">
                First Team (Giving)
              </h3>
              <p className="text-xs text-[#C7B29C]">
                Choose the initiating team and the startup idea number they are giving away.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="trade-team-a"
                className="block text-xs font-semibold text-[#E5D7C5]"
              >
                Team Name
              </label>
              <select
                id="trade-team-a"
                value={teamAId}
                onChange={(e) => handleTeamAChange(e.target.value)}
                disabled={submitting || loading}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#161219] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40"
              >
                <option value="">Select Team X (1–12)</option>
                {teams.map((t) => (
                  <option
                    key={t.id}
                    value={String(t.id)}
                    disabled={String(t.id) === teamBId}
                  >
                    {t.name} ({t.startups.length}{' '}
                    {t.startups.length === 1 ? 'startup' : 'startups'})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="trade-startup-a"
                className="block text-xs font-semibold text-[#E5D7C5]"
              >
                Startup Idea Number
              </label>
              <select
                id="trade-startup-a"
                value={startupAId}
                onChange={(e) => {
                  setStartupAId(e.target.value);
                  setFormError(null);
                }}
                disabled={!teamA || teamA.startups.length === 0 || submitting}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#161219] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40 disabled:opacity-45"
              >
                <option value="">
                  {!teamA
                    ? 'Select a team first'
                    : teamA.startups.length === 0
                      ? `${teamA.name} owns no startups yet`
                      : `Select startup from ${teamA.name}`}
                </option>
                {teamA?.startups.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.code} — {s.name} ({formatLakhs(s.soldPriceLakhs)})
                  </option>
                ))}
              </select>
            </div>

            {startupA && (
              <div className="pt-3 border-t border-[#C7B29C]/15 space-y-1">
                <p className="text-xs font-mono text-[#F2F5D8] tabular-nums">
                  {startupA.code} · Bought at {formatLakhs(startupA.soldPriceLakhs)}
                </p>
                <p className="text-sm font-semibold text-[#EEEAE2]">
                  {startupA.name}
                </p>
                <p className="text-xs text-[#C7B29C] leading-relaxed">
                  {startupA.tagline}
                </p>
              </div>
            )}
          </div>

          {/* Center Exchange Divider / Flip Button */}
          <div className="lg:col-span-1 flex lg:flex-col items-center justify-center lg:pt-14 gap-2">
            <button
              type="button"
              onClick={handleFlipSides}
              disabled={submitting || (!teamAId && !teamBId)}
              title="Flip Team X and Team Y"
              aria-label="Flip Team X and Team Y"
              className="w-10 h-10 rounded-lg bg-[#3B1B23] hover:bg-[#6C2933] border border-[#C7B29C]/25 text-[#F2F5D8] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          {/* Team Y Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-[#EEEAE2]">
                Second Team (Returning)
              </h3>
              <p className="text-xs text-[#C7B29C]">
                Choose the counterparty team and the startup idea number they are returning.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="trade-team-b"
                className="block text-xs font-semibold text-[#E5D7C5]"
              >
                Team Name
              </label>
              <select
                id="trade-team-b"
                value={teamBId}
                onChange={(e) => handleTeamBChange(e.target.value)}
                disabled={submitting || loading}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#161219] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40"
              >
                <option value="">Select Team Y (1–12)</option>
                {teams.map((t) => (
                  <option
                    key={t.id}
                    value={String(t.id)}
                    disabled={String(t.id) === teamAId}
                  >
                    {t.name} ({t.startups.length}{' '}
                    {t.startups.length === 1 ? 'startup' : 'startups'})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="trade-startup-b"
                className="block text-xs font-semibold text-[#E5D7C5]"
              >
                Startup Idea Number
              </label>
              <select
                id="trade-startup-b"
                value={startupBId}
                onChange={(e) => {
                  setStartupBId(e.target.value);
                  setFormError(null);
                }}
                disabled={!teamB || teamB.startups.length === 0 || submitting}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#161219] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40 disabled:opacity-45"
              >
                <option value="">
                  {!teamB
                    ? 'Select a team first'
                    : teamB.startups.length === 0
                      ? `${teamB.name} owns no startups yet`
                      : `Select startup from ${teamB.name}`}
                </option>
                {teamB?.startups.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.code} — {s.name} ({formatLakhs(s.soldPriceLakhs)})
                  </option>
                ))}
              </select>
            </div>

            {startupB && (
              <div className="pt-3 border-t border-[#C7B29C]/15 space-y-1">
                <p className="text-xs font-mono text-[#F2F5D8] tabular-nums">
                  {startupB.code} · Bought at {formatLakhs(startupB.soldPriceLakhs)}
                </p>
                <p className="text-sm font-semibold text-[#EEEAE2]">
                  {startupB.name}
                </p>
                <p className="text-xs text-[#C7B29C] leading-relaxed">
                  {startupB.tagline}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-5 border-t border-[#C7B29C]/15 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleClear}
            disabled={submitting || (!teamAId && !teamBId)}
            className="min-h-[42px] px-4 py-2 bg-[#161219] hover:bg-[#3B1B23] border border-[#C7B29C]/25 rounded-lg text-sm font-medium text-[#E5D7C5] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            Clear Selection
          </button>

          <button
            type="submit"
            disabled={!canConfirm}
            className="min-h-[46px] px-6 py-2.5 bg-[#6C2933] hover:bg-[#82323E] active:scale-[0.99] text-[#F2F5D8] border border-[#F2F5D8]/20 font-semibold text-sm rounded-lg transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting ? 'Updating Portfolios...' : 'Confirm Exchange'}
            </span>
          </button>
        </div>
      </form>

      {/* COMPLETED TRADES LOG */}
      <section className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#C7B29C]/15 bg-[#2A1822] flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[#EEEAE2]">
            Completed Exchanges ({tradeHistory.length})
          </h3>
          <span className="text-xs text-[#C7B29C]">
            Updated live across Leaderboards &amp; Catalog
          </span>
        </div>

        {loading && !data ? (
          <div className="p-8 text-center text-sm text-[#C7B29C]">
            Loading trade round history...
          </div>
        ) : tradeHistory.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-semibold text-[#EEEAE2]">
              No startup exchanges recorded yet
            </p>
            <p className="text-xs text-[#C7B29C]">
              Select two teams above and confirm an exchange to record Trade Round swaps in the database.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#C7B29C]/10">
            {tradeHistory.map((trade) => (
              <div
                key={trade.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-[#3B1B23]/30"
              >
                <p className="text-sm text-[#E5D7C5] leading-relaxed">
                  <span className="font-semibold text-[#EEEAE2]">
                    {trade.teamAName}
                  </span>{' '}
                  gives their Startup Number{' '}
                  <span className="font-mono font-semibold text-[#F2F5D8] tabular-nums">
                    {trade.startupACode}
                  </span>{' '}
                  <span className="text-[#C7B29C]">({trade.startupAName})</span>{' '}
                  to{' '}
                  <span className="font-semibold text-[#EEEAE2]">
                    {trade.teamBName}
                  </span>
                  , and{' '}
                  <span className="font-semibold text-[#EEEAE2]">
                    {trade.teamBName}
                  </span>{' '}
                  returns with Startup Number{' '}
                  <span className="font-mono font-semibold text-[#F2F5D8] tabular-nums">
                    {trade.startupBCode}
                  </span>{' '}
                  <span className="text-[#C7B29C]">({trade.startupBName})</span>.
                </p>
                <span className="font-mono text-xs text-[#9B6471] whitespace-nowrap shrink-0 tabular-nums">
                  {formatTimestamp(trade.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
