import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Gavel,
  LayoutList,
  LogOut,
  Menu,
  ReceiptText,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import {
  fetchBiddingState,
  fetchFinalLeaderboard,
  fetchLiveLeaderboard,
  fetchStartupCatalog,
  fetchTradeRoundData,
  fetchTransactions,
  postBid,
  postRequeueStartup,
  postResetAuction,
  postSkipStartup,
  postStartupTrade,
} from './lib/api';
import {
  BiddingState,
  BidResult,
  CatalogStartup,
  ExecuteTradeResult,
  FinalLeaderboardResponse,
  LiveTeamStanding,
  TradeRoundData,
  TransactionRecord,
} from './types/auction';
import { SignInGate } from './components/SignInGate';
import { BiddingFloor } from './components/BiddingFloor';
import { TradeRound } from './components/TradeRound';
import { LiveLeaderboard } from './components/LiveLeaderboard';
import { FinalLeaderboard } from './components/FinalLeaderboard';
import { TransactionsLog } from './components/TransactionsLog';
import { StartupCatalog } from './components/StartupCatalog';
import { ResetModal } from './components/ResetModal';

type SectionId =
  | 'bidding'
  | 'trade'
  | 'live'
  | 'final'
  | 'transactions'
  | 'catalog';

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  breadcrumb: string;
  icon: typeof Gavel;
}> = [
  {
    id: 'bidding',
    label: 'Bidding Floor',
    breadcrumb: 'Auction / Bidding Floor',
    icon: Gavel,
  },
  {
    id: 'trade',
    label: 'Trade Round',
    breadcrumb: 'Auction / Trade Round',
    icon: ArrowLeftRight,
  },
  {
    id: 'live',
    label: 'Live Leaderboard',
    breadcrumb: 'Auction / Live Leaderboard',
    icon: BarChart3,
  },
  {
    id: 'final',
    label: 'Final Leaderboard',
    breadcrumb: 'Auction / Final Leaderboard',
    icon: Trophy,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    breadcrumb: 'Auction / Transactions Ledger',
    icon: ReceiptText,
  },
  {
    id: 'catalog',
    label: 'Startup Catalog',
    breadcrumb: 'Auction / Startup Catalog',
    icon: LayoutList,
  },
];

