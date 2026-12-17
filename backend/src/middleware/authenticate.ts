import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { HttpError } from '../lib/httpError';
import { asyncHandler } from '../lib/http';
import { readSessionToken } from '../lib/sessionCookie';
import type { AuthContext } from '../lib/types';
import { verifySessionToken } from '../lib/verifySession';
import { findUserByClerkId } from '../services/authService';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function getAuthContext(req: Request): AuthContext {
  if (!req.auth) {
    throw new HttpError(401, 'Authentication required');
  }

  return req.auth;
}

export const authenticate: RequestHandler = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = readSessionToken(req);

    if (!token) {
      throw new HttpError(401, 'Missing Atlas session cookie');
    }

    const claims = await verifySessionToken(token);
    const user = await findUserByClerkId(claims.sub);

    req.auth = {
      clerkUserId: claims.sub,
      user,
    };

    next();
  },
);
