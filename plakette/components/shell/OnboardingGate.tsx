"use client";

/**
 * Onboarding (F-21): drei Bildschirme, kein Konto, keine Berechtigungen.
 * Erklärt zusätzlich die italienische Besonderheit — ohne diesen Hinweis
 * wirkt die Sammlung dort kaputt.
 */
import { useEffect, useState } from "react";
import { Share, SquarePlus } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Plate } from "@/components/plate/Plate";
import { useSettings } from "@/lib/settings/use-settings";
import { COUNTRY_LABEL, type Country } from "@/lib/reference/types";
import { useReference } from "@/lib/collection/store";
import { cn } from "@/lib/ui/cn";

export function OnboardingGate() {
  const [settings, patch] = useSettings();
  const [step, setStep] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { data: reference } = useReference();

  // Erst nach dem Einhängen entscheiden: Vor der Hydration liefert der
  // Einstellungs-Store die Standardwerte. Ein Effekt, der nur öffnet, hätte
  // das Onboarding auch Rückkehrern gezeigt — und nie wieder geschlossen.
  useEffect(() => setMounted(true), []);

  const open = mounted && !settings.onboardingDone && !dismissed;

  const toggle = (country: Country) => {
    const next = settings.countries.includes(country)
      ? settings.countries.filter((c) => c !== country)
      : [...settings.countries, country];
    patch({ countries: next.length ? next : [country] });
  };

  const finish = () => {
    setDismissed(true);
    patch({ onboardingDone: true });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) finish();
      }}
      title={["Willkommen bei PLAKETTE", "Welche Länder sammelst du?", "Auf den Home-Bildschirm"][step]!}
      footer={
        <div className="flex gap-2">
          {step > 0 ? (
            <Button className="flex-1" onClick={() => setStep(step - 1)}>
              Zurück
            </Button>
          ) : null}
          <Button
            variant="primary"
            className="flex-[2]"
            onClick={() => (step < 2 ? setStep(step + 1) : finish())}
          >
            {step < 2 ? "Weiter" : "Los geht’s"}
          </Button>
        </div>
      }
    >
      {step === 0 ? (
        <div className="space-y-4 pb-2">
          <div className="flex gap-2">
            <Plate code="HH" country="DE" size="lg" />
            <Plate code="W" country="AT" size="lg" dim />
            <Plate code="MI" country="IT" size="lg" dim />
          </div>
          <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
            Du siehst ein Kennzeichen, tippst zwei Buchstaben und weißt sofort, ob es neu für dich
            ist. Alles bleibt auf deinem Gerät, auch ohne Netz. Ein Konto brauchst du nicht.
          </p>
          <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
            Gespeichert wird ausschließlich das Unterscheidungszeichen — nie ein vollständiges
            Kennzeichen.
          </p>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-3 pb-2">
          {(["DE", "AT", "IT"] as const).map((country) => {
            const active = settings.countries.includes(country);
            const pending = reference?.bundles[country].dataPending ?? false;
            return (
              <button
                key={country}
                type="button"
                onClick={() => toggle(country)}
                aria-pressed={active}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[var(--radius-card)] border p-3 text-left",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)]/8"
                    : "border-[var(--border)] bg-[var(--bg-sunken)]",
                )}
              >
                <Plate
                  code={country === "DE" ? "B" : country === "AT" ? "W" : "RM"}
                  country={country}
                  size="md"
                  dim={!active}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{COUNTRY_LABEL[country]}</span>
                  <span className="block text-xs text-[var(--fg-muted)]">
                    {pending
                      ? "Datenquelle ausstehend"
                      : `${reference?.bundles[country].codes.length ?? 0} Unterscheidungszeichen`}
                  </span>
                </span>
              </button>
            );
          })}
          {settings.countries.includes("IT") ? (
            <p className="rounded-[var(--radius-card)] bg-[var(--bg-sunken)] p-3 text-xs leading-relaxed text-[var(--fg-muted)]">
              In Italien steht die Provinz-Sigla seit 1999 wieder im blauen Feld rechts, ist aber
              nicht verpflichtend. Fahrzeuge ohne Sigla sind völlig normal — deine Sammlung ist
              also nicht kaputt, wenn du seltener fündig wirst.
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4 pb-2">
          <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
            Zum Home-Bildschirm hinzufügen — so bleibt deine Sammlung dauerhaft gesichert.
          </p>
          <ol className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--bg-sunken)] text-xs font-semibold">
                1
              </span>
              <span className="flex items-center gap-1.5">
                In Safari auf <Share size={16} aria-label="Teilen" className="inline" /> tippen
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--bg-sunken)] text-xs font-semibold">
                2
              </span>
              <span className="flex items-center gap-1.5">
                <SquarePlus size={16} aria-hidden className="inline" /> „Zum Home-Bildschirm“ wählen
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--bg-sunken)] text-xs font-semibold">
                3
              </span>
              <span>Bestätigen — fertig.</span>
            </li>
          </ol>
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            Der Grund: Safari räumt den Speicher von Websites, die nicht auf dem Home-Bildschirm
            liegen, nach längerer Inaktivität ab. Installiert bleibt die Sammlung erhalten. Ein
            Export ist trotzdem eine gute Gewohnheit — du findest ihn im Profil unter Daten.
          </p>
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            Tipp: Lege zusätzlich <span className="font-mono">/erfassen</span> als zweites Icon ab —
            damit startest du direkt im Eingabefeld.
          </p>
        </div>
      ) : null}
    </Sheet>
  );
}
