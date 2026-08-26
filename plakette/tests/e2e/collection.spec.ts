import { expect, test } from "@playwright/test";
import { capture, skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
});

test("Sammlung zeigt Regionen mit Fortschritt und öffnet die Liste", async ({ page }) => {
  await page.goto("/");
  await capture(page, "HH");

  await page.getByRole("link", { name: "Sammlung" }).click();
  await expect(page.getByRole("heading", { name: "Sammlung", level: 1 })).toBeVisible();

  await page.getByRole("link", { name: /Hamburg/ }).first().click();
  await expect(page.getByRole("heading", { name: "Hamburg", level: 1 })).toBeVisible();
  await expect(page.getByText(/von .* Zeichen/)).toBeVisible();
  await expect(page.getByRole("progressbar", { name: /Hamburg/ })).toBeVisible();
});

test("Fehlend-Filter zeigt nur offene Zeichen", async ({ page }) => {
  await page.goto("/sammlung");
  await page.getByRole("link", { name: /Bayern/ }).first().click();
  const missing = page.getByRole("button", { name: /^Fehlend/ });
  await missing.click();
  await expect(missing).toHaveAttribute("aria-pressed", "true");
});

test("Suche findet über die Behörde und toleriert einen Tippfehler", async ({ page }) => {
  await page.goto("/sammlung");
  const search = page.getByPlaceholder("Code, Behörde, Stadt oder Region");

  await search.fill("hamburg");
  await expect(page.getByText(/Treffer/)).toBeVisible();

  await search.fill("hambrug");
  await expect(page.getByText(/Treffer/)).toBeVisible();
});

test("Detailansicht nennt Quelle und Grundlage des Punktwerts", async ({ page }) => {
  await page.goto("/sammlung/zeichen/de-hh");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hamburg");
  await expect(page.getByText("Punktwert", { exact: true })).toBeVisible();
  await expect(page.getByText(/beruht auf der Einwohnerzahl/)).toBeVisible();
  // Fehlende Angaben werden benannt, nicht erfunden.
  await expect(page.getByText("keine belegte Quelle").first()).toBeVisible();
});

test("Sonderkennzeichen stehen getrennt und tragen ihre Rechtsgrundlage", async ({ page }) => {
  await page.goto("/sammlung");
  await page.getByRole("link", { name: /Bundesbehörden/ }).click();
  await expect(page.getByRole("heading", { name: "Bundesbehörden", level: 1 })).toBeVisible();
  await expect(page.getByText(/Anlage 2 Nr. 1 FZV/)).toBeVisible();
});

test("leere Sammlung nennt genau eine Handlung", async ({ page }) => {
  await page.goto("/sammlung");
  await expect(page.getByText(/Tipp zwei Buchstaben ein/)).toBeVisible();
});
