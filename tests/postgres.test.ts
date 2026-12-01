import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { migrate } from "../db/migrate";
import { seed } from "../db/seed";
import { createEmbeddedDatabase } from "./pglite";

describe("Postgres schema and seeds", () => {
  let context: Awaited<ReturnType<typeof createEmbeddedDatabase>>;

  beforeEach(async () => {
    context = await createEmbeddedDatabase();
  });

  afterEach(async () => {
    await context.close();
  });

  it("runs migrations repeatedly without reapplying them", async () => {
    assert.deepEqual(await migrate(context.database), []);
    const result = await context.database.query<{ count: string }>(
      "SELECT count(*) AS count FROM schema_migrations",
    );
    assert.equal(Number(result.rows[0].count), 1);
  });

  it("inserts deterministic parent and child seeds only into an empty library", async () => {
    assert.equal(await seed(context.database), true);
    assert.equal(await seed(context.database), false);

    const books = await context.repository.listBooks();
    assert.deepEqual(
      books.map((book) => book.id),
      [4, 3, 2, 1],
    );
    assert.equal((await context.repository.listNotes(1)).length, 2);
    assert.equal((await context.repository.listNotes(2)).length, 1);

    const created = await context.repository.createBook({
      title: "New book",
      author: "New author",
      status: "reading",
    });
    assert.equal(created.id, 5);
    const note = await context.repository.createNote({
      bookId: created.id,
      body: "New note",
      page: null,
    });
    assert.equal(note.id, 4);
  });

  it("does not replace existing data with seeds", async () => {
    const book = await context.repository.createBook({
      title: "Keep me",
      author: "Reader",
      status: "reading",
    });

    assert.equal(await seed(context.database), false);
    assert.deepEqual(await context.repository.getBook(book.id), book);
    assert.equal((await context.repository.listBooks()).length, 1);
  });

  it("enforces the foreign key and cascades parent deletion in SQL", async () => {
    await assert.rejects(
      context.database.query(
        "INSERT INTO notes (book_id, body) VALUES (999, 'Orphan')",
      ),
    );

    const book = await context.repository.createBook({
      title: "Parent",
      author: "Author",
      status: "reading",
    });
    await context.repository.createNote({
      bookId: book.id,
      body: "Child",
      page: null,
    });
    await context.database.query("DELETE FROM books WHERE id = $1", [book.id]);

    const result = await context.database.query<{ count: string }>(
      "SELECT count(*) AS count FROM notes WHERE book_id = $1",
      [book.id],
    );
    assert.equal(Number(result.rows[0].count), 0);
  });

  it("enforces status, rating, and page constraints in SQL", async () => {
    await assert.rejects(
      context.database.query(
        "INSERT INTO books (title, author, status) VALUES ('Title', 'Author', 'invalid')",
      ),
    );
    await assert.rejects(
      context.database.query(
        "INSERT INTO books (title, author, status, rating) VALUES ('Title', 'Author', 'reading', 6)",
      ),
    );
    await assert.rejects(
      context.database.query(
        "INSERT INTO notes (book_id, body, page) VALUES (1, 'Note', 0)",
      ),
    );
  });
});
