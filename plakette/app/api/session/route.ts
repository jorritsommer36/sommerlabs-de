/**
 * Sitzung: aktueller Kontostand, Abmelden und vollständige Löschung
 * (Art. 17 DSGVO — die Löschung entfernt alle Serverdaten des Kontos).
 */
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { currentUserId, destroySession } from "@/lib/api/session";
import { isConfigured, schema, withRetry } from "@/lib/db/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isConfigured()) {
    return NextResponse.json({ configured: false, account: null });
  }
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ configured: true, account: null });

  const rows = await withRetry((db) =>
    db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1),
  );
  const user = rows[0];
  if (!user || user.deletedAt) return NextResponse.json({ configured: true, account: null });

  return NextResponse.json({
    configured: true,
    account: {
      userId: user.id,
      handle: user.handle,
      friendCode: user.friendCode,
      leaderboardOptIn: user.leaderboardOptIn,
    },
  });
}

/** Löscht das Konto samt aller Serverdaten. Kaskaden räumen die Nebentabellen. */
export async function DELETE() {
  if (!isConfigured()) {
    await destroySession().catch(() => undefined);
    return NextResponse.json({ deleted: false, reason: "server_not_configured" });
  }
  const userId = await currentUserId();
  if (userId) {
    await withRetry((db) => db.delete(schema.users).where(eq(schema.users.id, userId)));
  }
  await destroySession();
  return NextResponse.json({ deleted: true });
}
