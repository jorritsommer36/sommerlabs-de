"use client";

/**
 * Snackbar mit Rückgängig-Aktion (F-16). Zehn Sekunden, wie im Briefing
 * vorgesehen, und immer über der Tab-Bar in der Daumenzone.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

interface SnackMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: "neutral" | "success" | "error";
}

interface SnackbarApi {
  show: (message: Omit<SnackMessage, "id">) => void;
}

const SnackbarContext = createContext<SnackbarApi>({ show: () => {} });

const TIMEOUT_MS = 10_000;

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<SnackMessage | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const show = useCallback((next: Omit<SnackMessage, "id">) => {
    counter.current += 1;
    setMessage({ ...next, id: counter.current });
  }, []);

  useEffect(() => {
    if (!message) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), TIMEOUT_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [message]);

  return (
    <SnackbarContext.Provider value={{ show }}>
      {children}
      {/*
        Die Snackbar steht über dem Erfassungs-Button, nicht auf ihm: Sie hält
        sich zehn Sekunden, und in dieser Zeit muss der nächste Fund erfassbar
        bleiben. Tab-Bar 3,75 rem, Button ab 4,75 rem mit 3,5 rem Höhe — die
        Oberkante liegt damit bei 8,25 rem.
      */}
      <div
        className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4"
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 8.75rem)" }}
        aria-live="polite"
        role="status"
      >
        {message ? (
          <div
            key={message.id}
            className={cn(
              "anim-fade pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[var(--radius-card)]",
              "border px-4 py-3 text-sm shadow-[var(--shadow-card)]",
              message.tone === "success"
                ? "border-[var(--color-stamp-green)]/40 bg-[var(--bg-elevated)]"
                : message.tone === "error"
                  ? "border-[var(--color-stamp-red)]/40 bg-[var(--bg-elevated)]"
                  : "border-[var(--border)] bg-[var(--bg-elevated)]",
            )}
          >
            <span className="min-w-0 flex-1 text-[var(--fg)]">{message.text}</span>
            {message.actionLabel && message.onAction ? (
              <button
                type="button"
                className="-my-2 shrink-0 rounded-lg px-3 py-2 font-semibold text-[var(--accent)]"
                onClick={() => {
                  message.onAction?.();
                  setMessage(null);
                }}
              >
                {message.actionLabel}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): SnackbarApi {
  return useContext(SnackbarContext);
}
