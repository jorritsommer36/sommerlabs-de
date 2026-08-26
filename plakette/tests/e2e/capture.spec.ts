import { expect, test } from "@playwright/test";
import { capture, collectionSize, skipOnboarding, waitForServiceWorker } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
});

test("Szenario 1: erfassen, offline weitersammeln, Neustart übersteht alles", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "PLAKETTE" })).toBeVisible();
  await waitForServiceWorker(page);

  // Fünf Zeichen erfassen.
  for (const code of ["HH", "B", "M", "K", "S"]) {
    await capture(page, code);
  }
  expect(await collectionSize(page)).toBe(5);

  // Ohne Netz weitersammeln — die Sammlung liegt lokal.
  await context.setOffline(true);
  for (const code of ["HB", "HD", "HN"]) {
    await capture(page, code);
  }
  expect(await collectionSize(page)).toBe(8);

  // Zurück online und neu starten. Nach dem Wiederverbinden braucht der
  // Service Worker einen Moment, bis er wieder ans Netz geht; ein sofortiges
  // Neuladen kollidiert sonst mit dem Wechsel.
  await context.setOffline(false);
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "PLAKETTE" })).toBeVisible();
  expect(await collectionSize(page)).toBe(8);
});

test("neu und bekannt sind sofort unterscheidbar", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Erfassen" }).click();
  const input = page.getByLabel("Unterscheidungszeichen eingeben");
  await input.fill("HH");

  // Der Hauptknopf im Fuß des Sheets nennt die Punktzahl; Behördenzeichen
  // mit denselben Buchstaben stehen darunter mit eigener Beschriftung.
  const add = page.getByRole("button", { name: /^Hinzufügen · \d+ Punkte$/ });
  await expect(add).toBeVisible();
  await add.click();
  await expect(page.getByText(/Neu in deiner Sammlung/).first()).toBeVisible();

  // Fortlaufender Modus: Feld ist wieder frei.
  await expect(input).toHaveValue("", { timeout: 3000 });

  // Zweiter Fund desselben Zeichens: bekannt.
  await input.fill("HH");
  await expect(page.getByRole("button", { name: /Nochmal gesehen/ })).toBeVisible();
  await expect(page.getByText(/Hast du schon/)).toBeVisible();
});

test("unbekanntes Zeichen erklärt sich und schlägt etwas vor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Erfassen" }).click();
  await page.getByLabel("Unterscheidungszeichen eingeben").fill("QQ");

  await expect(page.getByText(/Kein Zeichen/)).toBeVisible();
  await expect(page.getByText(/Meintest du/)).toBeVisible();
});

test("ein vollständiges Kennzeichen wird auf das Unterscheidungszeichen gekürzt", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Erfassen" }).click();
  await page.getByLabel("Unterscheidungszeichen eingeben").fill("HH AB 1234");

  await expect(page.getByText(/Erkennungsnummer wurde verworfen/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hinzufügen · \d+ Punkte$/ })).toBeVisible();
});

test("die Snackbar verdeckt den Erfassungs-Button nicht", async ({ page }) => {
  // Regression: Die Snackbar hält sich zehn Sekunden. Lag sie über dem
  // Button, war in dieser Zeit kein weiterer Fund erfassbar — für eine
  // Autobahnfahrt das Ende der Sammelserie.
  await page.goto("/");
  await capture(page, "HH");
  await expect(page.getByText(/Neu in deiner Sammlung/).first()).toBeVisible();

  const fab = page.getByRole("button", { name: "Erfassen" });
  const snack = page.getByRole("status").locator("div").first();
  const fabBox = await fab.boundingBox();
  const snackBox = await snack.boundingBox();
  expect(fabBox).not.toBeNull();
  expect(snackBox).not.toBeNull();
  // Die Snackbar endet oberhalb des Buttons.
  expect(snackBox!.y + snackBox!.height).toBeLessThanOrEqual(fabBox!.y);

  // Und der Button lässt sich sofort wieder betätigen.
  await fab.click({ timeout: 5000 });
  await expect(page.getByLabel("Unterscheidungszeichen eingeben")).toBeVisible();
});

test("Rückgängig nimmt die Erfassung zurück", async ({ page }) => {
  await page.goto("/");
  await capture(page, "HH");
  expect(await collectionSize(page)).toBe(1);

  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect.poll(() => collectionSize(page)).toBe(0);
});

test("Schnellerfassung startet direkt im Eingabefeld", async ({ page }) => {
  await page.goto("/erfassen");
  await expect(page.getByLabel("Unterscheidungszeichen eingeben")).toBeVisible();
});