export default function App() {
  const { user, isAdmin, loading: authLoading, signOut, getIdToken } = useAuth();

  const [section, setSection] = useState<SectionId>('bidding');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [biddingState, setBiddingState] = useState<BiddingState | null>(null);
  const [pendingNextState, setPendingNextState] = useState<BiddingState | null>(
    null
  );
  const [lastPurchase, setLastPurchase] = useState<
    Extract<BidResult, { outcome: 'purchased' }> | null
  >(null);
  const [biddingLoading, setBiddingLoading] = useState(false);
  const [submittingBid, setSubmittingBid] = useState(false);

  const [liveTeams, setLiveTeams] = useState<LiveTeamStanding[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);

  const [finalData, setFinalData] = useState<FinalLeaderboardResponse | null>(
    null
  );
  const [finalRevealed, setFinalRevealed] = useState(false);
  const [finalLoading, setFinalLoading] = useState(false);

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [txLoading, setTxLoading] = useState(false);

  const [catalog, setCatalog] = useState<CatalogStartup[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);

  const [tradeData, setTradeData] = useState<TradeRoundData | null>(null);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [submittingTrade, setSubmittingTrade] = useState(false);

  const [globalError, setGlobalError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadBiddingState = useCallback(async () => {
    setBiddingLoading(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const data = await fetchBiddingState(token);
      setBiddingState(data);
      setPendingNextState(null);
      setLastPurchase(null);
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to load bidding state.');
    } finally {
      setBiddingLoading(false);
    }
  }, [getIdToken]);

  const loadLiveLeaderboard = useCallback(async () => {
    setLiveLoading(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { teams } = await fetchLiveLeaderboard(token);
      setLiveTeams(teams);
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to load live leaderboard.');
    } finally {
      setLiveLoading(false);
    }
  }, [getIdToken]);

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { transactions: rows } = await fetchTransactions(token);
      setTransactions(rows);
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to load transactions.');
    } finally {
      setTxLoading(false);
    }
  }, [getIdToken]);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { startups } = await fetchStartupCatalog(token);
      setCatalog(startups);
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to load startup catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, [getIdToken]);

  const loadTradeRound = useCallback(async () => {
    setTradeLoading(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const data = await fetchTradeRoundData(token);
      setTradeData(data);
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to load trade round data.');
    } finally {
      setTradeLoading(false);
    }
  }, [getIdToken]);

  // Explicitly called ONLY when the organizer clicks "Reveal Final Leaderboard"
  const handleRevealFinalLeaderboard = useCallback(async () => {
    setFinalLoading(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const data = await fetchFinalLeaderboard(token);
      setFinalData(data);
      setFinalRevealed(true);
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to reveal final leaderboard.');
    } finally {
      setFinalLoading(false);
    }
  }, [getIdToken]);

  const handleHideFinalLeaderboard = useCallback(() => {
    setFinalRevealed(false);
    setFinalData(null);
  }, []);

  // Load initial bidding state once authenticated (and live leaderboard immediately for viewers)
  useEffect(() => {
    if (!user) {
      setBiddingState(null);
      setPendingNextState(null);
      setLastPurchase(null);
      setLiveTeams([]);
      setFinalData(null);
      setFinalRevealed(false);
      setTransactions([]);
      setCatalog([]);
      setTradeData(null);
      return;
    }
    loadBiddingState();
    if (!isAdmin) {
      loadLiveLeaderboard();
    }
  }, [user, isAdmin, loadBiddingState, loadLiveLeaderboard]);

  // Auto-refresh startup details & live leaderboard every 5 seconds for read-only viewers
  useEffect(() => {
    if (!user || isAdmin) return;
    const interval = window.setInterval(async () => {
      try {
        const token = await getIdToken();
        const [stateData, liveData] = await Promise.all([
          fetchBiddingState(token),
          fetchLiveLeaderboard(token),
        ]);
        setBiddingState(stateData);
        setLiveTeams(liveData.teams);
      } catch {
        // Silent retry on next interval
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [user, isAdmin, getIdToken]);

  // Load section-specific data when switching views (Admin only; NEVER auto-fetches Final Leaderboard)
  useEffect(() => {
    if (!user || !isAdmin) return;
    if (section === 'bidding') {
      loadBiddingState();
    } else if (section === 'trade') {
      loadTradeRound();
    } else if (section === 'live') {
      loadLiveLeaderboard();
    } else if (section === 'transactions') {
      loadTransactions();
    } else if (section === 'catalog') {
      loadCatalog();
    }
  }, [
    user,
    isAdmin,
    section,
    loadBiddingState,
    loadTradeRound,
    loadLiveLeaderboard,
    loadTransactions,
    loadCatalog,
  ]);

  const handleConfirmBid = async (params: {
    startupId: number;
    teamId: number;
    bidAmountLakhs: number;
  }): Promise<BidResult | null> => {
    setSubmittingBid(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { result, state: nextState } = await postBid(token, params);

      if (result.outcome === 'purchased') {
        // Hold the just-sold startup on screen until the auctioneer clicks "Next Startup"
        setBiddingState((prev) =>
          prev
            ? {
                ...prev,
                soldCount: nextState.soldCount,
                skippedCount: nextState.skippedCount,
                pendingCount: nextState.pendingCount,
                teams: nextState.teams,
              }
            : nextState
        );
        setPendingNextState(nextState);
        setLastPurchase(result);
      } else {
        // Overbid penalty: update wallets immediately, stay on the same startup
        setBiddingState(nextState);
      }

      // Clear cached final reveal if any new bid was processed
      if (finalRevealed) {
        setFinalRevealed(false);
        setFinalData(null);
      }
      return result;
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleAdvanceNextStartup = useCallback(() => {
    if (pendingNextState) {
      setBiddingState(pendingNextState);
      setPendingNextState(null);
      setLastPurchase(null);
    }
  }, [pendingNextState]);

  const handleSkipStartup = async (
    startupId: number,
    deferAdvance = false
  ) => {
    setSubmittingBid(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { state: nextState } = await postSkipStartup(token, startupId);
      if (deferAdvance) {
        setBiddingState((prev) =>
          prev
            ? {
                ...prev,
                soldCount: nextState.soldCount,
                skippedCount: nextState.skippedCount,
                pendingCount: nextState.pendingCount,
                teams: nextState.teams,
              }
            : nextState
        );
        setPendingNextState(nextState);
        setLastPurchase(null);
      } else {
        setBiddingState(nextState);
        setPendingNextState(null);
        setLastPurchase(null);
      }
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleRequeueStartup = async (startupId: number) => {
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { state } = await postRequeueStartup(token, startupId);
      setBiddingState(state);
      setPendingNextState(null);
      setLastPurchase(null);
      await loadCatalog();
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to re-queue startup.');
    }
  };

  const handleExecuteTrade = async (params: {
    teamAId: number;
    startupAId: number;
    teamBId: number;
    startupBId: number;
  }): Promise<ExecuteTradeResult | null> => {
    setSubmittingTrade(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { trade, data } = await postStartupTrade(token, params);
      setTradeData(data);
      if (finalRevealed) {
        setFinalRevealed(false);
        setFinalData(null);
      }
      return trade;
    } finally {
      setSubmittingTrade(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    setGlobalError(null);
    try {
      const token = await getIdToken();
      const { state } = await postResetAuction(token);
      setBiddingState(state);
      setPendingNextState(null);
      setLastPurchase(null);
      setTradeData(null);
      setFinalRevealed(false);
      setFinalData(null);
      setResetOpen(false);
      setSection('bidding');
    } catch (error: any) {
      setGlobalError(error?.message || 'Unable to reset auction.');
    } finally {
      setResetting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#161219] flex items-center justify-center">
        <p className="text-sm text-[#C7B29C]">Loading auction desk...</p>
      </div>
    );
  }

  if (!user) {
    return <SignInGate />;
  }

  // Read-only viewer experience for any Google email outside the organizer allowlist:
  // Zero clickable workspace buttons — displays only current startup details and Live Leaderboard.
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#161219] text-[#EEEAE2] flex flex-col">
        <header className="h-16 bg-[#1B141D] border-b border-[#C7B29C]/15 px-5 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#3B1B23] border border-[#C7B29C]/25 p-1 flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/image-0__2__774b302c.png"
                alt="IEDC Innovation & Entrepreneurship Development Center logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#EEEAE2] truncate">
              Startup Auction ||| E-Summit
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#C7B29C] max-w-[240px] truncate">
              {user.identifier} · View-Only
            </span>
            <button
              type="button"
              onClick={signOut}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-[#E5D7C5] hover:text-[#F2F5D8] bg-[#161219] hover:bg-[#3B1B23] border border-[#C7B29C]/20 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 sm:px-8 py-8 space-y-12">
          {globalError && (
            <div
              role="alert"
              className="rounded-xl bg-[#3B1B23] border border-red-400/50 px-4 py-3.5 text-sm text-red-100"
            >
              {globalError}
            </div>
          )}

          <BiddingFloor
            state={biddingState}
            loading={biddingLoading}
            submitting={false}
            readOnly
            lastPurchase={null}
            hasPendingNextStartup={false}
            nextStartupExists={false}
            onConfirmBid={async () => null}
            onAdvanceNextStartup={() => {}}
            onSkipStartup={async () => {}}
            onOpenFinalLeaderboard={() => {}}
            onOpenCatalog={() => {}}
          />

          <div className="pt-8 border-t border-[#C7B29C]/20">
            <LiveLeaderboard
              teams={liveTeams}
              loading={liveLoading}
              readOnly
              onRefresh={() => {}}
            />
          </div>
        </main>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: SectionId) => {
    setSection(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#161219] text-[#EEEAE2] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[286px] shrink-0 bg-[#1B141D] border-r border-[#C7B29C]/15 justify-between">
        <div>
          <div className="h-16 px-4 flex items-center gap-2.5 border-b border-[#C7B29C]/15">
            <div className="w-9 h-9 rounded-lg bg-[#3B1B23] border border-[#C7B29C]/25 p-1 flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/image-0__2__774b302c.png"
                alt="IEDC Innovation & Entrepreneurship Development Center logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-display text-[15px] font-bold tracking-tight text-[#EEEAE2] whitespace-nowrap">
              Startup Auction ||| E-Summit
            </span>
          </div>

          <nav aria-label="Primary navigation" className="p-4 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#6C2933] text-[#F2F5D8]'
                      : 'text-[#C7B29C] hover:bg-[#3B1B23]/60 hover:text-[#EEEAE2]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#C7B29C]/15 space-y-3">
          {biddingState && (
            <div className="px-3 py-2 text-xs text-[#C7B29C] space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span>Sold Lots</span>
                <span className="font-mono font-medium text-[#F2F5D8]">
                  {biddingState.soldCount} / {biddingState.totalStartups}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Skipped</span>
                <span className="font-mono font-medium text-[#E5D7C5]">
                  {biddingState.skippedCount}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="w-full min-h-[38px] px-3.5 py-2 bg-[#161219] hover:bg-[#3B1B23] text-[#C7B29C] hover:text-[#F2F5D8] border border-[#C7B29C]/20 hover:border-[#6C2933] rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Auction</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-[286px] max-w-[85vw] bg-[#1B141D] border-r border-[#C7B29C]/15 flex flex-col justify-between">
            <div>
              <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-[#C7B29C]/15">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#3B1B23] border border-[#C7B29C]/25 p-1 flex items-center justify-center shrink-0">
                    <img
                      src="/assets/aistudio/image-0__2__774b302c.png"
                      alt="IEDC Innovation & Entrepreneurship Development Center logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="font-display text-sm font-bold tracking-tight text-[#EEEAE2] truncate">
                    Startup Auction ||| E-Summit
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                  className="p-2 text-[#C7B29C] hover:text-[#EEEAE2] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="p-4 space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`w-full min-h-[44px] px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#6C2933] text-[#F2F5D8]'
                          : 'text-[#C7B29C] hover:bg-[#3B1B23]/60 hover:text-[#EEEAE2]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-4 border-t border-[#C7B29C]/15">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setResetOpen(true);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#161219] border border-[#C7B29C]/20 rounded-lg text-xs font-medium text-[#C7B29C] hover:text-[#F2F5D8] flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Auction</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb Left, Account / Sign Out Right */}
        <header className="h-16 bg-[#1B141D] border-b border-[#C7B29C]/15 px-5 sm:px-8 flex items-center justify-between gap-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-[#C7B29C] hover:text-[#EEEAE2] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#E5D7C5] truncate">
              {activeNav.breadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#C7B29C] max-w-[200px] truncate">
              {user.identifier}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-[#E5D7C5] hover:text-[#F2F5D8] bg-[#161219] hover:bg-[#3B1B23] border border-[#C7B29C]/20 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 sm:px-8 py-8 space-y-6">
          {globalError && (
            <div
              role="alert"
              className="rounded-xl bg-[#3B1B23] border border-red-400/50 px-4 py-3.5 flex items-center justify-between gap-4 text-sm text-red-100"
            >
              <span>{globalError}</span>
              <button
                type="button"
                onClick={() => setGlobalError(null)}
                aria-label="Dismiss error"
                className="p-1 text-red-200 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {section === 'bidding' && (
            <BiddingFloor
              state={biddingState}
              loading={biddingLoading}
              submitting={submittingBid}
              lastPurchase={lastPurchase}
              hasPendingNextStartup={pendingNextState !== null}
              nextStartupExists={pendingNextState?.currentStartup !== null}
              onConfirmBid={handleConfirmBid}
              onAdvanceNextStartup={handleAdvanceNextStartup}
              onSkipStartup={handleSkipStartup}
              onOpenFinalLeaderboard={() => setSection('final')}
              onOpenCatalog={() => setSection('catalog')}
            />
          )}

          {section === 'trade' && (
            <TradeRound
              data={tradeData}
              loading={tradeLoading}
              submitting={submittingTrade}
              onExecuteTrade={handleExecuteTrade}
              onRefresh={loadTradeRound}
            />
          )}

          {section === 'live' && (
            <LiveLeaderboard
              teams={liveTeams}
              loading={liveLoading}
              onRefresh={loadLiveLeaderboard}
            />
          )}

          {section === 'final' && (
            <FinalLeaderboard
              data={finalData}
              loading={finalLoading}
              revealed={finalRevealed}
              onReveal={handleRevealFinalLeaderboard}
              onHide={handleHideFinalLeaderboard}
            />
          )}

          {section === 'transactions' && (
            <TransactionsLog
              transactions={transactions}
              loading={txLoading}
              onRefresh={loadTransactions}
            />
          )}

          {section === 'catalog' && (
            <StartupCatalog
              startups={catalog}
              loading={catalogLoading}
              onRequeue={handleRequeueStartup}
            />
          )}
        </main>
      </div>

      <ResetModal
        open={resetOpen}
        resetting={resetting}
        onCancel={() => setResetOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
