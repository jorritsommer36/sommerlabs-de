/**
 * Holt die Rohquellen der Referenzdaten aus der npm-Registry und legt sie unter
 * data/raw/ ab. Die Paketversionen sind hart gepinnt, damit der Seed
 * reproduzierbar ist; die Veröffentlichungszeitpunkte werden als `sourceDate`
 * in data/raw/_provenance.json festgehalten.
 *
 * Warum npm-Pakete und nicht die Primärquellen (KBA, data.gv.at, ISTAT)?
 * Siehe DATA_SOURCES.md, Abschnitt "Beschaffungsweg und seine Grenzen".
 *
 *   pnpm tsx scripts/fetch-raw.ts
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const RAW = join(process.cwd(), "data", "raw");
const TMP = join(process.cwd(), ".raw-tmp");

type Pkg = {
  name: string;
  version: string;
  /** Dateien im Tarball (relativ zu package/), die übernommen werden. */
  files: { from: string; to: string }[];
};

const PACKAGES: Pkg[] = [
  {
    name: "german-license-plate-prefixes",
    version: "2.18.0",
    files: [
      { from: "index.json", to: "de-plate-prefixes.json" },
      { from: "license", to: "de-plate-prefixes.LICENSE.txt" },
      { from: "readme.md", to: "de-plate-prefixes.README.md" },
    ],
  },
  {
    name: "landkreise-deutschland",
    version: "3.0.0",
    files: [{ from: "data/districts.json", to: "de-districts.json" }],
  },
  {
    name: "gemeindeverzeichnis",
    version: "0.1.0",
    files: [
      { from: "laender.ndjson", to: "de-laender.ndjson" },
      { from: "kreise.ndjson", to: "de-kreise.ndjson" },
      { from: "gemeinden.ndjson", to: "de-gemeinden.ndjson" },
    ],
  },
  {
    name: "comuni-json",
    version: "1.0.0",
    files: [], // Sonderbehandlung: ~8000 Einzeldateien werden aggregiert
  },
];

async function json(url: string): Promise<any> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function download(url: string, dest: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  mkdirSync(RAW, { recursive: true });
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });

  const provenance: Record<string, { version: string; published: string; license: string; registry: string }> = {};

  for (const pkg of PACKAGES) {
    const meta = await json(`https://registry.npmjs.org/${encodeURIComponent(pkg.name)}`);
    const version = pkg.version;
    if (!meta.versions[version]) throw new Error(`${pkg.name}@${version} nicht in der Registry`);
    const published: string = meta.time[version];
    const license: string = meta.versions[version].license ?? "unbekannt";
    const tarball: string = meta.versions[version].dist.tarball;

    const tgz = join(TMP, `${pkg.name.replace(/[^a-z0-9]/gi, "_")}.tgz`);
    process.stdout.write(`· ${pkg.name}@${version} (${published.slice(0, 10)}) … `);
    await download(tarball, tgz);

    const out = join(TMP, pkg.name.replace(/[^a-z0-9]/gi, "_"));
    mkdirSync(out, { recursive: true });
    execFileSync("tar", ["xzf", tgz, "-C", out]);

    for (const f of pkg.files) {
      const src = join(out, "package", f.from);
      if (!existsSync(src)) throw new Error(`${pkg.name}: ${f.from} fehlt im Tarball`);
      writeFileSync(join(RAW, f.to), readFileSync(src));
    }

    if (pkg.name === "comuni-json") aggregateComuni(join(out, "package", "data"));

    provenance[pkg.name] = { version, published, license, registry: "https://registry.npmjs.org/" };
    console.log("ok");
  }

  writeFileSync(join(RAW, "_provenance.json"), JSON.stringify(provenance, null, 2) + "\n");
  rmSync(TMP, { recursive: true, force: true });
  console.log(`\nRohdaten unter data/raw/ · Provenienz in data/raw/_provenance.json`);
}

/**
 * comuni-json liefert eine Datei je Gemeinde (~8000). Für PLAKETTE zählt die
 * Provinzebene: Sigla, Provinzname, Region und die aufsummierte Bevölkerung.
 */
function aggregateComuni(dir: string) {
  const { readdirSync } = require("node:fs") as typeof import("node:fs");
  type Prov = {
    sigla: string;
    provincia: string;
    provinciaCodice: string;
    regione: string;
    regioneCodice: string;
    popolazione: number;
    comuni: number;
  };
  const byCode = new Map<string, Prov>();

  for (const file of readdirSync(dir)) {
    if (!file.endsWith(".json")) continue;
    const c = JSON.parse(readFileSync(join(dir, file), "utf8"));
    const key = c.provincia.codice;
    let p = byCode.get(key);
    if (!p) {
      p = {
        sigla: c.sigla,
        provincia: c.provincia.nome,
        provinciaCodice: c.provincia.codice,
        regione: c.regione.nome,
        regioneCodice: c.regione.codice,
        popolazione: 0,
        comuni: 0,
      };
      byCode.set(key, p);
    }
    p.popolazione += Number(c.popolazione) || 0;
    p.comuni += 1;
  }

  const list = [...byCode.values()].sort((a, b) => a.sigla.localeCompare(b.sigla));
  writeFileSync(join(RAW, "it-province.json"), JSON.stringify(list, null, 2) + "\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
