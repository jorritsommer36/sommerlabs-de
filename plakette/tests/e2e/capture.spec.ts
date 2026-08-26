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

  // Zurück online und neu starten.
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole("heading", { name: "PLAKETTE" })).toBeVisible();
  expect(await collectionSize(page)).toBe(8);
});

test("neu und bekannt sind sofort unterscheidbar", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Erfassen" }).click();
  const input = page.getByLabel("Unterscheidungszeichen eingeben");
  await input.fill("HH");

  // Erster Fund: Hinzufügen mit Punktzahl.
  const add = page.getByRole("button", { name: /Hinzufügen/ });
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
  await expect(page.getByRole("button", { name: /Hinzufügen/ })).toBeVisible();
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
