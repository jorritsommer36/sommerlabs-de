import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Datenschutz — PLAKETTE" };

/**
 * Datenschutzerklärung nach Art. 13 DSGVO.
 *
 * Der tragende Punkt steht bewusst ganz oben: Kfz-Kennzeichen sind
 * personenbezogene Daten, weil sich über Zusatzwissen ein Halter zuordnen
 * lässt. PLAKETTE speichert deshalb ausschließlich das Unterscheidungszeichen
 * und niemals die Erkennungsnummer.
 */
export default function Datenschutz() {
  return (
    <article className="space-y-6 px-4 py-8">
      <Link href="/profil" className="text-sm text-[var(--fg-muted)]">
        ← Zurück
      </Link>

      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Datenschutzerklärung
      </h1>

      <Section title="Das Wichtigste zuerst">
        <p>
          Kfz-Kennzeichen sind personenbezogene Daten: Mit Zusatzwissen lässt sich ein Halter
          zuordnen. PLAKETTE speichert deshalb ausschließlich das Unterscheidungszeichen — also den
          Ortsteil wie „HH“ — und niemals die Erkennungsnummer. Gibst du ein vollständiges
          Kennzeichen ein, wird der Rest bereits auf deinem Gerät verworfen, bevor irgendetwas
          gespeichert wird. Ein Feld für die Erkennungsnummer existiert weder in der App noch in
          der Datenbank.
        </p>
      </Section>

      <Section title="Geschlossene Beta">
        <p>
          PLAKETTE ist derzeit nicht öffentlich zugänglich, sondern läuft als geschlossene Beta in
          einem kleinen privaten Kreis. Die Angaben zum Verantwortlichen werden ergänzt, bevor die
          App öffentlich erreichbar ist.
        </p>
      </Section>

      <Section title="Verantwortlicher">
        <p>
          Die Angaben stehen noch aus — siehe{" "}
          <Link href="/impressum" className="underline underline-offset-2">
            Impressum
          </Link>
          .
        </p>
      </Section>

      <Section title="Verarbeitung ohne Konto">
        <p>
          Ohne Konto verlässt kein Byte deiner Sammlung dein Gerät. Sie liegt in der lokalen
          Datenbank deines Browsers (IndexedDB); Einstellungen und eine zufällige Geräte-Kennung
          liegen im lokalen Speicher. Es findet keine Übertragung an uns statt.
        </p>
      </Section>

      <Section title="Verarbeitung mit Konto">
        <p>
          Legst du ein Konto an, verarbeiten wir: eine zufällige Nutzerkennung, die öffentlichen
          Daten deines Passkeys, den Hash deines Wiederherstellungscodes, deine gesammelten
          Unterscheidungszeichen mit Zeitpunkt und Zähler, deine Notizen, deine Fahrten sowie
          — falls du sie aktivierst — einen groben Ort je Fund.
        </p>
        <p>
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO: Die Verarbeitung ist zur Erfüllung des
          Nutzungsvertrags erforderlich, denn ohne sie gäbe es weder Sicherung noch Abgleich
          zwischen Geräten.
        </p>
      </Section>

      <Section title="Einwilligungen">
        <p>
          Auf Grundlage deiner Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO verarbeiten wir
          zusätzlich:
        </p>
        <ul className="ml-4 list-disc space-y-1">
          <li>
            <strong>Rangliste:</strong> Anzahl deiner Zeichen je Land und dein selbst gewählter
            Anzeigename. Ein Klarname ist nicht erforderlich.
          </li>
          <li>
            <strong>Standort:</strong> ein grober Ort je Fund, gerundet auf zwei Nachkommastellen —
            das entspricht etwa einem Kilometer.
          </li>
        </ul>
        <p>
          Beide Einwilligungen sind freiwillig und jederzeit widerrufbar; der Widerruf wirkt für die
          Zukunft. Ein Widerruf der Ranglisten-Einwilligung löscht deine Ranglisteneinträge sofort.
        </p>
      </Section>

      <Section title="Fotobelege">
        <p>
          Fotobelege sind standardmäßig ausgeschaltet. Aktivierst du sie, bleiben die Bilder
          ausschließlich auf deinem Gerät, werden auf höchstens 1024 Pixel verkleinert und niemals
          übertragen — auch nicht beim Abgleich mit dem Server.
        </p>
      </Section>

      <Section title="Cookies und Reichweitenmessung">
        <p>
          Wir setzen ausschließlich ein technisch notwendiges Cookie für deine Sitzung, und auch
          das nur, wenn du ein Konto anlegst. Es gibt keine Analyse-Werkzeuge, keine
          Werbenetzwerke und kein Tracking. Schriften werden selbst ausgeliefert; es besteht keine
          Verbindung zu Google Fonts oder einem anderen fremden Dienst.
        </p>
      </Section>

      <Section title="Empfänger und Hosting">
        <p>
          Die Anwendung wird bei Vercel Inc. gehostet, die Datenbank bei Neon Inc. Beide
          verarbeiten Daten in unserem Auftrag; die Serverstandorte liegen in der Europäischen
          Union (Region Frankfurt am Main bzw. eu-central-1). Mit beiden bestehen Verträge zur
          Auftragsverarbeitung nach Art. 28 DSGVO.
        </p>
      </Section>

      <Section title="Speicherdauer">
        <p>
          Gelöschte Einträge bleiben 30 Tage im Papierkorb und werden danach automatisch entfernt.
          Sitzungen laufen nach 180 Tagen ab. Löschst du dein Konto, werden alle zugehörigen
          Serverdaten unmittelbar und vollständig gelöscht.
        </p>
      </Section>

      <Section title="Deine Rechte">
        <p>
          Dir stehen die Rechte auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17),
          Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21) zu.
          Zwei davon setzt die App unmittelbar um: Unter{" "}
          <Link href="/profil/daten" className="underline underline-offset-2">
            Profil → Daten
          </Link>{" "}
          findest du den vollständigen Export deiner Daten in einem gängigen, maschinenlesbaren
          Format und die vollständige Löschung auf Gerät und Server.
        </p>
        <p>
          Außerdem steht dir ein Beschwerderecht bei einer Datenschutz-Aufsichtsbehörde zu,
          insbesondere in dem Mitgliedstaat deines Aufenthaltsorts, deines Arbeitsplatzes oder des
          mutmaßlichen Verstoßes.
        </p>
      </Section>

      <Section title="Keine automatisierte Entscheidungsfindung">
        <p>
          Es findet keine automatisierte Entscheidungsfindung einschließlich Profiling nach Art. 22
          DSGVO statt.
        </p>
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-[var(--fg-muted)]">{children}</div>
    </section>
  );
}
