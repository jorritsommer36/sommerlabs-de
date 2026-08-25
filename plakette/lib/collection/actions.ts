"use client";

/**
 * Schreibende Operationen auf der Sammlung. Jede schreibt zuerst nach Dexie
 * und legt anschließend einen Outbox-Eintrag an (Abschnitt 13 Nr. 1). Die
 * Reihenfolge ist wesentlich: Die Erfassung darf nie auf Netz oder Server
 * warten.
 */
import { db, newId, nowIso, type Sighting, type Trip } from "@/lib/db/local";

export interface RecordOptions {
  /** Abweichendes Datum für Nacherfassung (F-13). ISO-Zeitstempel. */
  at?: string;
  tripId?: string | null;
  /** Nur mit ausdrücklicher Zustimmung; wird auf zwei Nachkommastellen gerundet. */
  position?: { lat: number; lon: number } | null;
}

export interface RecordResult {
  sighting: Sighting;
  /** true, wenn das Zeichen vorher nicht in der Sammlung war. */
  isNew: boolean;
  /** Zustand vor der Änderung — Grundlage für „Rückgängig“ (F-16). */
  previous: Sighting | null;
}

/** Grobe Ortsangabe: zwei Nachkommastellen entsprechen rund einem Kilometer. */
function coarse(value: number): number {
  return Math.round(value * 100) / 100;
}

async function enqueue(type: "sighting.upsert" | "sighting.delete" | "trip.upsert" | "trip.delete", payload: unknown) {
  await db().outbox.put({ opId: newId(), type, payload, createdAt: nowIso() });
}

export async function recordSighting(
  plateCodeId: string,
  options: RecordOptions = {},
): Promise<RecordResult> {
  const at = options.at ?? nowIso();
  const database = db();

  return database.transaction("rw", database.sightings, database.outbox, async () => {
    const existing = await database.sightings.get(plateCodeId);
    const previous = existing ? { ...existing } : null;

    // Ein zuvor gelöschter Eintrag wird durch erneutes Erfassen wiederbelebt.
    const wasCounting = existing !== undefined && existing.deletedAt === null;

    const next: Sighting = {
      plateCodeId,
      // Das früheste Sehen ist die Wahrheit — auch bei Nacherfassung.
      firstSeenAt: wasCounting && existing.firstSeenAt < at ? existing.firstSeenAt : at,
      lastSeenAt: wasCounting && existing.lastSeenAt > at ? existing.lastSeenAt : at,
      seenCount: wasCounting ? existing.seenCount + 1 : 1,
      note: wasCounting ? existing.note : null,
      lat: options.position ? coarse(options.position.lat) : (wasCounting ? existing.lat : null),
      lon: options.position ? coarse(options.position.lon) : (wasCounting ? existing.lon : null),
      tripId: options.tripId ?? (wasCounting ? existing.tripId : null),
      deletedAt: null,
      updatedAt: nowIso(),
    };

    await database.sightings.put(next);
    await database.outbox.put({
      opId: newId(),
      type: "sighting.upsert",
      payload: next,
      createdAt: nowIso(),
    });

    return { sighting: next, isNew: !wasCounting, previous };
  });
}

/** Rücknahme einer Erfassung innerhalb des Snackbar-Fensters (F-16). */
export async function undoRecord(plateCodeId: string, previous: Sighting | null): Promise<void> {
  const database = db();
  await database.transaction("rw", database.sightings, database.outbox, async () => {
    if (previous) {
      await database.sightings.put({ ...previous, updatedAt: nowIso() });
      await enqueue("sighting.upsert", { ...previous, updatedAt: nowIso() });
    } else {
      await database.sightings.delete(plateCodeId);
      await enqueue("sighting.delete", { plateCodeId, hard: true });
    }
  });
}

/** Löschen wandert in den Papierkorb und bleibt dort 30 Tage (F-16). */
export async function softDelete(plateCodeId: string): Promise<void> {
  const database = db();
  const existing = await database.sightings.get(plateCodeId);
  if (!existing) return;
  const next: Sighting = { ...existing, deletedAt: nowIso(), updatedAt: nowIso() };
  await database.sightings.put(next);
  await enqueue("sighting.upsert", next);
}

export async function restore(plateCodeId: string): Promise<void> {
  const database = db();
  const existing = await database.sightings.get(plateCodeId);
  if (!existing) return;
  const next: Sighting = { ...existing, deletedAt: null, updatedAt: nowIso() };
  await database.sightings.put(next);
  await enqueue("sighting.upsert", next);
}

export async function setNote(plateCodeId: string, note: string | null): Promise<void> {
  const database = db();
  const existing = await database.sightings.get(plateCodeId);
  if (!existing) return;
  const trimmed = note?.trim() ? note.trim().slice(0, 280) : null;
  const next: Sighting = { ...existing, note: trimmed, updatedAt: nowIso() };
  await database.sightings.put(next);
  await enqueue("sighting.upsert", next);
}

/** Endgültiges Entfernen aus dem Papierkorb. */
export async function purge(plateCodeId: string): Promise<void> {
  const database = db();
  await database.sightings.delete(plateCodeId);
  await database.photos.delete(plateCodeId);
  await enqueue("sighting.delete", { plateCodeId, hard: true });
}

/** Räumt Papierkorbeinträge, die älter als 30 Tage sind. */
export async function purgeExpired(referenceDate = new Date()): Promise<number> {
  const cutoff = new Date(referenceDate.getTime() - 30 * 24 * 3600 * 1000).toISOString();
  const stale = await db()
    .sightings.filter((s) => s.deletedAt !== null && s.deletedAt < cutoff)
    .toArray();
  for (const s of stale) await purge(s.plateCodeId);
  return stale.length;
}

// --------------------------------------------------------------------------
// Fahrten (F-11)
// --------------------------------------------------------------------------

export async function startTrip(title: string): Promise<Trip> {
  const trip: Trip = {
    id: newId(),
    title: title.trim() || "Fahrt",
    startedAt: nowIso(),
    endedAt: null,
    updatedAt: nowIso(),
    deletedAt: null,
  };
  await db().trips.put(trip);
  await enqueue("trip.upsert", trip);
  return trip;
}

export async function endTrip(tripId: string): Promise<void> {
  const database = db();
  const trip = await database.trips.get(tripId);
  if (!trip || trip.endedAt) return;
  const next: Trip = { ...trip, endedAt: nowIso(), updatedAt: nowIso() };
  await database.trips.put(next);
  await enqueue("trip.upsert", next);
}

export async function deleteTrip(tripId: string): Promise<void> {
  const database = db();
  const trip = await database.trips.get(tripId);
  if (!trip) return;
  const next: Trip = { ...trip, deletedAt: nowIso(), updatedAt: nowIso() };
  await database.trips.put(next);
  await enqueue("trip.delete", { id: tripId });
}

/** Löscht sämtliche lokalen Daten (Art. 17 DSGVO, clientseitiger Teil). */
export async function wipeLocal(): Promise<void> {
  const database = db();
  await database.transaction(
    "rw",
    [database.sightings, database.trips, database.outbox, database.badges, database.photos, database.meta],
    async () => {
      await Promise.all([
        database.sightings.clear(),
        database.trips.clear(),
        database.outbox.clear(),
        database.badges.clear(),
        database.photos.clear(),
        database.meta.clear(),
      ]);
    },
  );
}
