"use client";

/**
 * Anwendungsrahmen: Statuszeile, Inhalt, Erfassungs-Button, Tab-Bar
 * (Abschnitt 8). Der Rahmen bleibt stehen, nur der Inhalt wechselt.
 */
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ReferenceProvider } from "@/lib/collection/store";
import { SnackbarProvider } from "@/components/ui/Snackbar";
import { TabBar } from "./TabBar";
import { CaptureFab } from "./CaptureFab";
import { StatusLine } from "./StatusLine";
import { OnboardingGate } from "./OnboardingGate";
import { CaptureProvider } from "@/components/capture/CaptureProvider";
import { SyncRunner } from "./SyncRunner";
import { purgeExpired } from "@/lib/collection/actions";

/**
 * Auf diesen Seiten führt der Rahmen nur ab — sie stehen für sich und
 * brauchen weder Sammlung noch Erfassung. Sie laden deshalb auch die
 * Referenzdaten nicht.
 */
const BARE_ROUTES = ["/impressum", "/datenschutz", "/datenquellen", "/zugang", "/offline"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const bare = BARE_ROUTES.some((r) => pathname.startsWith(r));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Persistenten Speicher anfordern: Safari räumt Speicher nicht
    // installierter Websites sonst nach längerer Inaktivität ab.
    void navigator.storage?.persist?.().catch(() => undefined);
    void purgeExpired().catch(() => undefined);
  }, []);

  if (bare) {
    return <main className="mx-auto min-h-dvh w-full max-w-2xl px-safe">{children}</main>;
  }

  return (
    <ReferenceProvider>
      <SnackbarProvider>
        <CaptureProvider>
          <div className="flex min-h-dvh flex-col">
            <StatusLine />
            <main className="mx-auto w-full max-w-2xl flex-1 px-safe pb-36">{children}</main>
            {mounted ? <CaptureFab /> : null}
            <TabBar />
          </div>
          <OnboardingGate />
          {mounted ? <SyncRunner /> : null}
        </CaptureProvider>
      </SnackbarProvider>
    </ReferenceProvider>
  );
}
