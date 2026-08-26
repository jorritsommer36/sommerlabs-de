import type { Page } from "@playwright/test";

/** Überspringt das Onboarding, damit Szenarien direkt am Kern ansetzen. */
export async function skipOnboarding(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "plakette.settings.v1",
      JSON.stringify({
        countries: ["DE"],
        lastCountry: "DE",
        theme: "system",
        sound: false,
        haptics: false,
        photos: false,
        location: false,
        leaderboard: false,
        onboardingDone: true,
        lastExportReminder: null,
        handle: null,
      }),
    );
  });
}

/** Erfasst ein Zeichen über das Sheet und schließt es wieder. */
export async function capture(page: Page, code: string) {
  await page.getByRole("button", { name: "Erfassen" }).click();
  const input = page.getByLabel("Unterscheidungszeichen eingeben");
  await input.waitFor({ state: "visible" });
  await input.fill(code);
  // Der Hauptknopf im Fuß des Sheets. Zeilenknöpfe tragen eigene Namen, und
  // eingeklappte Behördentreffer stehen zwar im DOM, sind aber nicht sichtbar.
  await page
    .getByRole("button", { name: /^(Hinzufügen · \d+ Punkte|Nochmal gesehen)$/ })
    .click();
  await page.getByRole("button", { name: "Schließen" }).click();
}

/**
 * Wartet, bis der Service Worker installiert ist *und* die Seite kontrolliert.
 * Ohne diesen Schritt schlägt ein Neuladen ohne Netz fehl, weil noch der
 * Netzwerkpfad greift statt des Caches.
 */
export async function waitForServiceWorker(page: Page) {
  await page.waitForFunction(
    () => Boolean(navigator.serviceWorker?.controller),
    undefined,
    { timeout: 20_000 },
  );
  // Der Precache läuft im Hintergrund weiter; ein kurzer Moment gibt ihm Zeit,
  // die App-Shell abzulegen.
  await page.waitForTimeout(1500);
}

export async function collectionSize(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const request = indexedDB.open("plakette");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("sightings", "readonly");
          const count = tx.objectStore("sightings").count();
          count.onsuccess = () => resolve(count.result);
          count.onerror = () => reject(count.error);
        };
      }),
  );
}
