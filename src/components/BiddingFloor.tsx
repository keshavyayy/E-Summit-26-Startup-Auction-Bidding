import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Gavel,
  Minus,
  Newspaper,
  Plus,
  SkipForward,
  Trophy,
  X,
} from 'lucide-react';
import { BiddingState, BidResult } from '../types/auction';
import { formatLakhs } from '../lib/format';
import {
  getNewsFlashesAfterPosition,
  NEWS_FLASHES,
  NewsFlashItem,
} from '../data/newsFlashes';
import { NewsFlashModal } from './NewsFlashModal';

type PurchaseResult = Extract<BidResult, { outcome: 'purchased' }>;

interface BiddingFloorProps {
  state: BiddingState | null;
  loading: boolean;
  submitting: boolean;
  readOnly?: boolean;
  lastPurchase: PurchaseResult | null;
  hasPendingNextStartup: boolean;
  nextStartupExists: boolean;
  onConfirmBid: (params: {
    startupId: number;
    teamId: number;
    bidAmountLakhs: number;
  }) => Promise<BidResult | null>;
  onAdvanceNextStartup: () => void;
  onSkipStartup: (startupId: number, deferAdvance?: boolean) => Promise<void>;
  onOpenFinalLeaderboard: () => void;
  onOpenCatalog: () => void;
}

interface BannerNotice {
  variant: 'success' | 'penalty' | 'info' | 'error';
  title: string;
  detail?: string;
}

