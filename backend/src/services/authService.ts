import { clerkClient } from '../config/clerk';
import { db } from '../prisma/db';
import { HttpError } from '../lib/httpError';
import type { AtlasUser, SessionClaims } from '../lib/types';

type UsersRow = {
  id: string;
  clerkId: string;
  email: string;
  createdAt: Date;
  lastLoggedIn: Date | null;
};

function toAtlasUser(row: UsersRow): AtlasUser {
  return {
    id: row.id,
    clerk_id: row.clerkId,
    email: row.email,
    created_at: row.createdAt.toISOString(),
    last_logged_in: row.lastLoggedIn ? row.lastLoggedIn.toISOString() : null,
  };
}

export async function upsertClerkUser(claims: SessionClaims): Promise<AtlasUser> {
  const clerkUser = await clerkClient.users.getUser(claims.sub);
  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    `${claims.sub}@no-email.local`;
  const lastLoggedIn = new Date();

  try {
    const user = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.Users.where({ clerkId: claims.sub }).first();

      if (existing) {
        const updated = await tx.orm.public.Users
          .where({ id: existing.id })
          .updateFirst({ email, lastLoggedIn });

        if (!updated) {
          throw new HttpError(500, 'Unable to save Clerk user in Supabase');
        }

        return updated;
      }

      return await tx.orm.public.Users.create({
        clerkId: claims.sub,
        email,
        lastLoggedIn,
      });
    });

    return toAtlasUser(user as UsersRow);
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new HttpError(500, 'Unable to save Clerk user in Supabase', message);
  }
}

export async function findUserByClerkId(clerkId: string): Promise<AtlasUser> {
  try {
    const user = await db.orm.public.Users.where({ clerkId }).first();

    if (!user) {
      throw new HttpError(401, 'Sign in again to create your Atlas session');
    }

    return toAtlasUser(user as UsersRow);
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new HttpError(500, 'Unable to load Atlas user', message);
  }
}
