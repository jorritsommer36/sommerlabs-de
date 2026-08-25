/**
 * Rangliste (F-19). Strikt Opt-in: Wer nicht zugestimmt hat, erscheint nicht
 * und wird auch nicht gezählt. Ein Opt-out entfernt die Einträge sofort.
 *
 * Der Wochenscore zählt neue Zeichen, nicht Punkte (Annahme A-7) — das ist
 * schwerer zu verzerren.
 */
import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { currentUserId } from "@/lib/api/session";
import { isConfigured, schema, withRetry } from "@/lib/db/server";
import { weekStart } from "@/lib/api/handles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loadTop = unstable_cache(
  async (week: string, country: string) =>
    withRetry((db) =>
      db
        .select({
          userId: schema.leaderboardWeek.userId,
          handle: schema.users.handle,
          score: schema.leaderboardWeek.score,
          plateCount: schema.leaderboardWeek.plateCount,
          rank: sql<number>`rank() over (order by ${schema.leaderboardWeek.score} desc)`.as("rank"),
        })
        .from(schema.leaderboardWeek)
        .innerJoin(schema.users, eq(schema.users.id, schema.leaderboardWeek.userId))
        .where(
          and(
            eq(schema.leaderboardWeek.weekStart, week),
            eq(schema.leaderboardWeek.country, country),
            eq(schema.users.leaderboardOptIn, true),
          ),
        )
        .orderBy(desc(schema.leaderboardWeek.score))
        .limit(100),
    ),
  ["leaderboard"],
  { revalidate: 60 },
);

export async function GET(request: Request) {
  if (!isConfigured()) {
    return NextResponse.json({ configured: false, entries: [], own: null });
  }

  const url = new URL(request.url);
  const country = (url.searchParams.get("country") ?? "DE").slice(0, 2).toUpperCase();
  const week = url.searchParams.get("week") ?? weekStart();

  const entries = await loadTop(week, country);
  const userId = await currentUserId();
  const own = userId ? (entries.find((e) => e.userId === userId) ?? null) : null;

  return NextResponse.json({
    configured: true,
    week,
    country,
    entries: entries.map((e, i) => ({
      rank: i + 1,
      handle: e.handle ?? "ohne Namen",
      score: e.score,
      plateCount: e.plateCount,
      isOwn: e.userId === userId,
    })),
    own,
  });
}

/** Zustimmung setzen oder widerrufen. Widerruf löscht die Einträge sofort. */
export async function PATCH(request: Request) {
  if (!isConfigured()) {
    return NextResponse.json({ error: "server_not_configured" }, { status: 503 });
  }
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as { optIn: boolean };

  await withRetry(async (db) => {
    await db
      .update(schema.users)
      .set({ leaderboardOptIn: body.optIn })
      .where(eq(schema.users.id, userId));
    if (!body.optIn) {
      await db.delete(schema.leaderboardWeek).where(eq(schema.leaderboardWeek.userId, userId));
    }
  });

  return NextResponse.json({ optIn: body.optIn });
}
