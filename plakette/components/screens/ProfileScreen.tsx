"use client";

/**
 * Profil (Abschnitt 8): Fortschritt, Abzeichen, Statistik, Leaderboard,
 * Freunde, Einstellungen.
 */
import Link from "next/link";
import { ChevronRight, Database, Download, Settings, Trophy, Users } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/Card";
import { CountryProgress } from "@/components/progress/CountryProgress";
import { PercentBadge } from "@/components/progress/Percent";
import { ProgressBar } from "@/components/progress/ProgressBar";
import { BadgeGrid } from "@/components/progress/BadgeGrid";
import { StatsPanel } from "@/components/progress/StatsPanel";
import { useActiveCountries, useCollectionStats, useReference } from "@/lib/collection/store";
import { useBadges } from "@/lib/badges/use-badges";

const LINKS = [
  { href: "/profil/rangliste", label: "Rangliste", icon: Trophy, hint: "Opt-in, Konto nötig" },
  { href: "/profil/freunde", label: "Freunde", icon: Users, hint: "Vergleichen" },
  { href: "/profil/daten", label: "Daten", icon: Download, hint: "Export, Import, Papierkorb" },
  { href: "/profil/einstellungen", label: "Einstellungen", icon: Settings, hint: "Länder, Darstellung, Datenschutz" },
  { href: "/datenquellen", label: "Datenquellen", icon: Database, hint: "Herkunft und Stand" },
] as const;

export function ProfileScreen() {
  const { data: reference } = useReference();
  const stats = useCollectionStats();
  const countries = useActiveCountries();
  const badges = useBadges();

  if (!reference || !stats.ready) {
    return <div className="px-4 py-6 text-sm text-[var(--fg-muted)]">Lädt …</div>;
  }

  const earned = badges.filter((b) => b.progress.earned).length;
  const grandTotal = countries.reduce((n, c) => n + stats.perCountry[c].total, 0);
  const grandCollected = countries.reduce((n, c) => n + stats.perCountry[c].collected, 0);

  return (
    <div className="space-y-4 px-4 py-4">
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Profil
      </h1>

      <Card>
        <CardTitle
          action={<span className="tabular text-xs text-[var(--fg-muted)]">{stats.points} Punkte</span>}
        >
          Fortschritt
        </CardTitle>

        <div className="mb-4 flex items-center gap-4">
          <PercentBadge
            collected={grandCollected}
            total={grandTotal}
            className="text-5xl font-semibold leading-none"
          />
          <div className="min-w-0 flex-1">
            <p className="tabular text-xs text-[var(--fg-muted)]">
              {grandCollected} von {grandTotal} Zeichen
            </p>
            <ProgressBar
              collected={grandCollected}
              total={grandTotal}
              className="mt-2"
              label="Gesamtfortschritt"
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-[var(--border)] pt-3">
          {countries.map((country) => (
            <CountryProgress
              key={country}
              country={country}
              collected={stats.perCountry[country].collected}
              total={stats.perCountry[country].total}
              regions={stats.regions.filter((r) => r.country === country)}
              showRegions={false}
              dataPending={reference.bundles[country].dataPending}
            />
          ))}
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-3 text-center">
          <Stat label="Serie" value={`${stats.streak.current}`} hint={`Bestwert ${stats.streak.best}`} />
          <Stat
            label="Länder"
            value={`${countries.filter((c) => stats.perCountry[c].collected > 0).length}`}
            hint={`von ${countries.length}`}
          />
          <Stat label="Abzeichen" value={`${earned}`} hint={`von ${badges.length}`} />
        </dl>
        {stats.activeRegion ? (
          <p className="mt-3 text-center text-xs text-[var(--fg-muted)]">
            Aktivste Region der letzten 30 Tage: {stats.activeRegion.name}
          </p>
        ) : null}
      </Card>

      <Card>
        <CardTitle action={<span className="tabular text-xs text-[var(--fg-muted)]">{earned} / {badges.length}</span>}>
          Abzeichen
        </CardTitle>
        <BadgeGrid badges={badges} />
      </Card>

      <StatsPanel />

      <Card className="p-0">
        <ul>
          {LINKS.map(({ href, label, icon: Icon, hint }, i) => (
            <li key={href}>
              <Link
                href={href}
                className={`flex min-h-14 items-center gap-3 px-4 ${i > 0 ? "border-t border-[var(--border)]" : ""}`}
              >
                <Icon size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block truncate text-xs text-[var(--fg-muted)]">{hint}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-[var(--fg-subtle)]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <nav className="flex justify-center gap-4 pb-2 text-xs text-[var(--fg-muted)]">
        <Link href="/impressum" className="underline underline-offset-2">
          Impressum
        </Link>
        <Link href="/datenschutz" className="underline underline-offset-2">
          Datenschutz
        </Link>
        <Link href="/datenquellen" className="underline underline-offset-2">
          Datenquellen
        </Link>
      </nav>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div>
      <dt className="text-xs text-[var(--fg-muted)]">{label}</dt>
      <dd className="tabular text-lg font-semibold" style={{ fontFamily: "var(--font-display)" }}>
        {value}
      </dd>
      <dd className="text-[0.625rem] text-[var(--fg-subtle)]">{hint}</dd>
    </div>
  );
}
