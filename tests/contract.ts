import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import type {
  CreateBookInput,
  LibraryRepository,
  Status,
} from "../lib/library";

export type RepositoryContext = {
  repository: LibraryRepository;
  close(): Promise<void>;
};

const bookInput: CreateBookInput = {
  title: "A book",
  author: "An author",
  status: "want-to-read",
};

export function defineRepositoryContract(
  name: string,
  createContext: () => Promise<RepositoryContext>,
): void {
  describe(name, () => {
    let context: RepositoryContext;
    let repository: LibraryRepository;

    beforeEach(async () => {
      context = await createContext();
      repository = context.repository;
    });

    afterEach(async () => {
      await context.close();
    });

    it("creates and reads books in shelf order", async () => {
      const first = await repository.createBook(bookInput);
      const second = await repository.createBook({
        ...bookInput,
        title: "Another book",
        status: "reading",
      });

      assert.equal(first.id, 1);
      assert.equal(second.id, 2);
      assert.equal(first.rating, null);
      assert.ok(Date.parse(first.addedAt));
      assert.deepEqual(await repository.getBook(first.id), first);
      assert.deepEqual(
        (await repository.listBooks()).map((book) => book.id),
        [second.id, first.id],
      );
      assert.equal(await repository.getBook(999), null);
    });

    it("updates book details, status, and rating", async () => {
      const book = await repository.createBook(bookInput);
      const updated = await repository.updateBook(book.id, {
        title: "  Updated title  ",
        author: "Updated author",
        status: "finished",
        rating: 4,
      });

      assert.equal(updated?.title, "Updated title");
      assert.equal(updated?.author, "Updated author");
      assert.equal(updated?.status, "finished");
      assert.equal(updated?.rating, 4);

      const withoutRating = await repository.updateBook(book.id, {
        rating: null,
      });
      assert.equal(withoutRating?.rating, null);
      assert.equal(withoutRating?.title, "Updated title");
      assert.equal(
        await repository.updateBook(999, { status: "reading" }),
        null,
      );
    });

    it("creates, reads, updates, and deletes child notes", async () => {
      const book = await repository.createBook(bookInput);
      const first = await repository.createNote({
        bookId: book.id,
        body: "First note",
        page: 12,
      });
      const second = await repository.createNote({
        bookId: book.id,
        body: "Second note",
        page: null,
      });

      assert.equal(first.bookId, book.id);
      assert.ok(Date.parse(first.createdAt));
      assert.deepEqual(
        (await repository.listNotes(book.id)).map((note) => note.id),
        [first.id, second.id],
      );

      const updated = await repository.updateNote(second.id, {
        body: "Updated note",
        page: 99,
      });
      assert.equal(updated?.body, "Updated note");
      assert.equal(updated?.page, 99);
      assert.equal(await repository.updateNote(999, updated!), null);

      assert.equal(await repository.deleteNote(first.id), true);
      assert.equal(await repository.deleteNote(first.id), false);
      assert.deepEqual(
        (await repository.listNotes(book.id)).map((note) => note.id),
        [second.id],
      );
    });

    it("keeps notes attached to their parent and removes them with the book", async () => {
      const firstBook = await repository.createBook(bookInput);
      const secondBook = await repository.createBook(bookInput);
      await repository.createNote({
        bookId: firstBook.id,
        body: "Child note",
        page: null,
      });
      const otherNote = await repository.createNote({
        bookId: secondBook.id,
        body: "Other note",
        page: 20,
      });

      await assert.rejects(
        repository.createNote({ bookId: 999, body: "Orphan", page: null }),
      );
      assert.equal(await repository.deleteBook(firstBook.id), true);
      assert.equal(await repository.deleteBook(firstBook.id), false);
      assert.equal(await repository.getBook(firstBook.id), null);
      assert.deepEqual(await repository.listNotes(firstBook.id), []);
      assert.deepEqual(await repository.listNotes(secondBook.id), [otherNote]);
      await assert.rejects(
        repository.createNote({
          bookId: firstBook.id,
          body: "Orphan",
          page: null,
        }),
      );
    });

    it("validates book and note input", async () => {
      await assert.rejects(
        repository.createBook({ ...bookInput, title: "  " }),
      );
      await assert.rejects(
        repository.createBook({
          ...bookInput,
          status: "invalid" as Status,
        }),
      );
      await assert.rejects(
        repository.createBook({ ...bookInput, rating: 6 }),
      );

      const book = await repository.createBook(bookInput);
      await assert.rejects(
        repository.createNote({ bookId: book.id, body: " ", page: null }),
      );
      await assert.rejects(
        repository.createNote({ bookId: book.id, body: "Note", page: 0 }),
      );
      assert.equal((await repository.listBooks()).length, 1);
      assert.deepEqual(await repository.listNotes(book.id), []);
    });
  });
}
