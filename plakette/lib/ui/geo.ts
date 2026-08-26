"use client";

/**
 * Grobe Ortsbestimmung für die Erfassung (F-14, Abschnitt 18 Nr. 4).
 *
 * Wird nur aufgerufen, wenn der Nutzer die Standortnutzung ausdrücklich
 * eingeschaltet hat. Der Wert wird erst beim Speichern auf zwei
 * Nachkommastellen gerundet — hier bleibt er unverändert, damit die Rundung
 * an genau einer Stelle steht und testbar ist.
 *
 * Die Abfrage darf den Erfassungsmoment nicht aufhalten: Sie läuft mit kurzem
 * Zeitlimit und liefert im Zweifel nichts.
 */
const TIMEOUT_MS = 2500;

export async function coarsePosition(): Promise<{ lat: number; lon: number } | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return null;

  return new Promise((resolve) => {
    let settled = false;
    const done = (value: { lat: number; lon: number } | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const timer = setTimeout(() => done(null), TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timer);
        done({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      () => {
        clearTimeout(timer);
        done(null);
      },
      { enableHighAccuracy: false, timeout: TIMEOUT_MS, maximumAge: 5 * 60_000 },
    );
  });
}
