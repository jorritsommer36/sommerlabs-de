/**
 * Zwei-Wege-Sync (F-18, Abschnitt 13).
 *
 * Der Client schickt seine Outbox gebündelt; jede Operation trägt eine opId
 * und wird höchstens einmal angewandt. Die Antwort enthält alle
 * serverseitigen Änderungen seit `lastSyncedAt` (Delta-Pull).
 *
 * Der Server ist Replikat: Er entscheidet Konflikte nach denselben
 * Feldregeln wie der Client (lib/sync/merge.ts).
 */
import { NextResponse } from "next/server";
import { and, eq, gt, inArray } from "drizzle-orm";
import { syncRequestSchema, type SightingPayload } from "@/lib/api/contracts";
import { mergeSighting } from "@/lib/sync/merge";
import { currentUserId } from "@/lib/api/session";
import { rateLimit } from "@/lib/api/rate-limit";
import { isConfigured, schema, withRetry } from "@/lib/db/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isConfigured()) {
    return NextResponse.json(
      { error: "server_not_configured", message: "Kein Server eingerichtet. Die App läuft lokal weiter." },
      { status: 503 },
    );
  }

  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await rateLimit(`sync:${userId}`, 120, 60_000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const parsed = syncRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_request", issues: parsed.error.issues }, { status: 400 });
  }
  const { ops, lastSyncedAt, deviceId } = parsed.data;

  let applied = 0;
  let skipped = 0;

  await withRetry(async (db) => {
    // Bereits angewandte Operationen überspringen — die opId macht den
    // Aufruf idempotent, auch wenn der Client wegen Netzabbruch wiederholt.
    const opIds = ops.map((o) => o.opId);
    const known = opIds.length
      ? await db
          .select({ opId: schema.syncLog.opId })
          .from(schema.syncLog)
          .where(and(eq(schema.syncLog.userId, userId), inArray(schema.syncLog.opId, opIds)))
      : [];
    const seen = new Set(known.map((k) => k.opId));

    for (const op of ops) {
      if (seen.has(op.opId)) {
        skipped += 1;
        continue;
      }

      if (op.type === "sighting.upsert") {
        const incoming = op.payload;
        const existing = await db
          .select()
          .from(schema.sightings)
          .where(
            and(eq(schema.sightings.userId, userId), eq(schema.sightings.plateCodeId, incoming.plateCodeId)),
          )
          .limit(1);

        const merged = existing[0] ? mergeSighting(rowToPayload(existing[0]), incoming) : incoming;

        await db
          .insert(schema.sightings)
          .values({
            userId,
            plateCodeId: merged.plateCodeId,
            firstSeenAt: new Date(merged.firstSeenAt),
            lastSeenAt: new Date(merged.lastSeenAt),
            seenCount: merged.seenCount,
            note: merged.note,
            lat: merged.lat === null ? null : String(merged.lat),
            lon: merged.lon === null ? null : String(merged.lon),
            tripId: merged.tripId,
            deletedAt: merged.deletedAt ? new Date(merged.deletedAt) : null,
            updatedAt: new Date(merged.updatedAt),
          })
          .onConflictDoUpdate({
            target: [schema.sightings.userId, schema.sightings.plateCodeId],
            set: {
              firstSeenAt: new Date(merged.firstSeenAt),
              lastSeenAt: new Date(merged.lastSeenAt),
              seenCount: merged.seenCount,
              note: merged.note,
              lat: merged.lat === null ? null : String(merged.lat),
              lon: merged.lon === null ? null : String(merged.lon),
              tripId: merged.tripId,
              deletedAt: merged.deletedAt ? new Date(merged.deletedAt) : null,
              updatedAt: new Date(merged.updatedAt),
            },
          });
      } else if (op.type === "sighting.delete") {
        await db
          .delete(schema.sightings)
          .where(
            and(
              eq(schema.sightings.userId, userId),
              eq(schema.sightings.plateCodeId, op.payload.plateCodeId),
            ),
          );
      } else if (op.type === "trip.upsert") {
        const t = op.payload;
        await db
          .insert(schema.trips)
          .values({
            id: t.id,
            userId,
            title: t.title,
            startedAt: new Date(t.startedAt),
            endedAt: t.endedAt ? new Date(t.endedAt) : null,
            deletedAt: t.deletedAt ? new Date(t.deletedAt) : null,
            updatedAt: new Date(t.updatedAt),
          })
          .onConflictDoUpdate({
            target: schema.trips.id,
            set: {
              title: t.title,
              endedAt: t.endedAt ? new Date(t.endedAt) : null,
              deletedAt: t.deletedAt ? new Date(t.deletedAt) : null,
              updatedAt: new Date(t.updatedAt),
            },
          });
      } else {
        await db
          .delete(schema.trips)
          .where(and(eq(schema.trips.userId, userId), eq(schema.trips.id, op.payload.id)));
      }

      await db
        .insert(schema.syncLog)
        .values({ userId, deviceId, opId: op.opId })
        .onConflictDoNothing();
      applied += 1;
    }

    await db
      .update(schema.users)
      .set({ lastSeenAt: new Date() })
      .where(eq(schema.users.id, userId));
  });

  // Delta-Pull: alles, was sich seit dem letzten Abgleich geändert hat.
  const since = lastSyncedAt ? new Date(lastSyncedAt) : new Date(0);
  const [remoteSightings, remoteTrips] = await withRetry(async (db) => {
    const s = await db
      .select()
      .from(schema.sightings)
      .where(and(eq(schema.sightings.userId, userId), gt(schema.sightings.updatedAt, since)));
    const t = await db
      .select()
      .from(schema.trips)
      .where(and(eq(schema.trips.userId, userId), gt(schema.trips.updatedAt, since)));
    return [s, t] as const;
  });

  return NextResponse.json({
    serverTime: new Date().toISOString(),
    applied,
    skipped,
    sightings: remoteSightings.map(rowToPayload),
    trips: remoteTrips.map((t) => ({
      id: t.id,
      title: t.title,
      startedAt: t.startedAt.toISOString(),
      endedAt: t.endedAt?.toISOString() ?? null,
      deletedAt: t.deletedAt?.toISOString() ?? null,
      updatedAt: t.updatedAt.toISOString(),
    })),
  });
}

type SightingRow = typeof schema.sightings.$inferSelect;

function rowToPayload(row: SightingRow): SightingPayload {
  return {
    plateCodeId: row.plateCodeId,
    firstSeenAt: row.firstSeenAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
    seenCount: row.seenCount,
    note: row.note,
    lat: row.lat === null ? null : Number(row.lat),
    lon: row.lon === null ? null : Number(row.lon),
    tripId: row.tripId,
    deletedAt: row.deletedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}
