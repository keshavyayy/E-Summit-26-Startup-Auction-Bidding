import {
  BiddingState,
  BidResult,
  CatalogStartup,
  ExecuteTradeResult,
  FinalLeaderboardResponse,
  LiveTeamStanding,
  PublicStartup,
  TradeRoundData,
  TransactionRecord,
} from '../types/auction';

async function apiRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}`
    );
  }
  return payload as T;
}

export function fetchBiddingState(token: string) {
  return apiRequest<BiddingState>('/api/auction/state', token);
}

export function postBid(
  token: string,
  body: { startupId: number; teamId: number; bidAmountLakhs: number }
) {
  return apiRequest<{ result: BidResult; state: BiddingState }>(
    '/api/auction/bid',
    token,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export function postSkipStartup(token: string, startupId: number) {
  return apiRequest<{ skipped: PublicStartup; state: BiddingState }>(
    '/api/auction/skip',
    token,
    {
      method: 'POST',
      body: JSON.stringify({ startupId }),
    }
  );
}

export function postRequeueStartup(token: string, startupId: number) {
  return apiRequest<{ startup: PublicStartup; state: BiddingState }>(
    '/api/auction/requeue',
    token,
    {
      method: 'POST',
      body: JSON.stringify({ startupId }),
    }
  );
}

export function fetchLiveLeaderboard(token: string) {
  return apiRequest<{ teams: LiveTeamStanding[] }>(
    '/api/leaderboard/live',
    token
  );
}

export function fetchFinalLeaderboard(token: string) {
  return apiRequest<FinalLeaderboardResponse>('/api/leaderboard/final', token);
}

export function fetchTransactions(token: string) {
  return apiRequest<{ transactions: TransactionRecord[] }>(
    '/api/transactions',
    token
  );
}

export function fetchStartupCatalog(token: string) {
  return apiRequest<{ startups: CatalogStartup[] }>(
    '/api/startups/catalog',
    token
  );
}

export function fetchTradeRoundData(token: string) {
  return apiRequest<TradeRoundData>('/api/trades', token);
}

export function postStartupTrade(
  token: string,
  body: {
    teamAId: number;
    startupAId: number;
    teamBId: number;
    startupBId: number;
  }
) {
  return apiRequest<{ trade: ExecuteTradeResult; data: TradeRoundData }>(
    '/api/auction/trade',
    token,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export function postResetAuction(token: string) {
  return apiRequest<{ reset: boolean; state: BiddingState }>(
    '/api/auction/reset',
    token,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );
}
