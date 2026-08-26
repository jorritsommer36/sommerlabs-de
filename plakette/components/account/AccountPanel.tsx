"use client";

/**
 * Konto anlegen und anmelden (F-18). Passkey in einem Schritt, danach der
 * Wiederherstellungscode — einmalig angezeigt und zu bestätigen.
 */
import { useState } from "react";
import { Check, KeyRound, LogIn } from "lucide-react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useAccount } from "@/lib/account/use-account";
import { runSync, resumeSync } from "@/lib/sync/client";
import { useSnackbar } from "@/components/ui/Snackbar";

export function AccountPanel() {
  const account = useAccount();
  const snackbar = useSnackbar();
  const [busy, setBusy] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverInput, setRecoverInput] = useState("");
  const [handleDraft, setHandleDraft] = useState("");

  const fail = (message: string) => snackbar.show({ text: message, tone: "error" });

  const register = async () => {
    setBusy(true);
    try {
      const optionsRes = await fetch("/api/auth/register-options", { method: "POST" });
      if (!optionsRes.ok) throw new Error("Der Server ist nicht erreichbar.");
      const { userId, options } = await optionsRes.json();

      const response = await startRegistration({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/register-verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, response }),
      });
      if (!verifyRes.ok) throw new Error("Die Registrierung konnte nicht bestätigt werden.");
      const data = (await verifyRes.json()) as { recoveryCode: string };

      setRecoveryCode(data.recoveryCode);
      resumeSync();
      await account.refresh();
      await runSync();
    } catch (err) {
      fail(err instanceof Error ? err.message : "Die Registrierung ist fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  const login = async () => {
    setBusy(true);
    try {
      const optionsRes = await fetch("/api/auth/login-options", { method: "POST" });
      if (!optionsRes.ok) throw new Error("Der Server ist nicht erreichbar.");
      const { challengeId, options } = await optionsRes.json();

      const response = await startAuthentication({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/login-verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId, response }),
      });
      if (!verifyRes.ok) throw new Error("Die Anmeldung konnte nicht bestätigt werden.");

      resumeSync();
      await account.refresh();
      const result = await runSync();
      snackbar.show({
        text: result.status === "ok" ? "Angemeldet und abgeglichen." : "Angemeldet.",
        tone: "success",
      });
    } catch (err) {
      fail(err instanceof Error ? err.message : "Die Anmeldung ist fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  if (!account.configured) return null;

  if (account.account) {
    return (
      <Card>
        <CardTitle>Konto</CardTitle>
        <p className="text-sm">Angemeldet. Deine Sammlung wird abgeglichen.</p>
        {account.account.friendCode ? (
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            Dein Freundescode:{" "}
            <span className="font-mono font-semibold tracking-wider">{account.account.friendCode}</span>
          </p>
        ) : null}

        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium">Anzeigename</span>
          <span className="mb-2 block text-xs leading-relaxed text-[var(--fg-muted)]">
            Frei wählbar, drei bis sechzehn Kleinbuchstaben, Ziffern und Unterstrich. Kein Klarname
            nötig. Änderung einmal in dreißig Tagen.
          </span>
          <span className="flex gap-2">
            <input
              value={handleDraft || (account.account.handle ?? "")}
              onChange={(e) => setHandleDraft(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
              maxLength={16}
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="kennzeichenjaeger"
              className="min-w-0 flex-1 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-3 py-3 outline-none focus-visible:border-[var(--accent)]"
            />
            <Button
              variant="primary"
              disabled={handleDraft.length < 3 || handleDraft === account.account.handle}
              onClick={async () => {
                const res = await fetch("/api/handle", {
                  method: "PUT",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ handle: handleDraft }),
                });
                const data = (await res.json()) as { message?: string; error?: string; nextChangeAt?: string };
                if (res.ok) {
                  setHandleDraft("");
                  await account.refresh();
                  snackbar.show({ text: "Name gespeichert.", tone: "success" });
                } else if (data.error === "taken") {
                  fail("Diesen Namen hat schon jemand.");
                } else if (data.error === "too_soon") {
                  fail(
                    `Der Name lässt sich erst wieder ab ${new Date(data.nextChangeAt ?? Date.now()).toLocaleDateString("de-DE")} ändern.`,
                  );
                } else {
                  fail(data.message ?? "Dieser Name geht nicht.");
                }
              }}
            >
              <Check size={16} aria-hidden />
              Speichern
            </Button>
          </span>
        </label>
        <Button
          className="mt-3 w-full"
          onClick={async () => {
            resumeSync();
            const result = await runSync();
            snackbar.show({
              text:
                result.status === "ok"
                  ? `Abgeglichen — ${result.pushed} gesendet, ${result.pulled} empfangen.`
                  : "Abgleich derzeit nicht möglich.",
              tone: result.status === "ok" ? "success" : "neutral",
            });
          }}
        >
          Jetzt abgleichen
        </Button>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardTitle>Konto anlegen</CardTitle>
        <p className="mb-3 text-xs leading-relaxed text-[var(--fg-muted)]">
          Ein Konto ist freiwillig. Es sichert deine Sammlung auf dem Server und macht sie auf
          weiteren Geräten verfügbar. Ohne Konto funktioniert alles außer Sync, Rangliste und
          Freunden genauso.
        </p>
        <div className="flex flex-col gap-2">
          <Button variant="primary" size="lg" disabled={busy} onClick={() => void register()}>
            <KeyRound size={18} aria-hidden />
            Mit Passkey anlegen
          </Button>
          <Button disabled={busy} onClick={() => void login()}>
            <LogIn size={16} aria-hidden />
            Anmelden
          </Button>
          <Button variant="ghost" onClick={() => setRecoverOpen(true)}>
            Wiederherstellungscode nutzen
          </Button>
        </div>
      </Card>

      <Sheet
        open={recoveryCode !== null}
        onOpenChange={() => {
          if (confirmed) {
            setRecoveryCode(null);
            setConfirmed(false);
          }
        }}
        title="Wiederherstellungscode"
        footer={
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={!confirmed}
            onClick={() => {
              setRecoveryCode(null);
              setConfirmed(false);
            }}
          >
            Fertig
          </Button>
        }
      >
        <div className="space-y-3 pb-2">
          <p className="text-sm leading-relaxed">
            Schreib diesen Code auf. Er wird genau einmal angezeigt und ist dein einziger Weg
            zurück, wenn du deinen Passkey verlierst.
          </p>
          <p className="select-all rounded-[var(--radius-card)] bg-[var(--bg-sunken)] p-4 text-center font-mono text-lg tracking-widest">
            {recoveryCode}
          </p>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
            />
            Ich habe den Code notiert.
          </label>
        </div>
      </Sheet>

      <Sheet
        open={recoverOpen}
        onOpenChange={setRecoverOpen}
        title="Mit Wiederherstellungscode anmelden"
        footer={
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={async () => {
              const res = await fetch("/api/auth/recover", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ code: recoverInput }),
              });
              if (res.ok) {
                setRecoverOpen(false);
                setRecoverInput("");
                resumeSync();
                await account.refresh();
                await runSync();
                snackbar.show({ text: "Angemeldet.", tone: "success" });
              } else {
                fail("Dieser Code ist ungültig oder bereits benutzt.");
              }
            }}
          >
            Anmelden
          </Button>
        }
      >
        <label className="block pb-2">
          <span className="mb-1.5 block text-sm">Code</span>
          <input
            value={recoverInput}
            onChange={(e) => setRecoverInput(e.target.value)}
            autoCapitalize="characters"
            autoCorrect="off"
            placeholder="XXXXXX-XXXXXX-XXXXXX-XXXXXX"
            className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-3 py-3 font-mono tracking-wider outline-none focus-visible:border-[var(--accent)]"
          />
        </label>
      </Sheet>
    </>
  );
}
