"use client";

/**
 * Freunde (F-20). Verbindung über den Freundescode, danach die
 * Vergleichsansicht: „Du hast 412, er hat 388 — ihm fehlen 5, die du hast.“
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, RefreshCw, UserPlus } from "lucide-react";
import { Card, CardTitle, EmptyState } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Plate } from "@/components/plate/Plate";
import { AccountPanel } from "@/components/account/AccountPanel";
import { useAccount } from "@/lib/account/use-account";
import { useReference, useSightings } from "@/lib/collection/store";
import { useSnackbar } from "@/components/ui/Snackbar";
import { normalizeFriendCode } from "@/lib/api/handles";

interface Friend {
  userId: string;
  handle: string | null;
  status: string;
  plateCodeIds: string[];
}

/**
 * Deep-Link: /profil/freunde?code=ABCD1234 trägt den Freundescode ein, damit
 * ein geteilter Link oder QR-Code direkt zum Verbinden führt (F-20).
 */
function CodeFromLink({ onCode }: { onCode: (code: string) => void }) {
  const params = useSearchParams();
  const code = params.get("code");
  useEffect(() => {
    if (code) onCode(normalizeFriendCode(code));
  }, [code, onCode]);
  return null;
}

export function FriendsScreen() {
  const account = useAccount();
  const { data: reference } = useReference();
  const sightings = useSightings();
  const snackbar = useSnackbar();
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [friendCode, setFriendCode] = useState<string | null>(null);
  const [input, setInput] = useState("");

  const mine = useMemo(() => new Set((sightings ?? []).map((s) => s.plateCodeId)), [sightings]);

  const load = async () => {
    const res = await fetch("/api/friends");
    const data = (await res.json()) as { friends?: Friend[]; friendCode?: string | null };
    setFriends(data.friends ?? []);
    setFriendCode(data.friendCode ?? null);
  };

  useEffect(() => {
    if (account.account) void load();
  }, [account.account]);

  return (
    <div className="space-y-4 px-4 py-4">
      <Link href="/profil" className="inline-flex min-h-11 items-center gap-1 text-sm text-[var(--fg-muted)]">
        <ChevronLeft size={18} aria-hidden />
        Profil
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
        Freunde
      </h1>

      <Suspense fallback={null}>
        <CodeFromLink onCode={setInput} />
      </Suspense>

      {!account.configured ? (
        <Card>
          <p className="text-sm">Für diese Installation ist kein Server eingerichtet.</p>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Freunde brauchen eine Datenbank. Deine Sammlung bleibt davon unberührt.
          </p>
        </Card>
      ) : !account.account ? (
        <>
          <Card>
            <p className="text-sm">Zum Vergleichen brauchst du ein Konto.</p>
          </Card>
          <AccountPanel />
        </>
      ) : (
        <>
          <Card>
            <CardTitle>Dein Code</CardTitle>
            <p className="select-all rounded-[var(--radius-card)] bg-[var(--bg-sunken)] p-4 text-center font-mono text-xl tracking-[0.3em]">
              {friendCode ?? "—"}
            </p>
            {friendCode ? (
              <p className="mt-2 break-all text-center text-xs text-[var(--fg-muted)]">
                Zum Teilen:{" "}
                <span className="select-all">
                  {typeof window !== "undefined" ? window.location.origin : ""}
                  /profil/freunde?code={friendCode}
                </span>
              </p>
            ) : null}
            <Button
              className="mt-3 w-full"
              onClick={async () => {
                const res = await fetch("/api/friends", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ regenerate: true }),
                });
                const data = (await res.json()) as { friendCode?: string };
                setFriendCode(data.friendCode ?? null);
              }}
            >
              <RefreshCw size={16} aria-hidden />
              Neuen Code erzeugen
            </Button>
          </Card>

          <Card>
            <CardTitle>Freund hinzufügen</CardTitle>
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(normalizeFriendCode(e.target.value))}
                autoCapitalize="characters"
                autoCorrect="off"
                placeholder="ABCD1234"
                maxLength={8}
                className="min-w-0 flex-1 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-sunken)] px-3 py-3 font-mono tracking-widest outline-none focus-visible:border-[var(--accent)]"
              />
              <Button
                variant="primary"
                disabled={input.length !== 8}
                onClick={async () => {
                  const res = await fetch("/api/friends", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ code: input }),
                  });
                  if (res.ok) {
                    setInput("");
                    await load();
                    snackbar.show({ text: "Verbunden.", tone: "success" });
                  } else {
                    snackbar.show({ text: "Diesen Code gibt es nicht.", tone: "error" });
                  }
                }}
              >
                <UserPlus size={16} aria-hidden />
                Verbinden
              </Button>
            </div>
          </Card>

          {friends === null ? (
            <p className="text-sm text-[var(--fg-muted)]">Lädt …</p>
          ) : friends.length === 0 ? (
            <EmptyState text="Noch keine Freunde verbunden. Teil deinen Code — dann könnt ihr vergleichen." />
          ) : (
            friends.map((friend) => {
              const theirs = new Set(friend.plateCodeIds);
              const missingForThem = [...mine].filter((id) => !theirs.has(id));
              const missingForMe = [...theirs].filter((id) => !mine.has(id));
              return (
                <Card key={friend.userId}>
                  <CardTitle>{friend.handle ?? "ohne Namen"}</CardTitle>
                  <p className="text-sm">
                    Du hast {mine.size}, {friend.handle ?? "er oder sie"} hat {theirs.size}.
                    {missingForThem.length > 0
                      ? ` Ihm oder ihr fehlen ${missingForThem.length}, die du hast.`
                      : " Ihr seid gleichauf oder er oder sie liegt vorn."}
                  </p>
                  {missingForMe.length > 0 && reference ? (
                    <div className="mt-3">
                      <p className="mb-2 text-xs text-[var(--fg-muted)]">
                        Diese {missingForMe.length} fehlen dir:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {missingForMe.slice(0, 24).map((id) => {
                          const entry = reference.byId.get(id);
                          if (!entry) return null;
                          return (
                            <Link key={id} href={`/sammlung/zeichen/${encodeURIComponent(id)}`}>
                              <Plate code={entry.code} country={entry.country} size="sm" dim />
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </Card>
              );
            })
          )}
        </>
      )}
    </div>
  );
}
