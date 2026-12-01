import type {
  Book,
  CreateBookInput,
  CreateNoteInput,
  LibraryRepository,
  Note,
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

function copyBook(book: Book): Book {
  return { ...book };
}

function copyNote(note: Note): Note {
  return { ...note };
}

export class MemoryLibrary implements LibraryRepository {
  private books: Book[] = [];
  private notes: Note[] = [];
  private nextBookId = 1;
  private nextNoteId = 1;

  async listBooks(): Promise<Book[]> {
    return this.books
      .map(copyBook)
      .sort(
        (a, b) =>
          b.addedAt.localeCompare(a.addedAt) || b.id - a.id,
      );
  }

  async getBook(id: number): Promise<Book | null> {
    const book = this.books.find((row) => row.id === normalizeId(id));
    return book ? copyBook(book) : null;
  }

  async createBook(input: CreateBookInput): Promise<Book> {
    const values = normalizeNewBook(input);
    const book: Book = {
      id: this.nextBookId++,
      ...values,
      addedAt: new Date().toISOString(),
    };
    this.books.push(book);
    return copyBook(book);
  }

  async updateBook(
    id: number,
    input: UpdateBookInput,
  ): Promise<Book | null> {
    const index = this.books.findIndex((row) => row.id === normalizeId(id));
    if (index === -1) return null;

    const updated = {
      ...this.books[index],
      ...normalizeBookPatch(input),
    };
    this.books[index] = updated;
    return copyBook(updated);
  }

  async deleteBook(id: number): Promise<boolean> {
    const bookId = normalizeId(id);
    const index = this.books.findIndex((row) => row.id === bookId);
    if (index === -1) return false;

    this.books.splice(index, 1);
    this.notes = this.notes.filter((note) => note.bookId !== bookId);
    return true;
  }

  async listNotes(bookId: number): Promise<Note[]> {
    const id = normalizeId(bookId);
    return this.notes
      .filter((note) => note.bookId === id)
      .map(copyNote)
      .sort(
        (a, b) =>
          a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
      );
  }

  async createNote(input: CreateNoteInput): Promise<Note> {
    const values = normalizeNewNote(input);
    if (!this.books.some((book) => book.id === values.bookId)) {
      throw new Error("Cannot add a note to a book that does not exist.");
    }

    const note: Note = {
      id: this.nextNoteId++,
      ...values,
      createdAt: new Date().toISOString(),
    };
    this.notes.push(note);
    return copyNote(note);
  }

  async updateNote(
    id: number,
    input: UpdateNoteInput,
  ): Promise<Note | null> {
    const index = this.notes.findIndex((row) => row.id === normalizeId(id));
    if (index === -1) return null;

    const updated = {
      ...this.notes[index],
      ...normalizeNotePatch(input),
    };
    this.notes[index] = updated;
    return copyNote(updated);
  }

  async deleteNote(id: number): Promise<boolean> {
    const index = this.notes.findIndex((row) => row.id === normalizeId(id));
    if (index === -1) return false;
    this.notes.splice(index, 1);
    return true;
  }
}
