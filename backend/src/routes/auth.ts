import { Router } from 'express';

import { asyncHandler } from '../lib/http';
import { HttpError } from '../lib/httpError';
import {
  clearRefreshCookie,
  clearSessionCookie,
  readRefreshToken,
  setRefreshCookie,
  setSessionCookie,
} from '../lib/sessionCookie';
import { verifySessionToken } from '../lib/verifySession';
import { authenticate, getAuthContext } from '../middleware/authenticate';
import { env } from '../config/env';
import { upsertClerkUser } from '../services/authService';
import {
  createRefreshSession,
  revokeRefreshSession,
  rotateRefreshSession,
} from '../services/refreshSessionService';
import { clerkClient } from '../config/clerk';

export const authRouter = Router();

authRouter.post(
  '/session',
  asyncHandler(async (req, res) => {
    const body = req.body as { sessionToken?: unknown } | undefined;

    if (typeof body?.sessionToken !== 'string' || body.sessionToken.length === 0) {
      throw new HttpError(400, 'sessionToken is required');
    }

    const token = body.sessionToken;
    const claims = await verifySessionToken(token);
    if (!claims.sid || !claims.exp) {
      throw new HttpError(401, 'Invalid Clerk session');
    }

    let clerkSession;
    try {
      clerkSession = await clerkClient.sessions.getSession(claims.sid);
    } catch {
      throw new HttpError(401, 'Clerk session could not be verified');
    }
    if (clerkSession.status !== 'active' || clerkSession.expireAt <= Date.now()) {
      throw new HttpError(401, 'Clerk session is not active');
    }

    const user = await upsertClerkUser(claims);
    const refreshSession = await createRefreshSession({
      userId: user.id,
      clerkSessionId: claims.sid,
      clerkSessionExpireAtMs: clerkSession.expireAt,
    });

    setSessionCookie(res, token, claims.exp);
    setRefreshCookie(res, refreshSession.token, refreshSession.expiresAt.getTime());
    res.status(200).json({
      user,
      accessExpiresAt: claims.exp ? new Date(claims.exp * 1000).toISOString() : null,
      refreshExpiresAt: refreshSession.expiresAt.toISOString(),
    });
  }),
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const origin = req.get('Origin');
    if (!origin || !env.webOrigins.includes(origin)) {
      throw new HttpError(403, 'Refresh request origin is not allowed');
    }

    const refreshToken = readRefreshToken(req);
    if (!refreshToken) {
      throw new HttpError(401, 'Refresh session expired');
    }

    const body = req.body as { sessionToken?: unknown } | undefined;
    if (typeof body?.sessionToken !== 'string' || body.sessionToken.length === 0) {
      throw new HttpError(400, 'sessionToken is required');
    }

    const rotated = await rotateRefreshSession(refreshToken, body.sessionToken);
    setSessionCookie(res, rotated.sessionToken, rotated.accessExpiresAtSeconds);
    setRefreshCookie(res, rotated.refreshToken, rotated.refreshExpiresAt.getTime());
    res.status(200).json({
      user: rotated.user,
      accessExpiresAt: rotated.accessExpiresAtSeconds
        ? new Date(rotated.accessExpiresAtSeconds * 1000).toISOString()
        : null,
      refreshExpiresAt: rotated.refreshExpiresAt.toISOString(),
    });
  }),
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const { clerkUserId, user } = getAuthContext(req);

    res.status(200).json({ clerkUserId, user });
  }),
);

authRouter.post('/logout', asyncHandler(async (req, res) => {
  const refreshToken = readRefreshToken(req);
  if (refreshToken) {
    await revokeRefreshSession(refreshToken);
  }
  clearSessionCookie(res);
  clearRefreshCookie(res);
  res.status(200).json({ signedOut: true });
}));
