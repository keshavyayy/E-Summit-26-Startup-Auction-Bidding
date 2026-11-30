export interface TeamSummary {
  id: number;
  name: string;
  walletLakhs: number;
  penaltyLakhs: number;
}

// Public startup shape — intentionally omits creditScore
export interface PublicStartup {
  id: number;
  code: string;
  name: string;
  tagline: string;
  description: string;
  basePriceLakhs: number;
  status: 'pending' | 'sold' | 'skipped' | string;
  soldToTeamId: number | null;
  soldPriceLakhs: number | null;
}

export interface CatalogStartup extends PublicStartup {
  soldToTeamName: string | null;
}

export interface BiddingState {
  currentStartup: PublicStartup | null;
  currentPosition: number;
  totalStartups: number;
  pendingCount: number;
  soldCount: number;
  skippedCount: number;
  teams: TeamSummary[];
}

export type BidResult =
  | {
      outcome: 'purchased';
      startupId: number;
      startupCode: string;
      startupName: string;
      teamId: number;
      teamName: string;
      soldPriceLakhs: number;
      remainingWalletLakhs: number;
      message: string;
    }
  | {
      outcome: 'overbid_penalty';
      startupId: number;
      startupCode: string;
      startupName: string;
      teamId: number;
      teamName: string;
      attemptedBidLakhs: number;
      walletBeforeLakhs: number;
      amountDeductedLakhs: number;
      remainingWalletLakhs: number;
      message: string;
    };

export interface LiveTeamStanding {
  id: number;
  name: string;
  walletLakhs: number;
  penaltyLakhs: number;
  totalSpentLakhs: number;
  startupsCount: number;
  acquiredStartups: Array<{
    id: number;
    code: string;
    name: string;
    basePriceLakhs: number;
    soldPriceLakhs: number;
  }>;
}

export interface FinalTeamStanding {
  rank: number;
  id: number;
  name: string;
  walletLakhs: number;
  penaltyLakhs: number;
  totalSpentLakhs: number;
  startupsCount: number;
  totalCreditScore: number;
  scorePer100Lakhs: number;
  acquiredStartups: Array<{
    id: number;
    code: string;
    name: string;
    basePriceLakhs: number;
    soldPriceLakhs: number;
    creditScore: number;
  }>;
}

export interface FinalStartupScoreRow {
  id: number;
  code: string;
  name: string;
  tagline: string;
  basePriceLakhs: number;
  creditScore: number;
  status: string;
  soldToTeamId: number | null;
  soldPriceLakhs: number | null;
}

export interface FinalLeaderboardResponse {
  rankings: FinalTeamStanding[];
  startupScores: FinalStartupScoreRow[];
}

export interface TransactionRecord {
  id: number;
  startupId: number;
  startupCode: string;
  startupName: string;
  teamId: number;
  teamName: string;
  bidAmountLakhs: number;
  type: 'purchase' | 'overbid_penalty' | string;
  amountDeductedLakhs: number;
  createdAt: string;
}

export interface TradeOwnedStartup {
  id: number;
  code: string;
  name: string;
  tagline: string;
  soldPriceLakhs: number;
}

export interface TradeRoundTeam {
  id: number;
  name: string;
  walletLakhs: number;
  startups: TradeOwnedStartup[];
}

export interface TradeRecord {
  id: number;
  teamAId: number;
  teamAName: string;
  startupAId: number;
  startupACode: string;
  startupAName: string;
  teamBId: number;
  teamBName: string;
  startupBId: number;
  startupBCode: string;
  startupBName: string;
  createdAt: string;
}

export interface TradeRoundData {
  teams: TradeRoundTeam[];
  trades: TradeRecord[];
}

export interface ExecuteTradeResult extends TradeRecord {
  statement: string;
}
