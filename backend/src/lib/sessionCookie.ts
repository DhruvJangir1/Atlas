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

export function readRefreshToken(req: Request): string | undefined {
  const token = req.cookies?.[env.refreshCookie.name];

  return typeof token === 'string' && token.length > 0 ? token : undefined;
}

export function setRefreshCookie(
  res: Response,
  token: string,
  expiresAtMs: number,
): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.refreshCookie.secure,
    sameSite: env.refreshCookie.sameSite,
    path: '/',
    expires: new Date(expiresAtMs),
  };

  if (env.refreshCookie.domain) {
    options.domain = env.refreshCookie.domain;
  }

  res.cookie(env.refreshCookie.name, token, options);
}

export function clearRefreshCookie(res: Response): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.refreshCookie.secure,
    sameSite: env.refreshCookie.sameSite,
    path: '/',
  };

  if (env.refreshCookie.domain) {
    options.domain = env.refreshCookie.domain;
  }

  res.clearCookie(env.refreshCookie.name, options);
}
