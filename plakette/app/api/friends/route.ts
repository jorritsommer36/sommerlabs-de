/**
 * Freunde (F-20). Verbindung über einen achtstelligen Freundescode; die
 * Vergleichsansicht zeigt, welche Zeichen dem anderen fehlen.
 *
 * Es werden nur Unterscheidungszeichen ausgetauscht, keine Zeitpunkte,
 * Notizen oder Orte.
 */
import { NextResponse } from "next/server";
import { and, eq, isNull, or } from "drizzle-orm";
import { currentUserId } from "@/lib/api/session";
import { rateLimit } from "@/lib/api/rate-limit";
import { isConfigured, schema, withRetry } from "@/lib/db/server";
import { generateFriendCode, normalizeFriendCode } from "@/lib/api/handles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isConfigured()) return NextResponse.json({ configured: false, friends: [], friendCode: null });
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ configured: true, friends: [], friendCode: null });

  const data = await withRetry(async (db) => {
    const [me] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
    const links = await db
      .select({
        userId: schema.friendships.userId,
        friendId: schema.friendships.friendId,
        status: schema.friendships.status,
      })
      .from(schema.friendships)
      .where(or(eq(schema.friendships.userId, userId), eq(schema.friendships.friendId, userId)));

    const friends = [];
    for (const link of links) {
      const otherId = link.userId === userId ? link.friendId : link.userId;
      const [other] = await db.select().from(schema.users).where(eq(schema.users.id, otherId)).limit(1);
      if (!other || other.deletedAt) continue;

      const theirs = await db
        .select({ plateCodeId: schema.sightings.plateCodeId })
        .from(schema.sightings)
        .where(and(eq(schema.sightings.userId, otherId), isNull(schema.sightings.deletedAt)));

      friends.push({
        userId: otherId,
        handle: other.handle,
        status: link.status,
        /** Nur die Zeichen selbst — kein Zeitpunkt, keine Notiz, kein Ort. */
        plateCodeIds: theirs.map((t) => t.plateCodeId),
      });
    }

    return { friendCode: me?.friendCode ?? null, friends };
  });

  return NextResponse.json({ configured: true, ...data });
}

export async function POST(request: Request) {
  if (!isConfigured()) return NextResponse.json({ error: "server_not_configured" }, { status: 503 });
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit(`friends:${userId}`, 30, 60_000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = (await request.json()) as { code?: string; regenerate?: boolean };

  if (body.regenerate) {
    const code = generateFriendCode();
    await withRetry((db) =>
      db.update(schema.users).set({ friendCode: code }).where(eq(schema.users.id, userId)),
    );
    return NextResponse.json({ friendCode: code });
  }

  const code = normalizeFriendCode(body.code ?? "");
  if (code.length !== 8) return NextResponse.json({ error: "invalid_code" }, { status: 400 });

  const result = await withRetry(async (db) => {
    const [other] = await db.select().from(schema.users).where(eq(schema.users.friendCode, code)).limit(1);
    if (!other || other.deletedAt) return { error: "not_found" as const };
    if (other.id === userId) return { error: "self" as const };

    await db
      .insert(schema.friendships)
      .values({ userId, friendId: other.id, status: "accepted" })
      .onConflictDoNothing();
    return { ok: true as const, handle: other.handle };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.error === "self" ? 400 : 404 });
  }
  return NextResponse.json(result);
}

export async function DELETE(request: Request) {
  if (!isConfigured()) return NextResponse.json({ error: "server_not_configured" }, { status: 503 });
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const friendId = url.searchParams.get("friendId");
  if (!friendId) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  await withRetry((db) =>
    db
      .delete(schema.friendships)
      .where(
        or(
          and(eq(schema.friendships.userId, userId), eq(schema.friendships.friendId, friendId)),
          and(eq(schema.friendships.userId, friendId), eq(schema.friendships.friendId, userId)),
        ),
      ),
  );
  return NextResponse.json({ removed: true });
}
