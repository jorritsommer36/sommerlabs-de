import "server-only";

/**
 * Einfache Ratenbegrenzung in der Datenbank. Kein zusätzlicher Dienst — der
 * Kostenrahmen erlaubt keinen (Abschnitt 4).
 */
import { eq } from "drizzle-orm";
import { schema, withRetry } from "@/lib/db/server";

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = new Date();
  return withRetry(async (db) => {
    const rows = await db.select().from(schema.rateLimits).where(eq(schema.rateLimits.key, key)).limit(1);
    const row = rows[0];

    if (!row || now.getTime() - row.windowStart.getTime() > windowMs) {
      await db
        .insert(schema.rateLimits)
        .values({ key, windowStart: now, count: 1 })
        .onConflictDoUpdate({
          target: schema.rateLimits.key,
          set: { windowStart: now, count: 1 },
        });
      return true;
    }

    if (row.count >= limit) return false;

    await db
      .update(schema.rateLimits)
      .set({ count: row.count + 1 })
      .where(eq(schema.rateLimits.key, key));
    return true;
  });
}
