import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  requireAuth,
  requireAdmin,
  AuthRequest,
} from './src/middleware/auth.ts';
import {
  checkLoginRateLimit,
  clearFailedLogins,
  issueLocalSessionToken,
  recordFailedLogin,
  verifyLocalAdminCredentials,
} from './src/lib/authService.ts';
import {
  executeStartupTrade,
  getBiddingState,
  getFinalLeaderboard,
  getLiveLeaderboard,
  getStartupCatalog,
  getTradeRoundData,
  getTransactions,
  requeueStartup,
  resetAuction,
  skipStartup,
  submitBid,
} from './src/db/auctionRepo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Local organizer username + password sign-in (returns HMAC-signed Bearer token)
  app.post('/api/auth/login', async (req, res) => {
    const clientKey =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : '') ||
      req.ip ||
      'unknown';

    if (!checkLoginRateLimit(clientKey)) {
      return res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait and try again.',
      });
    }

    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res
        .status(400)
        .json({ error: 'Username and password are required.' });
    }

    try {
      const account = await verifyLocalAdminCredentials(username, password);
      if (!account) {
        recordFailedLogin(clientKey);
        return res
          .status(401)
          .json({ error: 'Invalid username or password.' });
      }

      clearFailedLogins(clientKey);
      const token = issueLocalSessionToken(
        account.username,
        account.displayName,
        account.role
      );

      return res.json({
        token,
        user: {
          uid: `local:${account.username}`,
          role: account.role,
          authMethod: 'credentials' as const,
          identifier: account.username,
          displayName: account.displayName,
        },
      });
    } catch (error) {
      console.error('POST /api/auth/login failed:', error);
      return res
        .status(500)
        .json({ error: 'Unable to sign in right now. Please try again.' });
    }
  });

  // Verify current session token and return server-authoritative role ('admin' | 'viewer')
  app.get('/api/auth/session', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.principal });
  });

  // Current bidding lot, progress, and team wallets — accessible to both admins & viewers; NEVER exposes credit_score
  app.get('/api/auction/state', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const state = await getBiddingState();
      res.json(state);
    } catch (error: any) {
      console.error('GET /api/auction/state failed:', error);
      res
        .status(500)
        .json({ error: error.message || 'Failed to load auction state.' });
    }
  });

  // Live Leaderboard — accessible to both admins & viewers; NEVER exposes credit_score
  app.get(
    '/api/leaderboard/live',
    requireAuth,
    async (_req: AuthRequest, res) => {
      try {
        const teams = await getLiveLeaderboard();
        res.json({ teams });
      } catch (error: any) {
        console.error('GET /api/leaderboard/live failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to load live leaderboard.' });
      }
    }
  );

  // ADMIN-ONLY: Submit a bid for a pending startup
  app.post(
    '/api/auction/bid',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const { startupId, teamId, bidAmountLakhs } = req.body ?? {};

      if (!Number.isInteger(startupId) || startupId <= 0) {
        return res.status(400).json({ error: 'Invalid startup identifier.' });
      }
      if (!Number.isInteger(teamId) || teamId < 1 || teamId > 12) {
        return res
          .status(400)
          .json({ error: 'Team Number must be an integer between 1 and 12.' });
      }
      if (!Number.isInteger(bidAmountLakhs) || bidAmountLakhs <= 0) {
        return res.status(400).json({
          error: 'Bid amount must be a positive whole number in Lakhs.',
        });
      }

      try {
        const result = await submitBid({ startupId, teamId, bidAmountLakhs });
        const state = await getBiddingState();
        res.json({ result, state });
      } catch (error: any) {
        const code = error?.message;
        if (code === 'STARTUP_NOT_FOUND') {
          return res.status(404).json({ error: 'Startup lot not found.' });
        }
        if (code === 'STARTUP_NOT_PENDING') {
          return res
            .status(409)
            .json({ error: 'This startup lot has already been resolved.' });
        }
        if (code === 'BID_BELOW_BASE_PRICE') {
          return res.status(400).json({
            error: 'Bid amount cannot be below the startup base price.',
          });
        }
        if (code === 'TEAM_NOT_FOUND') {
          return res
            .status(400)
            .json({ error: 'Team Number must be between 1 and 12.' });
        }
        console.error('POST /api/auction/bid failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to submit bid.' });
      }
    }
  );

  // ADMIN-ONLY: Skip / Pass current pending startup
  app.post(
    '/api/auction/skip',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const { startupId } = req.body ?? {};
      if (!Number.isInteger(startupId) || startupId <= 0) {
        return res.status(400).json({ error: 'Invalid startup identifier.' });
      }

      try {
        const skipped = await skipStartup(startupId);
        const state = await getBiddingState();
        res.json({ skipped, state });
      } catch (error: any) {
        if (error?.message === 'STARTUP_NOT_FOUND') {
          return res.status(404).json({ error: 'Startup lot not found.' });
        }
        console.error('POST /api/auction/skip failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to skip startup.' });
      }
    }
  );

  // ADMIN-ONLY: Re-queue a skipped startup back to pending
  app.post(
    '/api/auction/requeue',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const { startupId } = req.body ?? {};
      if (!Number.isInteger(startupId) || startupId <= 0) {
        return res.status(400).json({ error: 'Invalid startup identifier.' });
      }

      try {
        const startup = await requeueStartup(startupId);
        const state = await getBiddingState();
        res.json({ startup, state });
      } catch (error: any) {
        if (error?.message === 'STARTUP_NOT_FOUND') {
          return res.status(404).json({ error: 'Startup lot not found.' });
        }
        if (error?.message === 'STARTUP_NOT_SKIPPED') {
          return res
            .status(409)
            .json({ error: 'Only skipped startups can be re-queued.' });
        }
        console.error('POST /api/auction/requeue failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to re-queue startup.' });
      }
    }
  );

  // ADMIN-ONLY: Final Leaderboard — ONLY endpoint that reads & reveals hidden credit_score
  app.get(
    '/api/leaderboard/final',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const data = await getFinalLeaderboard();
        res.json(data);
      } catch (error: any) {
        console.error('GET /api/leaderboard/final failed:', error);
        res.status(500).json({
          error: error.message || 'Failed to load final leaderboard.',
        });
      }
    }
  );

  // ADMIN-ONLY: Transactions Ledger — NEVER exposes credit_score
  app.get(
    '/api/transactions',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const rows = await getTransactions();
        res.json({ transactions: rows });
      } catch (error: any) {
        console.error('GET /api/transactions failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to load transactions.' });
      }
    }
  );

  // ADMIN-ONLY: Startup Catalog — NEVER exposes credit_score
  app.get(
    '/api/startups/catalog',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const startups = await getStartupCatalog();
        res.json({ startups });
      } catch (error: any) {
        console.error('GET /api/startups/catalog failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to load startup catalog.' });
      }
    }
  );

  // ADMIN-ONLY: Trade Round Data — NEVER exposes credit_score
  app.get(
    '/api/trades',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const data = await getTradeRoundData();
        res.json(data);
      } catch (error: any) {
        console.error('GET /api/trades failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to load trade round data.' });
      }
    }
  );

  // ADMIN-ONLY: Execute a startup exchange between two teams in the Trade Round
  app.post(
    '/api/auction/trade',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const { teamAId, startupAId, teamBId, startupBId } = req.body ?? {};

      if (!Number.isInteger(teamAId) || teamAId < 1 || teamAId > 12) {
        return res
          .status(400)
          .json({ error: 'First team must be between Team 1 and Team 12.' });
      }
      if (!Number.isInteger(teamBId) || teamBId < 1 || teamBId > 12) {
        return res
          .status(400)
          .json({ error: 'Second team must be between Team 1 and Team 12.' });
      }
      if (!Number.isInteger(startupAId) || startupAId <= 0) {
        return res
          .status(400)
          .json({ error: 'Select a valid startup from the first team.' });
      }
      if (!Number.isInteger(startupBId) || startupBId <= 0) {
        return res
          .status(400)
          .json({ error: 'Select a valid startup from the second team.' });
      }

      try {
        const trade = await executeStartupTrade({
          teamAId,
          startupAId,
          teamBId,
          startupBId,
        });
        const data = await getTradeRoundData();
        res.json({ trade, data });
      } catch (error: any) {
        const code = error?.message;
        if (code === 'SAME_TEAM_TRADE') {
          return res
            .status(400)
            .json({ error: 'Please select two different teams for a trade.' });
        }
        if (code === 'SAME_STARTUP_TRADE') {
          return res
            .status(400)
            .json({ error: 'Cannot exchange the same startup with itself.' });
        }
        if (code === 'TEAM_NOT_FOUND') {
          return res.status(404).json({ error: 'Selected team not found.' });
        }
        if (code === 'STARTUP_NOT_FOUND') {
          return res.status(404).json({ error: 'Selected startup not found.' });
        }
        if (code === 'STARTUP_A_NOT_OWNED') {
          return res.status(409).json({
            error:
              'The first selected startup is no longer owned by the first team.',
          });
        }
        if (code === 'STARTUP_B_NOT_OWNED') {
          return res.status(409).json({
            error:
              'The second selected startup is no longer owned by the second team.',
          });
        }
        console.error('POST /api/auction/trade failed:', error);
        res.status(500).json({
          error: error.message || 'Failed to complete startup trade.',
        });
      }
    }
  );

  // ADMIN-ONLY: Reset entire auction to initial ₹10 Cr wallets and 122 pending lots
  app.post(
    '/api/auction/reset',
    requireAuth,
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        await resetAuction();
        const state = await getBiddingState();
        res.json({ reset: true, state });
      } catch (error: any) {
        console.error('POST /api/auction/reset failed:', error);
        res
          .status(500)
          .json({ error: error.message || 'Failed to reset auction.' });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
