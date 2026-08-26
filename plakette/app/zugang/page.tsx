import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PLAKETTE — geschlossene Beta",
  robots: { index: false, follow: false },
};

/**
 * Was jemand sieht, der die App ohne gültigen Zugangslink öffnet.
 *
 * Bewusst freundlich und ohne Eingabefeld: Es gibt nichts zu erraten, und ein
 * Formular lädt nur dazu ein, es zu versuchen.
 */
export default function Zugang() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span
        className="plate-face inline-flex h-16 items-stretch overflow-hidden"
        aria-hidden="true"
      >
        <span className="eu-band flex w-7 flex-col items-center justify-center">
          <span className="mb-1 grid grid-cols-3 gap-[1px]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="block size-[2px] rounded-full bg-[var(--color-eu-gold)]" />
            ))}
          </span>
          <span className="text-xs font-semibold leading-none">D</span>
        </span>
        <span className="plate-emboss flex flex-1 items-center justify-center px-4 text-4xl leading-none">
          PL
        </span>
      </span>

      <h1
        className="text-xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-display)" }}
      >
        PLAKETTE ist noch geschlossen
      </h1>

      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
        Die App läuft gerade als geschlossene Beta in einem kleinen Kreis. Du kommst nur über den
        privaten Link hinein, den du von uns bekommen hast.
      </p>

      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
        Hast du den Link schon? Dann öffne ihn noch einmal vollständig — der Zugang hängt am Ende
        der Adresse.
      </p>
    </main>
  );
}
