"use client";

/**
 * Einstellungen und Geräte-ID. localStorage hält ausschließlich diese beiden
 * Dinge (Abschnitt 3) — die Sammlung selbst liegt in IndexedDB.
 */
import type { Country } from "@/lib/reference/types";

export type ThemeSetting = "system" | "light" | "dark";

export interface Settings {
  countries: Country[];
  /** Zuletzt genutztes Land — Vorauswahl im Erfassungs-Sheet (F-03). */
  lastCountry: Country;
  theme: ThemeSetting;
  sound: boolean;
  haptics: boolean;
  /** Fotobeleg, Standard aus (F-14). */
  photos: boolean;
  /** Standortnutzung, Standard aus (Abschnitt 18 Nr. 4). */
  location: boolean;
  leaderboard: boolean;
  onboardingDone: boolean;
  /** Zeitpunkt der letzten Export-Erinnerung (Abschnitt 13 Nr. 6). */
  lastExportReminder: string | null;
  handle: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
  countries: ["DE"],
  lastCountry: "DE",
  theme: "system",
  sound: false,
  haptics: true,
  photos: false,
  location: false,
  leaderboard: false,
  onboardingDone: false,
  lastExportReminder: null,
  handle: null,
};

const SETTINGS_KEY = "plakette.settings.v1";
const DEVICE_KEY = "plakette.device.v1";

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Settings | null = null;

function read(): Settings {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    cache = raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS;
  } catch {
    cache = DEFAULT_SETTINGS;
  }
  // Mindestens ein Land muss aktiv sein, sonst hat die Erfassung kein Ziel.
  if (!cache.countries.length) cache = { ...cache, countries: ["DE"] };
  return cache;
}

export function getSettings(): Settings {
  return read();
}

export function setSettings(patch: Partial<Settings>): Settings {
  const next = { ...read(), ...patch };
  cache = next;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* Private-Modus: Einstellungen gelten dann nur für diese Sitzung. */
  }
  for (const l of listeners) l();
  return next;
}

export function subscribeSettings(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = window.localStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return "ephemeral";
  }
}

export function resetSettingsCache(): void {
  cache = null;
}
