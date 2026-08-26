import { describe, expect, it } from "vitest";
import { generateFriendCode, isHandleAllowed, normalizeFriendCode, weekStart } from "@/lib/api/handles";

describe("isHandleAllowed", () => {
  it("lässt gewöhnliche Namen durch", () => {
    expect(isHandleAllowed("kennzeichenjaeger")).toBe(true);
    expect(isHandleAllowed("jo_77")).toBe(true);
  });

  it("blockt amtlich klingende und beleidigende Namen", () => {
    expect(isHandleAllowed("admin")).toBe(false);
    expect(isHandleAllowed("Moderator")).toBe(false);
    expect(isHandleAllowed("a_d_m_i_n")).toBe(false);
  });
});

describe("generateFriendCode", () => {
  it("hat acht Stellen aus Crockford-Base32", () => {
    const code = generateFriendCode();
    expect(code).toHaveLength(8);
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
  });

  it("enthält keine leicht verwechselbaren Zeichen", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateFriendCode()).not.toMatch(/[ILOU]/);
    }
  });
});

describe("normalizeFriendCode", () => {
  it("räumt Eingaben auf und ersetzt Verwechslungen", () => {
    expect(normalizeFriendCode("abcd-1234")).toBe("ABCD1234");
    expect(normalizeFriendCode("IL0U5678")).toBe("110V5678");
  });

  it("kürzt auf acht Stellen", () => {
    expect(normalizeFriendCode("ABCDEFGHIJ")).toHaveLength(8);
  });
});

describe("weekStart", () => {
  it("liefert den Montag der laufenden Woche", () => {
    // 2026-03-18 ist ein Mittwoch.
    expect(weekStart(new Date("2026-03-18T12:00:00Z"))).toBe("2026-03-16");
  });

  it("behandelt den Sonntag als Ende der Woche", () => {
    expect(weekStart(new Date("2026-03-22T12:00:00Z"))).toBe("2026-03-16");
  });

  it("gibt am Montag den Tag selbst zurück", () => {
    expect(weekStart(new Date("2026-03-16T00:30:00Z"))).toBe("2026-03-16");
  });
});
