/// <reference lib="webworker" />

/**
 * Service Worker (Abschnitt 13 Nr. 5).
 *
 *  - App-Shell und Referenzbundles liegen im Precache: die App startet ohne
 *    Netz und die Auflösung funktioniert sofort.
 *  - Kartenkacheln würden Stale-While-Revalidate nutzen; die Karte arbeitet
 *    hier auf lokalen Geometrien und braucht keine.
 *  - /api/* wird niemals gecacht — Nutzerdaten haben im Cache nichts verloren.
 */
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist, NetworkOnly, NetworkFirst, CacheFirst, ExpirationPlugin } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  // Navigation Preload bleibt aus: Ohne Netz schlägt die vorgezogene Anfrage
  // fehl, und dieser Fehler verdrängt den Cache-Treffer — die App zeigte dann
  // einen Netzwerkfehler statt der zuletzt gesehenen Seite. Der Zeitgewinn
  // beim Start des Service Workers wiegt das nicht auf.
  navigationPreload: false,
  runtimeCaching: [
    {
      // Nutzerdaten gehen nie in den Cache.
      matcher: ({ url }) => url.pathname.startsWith("/api/"),
      handler: new NetworkOnly(),
    },
    {
      // Referenzdaten sind unveränderliche Build-Artefakte.
      matcher: ({ url }) => url.pathname.startsWith("/data/"),
      handler: new CacheFirst({
        cacheName: "plakette-reference",
        plugins: [new ExpirationPlugin({ maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 365 })],
      }),
    },
    {
      // Seitenaufrufe: erst das Netz, sonst die zuletzt gesehene Fassung.
      // Damit startet die App ohne Netz dort, wo sie zuletzt war, statt auf
      // der Ersatzseite; diese greift nur für nie besuchte Seiten.
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkFirst({
        cacheName: "pages",
        networkTimeoutSeconds: 5,
        plugins: [new ExpirationPlugin({ maxEntries: 48, maxAgeSeconds: 60 * 60 * 24 * 30 })],
      }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
