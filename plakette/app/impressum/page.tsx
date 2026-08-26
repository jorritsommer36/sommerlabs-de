import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Impressum — PLAKETTE" };

/**
 * Impressum.
 *
 * PLAKETTE läuft derzeit als geschlossene Beta in einem kleinen, privaten
 * Kreis und ist kein öffentlich zugänglicher digitaler Dienst. Die Angaben
 * stehen deshalb als klar gekennzeichneter Platzhalter — sichtbar unfertig,
 * damit niemand sie für vollständig hält.
 *
 * Vor einer öffentlichen Veröffentlichung sind die Felder nach § 5 DDG zu
 * füllen; das Digitale-Dienste-Gesetz hat das TMG 2024 abgelöst, die
 * Fundstelle lautet daher nicht mehr § 5 TMG.
 */
export default function Impressum() {
  return (
    <article className="space-y-5 px-4 py-8">
      <Link href="/profil" className="text-sm text-[var(--fg-muted)]">
        ← Zurück
      </Link>

      <h1
        className="text-2xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Impressum
      </h1>

      <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-sunken)] p-4">
        <p className="text-sm font-medium">Platzhalter — geschlossene Beta</p>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
          PLAKETTE ist derzeit nicht öffentlich zugänglich, sondern läuft als geschlossene Beta in
          einem kleinen privaten Kreis. Ein vollständiges Impressum wird ergänzt, bevor die App
          öffentlich erreichbar ist.
        </p>
      </div>

      <Section title="Angaben nach § 5 DDG">
        <Placeholder>Name bzw. Firma</Placeholder>
        <Placeholder>Straße und Hausnummer</Placeholder>
        <Placeholder>Postleitzahl und Ort</Placeholder>
        <Placeholder>Land</Placeholder>
      </Section>

      <Section title="Kontakt">
        <Placeholder>E-Mail-Adresse</Placeholder>
        <Placeholder>Telefonnummer, sofern vorhanden</Placeholder>
      </Section>

      <Section title="Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV">
        <Placeholder>Name und Anschrift</Placeholder>
      </Section>

      <Section title="Umsatzsteuer-Identifikationsnummer">
        <Placeholder>USt-IdNr. nach § 27 a UStG, sofern vorhanden</Placeholder>
      </Section>

      <Section title="Streitbeilegung">
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer
          Verbraucherschlichtungsstelle teilzunehmen.
        </p>
      </Section>

      <Section title="Datenquellen und Namensnennung">
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          PLAKETTE nutzt amtliche und offen lizenzierte Daten. Herkunft, Lizenz und Stand jeder
          einzelnen Quelle stehen unter{" "}
          <Link href="/datenquellen" className="underline underline-offset-2">
            Datenquellen
          </Link>
          . Kartenflächen: svg-maps, CC BY 4.0.
        </p>
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

/** Sichtbar leer statt scheinbar gefüllt. */
function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-[var(--fg-subtle)]">
      <span className="mr-2 inline-block h-3 w-3 rounded-sm border border-dashed border-[var(--border-strong)] align-middle" />
      {children}
    </p>
  );
}
