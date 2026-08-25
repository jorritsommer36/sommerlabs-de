/**
 * Serverseitiges Schema (Drizzle/Neon). Hält ausschließlich Nutzerdaten:
 * Sammlung, Fahrten, Abzeichen, Freundschaften, Rangliste.
 *
 * Referenzdaten stehen bewusst nicht hier — sie sind statische Assets, damit
 * Auflösung und Sammlung ohne Datenbank auskommen (Abschnitt 4).
 *
 * In `sightings` gibt es kein Feld für die Erkennungsnummer. Gespeichert wird
 * nur das Unterscheidungszeichen (Abschnitt 18 Nr. 1).
 */
import {
  boolean,
  char,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  handle: text("handle").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  leaderboardOptIn: boolean("leaderboard_opt_in").notNull().default(false),
  handleChangedAt: timestamp("handle_changed_at", { withTimezone: true }),
  friendCode: text("friend_code").unique(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const credentials = pgTable("credentials", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  webauthnCredentialId: text("webauthn_credential_id").notNull().unique(),
  publicKey: text("public_key").notNull(),
  counter: integer("counter").notNull().default(0),
  transports: text("transports"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const recoveryCodes = pgTable(
  "recovery_codes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.codeHash] })],
);

export const devices = pgTable("devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  label: text("label"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
});

export const sightings = pgTable(
  "sightings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Verweis auf das Referenzbundle, z. B. "de-hh". Kein vollständiges Kennzeichen. */
    plateCodeId: text("plate_code_id").notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull(),
    seenCount: integer("seen_count").notNull().default(1),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull(),
    note: text("note"),
    /** Nur bei ausdrücklicher Einwilligung, grob auf zwei Nachkommastellen. */
    lat: numeric("lat", { precision: 5, scale: 2 }),
    lon: numeric("lon", { precision: 5, scale: 2 }),
    tripId: uuid("trip_id"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("sightings_user_plate_unique").on(t.userId, t.plateCodeId),
    index("sightings_user_updated_idx").on(t.userId, t.updatedAt),
    index("sightings_user_plate_idx").on(t.userId, t.plateCodeId),
  ],
);

export const trips = pgTable("trips", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userBadges = pgTable(
  "user_badges",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    badgeId: text("badge_id").notNull(),
    earnedAt: timestamp("earned_at", { withTimezone: true }).notNull(),
    progress: numeric("progress"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeId] })],
);

export const friendships = pgTable(
  "friendships",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    friendId: uuid("friend_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.friendId] })],
);

export const leaderboardWeek = pgTable(
  "leaderboard_week",
  {
    weekStart: date("week_start").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    country: char("country", { length: 2 }).notNull(),
    score: integer("score").notNull().default(0),
    plateCount: integer("plate_count").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.weekStart, t.userId, t.country] }),
    index("leaderboard_week_rank_idx").on(t.weekStart, t.country, t.score),
  ],
);

/** Idempotenz und Fehlersuche: welche Operationen wurden schon angewandt? */
export const syncLog = pgTable(
  "sync_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deviceId: text("device_id"),
    opId: text("op_id").notNull(),
    appliedAt: timestamp("applied_at", { withTimezone: true }).notNull().defaultNow(),
    opCount: integer("op_count").notNull().default(1),
  },
  (t) => [unique("sync_log_user_op_unique").on(t.userId, t.opId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Kurzlebige WebAuthn-Challenges. */
export const authChallenges = pgTable("auth_challenges", {
  id: text("id").primaryKey(),
  challenge: text("challenge").notNull(),
  userId: uuid("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
