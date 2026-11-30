import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { startups, teams, trades, transactions } from './schema.ts';
import { INITIAL_STARTUPS, INITIAL_TEAMS } from './seedData.ts';

let seedChecked = false;

export async function ensureAuctionSeeded(): Promise<void> {
  if (seedChecked) {
    return;
  }

  try {
    const [teamCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(teams);
    const [startupCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(startups);

    if ((teamCountRow?.count ?? 0) === 0) {
      await db.insert(teams).values(INITIAL_TEAMS).onConflictDoNothing();
    }

    const startupCount = startupCountRow?.count ?? 0;
    const expectedFirst = INITIAL_STARTUPS[0];

    if (startupCount === 0) {
      await db.insert(startups).values(INITIAL_STARTUPS).onConflictDoNothing();
    } else {
      const [firstStartup] = await db
        .select({
          id: startups.id,
          name: startups.name,
          creditScore: startups.creditScore,
          basePriceLakhs: startups.basePriceLakhs,
        })
        .from(startups)
        .where(eq(startups.id, expectedFirst.id));

      const needsCatalogueSync =
        startupCount !== INITIAL_STARTUPS.length ||
        !firstStartup ||
        firstStartup.name !== expectedFirst.name ||
        firstStartup.creditScore !== expectedFirst.creditScore ||
        firstStartup.basePriceLakhs !== expectedFirst.basePriceLakhs;

      if (needsCatalogueSync) {
        await db
          .insert(startups)
          .values(INITIAL_STARTUPS)
          .onConflictDoUpdate({
            target: startups.id,
            set: {
              code: sql`excluded.code`,
              name: sql`excluded.name`,
              tagline: sql`excluded.tagline`,
              description: sql`excluded.description`,
              basePriceLakhs: sql`excluded.base_price_lakhs`,
              creditScore: sql`excluded.credit_score`,
            },
          });
      }
    }

    seedChecked = true;
  } catch (error) {
    console.error('Failed to verify/seed auction data:', error);
    throw new Error('Unable to initialize auction records. Please try again.', {
      cause: error,
    });
  }
}

// Public startup projection — NEVER includes creditScore
const publicStartupColumns = {
  id: startups.id,
  code: startups.code,
  name: startups.name,
  tagline: startups.tagline,
  description: startups.description,
  basePriceLakhs: startups.basePriceLakhs,
  status: startups.status,
  soldToTeamId: startups.soldToTeamId,
  soldPriceLakhs: startups.soldPriceLakhs,
};

export async function getBiddingState() {
  try {
    await ensureAuctionSeeded();

    const [allTeams, allStartups] = await Promise.all([
      db.select().from(teams).orderBy(asc(teams.id)),
      db
        .select(publicStartupColumns)
        .from(startups)
        .orderBy(asc(startups.id)),
    ]);

    const pendingStartups = allStartups.filter((s) => s.status === 'pending');
    const soldStartups = allStartups.filter((s) => s.status === 'sold');
    const skippedStartups = allStartups.filter((s) => s.status === 'skipped');

    const currentStartup = pendingStartups[0] ?? null;
    const currentPosition = currentStartup
      ? allStartups.findIndex((s) => s.id === currentStartup.id) + 1
      : allStartups.length;

    return {
      currentStartup,
      currentPosition,
      totalStartups: allStartups.length,
      pendingCount: pendingStartups.length,
      soldCount: soldStartups.length,
      skippedCount: skippedStartups.length,
      teams: allTeams,
    };
  } catch (error) {
    console.error('Failed to fetch bidding state:', error);
    throw new Error('Failed to load auction state. Please try again later.', {
      cause: error,
    });
  }
}

export interface SubmitBidInput {
  startupId: number;
  teamId: number;
  bidAmountLakhs: number;
}

export type SubmitBidResult =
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

export async function submitBid(
  input: SubmitBidInput
): Promise<SubmitBidResult> {
  await ensureAuctionSeeded();

  try {
    return await db.transaction(async (tx) => {
      const [startup] = await tx
        .select(publicStartupColumns)
        .from(startups)
        .where(eq(startups.id, input.startupId))
        .for('update');

      if (!startup) {
        throw new Error('STARTUP_NOT_FOUND');
      }

      if (startup.status !== 'pending') {
        throw new Error('STARTUP_NOT_PENDING');
      }

      if (input.bidAmountLakhs < startup.basePriceLakhs) {
        throw new Error('BID_BELOW_BASE_PRICE');
      }

      const [team] = await tx
        .select()
        .from(teams)
        .where(eq(teams.id, input.teamId))
        .for('update');

      if (!team) {
        throw new Error('TEAM_NOT_FOUND');
      }

      if (input.bidAmountLakhs <= team.walletLakhs) {
        const remainingWalletLakhs = team.walletLakhs - input.bidAmountLakhs;

        await tx
          .update(teams)
          .set({ walletLakhs: remainingWalletLakhs })
          .where(eq(teams.id, team.id));

        await tx
          .update(startups)
          .set({
            status: 'sold',
            soldToTeamId: team.id,
            soldPriceLakhs: input.bidAmountLakhs,
          })
          .where(eq(startups.id, startup.id));

        await tx.insert(transactions).values({
          startupId: startup.id,
          teamId: team.id,
          bidAmountLakhs: input.bidAmountLakhs,
          type: 'purchase',
          amountDeductedLakhs: input.bidAmountLakhs,
        });

        const formattedBid =
          input.bidAmountLakhs < 100
            ? `₹${input.bidAmountLakhs} Lakh`
            : input.bidAmountLakhs % 100 === 0
              ? `₹${Math.floor(input.bidAmountLakhs / 100)} Cr`
              : `₹${Math.floor(input.bidAmountLakhs / 100)} Cr ${input.bidAmountLakhs % 100} Lakh`;

        return {
          outcome: 'purchased',
          startupId: startup.id,
          startupCode: startup.code,
          startupName: startup.name,
          teamId: team.id,
          teamName: team.name,
          soldPriceLakhs: input.bidAmountLakhs,
          remainingWalletLakhs,
          message: `${startup.code} ${startup.name} sold to ${team.name} for ${formattedBid}.`,
        };
      }

      // Overbid Penalty: deduct ₹10 Lakh (clamped at 0 minimum), do NOT award startup
      const penaltyCap = 10;
      const actualDeducted = Math.min(team.walletLakhs, penaltyCap);
      const remainingWalletLakhs = Math.max(0, team.walletLakhs - penaltyCap);
      const updatedPenaltyLakhs = team.penaltyLakhs + actualDeducted;

      await tx
        .update(teams)
        .set({
          walletLakhs: remainingWalletLakhs,
          penaltyLakhs: updatedPenaltyLakhs,
        })
        .where(eq(teams.id, team.id));

      await tx.insert(transactions).values({
        startupId: startup.id,
        teamId: team.id,
        bidAmountLakhs: input.bidAmountLakhs,
        type: 'overbid_penalty',
        amountDeductedLakhs: actualDeducted,
      });

      return {
        outcome: 'overbid_penalty',
        startupId: startup.id,
        startupCode: startup.code,
        startupName: startup.name,
        teamId: team.id,
        teamName: team.name,
        attemptedBidLakhs: input.bidAmountLakhs,
        walletBeforeLakhs: team.walletLakhs,
        amountDeductedLakhs: actualDeducted,
        remainingWalletLakhs,
        message: `Overbid Penalty: ${team.name} bid above wallet! ₹10 Lakh deducted.`,
      };
    });
  } catch (error: any) {
    if (
      error instanceof Error &&
      [
        'STARTUP_NOT_FOUND',
        'STARTUP_NOT_PENDING',
        'BID_BELOW_BASE_PRICE',
        'TEAM_NOT_FOUND',
      ].includes(error.message)
    ) {
      throw error;
    }
    console.error('Failed to process bid transaction:', error);
    throw new Error('Could not process bid. Please try again.', {
      cause: error,
    });
  }
}

export async function skipStartup(startupId: number) {
  await ensureAuctionSeeded();
  try {
    const [updated] = await db
      .update(startups)
      .set({ status: 'skipped' })
      .where(eq(startups.id, startupId))
      .returning(publicStartupColumns);

    if (!updated) {
      throw new Error('STARTUP_NOT_FOUND');
    }

    return updated;
  } catch (error: any) {
    if (error instanceof Error && error.message === 'STARTUP_NOT_FOUND') {
      throw error;
    }
    console.error('Failed to skip startup:', error);
    throw new Error('Failed to skip startup lot. Please try again.', {
      cause: error,
    });
  }
}

export async function requeueStartup(startupId: number) {
  await ensureAuctionSeeded();
  try {
    const [existing] = await db
      .select(publicStartupColumns)
      .from(startups)
      .where(eq(startups.id, startupId));

    if (!existing) {
      throw new Error('STARTUP_NOT_FOUND');
    }

    if (existing.status !== 'skipped') {
      throw new Error('STARTUP_NOT_SKIPPED');
    }

    const [updated] = await db
      .update(startups)
      .set({ status: 'pending' })
      .where(eq(startups.id, startupId))
      .returning(publicStartupColumns);

    return updated;
  } catch (error: any) {
    if (
      error instanceof Error &&
      ['STARTUP_NOT_FOUND', 'STARTUP_NOT_SKIPPED'].includes(error.message)
    ) {
      throw error;
    }
    console.error('Failed to requeue startup:', error);
    throw new Error('Failed to re-queue startup lot. Please try again.', {
      cause: error,
    });
  }
}

// Live Leaderboard — NEVER queries or exposes creditScore
export async function getLiveLeaderboard() {
  await ensureAuctionSeeded();
  try {
    const [allTeams, soldStartups] = await Promise.all([
      db.select().from(teams).orderBy(asc(teams.id)),
      db
        .select({
          id: startups.id,
          code: startups.code,
          name: startups.name,
          basePriceLakhs: startups.basePriceLakhs,
          soldToTeamId: startups.soldToTeamId,
          soldPriceLakhs: startups.soldPriceLakhs,
        })
        .from(startups)
        .where(eq(startups.status, 'sold'))
        .orderBy(asc(startups.id)),
    ]);

    const startupsByTeam = new Map<
      number,
      Array<{
        id: number;
        code: string;
        name: string;
        basePriceLakhs: number;
        soldPriceLakhs: number;
      }>
    >();

    for (const s of soldStartups) {
      if (s.soldToTeamId !== null && s.soldPriceLakhs !== null) {
        const list = startupsByTeam.get(s.soldToTeamId) ?? [];
        list.push({
          id: s.id,
          code: s.code,
          name: s.name,
          basePriceLakhs: s.basePriceLakhs,
          soldPriceLakhs: s.soldPriceLakhs,
        });
        startupsByTeam.set(s.soldToTeamId, list);
      }
    }

    return allTeams.map((team) => {
      const acquired = startupsByTeam.get(team.id) ?? [];
      const totalSpentLakhs = acquired.reduce(
        (sum, item) => sum + item.soldPriceLakhs,
        0
      );
      return {
        id: team.id,
        name: team.name,
        walletLakhs: team.walletLakhs,
        penaltyLakhs: team.penaltyLakhs,
        totalSpentLakhs,
        startupsCount: acquired.length,
        acquiredStartups: acquired,
      };
    });
  } catch (error) {
    console.error('Failed to load live leaderboard:', error);
    throw new Error('Failed to load live leaderboard. Please try again.', {
      cause: error,
    });
  }
}

// Final Leaderboard — THE ONLY QUERY THAT READS creditScore
export async function getFinalLeaderboard() {
  await ensureAuctionSeeded();
  try {
    const [allTeams, allStartupsWithScores] = await Promise.all([
      db.select().from(teams).orderBy(asc(teams.id)),
      db
        .select({
          id: startups.id,
          code: startups.code,
          name: startups.name,
          tagline: startups.tagline,
          basePriceLakhs: startups.basePriceLakhs,
          creditScore: startups.creditScore,
          status: startups.status,
          soldToTeamId: startups.soldToTeamId,
          soldPriceLakhs: startups.soldPriceLakhs,
        })
        .from(startups)
        .orderBy(asc(startups.id)),
    ]);

    const soldByTeam = new Map<
      number,
      Array<{
        id: number;
        code: string;
        name: string;
        basePriceLakhs: number;
        soldPriceLakhs: number;
        creditScore: number;
      }>
    >();

    for (const s of allStartupsWithScores) {
      if (
        s.status === 'sold' &&
        s.soldToTeamId !== null &&
        s.soldPriceLakhs !== null
      ) {
        const list = soldByTeam.get(s.soldToTeamId) ?? [];
        list.push({
          id: s.id,
          code: s.code,
          name: s.name,
          basePriceLakhs: s.basePriceLakhs,
          soldPriceLakhs: s.soldPriceLakhs,
          creditScore: s.creditScore,
        });
        soldByTeam.set(s.soldToTeamId, list);
      }
    }

    const rankings = allTeams
      .map((team) => {
        const acquired = soldByTeam.get(team.id) ?? [];
        const totalCreditScore = acquired.reduce(
          (sum, item) => sum + item.creditScore,
          0
        );
        const totalSpentLakhs = acquired.reduce(
          (sum, item) => sum + item.soldPriceLakhs,
          0
        );
        const scorePer100Lakhs =
          totalSpentLakhs > 0
            ? Number(((totalCreditScore / totalSpentLakhs) * 100).toFixed(1))
            : 0;

        return {
          id: team.id,
          name: team.name,
          walletLakhs: team.walletLakhs,
          penaltyLakhs: team.penaltyLakhs,
          totalSpentLakhs,
          startupsCount: acquired.length,
          totalCreditScore,
          scorePer100Lakhs,
          acquiredStartups: acquired,
        };
      })
      .sort((a, b) => {
        if (b.totalCreditScore !== a.totalCreditScore) {
          return b.totalCreditScore - a.totalCreditScore;
        }
        if (b.walletLakhs !== a.walletLakhs) {
          return b.walletLakhs - a.walletLakhs;
        }
        return a.penaltyLakhs - b.penaltyLakhs;
      })
      .map((entry, idx) => ({
        rank: idx + 1,
        ...entry,
      }));

    return {
      rankings,
      startupScores: allStartupsWithScores,
    };
  } catch (error) {
    console.error('Failed to compute final leaderboard:', error);
    throw new Error('Failed to load final leaderboard. Please try again.', {
      cause: error,
    });
  }
}

export async function getTransactions() {
  await ensureAuctionSeeded();
  try {
    const rows = await db
      .select({
        id: transactions.id,
        startupId: transactions.startupId,
        startupCode: startups.code,
        startupName: startups.name,
        teamId: transactions.teamId,
        teamName: teams.name,
        bidAmountLakhs: transactions.bidAmountLakhs,
        type: transactions.type,
        amountDeductedLakhs: transactions.amountDeductedLakhs,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .innerJoin(startups, eq(transactions.startupId, startups.id))
      .innerJoin(teams, eq(transactions.teamId, teams.id))
      .orderBy(desc(transactions.createdAt), desc(transactions.id));

    return rows;
  } catch (error) {
    console.error('Failed to load transactions:', error);
    throw new Error('Failed to load transactions log. Please try again.', {
      cause: error,
    });
  }
}

export async function getStartupCatalog() {
  await ensureAuctionSeeded();
  try {
    const [allTeams, allStartups] = await Promise.all([
      db.select().from(teams).orderBy(asc(teams.id)),
      db
        .select(publicStartupColumns)
        .from(startups)
        .orderBy(asc(startups.id)),
    ]);

    const teamMap = new Map(allTeams.map((t) => [t.id, t.name]));

    return allStartups.map((s) => ({
      ...s,
      soldToTeamName:
        s.soldToTeamId !== null ? teamMap.get(s.soldToTeamId) ?? null : null,
    }));
  } catch (error) {
    console.error('Failed to load startup catalog:', error);
    throw new Error('Failed to load startup catalog. Please try again.', {
      cause: error,
    });
  }
}

export async function getTradeRoundData() {
  await ensureAuctionSeeded();
  try {
    const [allTeams, allStartups, tradeRows] = await Promise.all([
      db.select().from(teams).orderBy(asc(teams.id)),
      db
        .select({
          id: startups.id,
          code: startups.code,
          name: startups.name,
          tagline: startups.tagline,
          basePriceLakhs: startups.basePriceLakhs,
          status: startups.status,
          soldToTeamId: startups.soldToTeamId,
          soldPriceLakhs: startups.soldPriceLakhs,
        })
        .from(startups)
        .orderBy(asc(startups.id)),
      db
        .select()
        .from(trades)
        .orderBy(desc(trades.createdAt), desc(trades.id)),
    ]);

    const teamMap = new Map(allTeams.map((t) => [t.id, t]));
    const startupMap = new Map(allStartups.map((s) => [s.id, s]));

    const ownedByTeam = new Map<
      number,
      Array<{
        id: number;
        code: string;
        name: string;
        tagline: string;
        soldPriceLakhs: number;
      }>
    >();

    for (const s of allStartups) {
      if (s.status === 'sold' && s.soldToTeamId !== null) {
        const list = ownedByTeam.get(s.soldToTeamId) ?? [];
        list.push({
          id: s.id,
          code: s.code,
          name: s.name,
          tagline: s.tagline,
          soldPriceLakhs: s.soldPriceLakhs ?? s.basePriceLakhs,
        });
        ownedByTeam.set(s.soldToTeamId, list);
      }
    }

    const tradeTeams = allTeams.map((team) => ({
      id: team.id,
      name: team.name,
      walletLakhs: team.walletLakhs,
      startups: ownedByTeam.get(team.id) ?? [],
    }));

    const tradeHistory = tradeRows.map((row) => {
      const teamA = teamMap.get(row.teamAId);
      const teamB = teamMap.get(row.teamBId);
      const startupA = startupMap.get(row.startupAId);
      const startupB = startupMap.get(row.startupBId);

      return {
        id: row.id,
        teamAId: row.teamAId,
        teamAName: teamA?.name ?? `Team ${row.teamAId}`,
        startupAId: row.startupAId,
        startupACode: startupA?.code ?? `#${String(row.startupAId).padStart(3, '0')}`,
        startupAName: startupA?.name ?? 'Unknown Startup',
        teamBId: row.teamBId,
        teamBName: teamB?.name ?? `Team ${row.teamBId}`,
        startupBId: row.startupBId,
        startupBCode: startupB?.code ?? `#${String(row.startupBId).padStart(3, '0')}`,
        startupBName: startupB?.name ?? 'Unknown Startup',
        createdAt: row.createdAt,
      };
    });

    return {
      teams: tradeTeams,
      trades: tradeHistory,
    };
  } catch (error) {
    console.error('Failed to load trade round data:', error);
    throw new Error('Failed to load trade round data. Please try again.', {
      cause: error,
    });
  }
}

export interface ExecuteStartupTradeInput {
  teamAId: number;
  startupAId: number;
  teamBId: number;
  startupBId: number;
}

export async function executeStartupTrade(input: ExecuteStartupTradeInput) {
  await ensureAuctionSeeded();

  if (input.teamAId === input.teamBId) {
    throw new Error('SAME_TEAM_TRADE');
  }
  if (input.startupAId === input.startupBId) {
    throw new Error('SAME_STARTUP_TRADE');
  }

  try {
    return await db.transaction(async (tx) => {
      const lockedTeams = await tx
        .select()
        .from(teams)
        .where(inArray(teams.id, [input.teamAId, input.teamBId]))
        .orderBy(asc(teams.id))
        .for('update');

      const teamA = lockedTeams.find((t) => t.id === input.teamAId);
      const teamB = lockedTeams.find((t) => t.id === input.teamBId);
      if (!teamA || !teamB) {
        throw new Error('TEAM_NOT_FOUND');
      }

      const lockedStartups = await tx
        .select(publicStartupColumns)
        .from(startups)
        .where(inArray(startups.id, [input.startupAId, input.startupBId]))
        .orderBy(asc(startups.id))
        .for('update');

      const startupA = lockedStartups.find((s) => s.id === input.startupAId);
      const startupB = lockedStartups.find((s) => s.id === input.startupBId);
      if (!startupA || !startupB) {
        throw new Error('STARTUP_NOT_FOUND');
      }

      if (startupA.status !== 'sold' || startupA.soldToTeamId !== teamA.id) {
        throw new Error('STARTUP_A_NOT_OWNED');
      }
      if (startupB.status !== 'sold' || startupB.soldToTeamId !== teamB.id) {
        throw new Error('STARTUP_B_NOT_OWNED');
      }

      await tx
        .update(startups)
        .set({ soldToTeamId: teamB.id })
        .where(eq(startups.id, startupA.id));

      await tx
        .update(startups)
        .set({ soldToTeamId: teamA.id })
        .where(eq(startups.id, startupB.id));

      const [insertedTrade] = await tx
        .insert(trades)
        .values({
          teamAId: teamA.id,
          startupAId: startupA.id,
          teamBId: teamB.id,
          startupBId: startupB.id,
        })
        .returning();

      return {
        id: insertedTrade.id,
        teamAId: teamA.id,
        teamAName: teamA.name,
        startupAId: startupA.id,
        startupACode: startupA.code,
        startupAName: startupA.name,
        teamBId: teamB.id,
        teamBName: teamB.name,
        startupBId: startupB.id,
        startupBCode: startupB.code,
        startupBName: startupB.name,
        createdAt: insertedTrade.createdAt,
        statement: `${teamA.name} gives their Startup Number ${startupA.code} (${startupA.name}) to ${teamB.name}, and ${teamB.name} returns with Startup Number ${startupB.code} (${startupB.name}).`,
      };
    });
  } catch (error: any) {
    if (
      error instanceof Error &&
      [
        'SAME_TEAM_TRADE',
        'SAME_STARTUP_TRADE',
        'TEAM_NOT_FOUND',
        'STARTUP_NOT_FOUND',
        'STARTUP_A_NOT_OWNED',
        'STARTUP_B_NOT_OWNED',
      ].includes(error.message)
    ) {
      throw error;
    }
    console.error('Failed to execute startup trade:', error);
    throw new Error('Could not complete startup exchange. Please try again.', {
      cause: error,
    });
  }
}

export async function resetAuction() {
  try {
    await db.transaction(async (tx) => {
      await tx.delete(trades);
      await tx.delete(transactions);

      const existingTeams = await tx.select({ id: teams.id }).from(teams);
      if (existingTeams.length === 0) {
        await tx.insert(teams).values(INITIAL_TEAMS).onConflictDoNothing();
      } else {
        await tx.update(teams).set({
          walletLakhs: 1000,
          penaltyLakhs: 0,
        });
      }

      await tx
        .insert(startups)
        .values(INITIAL_STARTUPS)
        .onConflictDoUpdate({
          target: startups.id,
          set: {
            code: sql`excluded.code`,
            name: sql`excluded.name`,
            tagline: sql`excluded.tagline`,
            description: sql`excluded.description`,
            basePriceLakhs: sql`excluded.base_price_lakhs`,
            creditScore: sql`excluded.credit_score`,
            status: 'pending',
            soldToTeamId: null,
            soldPriceLakhs: null,
          },
        });
    });

    seedChecked = true;
    return { reset: true };
  } catch (error) {
    console.error('Failed to reset auction:', error);
    throw new Error('Failed to reset auction state. Please try again.', {
      cause: error,
    });
  }
}
