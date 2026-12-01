import { PGlite } from "@electric-sql/pglite";
import { migrate } from "../db/migrate";
import { PostgresLibrary } from "../lib/repositories/postgres";
import type { SqlDatabase } from "../lib/sql";

export async function createEmbeddedDatabase() {
  const client = new PGlite();
  const database: SqlDatabase = {
    async query<Row>(text: string, values?: unknown[]) {
      const result = await client.query<Row>(text, values);
      return { rows: result.rows };
    },
    async exec(text: string) {
      await client.exec(text);
    },
  };

  await migrate(database);
  return {
    client,
    database,
    repository: new PostgresLibrary(database),
    close: () => client.close(),
  };
}
