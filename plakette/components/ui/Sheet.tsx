"use client";

/**
 * Bottom Sheet für alle Mikroaktionen (Abschnitt 8): Detail, Erfassen, Filter.
 * Kein Vollbild-Routing dafür.
 *
 * Fokusfalle, Esc und Swipe-nach-unten sind über Radix Dialog abgedeckt; die
 * Safe-Area unten wird respektiert, damit nichts unter der Home-Anzeige liegt.
 */
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Titel optisch verbergen, wenn die Kopfzeile eigene Gestaltung trägt. */
  hideTitle?: boolean;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  hideTitle,
  description,
  children,
  footer,
  className,
}: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-fade fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Content
          className={cn(
            "anim-sheet fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col",
            "rounded-t-[var(--radius-sheet)] border-t border-[var(--border)]",
            "bg-[var(--bg-elevated)] shadow-[var(--shadow-sheet)]",
            className,
          )}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3">
            <span aria-hidden className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-[var(--border-strong)]" />
            <Dialog.Title
              className={cn(
                "mt-3 text-lg font-semibold tracking-tight",
                hideTitle && "sr-only",
              )}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {title}
            </Dialog.Title>
            <Dialog.Close
              className="mt-3 grid size-11 shrink-0 place-items-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--bg-sunken)]"
              aria-label="Schließen"
            >
              <X size={20} />
            </Dialog.Close>
          </div>
          {description ? (
            <Dialog.Description className="px-4 pt-1 text-sm text-[var(--fg-muted)]">
              {description}
            </Dialog.Description>
          ) : (
            <Dialog.Description className="sr-only">{title}</Dialog.Description>
          )}

          <div className="scroll-y min-h-0 flex-1 px-4 pb-2 pt-3">{children}</div>

          {footer ? (
            <div className="shrink-0 border-t border-[var(--border)] px-4 pb-safe pt-3">
              <div className="pb-3">{footer}</div>
            </div>
          ) : (
            <div className="pb-safe" />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
