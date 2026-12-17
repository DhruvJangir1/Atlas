import { Router } from 'express';

import { asyncHandler } from '../lib/http';
import { HttpError } from '../lib/httpError';
import { clearSessionCookie, setSessionCookie } from '../lib/sessionCookie';
import { verifySessionToken } from '../lib/verifySession';
import { authenticate, getAuthContext } from '../middleware/authenticate';
import { upsertClerkUser } from '../services/authService';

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
    const user = await upsertClerkUser(claims);

    setSessionCookie(res, token, claims.exp);
    res.status(200).json({ user });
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

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.status(200).json({ signedOut: true });
});
