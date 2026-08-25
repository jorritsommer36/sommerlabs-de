"use client";

/**
 * Der Erfassungs-Button. Immer sichtbar, daumenzentriert, direkt über der
 * Tab-Bar — von hier führt genau ein Tap in den Kernmoment.
 */
import { Plus } from "lucide-react";
import { useCapture } from "@/components/capture/CaptureProvider";

export function CaptureFab() {
  const capture = useCapture();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-30 flex justify-center"
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 4.75rem)" }}
    >
      <button
        type="button"
        onClick={() => capture.open()}
        className="pointer-events-auto inline-flex min-h-14 items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-base font-semibold text-[var(--accent-fg)] shadow-[0_6px_24px_rgb(0_0_0/0.28)] active:brightness-95"
      >
        <Plus size={22} strokeWidth={2.6} aria-hidden />
        Erfassen
      </button>
    </div>
  );
}
