import "server-only";

/**
 * Serververbindung zu Neon über HTTP.
 *
 * Der Free-Tier pausiert bei Inaktivität. Deshalb: Wiederholung mit Backoff
 * und — wichtiger — die Regel, dass kein Bildschirm auf die Datenbank wartet.
 * Ist keine `DATABASE_URL` gesetzt, läuft die App vollständig lokal weiter und
 * die Server-Endpunkte melden das offen (Annahme A-10).
 */
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let cached: Database | null = null;

export function isConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new ServerNotConfiguredError();
  if (!cached) cached = drizzle(neon(url), { schema });
  return cached;
}

export class ServerNotConfiguredError extends Error {
  constructor() {
    super("Kein Server eingerichtet: DATABASE_URL fehlt.");
    this.name = "ServerNotConfiguredError";
  }
}

/**
 * Führt eine Datenbankoperation aus und wiederholt sie bei Verbindungsfehlern
 * mit wachsendem Abstand — Neon braucht nach dem Aufwachen einen Moment.
 */
export async function withRetry<T>(fn: (db: Database) => Promise<T>, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn(getDb());
    } catch (err) {
      if (err instanceof ServerNotConfiguredError) throw err;
      lastError = err;
      if (i === attempts - 1) break;
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** i));
    }
  }
  throw lastError;
}

export { schema };
