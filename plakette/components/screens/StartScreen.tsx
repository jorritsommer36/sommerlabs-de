"use client";

/**
 * Start.
 *
 * Zuerst die Antwort auf „Wie weit bin ich?“, dann was als Nächstes dran ist.
 * Alles Weitere — Abzeichen, Statistik, Einstellungen — liegt im Profil und
 * drängt sich hier nicht dazwischen.
 */
import Link from "next/link";
import { Flame, MapPin } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Plate } from "@/components/plate/Plate";
import { PercentBadge, percent } from "@/components/progress/Percent";
import { ProgressBar } from "@/components/progress/ProgressBar";
import { TripBar } from "@/components/trip/TripBar";
import { useCollectionStats, useReference, useActiveCountries } from "@/lib/collection/store";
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

  if (!reference || !stats.ready) return <SkeletonScreen />;

  const today = localDayKey(new Date());
  const todayCount = stats.recent.filter((s) => localDayKey(s.lastSeenAt) === today).length;

  const grandTotal = countries.reduce((n, c) => n + stats.perCountry[c].total, 0);
  const grandCollected = countries.reduce((n, c) => n + stats.perCountry[c].collected, 0);

  return (
    <div className="space-y-4 px-4 py-4">
      <header className="flex items-center justify-between gap-3">
        <h1
          className="text-2xl font-semibold tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          PLAKETTE
        </h1>
        <div className="flex items-center gap-1.5 rounded-full bg-[var(--bg-sunken)] px-3 py-1.5">
          <Flame
            size={16}
            aria-hidden
            className={
              stats.streak.current > 0
                ? "text-[var(--color-badge-orange)]"
                : "text-[var(--fg-subtle)]"
            }
          />
          <span className="tabular text-sm font-semibold">{stats.streak.current}</span>
          <span className="text-xs text-[var(--fg-muted)]">
            {stats.streak.current === 1 ? "Tag" : "Tage"}
          </span>
        </div>
      </header>

      <TripBar />

      {/* Die Leitzahl. Alles andere ordnet sich ihr unter. */}
      <Card>
        <div className="flex items-center gap-4">
          <PercentBadge
            collected={grandCollected}
            total={grandTotal}
            className="text-5xl font-semibold leading-none"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {grandCollected === 0 ? "Deine Sammlung wartet" : "Gesammelt"}
            </p>
            <p className="tabular text-xs text-[var(--fg-muted)]">
              {grandCollected} von {grandTotal} Zeichen
              {todayCount > 0 ? ` · heute ${todayCount}` : ""}
            </p>
            <ProgressBar
              collected={grandCollected}
              total={grandTotal}
              className="mt-2"
              label="Gesamtfortschritt"
            />
          </div>
        </div>

        {countries.length > 1 ? (
          <ul className="mt-4 space-y-2 border-t border-[var(--border)] pt-3">
            {countries.map((country) => {
              const c = stats.perCountry[country];
              const pending = reference.bundles[country].dataPending;
              return (
                <li key={country} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 truncate text-xs">{COUNTRY_LABEL[country]}</span>
                  <ProgressBar
                    collected={c.collected}
                    total={c.total}
                    size="sm"
                    className="flex-1"
                    label={COUNTRY_LABEL[country]}
                  />
                  <span className="tabular w-16 shrink-0 text-right text-xs text-[var(--fg-muted)]">
                    {pending ? "offen" : `${percent(c.collected, c.total)} % · ${c.collected}`}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}

        {stats.streak.jokersUsed > 0 ? (
          <p className="mt-3 text-center text-xs text-[var(--fg-muted)]">
            {stats.streak.jokersUsed === 1 ? "Ein Joker" : `${stats.streak.jokersUsed} Joker`}{" "}
            eingelöst — deine Serie läuft weiter.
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
          <ul className="space-y-1">
            {stats.almostDone.slice(0, 4).map((region) => (
              <li key={region.regionId}>
                <Link
                  href={`/sammlung/${encodeURIComponent(region.regionId)}?filter=missing`}
                  className="flex min-h-12 items-center gap-3 rounded-[var(--radius-card)] bg-[var(--bg-sunken)] px-3"
                >
                  <MapPin size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{region.name}</span>
                    <span className="tabular block text-xs text-[var(--fg-muted)]">
                      {percent(region.collected, region.total)} % · noch {region.missing}{" "}
                      {region.missing === 1 ? "Zeichen" : "Zeichen"}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-lg font-semibold text-[var(--color-badge-orange)]">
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
          <ul className="space-y-1">
            {stats.recent.slice(0, 6).map((s) => {
              const entry = reference.byId.get(s.plateCodeId);
              if (!entry) return null;
              return (
                <li key={s.plateCodeId}>
                  <Link
                    href={`/sammlung/zeichen/${encodeURIComponent(entry.id)}`}
                    className="flex min-h-12 items-center gap-3 rounded-[var(--radius-card)] px-1 active:bg-[var(--bg-sunken)]"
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
            Für die österreichischen Bezirkskennzeichen liegt noch keine belegte Quelle vor.
            Geraten wird nichts — sobald der Datensatz da ist, erscheinen die Zeichen hier
            automatisch.
          </p>
        </Card>
      ) : null}
    </div>
  );
}

function SkeletonScreen() {
  return (
    <div className="space-y-4 px-4 py-4" aria-busy="true" aria-label="Lädt">
      <div className="h-9 w-40 rounded-lg bg-[var(--bg-sunken)]" />
      <div className="h-32 rounded-[var(--radius-card)] bg-[var(--bg-sunken)]" />
      <div className="h-40 rounded-[var(--radius-card)] bg-[var(--bg-sunken)]" />
    </div>
  );
}
