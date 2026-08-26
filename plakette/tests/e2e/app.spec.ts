import { expect, test } from "@playwright/test";
import { capture, skipOnboarding, waitForServiceWorker } from "./helpers";

test("Onboarding führt durch drei Schritte und erklärt Italien", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Willkommen bei PLAKETTE/ })).toBeVisible();

  await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.getByRole("heading", { name: /Welche Länder/ })).toBeVisible();

  await page.getByRole("button", { name: /Italien/ }).click();
  await expect(page.getByText(/nicht verpflichtend/)).toBeVisible();

  await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.getByText(/Zum Home-Bildschirm hinzufügen/)).toBeVisible();

  await page.getByRole("button", { name: "Los geht’s" }).click();
  await expect(page.getByRole("heading", { name: "PLAKETTE", level: 1 })).toBeVisible();
});

test.describe("mit übersprungenem Onboarding", () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page);
  });

  test("Onboarding erscheint Rückkehrern nicht erneut", async ({ page }) => {
    // Regression: Ein Effekt, der das Onboarding nur öffnet, zeigte es auch
    // Rückkehrern — vor der Hydration liefert der Einstellungs-Store die
    // Standardwerte. Der Dialog hätte danach die ganze Oberfläche verdeckt.
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "PLAKETTE", level: 1 })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("heading", { name: "PLAKETTE", level: 1 })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // Die Oberfläche ist bedienbar, also nicht von einem Dialog ausgeblendet.
    await expect(page.getByRole("button", { name: "Fahrt starten" })).toBeEnabled();
  });

  test("Tab-Bar führt zu allen vier Zielen", async ({ page }) => {
    await page.goto("/");
    for (const [label, heading] of [
      ["Sammlung", "Sammlung"],
      ["Karte", "Karte"],
      ["Profil", "Profil"],
      ["Start", "PLAKETTE"],
    ] as const) {
      await page.getByRole("link", { name: label, exact: true }).click();
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    }
  });

  test("Karte erscheint ohne Netz statt eines Fehlers", async ({ page, context }) => {
    await page.goto("/karte");
    await expect(page.locator("svg[role='group']")).toBeVisible();
    await waitForServiceWorker(page);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Karte", level: 1 })).toBeVisible();
    await expect(page.locator("svg[role='group']")).toBeVisible();
  });

  test("Fahrt zählt ihre Funde und fasst am Ende zusammen", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Fahrt starten" }).click();
    await page.getByPlaceholder("Hamburg → München").fill("Hamburg → München");
    await page.getByRole("button", { name: "Starten" }).click();

    await capture(page, "HH");
    await capture(page, "M");

    await expect(page.getByText(/2 Funde/)).toBeVisible();
    await page.getByRole("button", { name: "Beenden" }).click();
    await expect(page.getByText(/Hamburg → München: 2 Funde/)).toBeVisible();
  });

  test("Export und Papierkorb sind zwei Taps vom Profil entfernt", async ({ page }) => {
    await page.goto("/profil");
    // Genau die Zeile "Daten" in der Profilliste, nicht "Datenquellen" oder
    // "Datenschutz" in der Fußzeile.
    await page.getByRole("link", { name: /^Daten Export/ }).click();
    await expect(page.getByRole("button", { name: "JSON exportieren" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Alles löschen" }).first()).toBeVisible();
  });

  test("Alles löschen verlangt eine ausdrückliche Bestätigung", async ({ page }) => {
    await page.goto("/profil/daten");
    await page.getByRole("button", { name: "Alles löschen" }).first().click();
    await expect(page.getByText(/lässt sich nicht rückgängig machen/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Endgültig löschen" })).toBeDisabled();
  });

  test("Rechtsseiten sind erreichbar und nennen die richtigen Fundstellen", async ({ page }) => {
    await page.goto("/impressum");
    await expect(page.getByText("Angaben nach § 5 DDG")).toBeVisible();
    await expect(page.getByText("§ 5 TMG")).toHaveCount(0);

    await page.goto("/datenschutz");
    await expect(page.getByText(/Art. 6 Abs. 1 lit. b DSGVO/)).toBeVisible();
    await expect(page.getByText(/niemals die Erkennungsnummer/)).toBeVisible();

    await page.goto("/datenquellen");
    await expect(page.getByRole("heading", { name: "Datenquellen", level: 1 })).toBeVisible();
    await expect(page.getByText(/§ 9 Abs. 3 FZV/)).toBeVisible();
  });

  test("Eingabefelder sind groß genug, damit iOS nicht zoomt", async ({ page }) => {
    await page.goto("/sammlung");
    const size = await page
      .getByPlaceholder("Code, Behörde, Stadt oder Region")
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(16);
  });

  test("die Seite scrollt nicht seitwärts", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
