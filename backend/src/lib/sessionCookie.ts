import type { CookieOptions, Request, Response } from 'express';

import { env } from '../config/env';

export function readSessionToken(req: Request): string | undefined {
  const token = req.cookies?.[env.sessionCookie.name];

  return typeof token === 'string' && token.length > 0 ? token : undefined;
}

export function setSessionCookie(
  res: Response,
  token: string,
  expiresAtSeconds?: number,
): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.sessionCookie.secure,
    sameSite: env.sessionCookie.sameSite,
    path: '/',
  };

  if (env.sessionCookie.domain) {
    options.domain = env.sessionCookie.domain;
  }

  if (expiresAtSeconds) {
    options.expires = new Date(expiresAtSeconds * 1000);
  }

  res.cookie(env.sessionCookie.name, token, options);
}

export function clearSessionCookie(res: Response): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.sessionCookie.secure,
    sameSite: env.sessionCookie.sameSite,
    path: '/',
  };

  if (env.sessionCookie.domain) {
    options.domain = env.sessionCookie.domain;
  }

  res.clearCookie(env.sessionCookie.name, options);
}
