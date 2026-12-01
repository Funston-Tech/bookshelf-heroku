import { MemoryLibrary } from "../lib/repositories/memory";
import { defineRepositoryContract } from "./contract";
import { createEmbeddedDatabase } from "./pglite";

defineRepositoryContract("in-memory repository", async () => ({
  repository: new MemoryLibrary(),
  close: async () => {},
}));

defineRepositoryContract("Postgres repository", async () => {
  const context = await createEmbeddedDatabase();
  return { repository: context.repository, close: context.close };
});
