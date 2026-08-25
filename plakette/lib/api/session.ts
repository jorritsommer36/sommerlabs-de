import "server-only";

/**
 * Sitzungsverwaltung. Ein technisch notwendiges Cookie, sonst keines
 * (Abschnitt 18 Nr. 6).
 */
import { cookies } from "next/headers";
import { eq, lt } from "drizzle-orm";
import { getDb, schema, withRetry } from "@/lib/db/server";

const COOKIE = "plakette_session";
const TTL_DAYS = 180;

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  const expiresAt = new Date(Date.now() + TTL_DAYS * 86_400_000);
  await withRetry((db) => db.insert(schema.sessions).values({ token, userId, expiresAt }));

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL_DAYS * 86_400,
  });
  return token;
}

export async function currentUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  const rows = await withRetry((db) =>
    db.select().from(schema.sessions).where(eq(schema.sessions.token, token)).limit(1),
  );
  const session = rows[0];
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await withRetry((db) => db.delete(schema.sessions).where(eq(schema.sessions.token, token)));
    return null;
  }
  return session.userId;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await withRetry((db) => db.delete(schema.sessions).where(eq(schema.sessions.token, token)));
  }
  jar.delete(COOKIE);
}

/** Räumt abgelaufene Sitzungen; wird vom Cron mit erledigt. */
export async function pruneSessions(): Promise<void> {
  await withRetry((db) => db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date())));
}

export { getDb };
