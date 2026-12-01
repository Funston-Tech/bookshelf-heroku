import { Pool } from "pg";
import { migrate } from "../db/migrate";
import { databaseConfig } from "../lib/config";
import { pgDatabase } from "../lib/sql";

async function main() {
  const pool = new Pool(databaseConfig(process.env));
  let client;
  try {
    client = await pool.connect();
    const applied = await migrate(pgDatabase(client));
    console.log(
      applied.length > 0
        ? `Applied migrations: ${applied.join(", ")}`
        : "Database schema is up to date.",
    );
  } finally {
    client?.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Migration failed.");
  process.exitCode = 1;
});
