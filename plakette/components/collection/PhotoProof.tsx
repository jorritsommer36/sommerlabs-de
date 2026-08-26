"use client";

/**
 * Fotobeleg zu einem Zeichen (F-14).
 *
 * Standardmäßig abgeschaltet. Ist die Funktion aktiv, bleibt das Bild
 * ausschließlich auf diesem Gerät: Es wird verkleinert in IndexedDB abgelegt,
 * nie synchronisiert, nie exportiert, nie hochgeladen. Der Hinweistext steht
 * deutlich dabei.
 */
import { useEffect, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { deletePhoto, getPhoto, savePhoto } from "@/lib/photos/store";
import { useSettings } from "@/lib/settings/use-settings";

export function PhotoProof({ plateCodeId }: { plateCodeId: string }) {
  const [settings] = useSettings();
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!settings.photos) return;
    let objectUrl: string | null = null;
    let cancelled = false;

    void getPhoto(plateCodeId).then((blob) => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [plateCodeId, settings.photos]);

  if (!settings.photos) return null;

  return (
    <Card>
      <CardTitle>Fotobeleg</CardTitle>
      <p className="mb-3 text-xs leading-relaxed text-[var(--fg-muted)]">
        Das Bild bleibt ausschließlich auf diesem Gerät. Es wird auf höchstens 1024 Pixel
        verkleinert, nicht synchronisiert und nicht exportiert.
      </p>

      {url ? (
        <div className="space-y-2">
          {/* Lokales Objekt-URL: next/image brächte hier keinen Nutzen. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={`Fotobeleg zu ${plateCodeId}`}
            className="w-full rounded-[var(--radius-card)] border border-[var(--border)]"
          />
          <Button
            variant="ghost"
            className="w-full text-[var(--color-stamp-red)]"
            onClick={async () => {
              await deletePhoto(plateCodeId);
              setUrl(null);
            }}
          >
            <Trash2 size={16} aria-hidden />
            Foto löschen
          </Button>
        </div>
      ) : (
        <Button className="w-full" disabled={busy} onClick={() => inputRef.current?.click()}>
          <Camera size={16} aria-hidden />
          {busy ? "Wird gespeichert …" : "Foto aufnehmen oder wählen"}
        </Button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            await savePhoto(plateCodeId, file);
            const blob = await getPhoto(plateCodeId);
            if (blob) setUrl(URL.createObjectURL(blob));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Card>
  );
}
