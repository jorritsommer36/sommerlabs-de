"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Library, Map, User } from "lucide-react";
import { cn } from "@/lib/ui/cn";

const TABS = [
  { href: "/", label: "Start", icon: Home },
  { href: "/sammlung", label: "Sammlung", icon: Library },
  { href: "/karte", label: "Karte", icon: Map },
  { href: "/profil", label: "Profil", icon: User },
] as const;

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md pb-safe"
      aria-label="Hauptnavigation"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-4">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium",
                  active ? "text-[var(--accent)]" : "text-[var(--fg-subtle)]",
                )}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 1.8} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
