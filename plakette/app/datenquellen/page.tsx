import Link from "next/link";
import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { BundleIndexEntry } from "@/lib/reference/types";

export const metadata: Metadata = { title: "Datenquellen — PLAKETTE" };

/**
 * Datenquellen mit Stand (F-22, Abschnitt 18 Nr. 5).
 *
 * Die Seite liest den erzeugten Bundle-Index und zeigt ihn ungeschönt: welche
 * Quelle, welche Lizenz, welcher Stand — und was offen ist. Offene Punkte
 * gehören sichtbar in die App, nicht nur in eine Datei im Repository.
 */
export default async function Datenquellen() {
  const raw = await readFile(join(process.cwd(), "data", "generated", "index.json"), "utf8");
  const index = JSON.parse(raw) as BundleIndexEntry[];

  return (
    <article className="space-y-6 px-4 py-8">
      <Link href="/profil" className="text-sm text-[var(--fg-muted)]">
        ← Zurück
      </Link>

      <header>
        <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          Datenquellen
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
          Jeder Datensatz trägt Herkunft und Stand. Wo eine belegte Quelle fehlt, bleibt das Feld
          leer und steht hier unter „Offen“ — geraten wird nichts.
        </p>
      </header>

      {index.map((bundle) => (
        <section key={bundle.country} className="rounded-[var(--radius-card)] border border-[var(--border)] p-4">
          <h2 className="text-base font-semibold">
            {bundle.label}
            {bundle.dataPending ? (
              <span className="ml-2 rounded-full bg-[var(--bg-sunken)] px-2 py-0.5 text-xs font-normal text-[var(--fg-muted)]">
                Quelle ausstehend
              </span>
            ) : null}
            {bundle.unverified ? (
              <span className="ml-2 rounded-full bg-[var(--color-badge-orange)]/15 px-2 py-0.5 text-xs font-normal text-[var(--color-badge-orange)]">
                nicht amtlich geprüft
              </span>
            ) : null}
          </h2>
          <p className="tabular mt-1 text-xs text-[var(--fg-muted)]">
            {bundle.codeCount} Unterscheidungszeichen · {bundle.regionCount} Regionen ·{" "}
            {bundle.specialCount} Sonderkennzeichen
          </p>

          {bundle.sources.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {bundle.sources.map((source) => (
                <li key={source.id} className="rounded-[var(--radius-card)] bg-[var(--bg-sunken)] p-3">
                  <p className="text-sm font-medium">{source.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{source.publisher}</p>
                  <p className="tabular mt-1 text-xs text-[var(--fg-subtle)]">
                    Lizenz: {source.license} · Stand: {source.sourceDate}
                  </p>
                  {source.note ? (
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">{source.note}</p>
                  ) : null}
                  <a
                    href={source.url}
                    className="mt-1 inline-block break-all text-xs text-[var(--accent)] underline underline-offset-2"
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    {source.url}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          {bundle.openItems.length > 0 ? (
            <div className="mt-3">
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--fg-subtle)]">
                Offen
              </h3>
              <ul className="space-y-2">
                {bundle.openItems.map((item) => (
                  <li key={item.field} className="text-xs leading-relaxed text-[var(--fg-muted)]">
                    <span className="font-mono font-semibold text-[var(--fg)]">{item.field}</span>
                    {item.affected > 0 ? ` (${item.affected})` : ""}: {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="tabular mt-3 text-[0.625rem] text-[var(--fg-subtle)]">
            Punktgrundlage: {bundle.pointsBasis === "population" ? "Einwohnerzahl" : bundle.pointsBasis}
            {bundle.dataDate ? ` · Stand der Daten: ${bundle.dataDate}` : " · noch kein Datenstand"}
          </p>
        </section>
      ))}

      <section className="rounded-[var(--radius-card)] border border-[var(--border)] p-4">
        <h2 className="text-base font-semibold">Kartenflächen</h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
          Bundesland- und Regionsflächen: svg-maps, CC BY 4.0. Die Karte arbeitet auf dieser Ebene
          und funktioniert vollständig ohne Netz. Bezirksgenaue Geometrien (BKG VG250,
          Lizenz dl-de/by-2-0) sind noch nicht eingebunden.
        </p>
      </section>

      <section className="rounded-[var(--radius-card)] border border-[var(--border)] p-4">
        <h2 className="text-base font-semibold">Rechtlicher Rahmen</h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
          Die deutschen Unterscheidungszeichen werden nach § 9 Abs. 3 FZV auf Antrag der Länder vom
          Bundesministerium für Verkehr festgelegt oder aufgehoben und im Bundesanzeiger
          veröffentlicht. Eine abschließende Anlagenliste in der FZV gibt es seit der
          Kennzeichenliberalisierung nicht mehr. Ein Kennzeichen, dessen Unterscheidungszeichen
          aufgehoben wurde, darf bis zur Außerbetriebsetzung des Fahrzeugs weitergeführt werden —
          deshalb begegnen dir aufgehobene Zeichen weiterhin im Straßenverkehr.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
          Amtliche Werke sind nach § 5 UrhG gemeinfrei. Das schützt jedoch nicht vor dem
          Datenbankherstellerrecht der §§ 87a ff. UrhG, wenn wesentliche Teile einer fremden
          Datenbank übernommen werden. PLAKETTE baut deshalb auf amtlichen und offen lizenzierten
          Quellen auf und nennt sie hier vollständig.
        </p>
      </section>
    </article>
  );
}
