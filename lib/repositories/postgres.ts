import type {
  Book,
  CreateBookInput,
  CreateNoteInput,
  LibraryRepository,
  Note,
  Status,
  UpdateBookInput,
  UpdateNoteInput,
} from "../library";
import {
  normalizeBookPatch,
  normalizeId,
  normalizeNewBook,
  normalizeNewNote,
  normalizeNotePatch,
} from "../library";
import type { SqlDatabase } from "../sql";

const BOOK_COLUMNS =
  'id, title, author, status, rating, added_at AS "addedAt"';
const NOTE_COLUMNS =
  'id, book_id AS "bookId", body, page, created_at AS "createdAt"';

type BookRow = {
  id: number;
  title: string;
  author: string;
  status: Status;
  rating: number | null;
  addedAt: Date | string;
};

type NoteRow = {
  id: number;
  bookId: number;
  body: string;
  page: number | null;
  createdAt: Date | string;
};

function isoTimestamp(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toBook(row: BookRow): Book {
  return { ...row, addedAt: isoTimestamp(row.addedAt) };
}

function toNote(row: NoteRow): Note {
  return { ...row, createdAt: isoTimestamp(row.createdAt) };
}

export class PostgresLibrary implements LibraryRepository {
  constructor(private readonly database: SqlDatabase) {}

  async listBooks(): Promise<Book[]> {
    const result = await this.database.query<BookRow>(
      `SELECT ${BOOK_COLUMNS} FROM books ORDER BY added_at DESC, id DESC`,
    );
    return result.rows.map(toBook);
  }

  async getBook(id: number): Promise<Book | null> {
    const result = await this.database.query<BookRow>(
      `SELECT ${BOOK_COLUMNS} FROM books WHERE id = $1`,
      [normalizeId(id)],
    );
    return result.rows[0] ? toBook(result.rows[0]) : null;
  }

  async createBook(input: CreateBookInput): Promise<Book> {
    const values = normalizeNewBook(input);
    const result = await this.database.query<BookRow>(
      `INSERT INTO books (title, author, status, rating)
       VALUES ($1, $2, $3, $4)
       RETURNING ${BOOK_COLUMNS}`,
      [values.title, values.author, values.status, values.rating],
    );
    return toBook(result.rows[0]);
  }

  async updateBook(
    id: number,
    input: UpdateBookInput,
  ): Promise<Book | null> {
    const values = normalizeBookPatch(input);
    const result = await this.database.query<BookRow>(
      `UPDATE books
       SET title = COALESCE($2, title),
           author = COALESCE($3, author),
           status = COALESCE($4, status),
           rating = CASE WHEN $5 THEN $6 ELSE rating END
       WHERE id = $1
       RETURNING ${BOOK_COLUMNS}`,
      [
        normalizeId(id),
        values.title ?? null,
        values.author ?? null,
        values.status ?? null,
        values.rating !== undefined,
        values.rating ?? null,
      ],
    );
    return result.rows[0] ? toBook(result.rows[0]) : null;
  }

  async deleteBook(id: number): Promise<boolean> {
    const result = await this.database.query<{ id: number }>(
      "DELETE FROM books WHERE id = $1 RETURNING id",
      [normalizeId(id)],
    );
    return result.rows.length === 1;
  }

  async listNotes(bookId: number): Promise<Note[]> {
    const result = await this.database.query<NoteRow>(
      `SELECT ${NOTE_COLUMNS} FROM notes
       WHERE book_id = $1 ORDER BY created_at, id`,
      [normalizeId(bookId)],
    );
    return result.rows.map(toNote);
  }

  async createNote(input: CreateNoteInput): Promise<Note> {
    const values = normalizeNewNote(input);
    const result = await this.database.query<NoteRow>(
      `INSERT INTO notes (book_id, body, page)
       VALUES ($1, $2, $3)
       RETURNING ${NOTE_COLUMNS}`,
      [values.bookId, values.body, values.page],
    );
    return toNote(result.rows[0]);
  }

  async updateNote(
    id: number,
    input: UpdateNoteInput,
  ): Promise<Note | null> {
    const values = normalizeNotePatch(input);
    const result = await this.database.query<NoteRow>(
      `UPDATE notes SET body = $2, page = $3
       WHERE id = $1 RETURNING ${NOTE_COLUMNS}`,
      [normalizeId(id), values.body, values.page],
    );
    return result.rows[0] ? toNote(result.rows[0]) : null;
  }

  async deleteNote(id: number): Promise<boolean> {
    const result = await this.database.query<{ id: number }>(
      "DELETE FROM notes WHERE id = $1 RETURNING id",
      [normalizeId(id)],
    );
    return result.rows.length === 1;
  }
}
