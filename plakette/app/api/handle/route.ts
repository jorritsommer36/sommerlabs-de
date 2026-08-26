/**
 * Anzeigename für die Rangliste (Abschnitt 12).
 *
 * 3 bis 16 Zeichen aus [a-z0-9_], Blockliste gegen Offensichtliches, Änderung
 * höchstens einmal in 30 Tagen. Ein Klarname ist ausdrücklich nicht
 * erforderlich.
 */
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { handleSchema } from "@/lib/api/contracts";
import { isHandleAllowed } from "@/lib/api/handles";
import { currentUserId } from "@/lib/api/session";
import { rateLimit } from "@/lib/api/rate-limit";
import { isConfigured, schema, withRetry } from "@/lib/db/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHANGE_INTERVAL_MS = 30 * 86_400_000;

export async function PUT(request: Request) {
  if (!isConfigured()) {
    return NextResponse.json({ error: "server_not_configured" }, { status: 503 });
  }
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit(`handle:${userId}`, 10, 3600_000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = (await request.json()) as { handle?: unknown };
  const parsed = handleSchema.safeParse(
    typeof body.handle === "string" ? body.handle.trim().toLowerCase() : "",
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_handle", message: parsed.error.issues[0]?.message ?? "Ungültiger Name." },
      { status: 400 },
    );
  }
  if (!isHandleAllowed(parsed.data)) {
    return NextResponse.json(
      { error: "handle_blocked", message: "Diesen Namen kannst du nicht wählen." },
      { status: 400 },
    );
  }

  const result = await withRetry(async (db) => {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
    if (!user) return { error: "unauthorized" as const };

    if (
      user.handle &&
      user.handleChangedAt &&
      Date.now() - user.handleChangedAt.getTime() < CHANGE_INTERVAL_MS
    ) {
      const next = new Date(user.handleChangedAt.getTime() + CHANGE_INTERVAL_MS);
      return { error: "too_soon" as const, nextChangeAt: next.toISOString() };
    }

    const [taken] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.handle, parsed.data))
      .limit(1);
    if (taken && taken.id !== userId) return { error: "taken" as const };

    await db
      .update(schema.users)
      .set({ handle: parsed.data, handleChangedAt: new Date() })
      .where(eq(schema.users.id, userId));
    return { ok: true as const, handle: parsed.data };
  });

  if ("error" in result) {
    const status = result.error === "unauthorized" ? 401 : result.error === "taken" ? 409 : 400;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result);
}
