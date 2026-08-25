"use client";

/**
 * Hintergrund-Abgleich. Läuft, wenn ein Konto besteht und Netz da ist —
 * nie blockierend, nie sichtbar, außer es gibt etwas zu melden.
 */
import { useEffect } from "react";
import { runSync } from "@/lib/sync/client";
import { useOutboxCount } from "@/lib/collection/store";

/** Ruhephase nach einer Änderung, damit eine Erfassungsserie nicht jeden Tipp sendet. */
const DEBOUNCE_MS = 4000;
const INTERVAL_MS = 5 * 60_000;

export function SyncRunner() {
  const pending = useOutboxCount();

  useEffect(() => {
    let cancelled = false;
    const attempt = () => {
      if (cancelled) return;
      void runSync();
    };

    const timer = setTimeout(attempt, pending > 0 ? DEBOUNCE_MS : 0);
    const interval = setInterval(attempt, INTERVAL_MS);
    window.addEventListener("online", attempt);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("online", attempt);
    };
  }, [pending]);

  return null;
}
