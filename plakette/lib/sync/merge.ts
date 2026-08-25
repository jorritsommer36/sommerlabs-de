/**
 * Konfliktauflösung, feldweise statt datensatzweise (Abschnitt 13 Nr. 4).
 *
 *   first_seen_at → Minimum gewinnt (das früheste Sehen ist die Wahrheit)
 *   seen_count    → Maximum gewinnt (kein Aufsummieren, sonst zählt Sync doppelt)
 *   note          → Last-Write-Wins nach updated_at
 *   deleted_at    → gesetzt gewinnt gegen ungesetzt (Löschung propagiert)
 *
 * Die Funktion ist rein und wird auf beiden Seiten verwendet — im Browser vor
 * dem Schreiben nach Dexie und auf dem Server vor dem Schreiben nach Postgres.
 */

export interface MergeableSighting {
  plateCodeId: string;
  firstSeenAt: string;
  lastSeenAt: string;
  seenCount: number;
  note: string | null;
  lat: number | null;
  lon: number | null;
  tripId: string | null;
  deletedAt: string | null;
  updatedAt: string;
}

export function mergeSighting<T extends MergeableSighting>(local: T, incoming: T): T {
  const newer = incoming.updatedAt > local.updatedAt ? incoming : local;

  return {
    ...newer,
    plateCodeId: local.plateCodeId,
    firstSeenAt: min(local.firstSeenAt, incoming.firstSeenAt),
    lastSeenAt: max(local.lastSeenAt, incoming.lastSeenAt),
    seenCount: Math.max(local.seenCount, incoming.seenCount),
    note: newer.note,
    lat: newer.lat,
    lon: newer.lon,
    tripId: newer.tripId,
    // Eine Löschung setzt sich durch, egal von welcher Seite sie kommt.
    deletedAt: local.deletedAt ?? incoming.deletedAt,
    updatedAt: max(local.updatedAt, incoming.updatedAt),
  };
}

function min(a: string, b: string): string {
  return a <= b ? a : b;
}

function max(a: string, b: string): string {
  return a >= b ? a : b;
}

/** Führt zwei Listen zusammen; Reihenfolge spielt keine Rolle. */
export function mergeAll<T extends MergeableSighting>(local: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of local) map.set(item.plateCodeId, item);
  for (const item of incoming) {
    const existing = map.get(item.plateCodeId);
    map.set(item.plateCodeId, existing ? mergeSighting(existing, item) : item);
  }
  return [...map.values()];
}
