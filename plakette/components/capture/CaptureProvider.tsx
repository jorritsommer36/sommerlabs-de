"use client";

/**
 * Stellt das Erfassungs-Sheet einmal bereit und macht es von überall
 * aufrufbar — leere Zustände, die Fehlt-mir-Liste und der Deep-Link
 * /erfassen greifen darauf zu.
 */
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CaptureSheet } from "./CaptureSheet";

interface CaptureApi {
  open: (code?: string) => void;
  isOpen: boolean;
}

const CaptureContext = createContext<CaptureApi>({ open: () => {}, isOpen: false });

export function CaptureProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [code, setCode] = useState("");

  const open = useCallback((next = "") => {
    setCode(next);
    setIsOpen(true);
  }, []);

  return (
    <CaptureContext.Provider value={{ open, isOpen }}>
      {children}
      {/* Die Suchparameter werden nur hier gelesen; die Suspense-Grenze hält
          den statischen Teil der App vom Client-Bailout fern. */}
      <Suspense fallback={null}>
        <DeepLink onOpen={open} isOpen={isOpen} />
      </Suspense>
      <CaptureSheet open={isOpen} onOpenChange={setIsOpen} initialCode={code} />
    </CaptureContext.Provider>
  );
}

/** /erfassen und ?erfassen=1&code=HH starten direkt im Eingabefeld (F-24). */
function DeepLink({ onOpen, isOpen }: { onOpen: (code?: string) => void; isOpen: boolean }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const requested = params.get("erfassen") !== null;

  useEffect(() => {
    if (requested) onOpen(params.get("code") ?? "");
  }, [requested, params, onOpen]);

  // Die Marke aus der Adresse nehmen, sobald das Sheet geschlossen wurde,
  // damit ein erneutes Öffnen nicht durch die alte Adresse ausgelöst wird.
  useEffect(() => {
    if (requested && !isOpen) router.replace(pathname);
  }, [requested, isOpen, pathname, router]);

  return null;
}

export function useCapture(): CaptureApi {
  return useContext(CaptureContext);
}
