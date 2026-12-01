import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { databaseConfig } from "../lib/config";

describe("database environment", () => {
  it("requires DATABASE_URL only when a connection is requested", () => {
    assert.throws(() => databaseConfig({}), /DATABASE_URL is required/);
    assert.throws(() => databaseConfig({ DATABASE_URL: " " }), /required/);
  });

  it("uses the provisioned connection URL and Heroku-compatible TLS", () => {
    const connectionString = "postgres://example.com/library";
    const config = databaseConfig({ DATABASE_URL: connectionString });
    assert.equal(config.connectionString, connectionString);
    assert.deepEqual(config.ssl, { rejectUnauthorized: false });
  });

  it("allows an explicit local sslmode=disable connection", () => {
    const config = databaseConfig({
      DATABASE_URL: "postgres://localhost/library?sslmode=disable",
    });
    assert.equal(config.ssl, undefined);
  });

  it("rejects non-Postgres connection URLs", () => {
    assert.throws(
      () => databaseConfig({ DATABASE_URL: "https://example.com/library" }),
      /postgres or postgresql/,
    );
  });
});
