"use client";

/**
 * Sync-Motor auf der Client-Seite (Abschnitt 13).
 *
 * Grundregel: Die Oberfläche wartet nie auf den Server. Der Motor läuft im
 * Hintergrund, sammelt die Outbox und schreibt eintreffende Änderungen nach
 * denselben Feldregeln in Dexie, die auch der Server anwendet.
 */
import { db, nowIso } from "@/lib/db/local";
import { mergeSighting } from "./merge";
import { getDeviceId } from "@/lib/settings";
import type { SyncResponse } from "@/lib/api/contracts";

const LAST_SYNC_KEY = "lastSyncedAt";
const ACCOUNT_KEY = "account";

export interface Account {
  userId: string;
  handle: string | null;
  friendCode: string | null;
}

/** Ist überhaupt ein Server erreichbar bzw. eingerichtet? */
export function hasServer(): boolean {
  return typeof window !== "undefined";
}

export async function getAccount(): Promise<Account | null> {
  const row = await db().meta.get(ACCOUNT_KEY);
  return (row?.value as Account | undefined) ?? null;
}

export async function setAccount(account: Account | null): Promise<void> {
  if (account) await db().meta.put({ key: ACCOUNT_KEY, value: account });
  else await db().meta.delete(ACCOUNT_KEY);
}

export interface SyncResult {
  status: "ok" | "offline" | "unauthorized" | "not_configured" | "error";
  pushed: number;
  pulled: number;
  message?: string;
}

let running = false;
/**
 * Nach „kein Server“ oder „nicht angemeldet“ wird nicht weiter angeklopft.
 * Erst ein ausdrücklicher Anlass — Anmeldung, Registrierung — hebt die Sperre
 * über resumeSync() wieder auf.
 */
let suspendedUntil = 0;
const SUSPEND_MS = 30 * 60_000;

export function resumeSync(): void {
  suspendedUntil = 0;
}

export async function runSync(): Promise<SyncResult> {
  if (running) return { status: "ok", pushed: 0, pulled: 0 };
  if (Date.now() < suspendedUntil) return { status: "not_configured", pushed: 0, pulled: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline", pushed: 0, pulled: 0 };
  }

  running = true;
  try {
    const database = db();
    const ops = await database.outbox.orderBy("createdAt").limit(400).toArray();
    const lastRow = await database.meta.get(LAST_SYNC_KEY);
    const lastSyncedAt = (lastRow?.value as string | undefined) ?? null;

    const response = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        deviceId: getDeviceId(),
        lastSyncedAt,
        ops: ops.map((o) => ({ opId: o.opId, type: o.type, payload: o.payload })),
      }),
    });

    if (response.status === 401) {
      suspendedUntil = Date.now() + SUSPEND_MS;
      return { status: "unauthorized", pushed: 0, pulled: 0 };
    }
    if (response.status === 503) {
      suspendedUntil = Date.now() + SUSPEND_MS;
      return { status: "not_configured", pushed: 0, pulled: 0 };
    }
    if (!response.ok) {
      return { status: "error", pushed: 0, pulled: 0, message: `HTTP ${response.status}` };
    }

    const data = (await response.json()) as SyncResponse;

    // Erst nach bestätigter Übernahme wird die Outbox geleert.
    await database.outbox.bulkDelete(ops.map((o) => o.opId));

    let pulled = 0;
    await database.transaction("rw", database.sightings, database.trips, database.meta, async () => {
      for (const incoming of data.sightings) {
        const local = await database.sightings.get(incoming.plateCodeId);
        const next = local ? mergeSighting(local, incoming) : { ...incoming };
        await database.sightings.put(next);
        pulled += 1;
      }
      for (const trip of data.trips) {
        const local = await database.trips.get(trip.id);
        if (!local || local.updatedAt < trip.updatedAt) {
          await database.trips.put(trip);
          pulled += 1;
        }
      }
      await database.meta.put({ key: LAST_SYNC_KEY, value: data.serverTime });
    });

    return { status: "ok", pushed: data.applied, pulled };
  } catch (err) {
    return {
      status: "error",
      pushed: 0,
      pulled: 0,
      message: err instanceof Error ? err.message : "Unbekannter Fehler",
    };
  } finally {
    running = false;
  }
}

/**
 * Vollständige Löschung auf dem Server (Art. 17 DSGVO). Der lokale Teil
 * passiert getrennt in wipeLocal().
 */
export async function deleteAccount(): Promise<void> {
  await fetch("/api/session", { method: "DELETE" });
  await setAccount(null);
  await db().meta.delete(LAST_SYNC_KEY);
}

export async function getLastSyncedAt(): Promise<string | null> {
  const row = await db().meta.get(LAST_SYNC_KEY);
  return (row?.value as string | undefined) ?? null;
}

export async function markSyncedNow(): Promise<void> {
  await db().meta.put({ key: LAST_SYNC_KEY, value: nowIso() });
}
