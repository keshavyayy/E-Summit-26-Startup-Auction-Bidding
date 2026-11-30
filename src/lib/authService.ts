import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminAccounts } from '../db/schema.ts';

export type UserRole = 'admin' | 'viewer';

export interface AuthenticatedPrincipal {
  uid: string;
  role: UserRole;
  authMethod: 'google' | 'credentials';
  identifier: string;
  displayName: string;
}

// Strict email allowlist for unrestricted organizer access via Google Sign-In.
// Any other verified Google email receives read-only viewer access only.
const ADMIN_ALLOWED_EMAILS = new Set([
  'keshavjhanwar15@gmail.com',
  'keshavwork6@gmail.com',
]);

// HMAC signing secret for local organizer Bearer tokens (held in server memory if env unset).
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const LOCAL_TOKEN_PREFIX = 'local.';
const LOCAL_TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

// Basic in-memory rate limiting for credential login attempts
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;
const failedLoginTracker = new Map<
  string,
  { count: number; windowStart: number }
>();

export function isAllowlistedAdminEmail(
  email: string | null | undefined
): boolean {
  if (!email) return false;
  return ADMIN_ALLOWED_EMAILS.has(email.trim().toLowerCase());
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPasswordHash(
  password: string,
  storedHash: string
): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = failedLoginTracker.get(key);
  if (!entry) return true;
  if (now - entry.windowStart > LOGIN_WINDOW_MS) {
    failedLoginTracker.delete(key);
    return true;
  }
  return entry.count < MAX_FAILED_ATTEMPTS;
}

export function recordFailedLogin(key: string): void {
  const now = Date.now();
  const entry = failedLoginTracker.get(key);
  if (!entry || now - entry.windowStart > LOGIN_WINDOW_MS) {
    failedLoginTracker.set(key, { count: 1, windowStart: now });
    return;
  }
  entry.count += 1;
}

export function clearFailedLogins(key: string): void {
  failedLoginTracker.delete(key);
}

export async function verifyLocalAdminCredentials(
  rawUsername: string,
  rawPassword: string
): Promise<{ username: string; displayName: string; role: UserRole } | null> {
  const username = rawUsername.trim().toLowerCase();
  if (!username || !rawPassword) {
    return null;
  }

  // Optional environment override takes precedence when configured for the admin username
  const envUser = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD;
  if (envUser && envPass && timingSafeStringEqual(username, envUser)) {
    if (timingSafeStringEqual(rawPassword, envPass)) {
      return { username: envUser, displayName: 'IEDC Organizer', role: 'admin' };
    }
    return null;
  }

  // Verify against salted scrypt hash persisted in PostgreSQL admin_accounts
  const [account] = await db
    .select({
      username: adminAccounts.username,
      passwordHash: adminAccounts.passwordHash,
      displayName: adminAccounts.displayName,
      role: adminAccounts.role,
    })
    .from(adminAccounts)
    .where(eq(adminAccounts.username, username))
    .limit(1);

  if (!account) {
    // Perform a dummy scrypt work factor to reduce timing differences
    crypto.scryptSync(rawPassword, '0000000000000000', 64);
    return null;
  }

  if (!verifyPasswordHash(rawPassword, account.passwordHash)) {
    return null;
  }

  const normalizedRole: UserRole =
    account.role === 'admin' ? 'admin' : 'viewer';

  return {
    username: account.username,
    displayName: account.displayName,
    role: normalizedRole,
  };
}

interface LocalTokenPayload {
  sub: string;
  username: string;
  displayName: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export function issueLocalSessionToken(
  username: string,
  displayName: string,
  role: UserRole
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: LocalTokenPayload = {
    sub: `local:${username}`,
    username,
    displayName,
    role,
    iat: now,
    exp: now + LOCAL_TOKEN_TTL_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  return `${LOCAL_TOKEN_PREFIX}${encodedPayload}.${signature}`;
}

export function isLocalSessionToken(token: string): boolean {
  return token.startsWith(LOCAL_TOKEN_PREFIX);
}

export function verifyLocalSessionToken(
  token: string
): AuthenticatedPrincipal | null {
  if (!token.startsWith(LOCAL_TOKEN_PREFIX)) {
    return null;
  }

  const body = token.slice(LOCAL_TOKEN_PREFIX.length);
  const dotIndex = body.indexOf('.');
  if (dotIndex <= 0) return null;

  const encodedPayload = body.slice(0, dotIndex);
  const providedSig = body.slice(dotIndex + 1);
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (
    sigBufA.length !== sigBufB.length ||
    !crypto.timingSafeEqual(sigBufA, sigBufB)
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as LocalTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp <= now) {
      return null;
    }
    if (
      (decoded.role !== 'admin' && decoded.role !== 'viewer') ||
      typeof decoded.username !== 'string'
    ) {
      return null;
    }

    return {
      uid: decoded.sub,
      role: decoded.role,
      authMethod: 'credentials',
      identifier: decoded.username,
      displayName: decoded.displayName || decoded.username,
    };
  } catch {
    return null;
  }
}
