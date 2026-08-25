"use client";

/**
 * Lokale Datenhaltung. Dexie/IndexedDB ist die Wahrheit, der Server ist ein
 * Replikat (Abschnitt 13). Jede Nutzeraktion schreibt sofort hierher und legt
 * einen Outbox-Eintrag an; der Sync verschiebt nur Kopien.
 *
 * In `sightings` steht niemals ein vollständiges Kennzeichen — es gibt kein
 * Feld dafür (Abschnitt 18 Nr. 1).
 */
import Dexie, { type EntityTable } from "dexie";

export interface Sighting {
  /** = plateCodeId, damit eine Sichtung je Zeichen eindeutig bleibt. */
  plateCodeId: string;
  firstSeenAt: string;
  lastSeenAt: string;
  seenCount: number;
  note: string | null;
  /** Nur bei ausdrücklicher Zustimmung und gerundet auf zwei Nachkommastellen. */
  lat: number | null;
  lon: number | null;
  tripId: string | null;
  deletedAt: string | null;
  updatedAt: string;
}

export interface Trip {
  id: string;
  title: string;
  startedAt: string;
  endedAt: string | null;
  updatedAt: string;
  deletedAt: string | null;
}

export interface OutboxOp {
  opId: string;
  type: "sighting.upsert" | "sighting.delete" | "trip.upsert" | "trip.delete";
  payload: unknown;
  createdAt: string;
}

export interface EarnedBadge {
  badgeId: string;
  earnedAt: string;
}

/** Fotobelege bleiben ausschließlich auf dem Gerät (F-14). */
export interface PhotoRecord {
  plateCodeId: string;
  blob: Blob;
  createdAt: string;
}

export interface MetaRecord {
  key: string;
  value: unknown;
}

export class PlaketteDb extends Dexie {
  sightings!: EntityTable<Sighting, "plateCodeId">;
  trips!: EntityTable<Trip, "id">;
  outbox!: EntityTable<OutboxOp, "opId">;
  badges!: EntityTable<EarnedBadge, "badgeId">;
  photos!: EntityTable<PhotoRecord, "plateCodeId">;
  meta!: EntityTable<MetaRecord, "key">;

  constructor() {
    super("plakette");
    this.version(1).stores({
      sightings: "plateCodeId, firstSeenAt, lastSeenAt, updatedAt, tripId, deletedAt",
      trips: "id, startedAt, updatedAt",
      outbox: "opId, createdAt",
      badges: "badgeId, earnedAt",
      photos: "plateCodeId",
      meta: "key",
    });
  }
}

let instance: PlaketteDb | null = null;

export function db(): PlaketteDb {
  if (!instance) instance = new PlaketteDb();
  return instance;
}

export const nowIso = () => new Date().toISOString();

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
