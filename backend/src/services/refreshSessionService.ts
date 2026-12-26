import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { clerkClient } from '../config/clerk';
import { env } from '../config/env';
import { db } from '../prisma/db';
import { HttpError } from '../lib/httpError';
import type { AtlasUser } from '../lib/types';
import { verifySessionToken } from '../lib/verifySession';
import { findUserByClerkId } from './authService';

type RefreshSessionRow = {
  id: string;
  userId: string;
  clerkSessionId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  createdAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  replacedById: string | null;
};

export interface RefreshSessionRecord {
  token: string;
  expiresAt: Date;
}

export interface RotatedRefreshSession {
  user: AtlasUser;
  sessionToken: string;
  accessExpiresAtSeconds: number | undefined;
  refreshToken: string;
  refreshExpiresAt: Date;
  clerkSessionId: string;
}

const CONCURRENT_ROTATION_GRACE_MS = 30_000;

function isRecentConcurrentRotation(row: RefreshSessionRow, nowMs: number): boolean {
  return (
    !!row.revokedAt &&
    !!row.replacedById &&
    nowMs - row.revokedAt.getTime() <= CONCURRENT_ROTATION_GRACE_MS
  );
}

function createOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function computeRefreshExpiry(clerkSessionExpireAtMs: number): Date {
  const now = Date.now();
  const ttlMs = env.refreshTtlDays * 24 * 60 * 60 * 1000;
  const capped = Math.min(now + ttlMs, clerkSessionExpireAtMs);
  return new Date(capped);
}

function isExpired(expiresAt: Date, nowMs = Date.now()): boolean {
  return expiresAt.getTime() <= nowMs;
}

async function revokeFamily(familyId: string, now: Date): Promise<void> {
  await db.transaction(async (tx) => {
    const rows = (await tx.orm.public.RefreshSessions.where({ familyId }).all()) as RefreshSessionRow[];

    for (const row of rows) {
      if (!row.revokedAt) {
        await tx.orm.public.RefreshSessions.where({ id: row.id, revokedAt: null }).updateFirst({
          revokedAt: now,
        });
      }
    }
  });
}

async function requireActiveClerkSession(clerkSessionId: string): Promise<{ expireAt: number }> {
  let session: { status: string; expireAt: number };
  try {
    session = await clerkClient.sessions.getSession(clerkSessionId);
  } catch {
    // Transient/unverifiable Clerk API failures must not revoke the refresh family.
    throw new HttpError(503, 'Clerk session verification temporarily unavailable');
  }

  const active = session.status === 'active' && session.expireAt > Date.now();
  if (!active) {
    throw new HttpError(401, 'Clerk session is not active');
  }

  return { expireAt: session.expireAt };
}

