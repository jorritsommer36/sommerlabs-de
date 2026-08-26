import { describe, expect, it } from "vitest";
import { decide, isOpenPath, matchesCode } from "@/lib/beta/gate";

const CODE = "geheim-123";

function gate(over: Partial<Parameters<typeof decide>[0]> = {}) {
  return decide({
    pathname: "/",
    providedCode: null,
    cookieCode: null,
    expectedCode: CODE,
    ...over,
  });
}

describe("isOpenPath", () => {
  it("lässt durch, was Installation und Offline-Betrieb brauchen", () => {
    for (const path of [
      "/zugang",
      "/manifest.webmanifest",
      "/sw.js",
      "/robots.txt",
      "/data/de.json",
      "/data/geo-de.json",
      "/icons/icon-192.png",
      "/_next/static/chunks/main.js",
    ]) {
      expect(isOpenPath(path), path).toBe(true);
    }
  });

  it("schützt alles andere", () => {
    for (const path of ["/", "/sammlung", "/profil/daten", "/api/sync", "/karte"]) {
      expect(isOpenPath(path), path).toBe(false);
    }
  });

  it("lässt sich nicht durch einen ähnlichen Anfang austricksen", () => {
    expect(isOpenPath("/datenschutz")).toBe(false);
    expect(isOpenPath("/zugangsdaten")).toBe(false);
  });
});

describe("matchesCode", () => {
  it("erkennt Gleichheit", () => {
    expect(matchesCode(CODE, CODE)).toBe(true);
  });

  it("weist Abweichungen ab", () => {
    expect(matchesCode("geheim-124", CODE)).toBe(false);
    expect(matchesCode("", CODE)).toBe(false);
    expect(matchesCode(`${CODE}x`, CODE)).toBe(false);
    expect(matchesCode(CODE.toUpperCase(), CODE)).toBe(false);
  });
});

describe("decide", () => {
  it("ist ohne gesetzten Code abgeschaltet", () => {
    expect(gate({ expectedCode: undefined })).toEqual({ action: "allow" });
    expect(gate({ expectedCode: "" })).toEqual({ action: "allow" });
    // Auch für API-Aufrufe, sonst wäre die lokale Entwicklung halb gesperrt.
    expect(gate({ expectedCode: undefined, pathname: "/api/sync" })).toEqual({ action: "allow" });
  });

  it("tauscht den Code aus der Adresse gegen ein Cookie", () => {
    expect(gate({ providedCode: CODE })).toEqual({ action: "grant" });
  });

  it("lässt mit gültigem Cookie durch", () => {
    expect(gate({ cookieCode: CODE })).toEqual({ action: "allow" });
    expect(gate({ cookieCode: CODE, pathname: "/api/sync" })).toEqual({ action: "allow" });
  });

  it("führt Seitenaufrufe ohne Zugang auf die Zugangsseite", () => {
    expect(gate()).toEqual({ action: "deny-page" });
    expect(gate({ pathname: "/sammlung" })).toEqual({ action: "deny-page" });
    expect(gate({ cookieCode: "falsch" })).toEqual({ action: "deny-page" });
  });

  it("beantwortet API-Aufrufe ohne Zugang maschinenlesbar", () => {
    // Eine Weiterleitung auf HTML wäre für den Sync-Motor nicht verwertbar.
    expect(gate({ pathname: "/api/sync" })).toEqual({ action: "deny-api" });
    expect(gate({ pathname: "/api/session", cookieCode: "falsch" })).toEqual({
      action: "deny-api",
    });
  });

  it("hält die offenen Pfade auch ohne Zugang offen", () => {
    // Ohne diese Ausnahme könnte der Service Worker die App nicht vorhalten,
    // und die Zugangsseite selbst führte in eine Schleife.
    for (const path of ["/zugang", "/sw.js", "/data/de.json", "/manifest.webmanifest"]) {
      expect(gate({ pathname: path }), path).toEqual({ action: "allow" });
    }
  });

  it("bevorzugt den Code aus der Adresse vor einem falschen Cookie", () => {
    // Wer einen frischen Link öffnet, soll hineinkommen, auch wenn im Browser
    // noch ein veraltetes Cookie liegt.
    expect(gate({ providedCode: CODE, cookieCode: "veraltet" })).toEqual({ action: "grant" });
  });

  it("lässt einen falschen Code aus der Adresse nicht durch", () => {
    expect(gate({ providedCode: "falsch" })).toEqual({ action: "deny-page" });
  });
});
