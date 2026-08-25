/**
 * Konto per Passkey (F-18).
 *
 * Ein Schritt zur Registrierung, danach ein einmalig angezeigter
 * Wiederherstellungscode. Ohne Konto ist die App vollständig nutzbar — dieser
 * Endpunkt ist Beiwerk, keine Voraussetzung.
 */
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { createSession, currentUserId } from "@/lib/api/session";
import { rateLimit } from "@/lib/api/rate-limit";
import { isConfigured, schema, withRetry } from "@/lib/db/server";
import { generateFriendCode } from "@/lib/api/handles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const rpID = process.env.AUTH_RP_ID ?? "localhost";
const rpName = process.env.AUTH_RP_NAME ?? "PLAKETTE";
const origin = process.env.NEXT_PUBLIC_APP_URL ?? `http://${rpID}:3000`;

/** 24 Stellen, in Sechsergruppen — von Hand abschreibbar. */
function generateRecoveryCode(): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const raw = [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  return raw.match(/.{1,6}/g)!.join("-");
}

async function hash(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function POST(request: Request, ctx: { params: Promise<{ action: string }> }) {
  if (!isConfigured()) {
    return NextResponse.json(
      { error: "server_not_configured", message: "Kein Server eingerichtet. Die App läuft ohne Konto vollständig." },
      { status: 503 },
    );
  }

  const { action } = await ctx.params;
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  if (!(await rateLimit(`auth:${action}:${ip}`, 20, 60_000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  switch (action) {
    case "register-options":
      return registerOptions();
    case "register-verify":
      return registerVerify(request);
    case "login-options":
      return loginOptions();
    case "login-verify":
      return loginVerify(request);
    case "recover":
      return recover(request);
    default:
      return NextResponse.json({ error: "unknown_action" }, { status: 404 });
  }
}

async function registerOptions() {
  const userId = crypto.randomUUID();
  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: new TextEncoder().encode(userId),
    userName: `plakette-${userId.slice(0, 8)}`,
    attestationType: "none",
    authenticatorSelection: { residentKey: "preferred", userVerification: "preferred" },
  });

  await withRetry((db) =>
    db.insert(schema.authChallenges).values({ id: userId, challenge: options.challenge, userId }),
  );

  return NextResponse.json({ userId, options });
}

async function registerVerify(request: Request) {
  const body = (await request.json()) as { userId: string; response: unknown };
  const rows = await withRetry((db) =>
    db.select().from(schema.authChallenges).where(eq(schema.authChallenges.id, body.userId)).limit(1),
  );
  const stored = rows[0];
  if (!stored) return NextResponse.json({ error: "challenge_expired" }, { status: 400 });

  const verification = await verifyRegistrationResponse({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    response: body.response as any,
    expectedChallenge: stored.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  });

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json({ error: "verification_failed" }, { status: 400 });
  }

  const { credential } = verification.registrationInfo;
  const recoveryCode = generateRecoveryCode();

  const userId = await withRetry(async (db) => {
    const [user] = await db
      .insert(schema.users)
      .values({ id: body.userId, friendCode: generateFriendCode() })
      .returning({ id: schema.users.id });

    await db.insert(schema.credentials).values({
      userId: user!.id,
      webauthnCredentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      transports: credential.transports?.join(",") ?? null,
    });

    await db
      .insert(schema.recoveryCodes)
      .values({ userId: user!.id, codeHash: await hash(recoveryCode) });

    await db.delete(schema.authChallenges).where(eq(schema.authChallenges.id, body.userId));
    return user!.id;
  });

  await createSession(userId);

  // Der Wiederherstellungscode wird genau einmal ausgegeben.
  return NextResponse.json({ userId, recoveryCode });
}

async function loginOptions() {
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  const id = crypto.randomUUID();
  await withRetry((db) =>
    db.insert(schema.authChallenges).values({ id, challenge: options.challenge }),
  );
  return NextResponse.json({ challengeId: id, options });
}

async function loginVerify(request: Request) {
  const body = (await request.json()) as { challengeId: string; response: { id: string } };

  const [challengeRows, credentialRows] = await withRetry(async (db) => {
    const c = await db
      .select()
      .from(schema.authChallenges)
      .where(eq(schema.authChallenges.id, body.challengeId))
      .limit(1);
    const cred = await db
      .select()
      .from(schema.credentials)
      .where(eq(schema.credentials.webauthnCredentialId, body.response.id))
      .limit(1);
    return [c, cred] as const;
  });

  const stored = challengeRows[0];
  const credential = credentialRows[0];
  if (!stored || !credential) {
    return NextResponse.json({ error: "unknown_credential" }, { status: 400 });
  }

  const verification = await verifyAuthenticationResponse({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    response: body.response as any,
    expectedChallenge: stored.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: credential.webauthnCredentialId,
      publicKey: Buffer.from(credential.publicKey, "base64url"),
      counter: credential.counter,
      transports: credential.transports
        ? (credential.transports.split(",") as never)
        : undefined,
    },
  });

  if (!verification.verified) {
    return NextResponse.json({ error: "verification_failed" }, { status: 400 });
  }

  await withRetry(async (db) => {
    await db
      .update(schema.credentials)
      .set({ counter: verification.authenticationInfo.newCounter })
      .where(eq(schema.credentials.id, credential.id));
    await db.delete(schema.authChallenges).where(eq(schema.authChallenges.id, body.challengeId));
  });

  await createSession(credential.userId);
  return NextResponse.json({ userId: credential.userId });
}

/** Anmeldung über den Wiederherstellungscode, wenn kein Passkey greifbar ist. */
async function recover(request: Request) {
  const body = (await request.json()) as { code: string };
  const codeHash = await hash(body.code.trim().toUpperCase());

  const rows = await withRetry((db) =>
    db
      .select()
      .from(schema.recoveryCodes)
      .where(eq(schema.recoveryCodes.codeHash, codeHash))
      .limit(1),
  );
  const row = rows[0];
  if (!row || row.usedAt) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  await withRetry((db) =>
    db
      .update(schema.recoveryCodes)
      .set({ usedAt: new Date() })
      .where(
        and(eq(schema.recoveryCodes.userId, row.userId), eq(schema.recoveryCodes.codeHash, codeHash)),
      ),
  );

  await createSession(row.userId);
  return NextResponse.json({ userId: row.userId });
}

export async function GET() {
  const userId = await currentUserId();
  return NextResponse.json({ authenticated: Boolean(userId) });
}
