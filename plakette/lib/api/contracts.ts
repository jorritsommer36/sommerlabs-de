/**
 * Zod-Schemata, die Client und Server teilen (Abschnitt 3).
 */
import { z } from "zod";

export const sightingPayloadSchema = z.object({
  plateCodeId: z.string().min(1).max(64),
  firstSeenAt: z.string().datetime(),
  lastSeenAt: z.string().datetime(),
  seenCount: z.number().int().min(1).max(100_000),
  note: z.string().max(280).nullable(),
  lat: z.number().min(-90).max(90).nullable(),
  lon: z.number().min(-180).max(180).nullable(),
  tripId: z.string().uuid().nullable(),
  deletedAt: z.string().datetime().nullable(),
  updatedAt: z.string().datetime(),
});
export type SightingPayload = z.infer<typeof sightingPayloadSchema>;

export const tripPayloadSchema = z.object({
  id: z.string().uuid(),
  title: z.string().max(120),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  deletedAt: z.string().datetime().nullable(),
  updatedAt: z.string().datetime(),
});

export const syncOpSchema = z.discriminatedUnion("type", [
  z.object({ opId: z.string().min(1).max(64), type: z.literal("sighting.upsert"), payload: sightingPayloadSchema }),
  z.object({
    opId: z.string().min(1).max(64),
    type: z.literal("sighting.delete"),
    payload: z.object({ plateCodeId: z.string().min(1).max(64), hard: z.boolean().optional() }),
  }),
  z.object({ opId: z.string().min(1).max(64), type: z.literal("trip.upsert"), payload: tripPayloadSchema }),
  z.object({
    opId: z.string().min(1).max(64),
    type: z.literal("trip.delete"),
    payload: z.object({ id: z.string().uuid() }),
  }),
]);
export type SyncOp = z.infer<typeof syncOpSchema>;

export const syncRequestSchema = z.object({
  deviceId: z.string().max(64),
  /** ISO-Zeitpunkt des letzten erfolgreichen Abgleichs; null beim ersten Mal. */
  lastSyncedAt: z.string().datetime().nullable(),
  ops: z.array(syncOpSchema).max(500),
});
export type SyncRequest = z.infer<typeof syncRequestSchema>;

export const syncResponseSchema = z.object({
  serverTime: z.string(),
  applied: z.number().int(),
  skipped: z.number().int(),
  sightings: z.array(sightingPayloadSchema),
  trips: z.array(tripPayloadSchema),
});
export type SyncResponse = z.infer<typeof syncResponseSchema>;

export const handleSchema = z
  .string()
  .min(3)
  .max(16)
  .regex(/^[a-z0-9_]+$/, "Nur Kleinbuchstaben, Ziffern und Unterstrich.");
