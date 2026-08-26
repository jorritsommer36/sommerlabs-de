/**
 * Tägliche Aggregation der Wochenliga (Abschnitt 12). Ein Cron-Job, wie das
 * Hobby-Limit es zulässt; abgesichert über CRON_SECRET.
 */
import { NextResponse } from "next/server";
import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { isConfigured, schema, withRetry } from "@/lib/db/server";
import { pruneSessions } from "@/lib/api/session";
import { weekStart } from "@/lib/api/handles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (secret && provided !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  // Ohne Datenbank gibt es nichts zu aggregieren. Das ist kein Fehler,
  // sondern der Normalfall der geschlossenen Beta — ein täglicher 503 stünde
  // sonst als roter Eintrag im Vercel-Protokoll und sähe nach Defekt aus.
  if (!isConfigured()) {
    return NextResponse.json({ skipped: "kein Server eingerichtet" });
  }

  const week = weekStart();
  const weekBegin = new Date(`${week}T00:00:00.000Z`);

  const rows = await withRetry((db) =>
    db
      .select({
        userId: schema.sightings.userId,
        // Das Länderkürzel steckt als Präfix in der Zeichen-ID ("de-hh").
        country: sql<string>`upper(split_part(${schema.sightings.plateCodeId}, '-', 1))`.as("country"),
        plateCount: sql<number>`count(*)::int`.as("plate_count"),
      })
      .from(schema.sightings)
      .innerJoin(schema.users, eq(schema.users.id, schema.sightings.userId))
      .where(
        and(
          eq(schema.users.leaderboardOptIn, true),
          isNull(schema.users.deletedAt),
          isNull(schema.sightings.deletedAt),
          gte(schema.sightings.firstSeenAt, weekBegin),
        ),
      )
      .groupBy(schema.sightings.userId, sql`upper(split_part(${schema.sightings.plateCodeId}, '-', 1))`),
  );

  let written = 0;
  await withRetry(async (db) => {
    for (const row of rows) {
      if (!["DE", "AT", "IT"].includes(row.country)) continue;
      await db
        .insert(schema.leaderboardWeek)
        .values({
          weekStart: week,
          userId: row.userId,
          country: row.country,
          // Wochenscore = Anzahl neuer Zeichen (Annahme A-7).
          score: row.plateCount,
          plateCount: row.plateCount,
        })
        .onConflictDoUpdate({
          target: [schema.leaderboardWeek.weekStart, schema.leaderboardWeek.userId, schema.leaderboardWeek.country],
          set: { score: row.plateCount, plateCount: row.plateCount },
        });
      written += 1;
    }
  });

  await pruneSessions().catch(() => undefined);

  return NextResponse.json({ week, written });
}
