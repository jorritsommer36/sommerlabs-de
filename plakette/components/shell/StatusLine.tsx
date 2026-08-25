"use client";

/**
 * Statuszeile (F-28). Dezent, nie blockierend: sie meldet nur, wenn etwas
 * mitzuteilen ist — Offline-Betrieb, ausstehende Änderungen, oder die
 * Erinnerung, die Sammlung zu sichern.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudOff, Download } from "lucide-react";
import { useOutboxCount, useSightings } from "@/lib/collection/store";
import { useSettings } from "@/lib/settings/use-settings";

const REMINDER_AFTER = 100;
const REMINDER_INTERVAL_MS = 7 * 24 * 3600 * 1000;

export function StatusLine() {
  const [online, setOnline] = useState(true);
  const pending = useOutboxCount();
  const sightings = useSightings();
  const [settings, patch] = useSettings();

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const total = sightings?.length ?? 0;
  const lastReminder = settings.lastExportReminder ? new Date(settings.lastExportReminder).getTime() : 0;
  const showExportReminder =
    total >= REMINDER_AFTER && Date.now() - lastReminder > REMINDER_INTERVAL_MS;

  if (!online) {
    return (
      <div className="flex items-center justify-center gap-2 bg-[var(--bg-sunken)] px-4 py-1.5 text-xs text-[var(--fg-muted)] pt-safe">
        <CloudOff size={14} aria-hidden />
        {pending > 0
          ? `Offline — ${pending} ${pending === 1 ? "Änderung wird" : "Änderungen werden"} später übertragen.`
          : "Offline — die Sammlung funktioniert weiter."}
      </div>
    );
  }

  if (showExportReminder) {
    return (
      <div className="flex items-center justify-center gap-2 bg-[var(--bg-sunken)] px-4 py-1.5 text-xs pt-safe">
        <Download size={14} aria-hidden className="text-[var(--fg-muted)]" />
        <Link href="/profil/daten" className="font-medium underline underline-offset-2">
          {total} Funde — jetzt sichern
        </Link>
        <button
          type="button"
          className="ml-1 text-[var(--fg-subtle)]"
          onClick={() => patch({ lastExportReminder: new Date().toISOString() })}
        >
          Später
        </button>
      </div>
    );
  }

  return <div className="pt-safe" />;
}
