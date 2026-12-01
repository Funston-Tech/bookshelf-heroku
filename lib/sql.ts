import type { Pool, PoolClient } from "pg";

export interface SqlDatabase {
  query<Row = unknown>(
    text: string,
    values?: unknown[],
  ): Promise<{ rows: Row[] }>;
  exec(text: string): Promise<void>;
}

export function pgDatabase(database: Pool | PoolClient): SqlDatabase {
  return {
    async query<Row>(text: string, values?: unknown[]) {
      const result = await database.query(text, values);
      return { rows: result.rows as Row[] };
    },
    async exec(text: string) {
      await database.query(text);
    },
  };
}
