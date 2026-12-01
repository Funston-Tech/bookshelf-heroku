import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { SqlDatabase } from "../lib/sql";

const SEED_FILE = fileURLToPath(new URL("./seed.sql", import.meta.url));
const SEED_LOCK_ID = 731_904_821;

export async function seed(database: SqlDatabase): Promise<boolean> {
  await database.query("BEGIN");
  try {
    await database.query("SELECT pg_advisory_xact_lock($1)", [SEED_LOCK_ID]);
    const result = await database.query<{ books: string; notes: string }>(`
      SELECT
        (SELECT count(*) FROM books) AS books,
        (SELECT count(*) FROM notes) AS notes
    `);

    if (Number(result.rows[0].books) > 0 || Number(result.rows[0].notes) > 0) {
      await database.query("COMMIT");
      return false;
    }

    await database.exec(await readFile(SEED_FILE, "utf8"));
    await database.query("COMMIT");
    return true;
  } catch (error) {
    await database.query("ROLLBACK");
    throw error;
  }
}
