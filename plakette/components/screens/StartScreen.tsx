"use client";

/**
 * Start (Abschnitt 8): Streak, Tagesfortschritt, letzte Funde,
 * „Fast geschafft“-Regionen und die laufende Fahrt.
 */
import Link from "next/link";
import { Flame, MapPin, Route } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Plate } from "@/components/plate/Plate";
import { ProgressRing } from "@/components/progress/ProgressRing";
import { TripBar } from "@/components/trip/TripBar";
import {
  useCollectionStats,
  useReference,
  useActiveCountries,
} from "@/lib/collection/store";
import { formatDate } from "@/lib/ui/format";
import { COUNTRY_LABEL } from "@/lib/reference/types";
import { localDayKey } from "@/lib/streak";
import { useCapture } from "@/components/capture/CaptureProvider";

export function StartScreen() {
  const { data: reference, error } = useReference();
  const stats = useCollectionStats();
  const countries = useActiveCountries();
  const capture = useCapture();

  if (error) {
    return (
      <div className="px-4 py-6">
        <Card>
          <p className="text-sm">Die Referenzdaten konnten nicht geladen werden.</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">{error}</p>
        </Card>
      </div>
    );
  }

  if (!reference || !stats.ready) {
    return <SkeletonScreen />;
  }

  const today = localDayKey(new Date());
  const todayCount = stats.recent.filter((s) => localDayKey(s.lastSeenAt) === today).length;

  return (
    <div className="space-y-4 px-4 py-4">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            PLAKETTE
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {stats.total === 0
              ? "Deine Sammlung wartet."
              : `${stats.total} Zeichen · ${stats.points} Punkte`}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-[var(--bg-sunken)] px-3 py-1.5">
          <Flame
            size={16}
            aria-hidden
            className={stats.streak.current > 0 ? "text-[var(--color-badge-orange)]" : "text-[var(--fg-subtle)]"}
          />
          <span className="tabular text-sm font-semibold">{stats.streak.current}</span>
          <span className="text-xs text-[var(--fg-muted)]">
            {stats.streak.current === 1 ? "Tag" : "Tage"}
          </span>
        </div>
      </header>

      <TripBar />

      <Card>
        <CardTitle
          action={
            <span className="tabular text-xs text-[var(--fg-muted)]">
              Heute {todayCount}
            </span>
          }
        >
          Fortschritt
        </CardTitle>
        <div className="flex flex-wrap justify-around gap-4">
          {countries.map((country) => {
            const c = stats.perCountry[country];
            const pending = reference.bundles[country].dataPending;
            return (
              <ProgressRing
                key={country}
                value={c.collected}
                total={c.total}
                label={COUNTRY_LABEL[country]}
                sublabel={pending ? "Datenquelle ausstehend" : `${c.points} Punkte`}
              />
            );
          })}
        </div>
        {stats.streak.jokersUsed > 0 ? (
          <p className="mt-3 text-center text-xs text-[var(--fg-muted)]">
            {stats.streak.jokersUsed === 1 ? "Ein Joker" : `${stats.streak.jokersUsed} Joker`} eingelöst — deine Serie
            läuft weiter.
          </p>
        ) : null}
      </Card>

      {stats.almostDone.length > 0 ? (
        <Card>
          <CardTitle
            action={
              <Link href="/sammlung" className="text-xs font-medium text-[var(--accent)]">
                Alle
              </Link>
            }
          >
            Fast geschafft
          </CardTitle>
          <ul className="space-y-2">
            {stats.almostDone.slice(0, 4).map((region) => (
              <li key={region.regionId}>
                <Link
                  href={`/sammlung/${encodeURIComponent(region.regionId)}?filter=missing`}
                  className="flex items-center gap-3 rounded-[var(--radius-card)] bg-[var(--bg-sunken)] p-3"
                >
                  <MapPin size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{region.name}</span>
                    <span className="block text-xs text-[var(--fg-muted)]">
                      Noch {region.missing} {region.missing === 1 ? "Zeichen" : "Zeichen"} —{" "}
                      {region.collected} von {region.total}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-sm font-semibold text-[var(--color-badge-orange)]">
                    {region.missing}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <CardTitle>Zuletzt erfasst</CardTitle>
        {stats.recent.length === 0 ? (
          <EmptyState
            text="Noch nichts erfasst. Tipp zwei Buchstaben ein — probier HH."
            action={
              <Button variant="primary" onClick={() => capture.open("HH")}>
                Loslegen
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {stats.recent.slice(0, 6).map((s) => {
              const entry = reference.byId.get(s.plateCodeId);
              if (!entry) return null;
              return (
                <li key={s.plateCodeId}>
                  <Link
                    href={`/sammlung/zeichen/${encodeURIComponent(entry.id)}`}
                    className="flex items-center gap-3"
                  >
                    <Plate
                      code={entry.code}
                      country={entry.country}
                      size="sm"
                      label={`Kennzeichen ${entry.code.split("").join(" ")}, ${entry.authority}, gesammelt`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{entry.authority}</span>
                      <span className="block text-xs text-[var(--fg-muted)]">
                        {formatDate(s.lastSeenAt)}
                        {s.seenCount > 1 ? ` · ${s.seenCount}×` : ""}
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-xs text-[var(--fg-subtle)]">
                      {entry.points} P
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {reference.bundles.AT.dataPending && countries.includes("AT") ? (
        <Card className="border-dashed">
          <p className="text-sm font-medium">Österreich: Datenquelle ausstehend</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
            Für die österreichischen Bezirkskennzeichen liegt noch keine belegte, maschinell
            verwertbare Quelle vor. Geraten wird nichts — sobald der Datensatz vorliegt, erscheinen
            die Zeichen hier automatisch.
          </p>
          <Link
            href="/datenquellen"
            className="mt-2 inline-block text-xs font-medium text-[var(--accent)]"
          >
            Datenquellen ansehen
          </Link>
        </Card>
      ) : null}
    </div>
  );
}

function SkeletonScreen() {
  return (
    <div className="space-y-4 px-4 py-4" aria-busy="true" aria-label="Lädt">
      <div className="h-9 w-40 rounded-lg bg-[var(--bg-sunken)]" />
      <div className="h-44 rounded-[var(--radius-card)] bg-[var(--bg-sunken)]" />
      <div className="h-32 rounded-[var(--radius-card)] bg-[var(--bg-sunken)]" />
    </div>
  );
}