export function BiddingFloor({
  state,
  loading,
  submitting,
  readOnly = false,
  lastPurchase,
  hasPendingNextStartup,
  nextStartupExists,
  onConfirmBid,
  onAdvanceNextStartup,
  onSkipStartup,
  onOpenFinalLeaderboard,
  onOpenCatalog,
}: BiddingFloorProps) {
  const startup = state?.currentStartup ?? null;

  const [currentBidLakhs, setCurrentBidLakhs] = useState<number>(0);
  const [teamInput, setTeamInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerNotice | null>(null);

  // Active News Flash queue triggered between startups (supports back-to-back flashes)
  const [newsFlashQueue, setNewsFlashQueue] = useState<NewsFlashItem[]>([]);
  // Previously unlocked News Flash opened manually for re-reading
  const [reviewNewsFlash, setReviewNewsFlash] = useState<NewsFlashItem | null>(
    null
  );
  const [newsArchiveOpen, setNewsArchiveOpen] = useState(false);

  // Initialize Current Bid Price whenever the active startup changes
  useEffect(() => {
    if (startup) {
      setCurrentBidLakhs(startup.basePriceLakhs);
      setTeamInput('');
      setValidationError(null);
    }
  }, [startup?.id, startup?.basePriceLakhs]);

  // Unlocked news flashes strictly correspond to positions already passed
  const unlockedFlashes = useMemo(() => {
    if (!state) return [];
    const passedPosition = state.currentStartup
      ? state.currentPosition - 1
      : state.totalStartups;
    return NEWS_FLASHES.filter(
      (item) => item.triggerAfterPosition <= passedPosition
    );
  }, [state]);

  if (loading && !state) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-5 w-48 bg-[#3B1B23]/70 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-8 h-80" />
          <div className="lg:col-span-5 bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl p-8 h-80" />
        </div>
      </div>
    );
  }

  if (!state) {
    return null;
  }

  if (!startup) {
    return (
      <div className="bg-[#1E161F] border border-[#6C2933]/45 rounded-xl p-10 max-w-2xl mx-auto text-center space-y-6 my-8">
        <div className="w-12 h-12 rounded-xl bg-[#6C2933] text-[#F2F5D8] flex items-center justify-center mx-auto">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-sm text-[#C7B29C] tabular-nums">
            {state.soldCount} Sold · {state.skippedCount} Skipped ·{' '}
            {state.totalStartups} Total Lots
          </p>
          <h2 className="font-display text-3xl font-bold text-[#EEEAE2]">
            All Startup Lots Completed
          </h2>
          <p className="text-sm text-[#E5D7C5]/85 max-w-md mx-auto leading-relaxed">
            {readOnly
              ? 'All startup ideas in the auction queue have been completed. Check the live standings below.'
              : 'There are no pending startup ideas remaining in the queue. Reveal the sealed Final Leaderboard to view total credit scores, or inspect skipped lots in the catalog.'}
          </p>
        </div>
        {!readOnly && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenFinalLeaderboard}
              className="min-h-[44px] px-5 py-2.5 bg-[#6C2933] hover:bg-[#82323E] text-[#F2F5D8] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Final Leaderboard
            </button>
            {state.skippedCount > 0 && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="min-h-[44px] px-5 py-2.5 bg-[#161219] hover:bg-[#3B1B23] text-[#E5D7C5] border border-[#C7B29C]/25 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Review Skipped Lots ({state.skippedCount})
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const isLotSoldAwaitingNext =
    hasPendingNextStartup &&
    lastPurchase !== null &&
    lastPurchase.startupId === startup.id;

  const handleDecrease = () => {
    setValidationError(null);
    setCurrentBidLakhs((prev) => Math.max(startup.basePriceLakhs, prev - 10));
  };

  const handleIncrease = () => {
    setValidationError(null);
    setCurrentBidLakhs((prev) => prev + 10);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLotSoldAwaitingNext) return;
    setValidationError(null);

    const trimmed = teamInput.trim();
    if (!/^\d+$/.test(trimmed)) {
      setValidationError('Enter a valid Team Number between 1 and 12.');
      return;
    }

    const parsedTeamId = Number.parseInt(trimmed, 10);
    if (Number.isNaN(parsedTeamId) || parsedTeamId < 1 || parsedTeamId > 12) {
      setValidationError('Team Number must be between 1 and 12.');
      return;
    }

    if (currentBidLakhs < startup.basePriceLakhs) {
      setValidationError(
        `Bid cannot go below the base price of ${formatLakhs(startup.basePriceLakhs)}.`
      );
      return;
    }

    try {
      const result = await onConfirmBid({
        startupId: startup.id,
        teamId: parsedTeamId,
        bidAmountLakhs: currentBidLakhs,
      });

      if (!result) return;

      if (result.outcome === 'purchased') {
        setBanner({
          variant: 'success',
          title: result.message,
          detail: `${result.teamName} remaining wallet: ${formatLakhs(result.remainingWalletLakhs)}. Click "Next Startup" when ready to continue.`,
        });
        setTeamInput('');
      } else {
        setBanner({
          variant: 'penalty',
          title: result.message,
          detail: `Attempted bid ${formatLakhs(result.attemptedBidLakhs)} exceeded wallet balance (${formatLakhs(result.walletBeforeLakhs)}). Updated wallet: ${formatLakhs(result.remainingWalletLakhs)}. Startup remains on the floor.`,
        });
        setTeamInput('');
      }
    } catch (error: any) {
      setBanner({
        variant: 'error',
        title: error?.message || 'Unable to process bid.',
      });
    }
  };

  const handleNextStartupClick = () => {
    const completedPosition = state.currentPosition;
    const flashes = getNewsFlashesAfterPosition(completedPosition);
    setBanner(null);

    if (flashes.length > 0) {
      setNewsFlashQueue(flashes);
      return;
    }

    onAdvanceNextStartup();
  };

  const handleContinueAfterNewsFlash = () => {
    if (newsFlashQueue.length > 1) {
      setNewsFlashQueue((prev) => prev.slice(1));
      return;
    }
    setNewsFlashQueue([]);
    onAdvanceNextStartup();
  };

  const handleSkip = async () => {
    if (isLotSoldAwaitingNext) return;
    setValidationError(null);
    const completedPosition = state.currentPosition;
    const flashes = getNewsFlashesAfterPosition(completedPosition);

    try {
      await onSkipStartup(startup.id, flashes.length > 0);
      if (flashes.length > 0) {
        setBanner(null);
        setNewsFlashQueue(flashes);
      } else {
        setBanner({
          variant: 'info',
          title: `${startup.code} ${startup.name} passed with no winning bid.`,
          detail: 'Moved to the next pending startup idea.',
        });
      }
    } catch (error: any) {
      setBanner({
        variant: 'error',
        title: error?.message || 'Unable to skip startup lot.',
      });
    }
  };

  const progressPercent = Math.round(
    ((state.soldCount + state.skippedCount) / Math.max(1, state.totalStartups)) *
      100
  );

  const canDecrease = currentBidLakhs > startup.basePriceLakhs;

  return (
    <div className="space-y-6">
      {/* Progress Header Strip (Unboxed clean metadata — zero pills) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#C7B29C]/20">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#C7B29C] tabular-nums">
            <span className="font-semibold text-[#F2F5D8]">
              Idea {state.currentPosition} of {state.totalStartups}
            </span>
            <span aria-hidden="true" className="text-[#9B6471]">
              ·
            </span>
            <span>{state.soldCount} Sold</span>
            <span aria-hidden="true" className="text-[#9B6471]">
              ·
            </span>
            <span>{state.skippedCount} Skipped</span>
            <span aria-hidden="true" className="text-[#9B6471]">
              ·
            </span>
            <span>{state.pendingCount} Remaining</span>
          </div>
          <div className="w-full sm:w-80 h-1.5 bg-[#3B1B23] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#F2F5D8] transition-transform duration-200 origin-left"
              style={{
                transform: `scaleX(${Math.max(0.01, progressPercent / 100)})`,
              }}
            />
          </div>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {unlockedFlashes.length > 0 && (
              <button
                type="button"
                onClick={() => setNewsArchiveOpen((prev) => !prev)}
                className="min-h-[40px] px-3.5 py-2 bg-[#2B1721] hover:bg-[#3B1B23] text-[#F2F5D8] border border-[#F2F5D8]/25 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Newspaper
                  className="w-4 h-4 text-[#F2F5D8]"
                  aria-hidden="true"
                />
                <span>News Flashes ({unlockedFlashes.length}/10)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSkip}
              disabled={submitting || isLotSoldAwaitingNext}
              className="min-h-[40px] px-4 py-2 bg-[#1E161F] hover:bg-[#3B1B23] text-[#E5D7C5] border border-[#C7B29C]/25 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <SkipForward
                className="w-4 h-4 text-[#C7B29C]"
                aria-hidden="true"
              />
              <span>Skip / Pass</span>
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Unlocked News Flashes Drawer (Admin only) */}
      {!readOnly && newsArchiveOpen && unlockedFlashes.length > 0 && (
        <div className="bg-[#1E161F] border border-[#6C2933]/50 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Newspaper
                className="w-4 h-4 text-[#F2F5D8]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-[#EEEAE2]">
                Announced News Flashes ({unlockedFlashes.length} of 10)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setNewsArchiveOpen(false)}
              aria-label="Close announced news flashes"
              className="p-1 text-[#C7B29C] hover:text-[#EEEAE2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-[#C7B29C]/15 border-t border-[#C7B29C]/15">
            {unlockedFlashes.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs text-[#F2F5D8] mr-2.5">
                    Dispatch #{item.id} · After #{String(item.triggerAfterPosition).padStart(3, '0')}
                  </span>
                  <span className="font-medium text-[#EEEAE2]">
                    {item.headline}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewNewsFlash(item)}
                  className="px-3 py-1 bg-[#2B1721] hover:bg-[#6C2933] border border-[#C7B29C]/25 rounded-md text-xs font-medium text-[#F2F5D8] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Open Dispatch
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Banner (Overbid Penalty / Purchase Confirmed / Skipped) */}
      {banner && (
        <div
          role={
            banner.variant === 'penalty' || banner.variant === 'error'
              ? 'alert'
              : 'status'
          }
          className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
            banner.variant === 'penalty' || banner.variant === 'error'
              ? 'bg-[#3B1B23] border-red-400/70 text-red-100'
              : banner.variant === 'success'
                ? 'bg-emerald-950/70 border-emerald-500/45 text-emerald-100'
                : 'bg-[#261722] border-[#C7B29C]/25 text-[#EEEAE2]'
          }`}
        >
          <div className="flex items-start gap-3">
            {banner.variant === 'penalty' || banner.variant === 'error' ? (
              <AlertTriangle
                className="w-5 h-5 text-red-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : banner.variant === 'success' ? (
              <CheckCircle2
                className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <SkipForward
                className="w-5 h-5 text-[#C7B29C] shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">{banner.title}</p>
              {banner.detail && (
                <p className="text-xs opacity-90 leading-relaxed">
                  {banner.detail}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Auction Stage (Full-width read-only presentation OR 2-column organizer console) */}
      <div
        className={
          readOnly
            ? 'max-w-4xl'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch'
        }
      >
        {/* Left: Startup Lot Sheet — STRICTLY ONLY Name+Code, Tagline, Description, Base Price */}
        <section
          aria-label="Startup on the block"
          className={`${readOnly ? '' : 'lg:col-span-7'} bg-[#1E161F] border border-[#C7B29C]/20 rounded-xl p-8 sm:p-10 flex flex-col justify-between gap-8`}
        >
          <div className="space-y-5">
            <p className="font-mono text-sm font-medium text-[#F2F5D8] tracking-wide tabular-nums">
              Lot {startup.code}
            </p>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#EEEAE2] leading-[1.12]">
                {startup.name}
              </h1>
              <p className="text-lg sm:text-xl font-medium text-[#E5D7C5] leading-snug">
                {startup.tagline}
              </p>
            </div>

            <div className="pt-5 border-t border-[#C7B29C]/15">
              <p className="text-[15px] sm:text-base text-[#C7B29C] leading-[1.75] max-w-[68ch]">
                {startup.description}
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-[#C7B29C]/20 flex items-baseline justify-between gap-4">
            <span className="text-sm font-medium text-[#C7B29C]">
              Base Price
            </span>
            <div className="text-right">
              <span className="font-mono text-2xl sm:text-3xl font-bold text-[#F2F5D8] tabular-nums">
                {formatLakhs(startup.basePriceLakhs)}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Bidding Controls OR Sold Confirmation + Next Startup Button (Admin Only) */}
        {!readOnly && (
          <section
            aria-label="Bidding controls"
            className="lg:col-span-5 bg-[#1E161F] border border-[#6C2933]/45 rounded-xl p-8 flex flex-col justify-between gap-8"
          >
          {isLotSoldAwaitingNext && lastPurchase ? (
            <div className="flex flex-col h-full justify-between space-y-7">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-950/90 border border-emerald-500/45 flex items-center justify-center shrink-0">
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-400"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#EEEAE2]">
                      Bid Confirmed
                    </h2>
                    <p className="text-xs text-[#C7B29C]">
                      Sale recorded in database. Advance when ready.
                    </p>
                  </div>
                </div>

                <div className="bg-[#2B1721] border border-emerald-500/35 rounded-xl p-6 space-y-4">
                  <div className="flex items-baseline justify-between gap-3 border-b border-[#C7B29C]/15 pb-3">
                    <span className="text-xs text-[#C7B29C]">Winning Team</span>
                    <span className="font-display text-2xl font-bold text-[#F2F5D8]">
                      {lastPurchase.teamName}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-b border-[#C7B29C]/15 pb-3">
                    <span className="text-xs text-[#C7B29C]">Hammer Price</span>
                    <span className="font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                      {formatLakhs(lastPurchase.soldPriceLakhs)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs text-[#C7B29C]">
                      Remaining Wallet
                    </span>
                    <span className="font-mono text-base font-semibold text-[#E5D7C5] tabular-nums">
                      {formatLakhs(lastPurchase.remainingWalletLakhs)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#C7B29C]/15">
                <button
                  type="button"
                  onClick={handleNextStartupClick}
                  className="w-full min-h-[50px] px-6 py-3 bg-[#6C2933] hover:bg-[#82323E] active:scale-[0.99] text-[#F2F5D8] border border-[#F2F5D8]/30 font-semibold text-base rounded-lg transition-all flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
                >
                  <span>
                    {nextStartupExists
                      ? 'Next Startup'
                      : 'Finish Auction Queue'}
                  </span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-7 flex flex-col h-full justify-between"
            >
              <div className="space-y-7">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#EEEAE2]">
                    Bidding Controls
                  </h2>
                  <p className="text-xs text-[#C7B29C] mt-1">
                    Adjust bid in ₹10 Lakh increments, then enter the winning
                    team number.
                  </p>
                </div>

                {/* Current Bid Display + Stepper */}
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-[#E5D7C5]">
                      Current Bid Price
                    </span>
                    <span className="font-mono text-xs text-[#C7B29C] tabular-nums">
                      Step: ₹10 Lakh
                    </span>
                  </div>

                  <div className="bg-[#2B1721] border border-[#6C2933]/60 rounded-xl p-5 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={handleDecrease}
                      disabled={!canDecrease || submitting}
                      aria-label="Decrease bid by 10 Lakh"
                      className="w-12 h-12 rounded-lg bg-[#161219] border border-[#C7B29C]/25 hover:bg-[#451F2B] active:scale-[0.98] text-[#EEEAE2] flex items-center justify-center transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
                    >
                      <Minus className="w-5 h-5" />
                    </button>

                    <div className="text-center min-w-0">
                      <div
                        className={`font-mono font-bold text-[#F2F5D8] tabular-nums tracking-tight ${
                          currentBidLakhs >= 100 && currentBidLakhs % 100 !== 0
                            ? 'text-2xl sm:text-3xl'
                            : 'text-3xl sm:text-4xl'
                        }`}
                      >
                        {formatLakhs(currentBidLakhs)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleIncrease}
                      disabled={submitting}
                      aria-label="Increase bid by 10 Lakh"
                      className="w-12 h-12 rounded-lg bg-[#6C2933] hover:bg-[#82323E] active:scale-[0.98] text-[#F2F5D8] flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>

                  {currentBidLakhs > startup.basePriceLakhs && (
                    <div className="flex items-center justify-between text-xs text-[#C7B29C] tabular-nums">
                      <span>
                        +{formatLakhs(currentBidLakhs - startup.basePriceLakhs)}{' '}
                        above base price
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentBidLakhs(startup.basePriceLakhs)
                        }
                        className="text-[#F2F5D8] hover:underline underline-offset-2 cursor-pointer"
                      >
                        Reset to base
                      </button>
                    </div>
                  )}
                </div>

                {/* Team Number Text Input (1-12) */}
                <div className="space-y-2 pt-2 border-t border-[#C7B29C]/15">
                  <label
                    htmlFor="team-number-input"
                    className="block text-sm font-medium text-[#E5D7C5]"
                  >
                    Team Number (1–12)
                  </label>
                  <input
                    id="team-number-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Enter team number (e.g. 4)"
                    value={teamInput}
                    onChange={(e) => {
                      setTeamInput(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    disabled={submitting}
                    className="w-full min-h-[46px] px-4 py-2.5 bg-[#161219] border border-[#C7B29C]/25 rounded-lg font-mono text-base text-[#EEEAE2] placeholder:font-sans placeholder:text-[#9B6471] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40 transition-colors"
                  />
                  {validationError ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-red-300"
                    >
                      {validationError}
                    </p>
                  ) : (
                    <p className="text-xs text-[#C7B29C]/85">
                      Wallet balance is validated server-side upon confirmation.
                      Overbidding triggers a ₹10 Lakh penalty.
                    </p>
                  )}
                </div>
              </div>

              {/* Confirm Action */}
              <div className="space-y-3 pt-4 border-t border-[#C7B29C]/15">
                <button
                  type="submit"
                  disabled={submitting || teamInput.trim().length === 0}
                  className="w-full min-h-[48px] px-6 py-3 bg-[#6C2933] hover:bg-[#82323E] active:scale-[0.99] text-[#F2F5D8] border border-[#F2F5D8]/20 font-semibold text-sm rounded-lg transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
                >
                  <Gavel className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Confirming Bid...'
                      : `Confirm Sale at ${formatLakhs(currentBidLakhs)}`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>
        )}
      </div>

      {/* Scheduled Breaking News Flash Modal (Admin Only) */}
      {!readOnly && (
        <>
          <NewsFlashModal
            news={newsFlashQueue[0] ?? null}
            actionLabel={
              newsFlashQueue.length > 1
                ? 'Next News Flash'
                : nextStartupExists
                  ? 'Continue to Next Startup'
                  : 'Continue'
            }
            onContinue={handleContinueAfterNewsFlash}
          />

          {/* Re-opened Announced Bulletin Modal */}
          <NewsFlashModal
            news={reviewNewsFlash}
            actionLabel="Close Bulletin"
            onContinue={() => setReviewNewsFlash(null)}
          />
        </>
      )}
    </div>
  );
}
