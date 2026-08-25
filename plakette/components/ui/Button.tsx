"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/ui/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** Tap-Targets sind mindestens 44 × 44 px (Abschnitt 14, Abschnitt 17). */
const SIZES: Record<Size, string> = {
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-14 px-5 text-base",
};

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-[var(--accent)] text-[var(--accent-fg)] font-semibold shadow-[var(--shadow-card)] active:brightness-95",
  secondary:
    "bg-[var(--bg-sunken)] text-[var(--fg)] border border-[var(--border)] active:bg-[var(--border)]",
  ghost: "text-[var(--fg-muted)] active:bg-[var(--bg-sunken)]",
  danger: "bg-[var(--color-stamp-red)] text-white font-semibold active:brightness-95",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius-card)] transition-[filter,background-color]",
        "disabled:pointer-events-none disabled:opacity-45",
        SIZES[size],
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
});
