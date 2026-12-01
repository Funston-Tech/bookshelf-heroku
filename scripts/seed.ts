import { Pool } from "pg";
import { seed } from "../db/seed";
import { databaseConfig } from "../lib/config";
import { pgDatabase } from "../lib/sql";

async function main() {
  const pool = new Pool(databaseConfig(process.env));
  let client;
  try {
    client = await pool.connect();
    const inserted = await seed(pgDatabase(client));
    console.log(
      inserted
        ? "Inserted synthetic books and notes."
        : "Library is not empty; seed data was not inserted.",
    );
  } finally {
    client?.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exitCode = 1;
});
