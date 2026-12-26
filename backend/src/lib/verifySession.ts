import { verifyToken } from '@clerk/backend';

import { env } from '../config/env';
import { HttpError } from './httpError';
import type { SessionClaims } from './types';

export async function verifySessionToken(token: string): Promise<SessionClaims> {
  try {
    const claims = await verifyToken(token, {
      secretKey: env.clerkSecretKey,
      authorizedParties: env.clerkAuthorizedParties.length
        ? env.clerkAuthorizedParties
        : undefined,
    });

    if (!claims.sub) {
      throw new Error('Session token has no subject');
    }

    return claims as SessionClaims;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn('Clerk session token verification failed:', reason);
    throw new HttpError(401, 'Invalid or expired Clerk session');
  }
}
