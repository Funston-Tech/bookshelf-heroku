import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SqlDatabase } from "../lib/sql";

const DEFAULT_DIRECTORY = fileURLToPath(
  new URL("./migrations", import.meta.url),
);
const MIGRATION_LOCK_ID = 731_904_821;

type AppliedMigration = {
  version: string;
  checksum: string;
};

export async function migrate(
  database: SqlDatabase,
  directory = DEFAULT_DIRECTORY,
): Promise<string[]> {
  const files = (await readdir(directory))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const applied: string[] = [];

  await database.query("BEGIN");
  try {
    await database.query("SELECT pg_advisory_xact_lock($1)", [
      MIGRATION_LOCK_ID,
    ]);
    await database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const result = await database.query<AppliedMigration>(
      "SELECT version, checksum FROM schema_migrations",
    );
    const previous = new Map(
      result.rows.map((migration) => [migration.version, migration.checksum]),
    );

    for (const version of files) {
      const sql = await readFile(join(directory, version), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      const oldChecksum = previous.get(version);

      if (oldChecksum) {
        if (oldChecksum !== checksum) {
          throw new Error(
            `Migration ${version} changed after it was applied. Add a new migration instead.`,
          );
        }
        continue;
      }

      await database.exec(sql);
      await database.query(
        "INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)",
        [version, checksum],
      );
      applied.push(version);
    }

    await database.query("COMMIT");
    return applied;
  } catch (error) {
    await database.query("ROLLBACK");
    throw error;
  }
}
