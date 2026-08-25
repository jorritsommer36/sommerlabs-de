/**
 * Migrationen gegen Neon. Nutzt die ungepoolte Verbindung.
 *
 *   pnpm db:generate && pnpm db:migrate
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL_UNPOOLED oder DATABASE_URL fehlt.");
    process.exit(1);
  }
  const db = drizzle(neon(url));
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrationen angewandt.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
