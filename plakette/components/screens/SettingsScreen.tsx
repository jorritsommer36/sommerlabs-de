"use client";

/**
 * Einstellungen (F-22). Alles, was Daten nach außen tragen könnte, ist
 * standardmäßig aus und wird beim Einschalten erklärt.
 */
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Plate } from "@/components/plate/Plate";
import { useSettings } from "@/lib/settings/use-settings";
import { useReference } from "@/lib/collection/store";
import { COUNTRY_LABEL, type Country } from "@/lib/reference/types";
import { cn } from "@/lib/ui/cn";
import type { ThemeSetting } from "@/lib/settings";

export function SettingsScreen() {
  const [settings, patch] = useSettings();
  const { data: reference } = useReference();

  const setTheme = (theme: ThemeSetting) => {
    patch({ theme });
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  };

  const toggleCountry = (country: Country) => {
    const next = settings.countries.includes(country)
      ? settings.countries.filter((c) => c !== country)
      : [...settings.countries, country];
    patch({ countries: next.length ? next : [country] });
  };

  return (
    <div className="space-y-4 px-4 py-4">
      <Link href="/profil" className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]">
        <ChevronLeft size={18} aria-hidden />
        Profil
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Einstellungen
      </h1>

      <Card>
        <CardTitle>Länder</CardTitle>
        <div className="space-y-2">
          {(["DE", "AT", "IT"] as const).map((country) => (
            <button
              key={country}
              type="button"
              onClick={() => toggleCountry(country)}
              aria-pressed={settings.countries.includes(country)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-card)] border p-3 text-left",
                settings.countries.includes(country)
                  ? "border-[var(--accent)] bg-[var(--accent)]/8"
                  : "border-[var(--border)] bg-[var(--bg-sunken)]",
              )}
            >
              <Plate
                code={country === "DE" ? "B" : country === "AT" ? "W" : "RM"}
                country={country}
                size="sm"
                dim={!settings.countries.includes(country)}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{COUNTRY_LABEL[country]}</span>
                <span className="block text-xs text-[var(--fg-muted)]">
                  {reference?.bundles[country].dataPending
                    ? "Datenquelle ausstehend"
                    : `${reference?.bundles[country].codes.length ?? 0} Unterscheidungszeichen`}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Darstellung</CardTitle>
        <div className="flex gap-2" role="group" aria-label="Farbschema">
          {(["system", "light", "dark"] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => setTheme(theme)}
              aria-pressed={settings.theme === theme}
              className={cn(
                "min-h-11 flex-1 rounded-[var(--radius-card)] border text-sm",
                settings.theme === theme
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border-[var(--border)] bg-[var(--bg-sunken)] text-[var(--fg-muted)]",
              )}
            >
              {theme === "system" ? "System" : theme === "light" ? "Hell" : "Dunkel"}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>Rückmeldung</CardTitle>
        <Toggle
          label="Ton beim Erfassen"
          hint="Kurzer Ton bei neuem und bekanntem Fund."
          checked={settings.sound}
          onChange={(v) => patch({ sound: v })}
        />
        <Toggle
          label="Vibration"
          hint="Wo das Gerät es unterstützt. Safari auf dem iPhone bietet keine Vibration — dort bleibt es bei Farbe und Bewegung."
          checked={settings.haptics}
          onChange={(v) => patch({ haptics: v })}
        />
      </Card>

      <Card>
        <CardTitle>Datenschutz</CardTitle>
        <Toggle
          label="Fotobeleg"
          hint="Bilder bleiben ausschließlich auf diesem Gerät, werden auf 1024 px verkleinert und niemals übertragen."
          checked={settings.photos}
          onChange={(v) => patch({ photos: v })}
        />
        <Toggle
          label="Standort speichern"
          hint="Speichert je Fund einen groben Ort (zwei Nachkommastellen, rund ein Kilometer). Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO, jederzeit widerrufbar."
          checked={settings.location}
          onChange={(v) => patch({ location: v })}
        />
        <Toggle
          label="Rangliste"
          hint="Ohne aktive Zustimmung verlässt kein Byte deiner Sammlung dieses Gerät. Für die Rangliste brauchst du zusätzlich ein Konto."
          checked={settings.leaderboard}
          onChange={(v) => patch({ leaderboard: v })}
        />
      </Card>

      <Card className="p-0">
        <ul>
          {[
            { href: "/profil/daten", label: "Daten exportieren, importieren, löschen" },
            { href: "/datenquellen", label: "Datenquellen und Stand" },
            { href: "/impressum", label: "Impressum" },
            { href: "/datenschutz", label: "Datenschutzerklärung" },
          ].map((item, i) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-14 items-center px-4 text-sm",
                  i > 0 && "border-t border-[var(--border)]",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-start gap-3 border-b border-[var(--border)] py-3 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs leading-relaxed text-[var(--fg-muted)]">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-6 shrink-0 accent-[var(--accent)]"
      />
    </label>
  );
}
