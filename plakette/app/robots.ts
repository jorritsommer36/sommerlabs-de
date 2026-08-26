import type { MetadataRoute } from "next";

/**
 * Während der geschlossenen Beta soll die App nirgends auftauchen. Das ersetzt
 * keine Zugangsschranke — die steht in middleware.ts — sondern verhindert nur,
 * dass ein geteilter Link in einem Suchindex landet.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/" }],
  };
}
