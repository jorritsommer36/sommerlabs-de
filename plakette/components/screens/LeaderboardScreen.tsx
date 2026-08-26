"use client";

/**
 * Rangliste (F-19). Ohne Zustimmung und ohne Konto zeigt der Bildschirm
 * genau das — und sonst nichts.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AccountPanel } from "@/components/account/AccountPanel";
import { useAccount } from "@/lib/account/use-account";
import { useActiveCountries } from "@/lib/collection/store";
import { COUNTRY_LABEL, type Country } from "@/lib/reference/types";
import { cn } from "@/lib/ui/cn";

interface Entry {
  rank: number;
  handle: string;
  score: number;
  plateCount: number;
  isOwn: boolean;
}

export function LeaderboardScreen() {
  const account = useAccount();
  const countries = useActiveCountries();
  const [country, setCountry] = useState<Country>(countries[0] ?? "DE");
  const [scope, setScope] = useState<"week" | "alltime">("week");
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    if (!account.optIn) return;
    let cancelled = false;
    setEntries(null);
    fetch(`/api/leaderboard?country=${country}&scope=${scope}`)
      .then((r) => r.json())
      .then((data: { entries?: Entry[] }) => {
        if (!cancelled) setEntries(data.entries ?? []);
      })
      .catch(() => {
        if (!cancelled) setEntries([]);
      });
    return () => {
      cancelled = true;
    };
  }, [country, scope, account.optIn]);

  return (
    <div className="space-y-4 px-4 py-4">
      <Link href="/profil" className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]">
        <ChevronLeft size={18} aria-hidden />
        Profil
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Rangliste
      </h1>

      {!account.configured ? (
        <Card>
          <p className="text-sm">Für diese Installation ist kein Server eingerichtet.</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
            Deine Sammlung bleibt vollständig auf dem Gerät. Rangliste, Freunde und Sync brauchen
            eine Datenbank — die Anleitung dazu steht in der Projektdokumentation unter
            „Deployment“.
          </p>
        </Card>
      ) : !account.account ? (
        <>
          <Card>
            <p className="text-sm">
              Deine Sammlung bleibt auf dem Gerät. Für die Rangliste brauchst du ein Konto.
            </p>
          </Card>
          <AccountPanel />
        </>
      ) : !account.optIn ? (
        <Card>
          <CardTitle>Zustimmung nötig</CardTitle>
          <p className="mb-3 text-xs leading-relaxed text-[var(--fg-muted)]">
            Ohne aktive Zustimmung verlässt kein Byte deiner Sammlung dieses Gerät. Mit der
            Zustimmung überträgt PLAKETTE die Anzahl deiner Zeichen je Land — Einwilligung nach
            Art. 6 Abs. 1 lit. a DSGVO, jederzeit widerrufbar. Ein Widerruf löscht deine Einträge
            sofort.
          </p>
          <Button variant="primary" className="w-full" onClick={() => void account.setOptIn(true)}>
            Zustimmen und teilnehmen
          </Button>
        </Card>
      ) : (
        <>
          {countries.length > 1 ? (
            <div className="flex gap-2">
              {countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountry(c)}
                  aria-pressed={country === c}
                  className={cn(
                    "min-h-11 flex-1 rounded-full border text-sm",
                    country === c
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
                  )}
                >
                  {COUNTRY_LABEL[c]}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex gap-2" role="tablist" aria-label="Zeitraum">
            {(["week", "alltime"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={scope === s}
                onClick={() => setScope(s)}
                className={cn(
                  "min-h-11 flex-1 rounded-full border text-sm",
                  scope === s
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
                )}
              >
                {s === "week" ? "Diese Woche" : "Gesamt"}
              </button>
            ))}
          </div>

          <Card>
            <CardTitle>{scope === "week" ? "Diese Woche" : "Gesamtliste"}</CardTitle>
            {entries === null ? (
              <p className="text-sm text-[var(--fg-muted)]">Lädt …</p>
            ) : entries.length === 0 ? (
              <EmptyState
                text={
                  scope === "week"
                    ? "Noch keine Einträge in dieser Woche. Der erste Fund bringt dich auf die Liste."
                    : "Noch keine Einträge. Der erste Fund bringt dich auf die Liste."
                }
              />
            ) : (
              <ol className="space-y-1">
                {entries.map((e) => (
                  <li
                    key={`${e.rank}-${e.handle}`}
                    className={cn(
                      "flex items-center gap-3 rounded-[var(--radius-card)] px-2 py-2",
                      e.isOwn && "bg-[var(--accent)]/10",
                    )}
                  >
                    <span className="tabular w-7 shrink-0 text-right text-sm font-semibold">{e.rank}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{e.handle}</span>
                    <span className="tabular shrink-0 text-sm text-[var(--fg-muted)]">
                      {e.plateCount} {scope === "week" ? "neu" : "Zeichen"}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Button
            variant="ghost"
            className="w-full text-[var(--color-stamp-red)]"
            onClick={() => void account.setOptIn(false)}
          >
            Zustimmung widerrufen und Einträge löschen
          </Button>
        </>
      )}
    </div>
  );
}
