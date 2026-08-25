export const metadata = { title: "Offline — PLAKETTE" };

export default function Offline() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
        Diese Seite ist offline nicht verfügbar
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Deine Sammlung liegt auf dem Gerät und funktioniert weiter. Geh zurück zum Start — dort
        kannst du auch ohne Netz erfassen.
      </p>
      <a
        href="/"
        className="mt-2 inline-flex min-h-11 items-center rounded-[var(--radius-card)] bg-[var(--accent)] px-5 font-semibold text-[var(--accent-fg)]"
      >
        Zum Start
      </a>
    </div>
  );
}
