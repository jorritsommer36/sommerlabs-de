import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/**
 * E2E-Matrix nach Abschnitt 15: klein, Standard und groß, jeweils hell und
 * dunkel. Die Offline-Szenarien laufen gegen den Produktionsbuild, weil der
 * Service Worker in der Entwicklung abgeschaltet ist.
 *
 * Zielplattform ist Safari auf dem iPhone. Wo WebKit nicht installiert ist,
 * laufen dieselben Geräteprofile — Viewport, Pixeldichte, Touch — unter
 * Chromium; PLAYWRIGHT_ENGINE=webkit schaltet auf die echte Engine um, sobald
 * sie zur Verfügung steht.
 */
const engine = (process.env.PLAYWRIGHT_ENGINE ?? "chromium") as "chromium" | "webkit";

/**
 * Bereitgestellter Browser statt Nachladen: In abgeschotteten Umgebungen liegt
 * Chromium unter PLAYWRIGHT_BROWSERS_PATH und darf nicht heruntergeladen
 * werden. PLAYWRIGHT_CHROMIUM_PATH überschreibt den Pfad bei Bedarf.
 */
const chromiumPath =
  process.env.PLAYWRIGHT_CHROMIUM_PATH ??
  (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);

/** Geräteprofil ohne die fest verdrahtete Engine. */
function phone(name: "iPhone SE" | "iPhone 15" | "iPhone 15 Pro Max") {
  const { defaultBrowserType: _ignored, ...rest } = devices[name];
  return {
    ...rest,
    browserName: engine,
    ...(engine === "chromium" && chromiumPath
      ? { launchOptions: { executablePath: chromiumPath } }
      : {}),
  };
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? "line" : [["list"]],
  timeout: 60_000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
    locale: "de-DE",
    timezoneId: "Europe/Berlin",
  },
  projects: [
    {
      name: "iphone-se-hell",
      use: { ...phone("iPhone SE"), colorScheme: "light" as const },
    },
    {
      name: "iphone-15-hell",
      use: { ...phone("iPhone 15"), colorScheme: "light" as const },
    },
    {
      name: "iphone-15-dunkel",
      use: { ...phone("iPhone 15"), colorScheme: "dark" as const },
    },
    {
      name: "iphone-15-pro-max-hell",
      use: { ...phone("iPhone 15 Pro Max"), colorScheme: "light" as const },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "pnpm build && pnpm start --port 3000",
        url: "http://127.0.0.1:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
      },
});
