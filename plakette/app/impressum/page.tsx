import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Impressum — PLAKETTE" };

/**
 * Impressum nach § 5 DDG. Das Digitale-Dienste-Gesetz hat das TMG 2024
 * abgelöst — die Fundstelle lautet deshalb § 5 DDG, nicht § 5 TMG.
 *
 * Die Felder mit [BITTE EINTRAGEN] muss der Betreiber vor Veröffentlichung
 * füllen; ohne sie ist das Impressum unvollständig.
 */
export default function Impressum() {
  return (
    <article className="prose-plakette space-y-5 px-4 py-8">
      <Link href="/profil" className="text-sm text-[var(--fg-muted)]">
        ← Zurück
      </Link>

      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Impressum
      </h1>

      <section>
        <h2 className="mb-1 text-base font-semibold">Angaben nach § 5 DDG</h2>
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          [BITTE EINTRAGEN: Name bzw. Firma]
          <br />
          [BITTE EINTRAGEN: Straße und Hausnummer]
          <br />
          [BITTE EINTRAGEN: PLZ und Ort]
          <br />
          [BITTE EINTRAGEN: Land]
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Kontakt</h2>
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          E-Mail: [BITTE EINTRAGEN]
          <br />
          Telefon: [BITTE EINTRAGEN, sofern vorhanden]
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">
          Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
        </h2>
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          [BITTE EINTRAGEN: Name und Anschrift]
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Umsatzsteuer-Identifikationsnummer</h2>
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          [BITTE EINTRAGEN, sofern vorhanden — § 27 a UStG]
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Streitbeilegung</h2>
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer
          Verbraucherschlichtungsstelle teilzunehmen.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-base font-semibold">Datenquellen und Namensnennung</h2>
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          PLAKETTE nutzt amtliche und offen lizenzierte Daten. Herkunft, Lizenz und Stand jeder
          einzelnen Quelle stehen unter{" "}
          <Link href="/datenquellen" className="underline underline-offset-2">
            Datenquellen
          </Link>
          . Kartenflächen: svg-maps, CC BY 4.0.
        </p>
      </section>
    </article>
  );
}
