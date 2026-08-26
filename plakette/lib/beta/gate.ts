/**
 * Entscheidungslogik der Zugangsschranke, getrennt von Next.js.
 *
 * Die Schranke ist die einzige Stelle, die zwischen „darf hinein“ und „darf
 * nicht“ unterscheidet. Sie gehört deshalb prüfbar in eine reine Funktion und
 * nicht in eine Middleware, die sich nur im laufenden Server beobachten lässt.
 */

/**
 * Öffentlich, weil ohne diese Pfade weder Installation noch Offline-Betrieb
 * funktionieren — und weil keiner davon Nutzerdaten trägt.
 */
export const OPEN_PATHS = [
  "/zugang",
  "/manifest.webmanifest",
  "/sw.js",
  "/robots.txt",
  "/favicon.ico",
] as const;

export const OPEN_PREFIXES = ["/_next/", "/icons/", "/data/", "/swe-worker-"] as const;

export function isOpenPath(pathname: string): boolean {
  if ((OPEN_PATHS as readonly string[]).includes(pathname)) return true;
  return OPEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Vergleich in konstanter Zeit. Bei einem Zugangscode für vier Leute ist das
 * eher Sorgfalt als Notwendigkeit, kostet aber nichts.
 */
export function matchesCode(provided: string, expected: string): boolean {
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < provided.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export type GateDecision =
  | { action: "allow" }
  /** Code stimmt: Cookie setzen und die Adresse ohne Code neu laden. */
  | { action: "grant" }
  /** API-Aufruf ohne Zugang: maschinenlesbare Absage statt HTML. */
  | { action: "deny-api" }
  /** Seitenaufruf ohne Zugang: auf die Zugangsseite führen. */
  | { action: "deny-page" };

export interface GateInput {
  pathname: string;
  /** Wert des Zugangsparameters aus der Adresse, falls vorhanden. */
  providedCode: string | null;
  /** Wert des Zugangscookies, falls vorhanden. */
  cookieCode: string | null;
  /** Erwarteter Code; leer oder undefined schaltet die Schranke ab. */
  expectedCode: string | undefined;
}

export function decide({
  pathname,
  providedCode,
  cookieCode,
  expectedCode,
}: GateInput): GateDecision {
  // Ohne gesetzten Code ist die Schranke aus. Das ist Absicht: Die lokale
  // Entwicklung soll nicht daran hängen, und ein vergessenes Geheimnis darf
  // die App nicht unbenutzbar machen.
  if (!expectedCode) return { action: "allow" };
  if (isOpenPath(pathname)) return { action: "allow" };

  if (providedCode !== null && matchesCode(providedCode, expectedCode)) {
    return { action: "grant" };
  }
  if (cookieCode !== null && matchesCode(cookieCode, expectedCode)) {
    return { action: "allow" };
  }

  return pathname.startsWith("/api/") ? { action: "deny-api" } : { action: "deny-page" };
}

export const BETA_COOKIE = "plakette_beta";
export const BETA_PARAM = "zugang";
