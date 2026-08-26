import { NextResponse, type NextRequest } from "next/server";
import { BETA_COOKIE, BETA_PARAM, decide } from "@/lib/beta/gate";

/**
 * Zugangsschranke für die geschlossene Beta.
 *
 * Die App ist nicht öffentlich. Wer den privaten Link mit dem Zugangscode
 * öffnet, bekommt ein Cookie und ist danach dauerhaft drin — auch offline,
 * denn der Service Worker bedient die App aus dem Cache, ohne die Schranke
 * erneut zu passieren.
 *
 * Die Entscheidung selbst steht in lib/beta/gate.ts und ist dort geprüft;
 * hier bleibt nur die Übersetzung in eine Antwort.
 */

const MAX_AGE_DAYS = 365;

export function middleware(request: NextRequest) {
  const expectedCode = process.env.BETA_ACCESS_CODE;
  const { pathname, searchParams } = request.nextUrl;

  const decision = decide({
    pathname,
    providedCode: searchParams.get(BETA_PARAM),
    cookieCode: request.cookies.get(BETA_COOKIE)?.value ?? null,
    expectedCode,
  });

  switch (decision.action) {
    case "allow":
      return NextResponse.next();

    case "grant": {
      // Der private Link trägt den Code. Er wird gegen ein Cookie getauscht
      // und sofort aus der Adresse entfernt, damit er nicht in Verläufen oder
      // geteilten Screenshots landet.
      const url = request.nextUrl.clone();
      url.searchParams.delete(BETA_PARAM);
      const response = NextResponse.redirect(url);
      response.cookies.set(BETA_COOKIE, expectedCode!, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: MAX_AGE_DAYS * 24 * 3600,
      });
      return response;
    }

    case "deny-api":
      return NextResponse.json({ error: "beta_closed" }, { status: 401 });

    case "deny-page": {
      // Weiterleitung statt Rewrite: Bei einem Rewrite bliebe die
      // ursprüngliche Adresse stehen, und die Oberfläche legte ihren Rahmen
      // samt Tab-Bar um die Zugangsseite.
      const url = request.nextUrl.clone();
      url.pathname = "/zugang";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
