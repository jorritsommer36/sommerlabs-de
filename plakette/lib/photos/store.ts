"use client";

/**
 * Fotobelege (F-14).
 *
 * Bilder bleiben ausschließlich auf dem Gerät: eigene Dexie-Tabelle, die der
 * Sync nicht anfasst, verkleinert auf höchstens 1024 Pixel. Sie werden nie
 * übertragen und nie exportiert.
 */
import { db, nowIso } from "@/lib/db/local";

const MAX_EDGE = 1024;
const QUALITY = 0.82;

/** Verkleinert ein Bild auf die längste Kante und gibt ein JPEG zurück. */
export async function shrink(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUALITY),
    );
    return blob ?? file;
  } finally {
    bitmap.close();
  }
}

export async function savePhoto(plateCodeId: string, file: Blob): Promise<void> {
  const blob = await shrink(file);
  await db().photos.put({ plateCodeId, blob, createdAt: nowIso() });
}

export async function getPhoto(plateCodeId: string): Promise<Blob | null> {
  return (await db().photos.get(plateCodeId))?.blob ?? null;
}

export async function deletePhoto(plateCodeId: string): Promise<void> {
  await db().photos.delete(plateCodeId);
}