export async function createRefreshSession(input: {
  userId: string;
  clerkSessionId: string;
  clerkSessionExpireAtMs: number;
}): Promise<RefreshSessionRecord> {
  const token = createOpaqueToken();
  const tokenHash = hashToken(token);
  const familyId = randomUUID();
  const expiresAt = computeRefreshExpiry(input.clerkSessionExpireAtMs);

  if (isExpired(expiresAt)) {
    throw new HttpError(401, 'Clerk session is not active');
  }

  await db.orm.public.RefreshSessions.create({
    userId: input.userId,
    clerkSessionId: input.clerkSessionId,
    tokenHash,
    familyId,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function rotateRefreshSession(
  refreshToken: string,
  sessionToken: string,
): Promise<RotatedRefreshSession> {
  const tokenHash = hashToken(refreshToken);
  const now = new Date();

  const existing = (await db.orm.public.RefreshSessions.where({ tokenHash }).first()) as
    | RefreshSessionRow
    | null;

  if (!existing) {
    throw new HttpError(401, 'Invalid refresh session');
  }

  if (existing.revokedAt && existing.replacedById) {
    // A concurrent refresh can rotate the token before this request's initial read sees it
    // (read-after-commit interleaving). Treat a recent rotation as a benign race and fail
    // closed for this request without revoking the family. Older replay/reuse still revokes.
    if (!isRecentConcurrentRotation(existing, now.getTime())) {
      await revokeFamily(existing.familyId, now);
    }
    throw new HttpError(401, 'Refresh session reused');
  }

  if (existing.revokedAt || isExpired(existing.expiresAt, now.getTime())) {
    throw new HttpError(401, 'Invalid refresh session');
  }

  // Verify the frontend-supplied Clerk JWT first (strict azp/signature/exp/sub).
  // Verification failure must not revoke the family: the client can retry with a fresh token.
  const claims = await verifySessionToken(sessionToken);

  if (!claims.sid || claims.sid !== existing.clerkSessionId || !claims.exp) {
    await revokeFamily(existing.familyId, now);
    throw new HttpError(401, 'Invalid refresh session');
  }

  let clerkSessionExpireAtMs: number;
  try {
    const clerkSession = await requireActiveClerkSession(existing.clerkSessionId);
    clerkSessionExpireAtMs = clerkSession.expireAt;
  } catch (error) {
    // Revoke only on confirmed inactive/expired Clerk session. Transient Clerk API
    // failures (503) are surfaced without family revocation.
    if (error instanceof HttpError && error.status === 401) {
      await revokeFamily(existing.familyId, now);
    }
    throw error;
  }

  const user = await findUserByClerkId(claims.sub);
  if (user.id !== existing.userId) {
    await revokeFamily(existing.familyId, now);
    throw new HttpError(401, 'Invalid refresh session');
  }

  const refreshExpiresAt = computeRefreshExpiry(clerkSessionExpireAtMs);
  if (isExpired(refreshExpiresAt, now.getTime())) {
    await revokeFamily(existing.familyId, now);
    throw new HttpError(401, 'Clerk session is not active');
  }

  const nextToken = createOpaqueToken();
  const nextTokenHash = hashToken(nextToken);

  let rotated: RefreshSessionRow;
  try {
    rotated = (await db.transaction(async (tx) => {
      const successor = await tx.orm.public.RefreshSessions.create({
        userId: existing.userId,
        clerkSessionId: existing.clerkSessionId,
        tokenHash: nextTokenHash,
        familyId: existing.familyId,
        expiresAt: refreshExpiresAt,
      });

      const revoked = await tx.orm.public.RefreshSessions.where({
        id: existing.id,
        revokedAt: null,
        replacedById: null,
      }).updateFirst({
        revokedAt: now,
        lastUsedAt: now,
        replacedById: successor.id,
      });

      if (!revoked) {
        throw new HttpError(401, 'Refresh session reused');
      }

      return successor;
    })) as RefreshSessionRow;
  } catch (error) {
    if (error instanceof HttpError && error.status === 401 && error.message === 'Refresh session reused') {
      // A concurrent refresh can rotate the same token between our read and conditional
      // revoke. If the row was just rotated (recent revokedAt + replacedById), treat it as a
      // benign race and fail closed for this request without revoking the whole family.
      // A later replay of an already-rotated token still revokes the family.
      const current = (await db.orm.public.RefreshSessions.where({ id: existing.id }).first()) as
        | RefreshSessionRow
        | null;
      if (!current || !isRecentConcurrentRotation(current, now.getTime())) {
        await revokeFamily(existing.familyId, new Date());
      }
    }
    throw error;
  }

  return {
    user,
    sessionToken,
    accessExpiresAtSeconds: claims.exp,
    refreshToken: nextToken,
    refreshExpiresAt: rotated.expiresAt,
    clerkSessionId: existing.clerkSessionId,
  };
}

export async function revokeRefreshSession(refreshToken: string): Promise<void> {
  const tokenHash = hashToken(refreshToken);
  const now = new Date();
  const existing = (await db.orm.public.RefreshSessions.where({ tokenHash }).first()) as
    | RefreshSessionRow
    | null;

  if (!existing || existing.revokedAt) {
    return;
  }

  await db.orm.public.RefreshSessions.where({ id: existing.id, revokedAt: null }).updateFirst({
    revokedAt: now,
    lastUsedAt: now,
  });
}
