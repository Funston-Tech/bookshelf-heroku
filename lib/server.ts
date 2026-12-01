import { Pool } from "pg";
import { databaseConfig } from "./config";
import type { LibraryRepository } from "./library";
import { PostgresLibrary } from "./repositories/postgres";
import { pgDatabase } from "./sql";

const globalForDatabase = globalThis as typeof globalThis & {
  bookshelfPool?: Pool;
};

export function getPool(): Pool {
  globalForDatabase.bookshelfPool ??= new Pool(databaseConfig(process.env));
  return globalForDatabase.bookshelfPool;
}

export function getLibrary(): LibraryRepository {
  return new PostgresLibrary(pgDatabase(getPool()));
}
