import { expect, test } from "@playwright/test";

/**
 * Zugangsschranke der geschlossenen Beta.
 *
 * Der Server unter Test läuft ohne `BETA_ACCESS_CODE`, damit die übrigen
 * Szenarien nicht jedes Mal durch die Schranke müssen. Geprüft wird hier
 * deshalb, was auch dann gelten muss: Die Zugangsseite steht, sie erklärt sich,
 * und die App taucht in keinem Suchindex auf.
 *
 * Das Verhalten der Schranke selbst — Cookie gegen Code, Code aus der Adresse
 * entfernen — ist Sache von middleware.ts und in tests/unit/beta-gate.test.ts
 * als reine Logik geprüft.
 */
test("die Zugangsseite erklärt die geschlossene Beta ohne Rateformular", async ({ page }) => {
  await page.goto("/zugang");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("geschlossen");
  await expect(page.getByText(/privaten Link/)).toBeVisible();

  // Kein Eingabefeld: Es gibt nichts zu erraten, und ein Formular lüde nur
  // dazu ein, es zu versuchen.
  await expect(page.locator("input")).toHaveCount(0);

  // Ohne Rahmen — die Seite steht für sich, ohne Tab-Bar und Erfassung.
  await expect(page.getByRole("navigation", { name: "Hauptnavigation" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Erfassen" })).toHaveCount(0);
});

test("die App bittet Suchmaschinen, sie nicht aufzunehmen", async ({ page, request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toMatch(/Disallow:\s*\/$/m);

  await page.goto("/zugang");
  const robotsMeta = page.locator('meta[name="robots"]');
  await expect(robotsMeta).toHaveAttribute("content", /noindex/);
});
