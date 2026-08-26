import type { Metadata, Viewport } from "next";
// Selbst gehostete Schriften — kein Google-Fonts-CDN (Abschnitt 14, DSGVO).
import "@fontsource-variable/archivo";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { ThemeScript } from "@/components/shell/ThemeScript";

export const metadata: Metadata = {
  title: "PLAKETTE — Kennzeichen sammeln",
  description:
    "Sammle Kfz-Unterscheidungszeichen aus Deutschland, Österreich und Italien. Offline nutzbar, ohne Konto, ohne Tracking.",
  applicationName: "PLAKETTE",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "PLAKETTE",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  // Geschlossene Beta: Die App gehört in keinen Suchindex.
  robots: { index: false, follow: false, nocache: true },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBFAF7" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1013" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body>
        <ThemeScript />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
