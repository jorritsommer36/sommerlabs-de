/**
 * Erzeugt die Prüfliste für die österreichischen Kennzeichen.
 *
 *   pnpm tsx scripts/at-checklist.ts
 *
 * Der Datensatz stammt aus Modellwissen. Diese Liste dient dem Abgleich
 * gegen das amtliche Verzeichnis: durchgehen, Haken setzen, Abweichungen in
 * data/raw/at-codes.json korrigieren, danach `pnpm data:build`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Raw {
  sourceDate: string;
  regions: { id: string; name: string }[];
  codes: { code: string; authority: string; regionId: string; type: string }[];
}

const RAW = join(process.cwd(), "data", "raw");
const raw = JSON.parse(readFileSync(join(RAW, "at-codes.json"), "utf8")) as Raw;

const lines: string[] = [
  "# Prüfliste — österreichische Kennzeichen",
  "",
  "**Diese Zuordnungen sind nicht amtlich geprüft.** Sie stammen aus dem",
  "Modellwissen von Claude, weil in der Bauumgebung keine amtliche Quelle",
  "erreichbar war. Der Betreiber hat die Aufnahme gewünscht und die",
  "Unsicherheit akzeptiert.",
  "",
  "## So gleichst du ab",
  "",
  "1. Amtliches Verzeichnis öffnen — Bundesministerium für Inneres, oder",
  "   `data.gv.at` (Statistik Austria) für die Bezirksnamen.",
  "2. Liste durchgehen, Haken setzen.",
  "3. Abweichungen in `data/raw/at-codes.json` korrigieren.",
  "4. `pnpm data:build` ausführen — die Validierung meldet Doppelungen und",
  "   Musterverstöße von selbst.",
  "5. Ist alles geprüft, in `scripts/build-reference-data.ts` in `buildAustria()`",
  "   `unverified` auf `false` setzen und `source` auf die amtliche Quelle",
  "   ändern. Damit verschwindet der Warnhinweis aus der App.",
  "",
  `Stand des Datensatzes: ${raw.sourceDate} · ${raw.codes.length} Zeichen in ${raw.regions.length} Bundesländern`,
  "",
];

for (const region of raw.regions) {
  const codes = raw.codes
    .filter((c) => c.regionId === region.id)
    .sort((a, b) => a.code.localeCompare(b.code, "de"));
  if (codes.length === 0) continue;

  lines.push(`## ${region.name} (${codes.length})`, "");
  for (const c of codes) {
    const kind = c.type === "Statutarstadt" ? " _(Statutarstadt)_" : "";
    lines.push(`- [ ] \`${c.code}\` — ${c.authority}${kind}`);
  }
  lines.push("");
}

lines.push(
  "## Bewusst nicht enthalten",
  "",
  "Aufgelöste Bezirke, deren Kennzeichen weiterhin im Straßenverkehr begegnen —",
  "etwa Wien-Umgebung oder die 2012/2013 zusammengelegten steirischen Bezirke.",
  "Sie wären als `status: \"historic\"` die wertvollsten Funde, doch ohne belegte",
  "Quelle wird nichts aufgenommen. Wer sie ergänzt, trägt sie mit",
  "`\"status\": \"historic\"` in `at-codes.json` ein.",
  "",
);

writeFileSync(join(RAW, "at-pruefliste.md"), lines.join("\n"));
console.log(`Prüfliste geschrieben: data/raw/at-pruefliste.md (${raw.codes.length} Einträge)`);
