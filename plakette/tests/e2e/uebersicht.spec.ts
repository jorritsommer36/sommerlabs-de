import { expect, test } from "@playwright/test";
import { capture, skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
});

test("Start nennt den Gesamtstand in Prozent", async ({ page }) => {
  await page.goto("/");
  // Leere Sammlung: null Prozent, aber die Zahl steht da.
  await expect(page.getByText("0", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /Gesamtfortschritt/ })).toBeVisible();

  await capture(page, "HH");
  // Ein Fund von 697 ist gerundet null — die Regel hebt ihn auf ein Prozent,
  // damit der erste Fund sichtbar wirkt.
  await expect(page.getByRole("progressbar", { name: /Gesamtfortschritt/ })).toHaveAttribute(
    "aria-valuenow",
    "1",
  );
});

test("Sammlung zeigt Prozent je Land und je Bundesland", async ({ page }) => {
  await page.goto("/");
  await capture(page, "HH");

  await page.getByRole("link", { name: "Sammlung", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sammlung", level: 1 })).toBeVisible();

  // Gesamt, Land und jedes Bundesland tragen einen eigenen Fortschrittswert.
  await expect(page.getByRole("progressbar", { name: /Gesamtfortschritt/ })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /Deutschland/ })).toBeVisible();

  const hamburg = page.getByRole("progressbar", { name: /Hamburg/ });
  await expect(hamburg).toBeVisible();
  // Hamburg hat genau ein Zeichen — mit HH ist es zu hundert Prozent voll.
  await expect(hamburg).toHaveAttribute("aria-valuenow", "100");
});

test("Region nennt ihren Prozentwert und filtert nach fehlenden Zeichen", async ({ page }) => {
  await page.goto("/sammlung");
  await page.getByRole("link", { name: /Bayern/ }).first().click();

  await expect(page.getByRole("heading", { name: "Bayern", level: 1 })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /Bayern/ })).toHaveAttribute(
    "aria-valuenow",
    "0",
  );

  // Die Filter tragen ihre Anzahl direkt im Knopf, ohne Auswahlmenü.
  const missing = page.getByRole("button", { name: /^Fehlend/ });
  await expect(missing).toBeVisible();
  await missing.click();
  await expect(missing).toHaveAttribute("aria-pressed", "true");

  // Sortierung ebenfalls als Chips, nicht als Dropdown.
  await expect(page.getByRole("button", { name: "A–Z", exact: true })).toBeVisible();
  await expect(page.locator("select")).toHaveCount(0);
});

test("eine volle Region wird nicht vorzeitig als hundert Prozent gemeldet", async ({ page }) => {
  await page.goto("/sammlung");
  await page.getByRole("link", { name: /Bremen/ }).first().click();
  const bar = page.getByRole("progressbar", { name: /Bremen/ });
  await expect(bar).toHaveAttribute("aria-valuenow", "0");
});
