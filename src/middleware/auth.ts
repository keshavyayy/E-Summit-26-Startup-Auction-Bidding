import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';
import {
  AuthenticatedPrincipal,
  isAllowlistedAdminEmail,
  isLocalSessionToken,
  verifyLocalSessionToken,
} from '../lib/authService.ts';

export interface AuthRequest extends Request {
  principal?: AuthenticatedPrincipal;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Empty token' });
  }

  // 1. Local credential session token (HMAC-signed server token)
  if (isLocalSessionToken(token)) {
    const principal = verifyLocalSessionToken(token);
    if (!principal) {
      return res
        .status(401)
        .json({ error: 'Session expired or invalid. Please sign in again.' });
    }
    req.principal = principal;
    return next();
  }

  // 2. Firebase Google Sign-In ID token
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const email = (decodedToken.email || '').trim().toLowerCase();
    const isAdmin =
      decodedToken.email_verified !== false && isAllowlistedAdminEmail(email);

    req.principal = {
      uid: decodedToken.uid,
      role: isAdmin ? 'admin' : 'viewer',
      authMethod: 'google',
      identifier: email || decodedToken.uid,
      displayName: decodedToken.name || email || 'Viewer',
    };

    await getOrCreateUser(
      decodedToken.uid,
      email,
      decodedToken.name || undefined
    );

    return next();
  } catch (error) {
    console.error('Error verifying authentication token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.principal) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.principal.role !== 'admin') {
    return res.status(403).json({
      error:
        'Forbidden: Your account has view-only access to the startup display and live leaderboard.',
    });
  }
  return next();
};
