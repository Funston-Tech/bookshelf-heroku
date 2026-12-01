export const STATUSES = ["want-to-read", "reading", "finished"] as const;

export type Status = (typeof STATUSES)[number];

export type Book = {
  id: number;
  title: string;
  author: string;
  status: Status;
  rating: number | null;
  addedAt: string;
};

export type Note = {
  id: number;
  bookId: number;
  body: string;
  page: number | null;
  createdAt: string;
};

export type CreateBookInput = {
  title: string;
  author: string;
  status: Status;
  rating?: number | null;
};

export type UpdateBookInput = Partial<CreateBookInput>;

export type CreateNoteInput = {
  bookId: number;
  body: string;
  page: number | null;
};

export type UpdateNoteInput = Omit<CreateNoteInput, "bookId">;

export interface LibraryRepository {
  listBooks(): Promise<Book[]>;
  getBook(id: number): Promise<Book | null>;
  createBook(input: CreateBookInput): Promise<Book>;
  updateBook(id: number, input: UpdateBookInput): Promise<Book | null>;
  deleteBook(id: number): Promise<boolean>;
  listNotes(bookId: number): Promise<Note[]>;
  createNote(input: CreateNoteInput): Promise<Note>;
  updateNote(id: number, input: UpdateNoteInput): Promise<Note | null>;
  deleteNote(id: number): Promise<boolean>;
}

export const STATUS_LABELS: Record<Status, string> = {
  "want-to-read": "Want to read",
  reading: "Reading",
  finished: "Finished",
};

export function isStatus(value: unknown): value is Status {
  return (
    typeof value === "string" &&
    (STATUSES as readonly string[]).includes(value)
  );
}

export function parseStatus(value: unknown): Status {
  if (!isStatus(value)) {
    throw new Error("Choose a valid reading status.");
  }
  return value;
}

export function normalizeId(value: number): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error("The record id must be a positive integer.");
  }
  return value;
}

function text(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string") {
    throw new Error(`${label} is required.`);
  }

  const result = value.trim();
  if (!result) {
    throw new Error(`${label} is required.`);
  }
  if (result.length > maximum) {
    throw new Error(`${label} must be ${maximum} characters or fewer.`);
  }
  return result;
}

function rating(value: unknown): number | null {
  if (value === null) return null;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    throw new Error("Rating must be a whole number from 1 to 5, or no rating.");
  }
  return value;
}

function page(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new Error("Page must be a positive whole number, or empty.");
  }
  return value;
}

export function normalizeNewBook(input: CreateBookInput) {
  return {
    title: text(input.title, "Title", 300),
    author: text(input.author, "Author", 300),
    status: parseStatus(input.status),
    rating: rating(input.rating ?? null),
  };
}

export function normalizeBookPatch(input: UpdateBookInput): UpdateBookInput {
  const result: UpdateBookInput = {};
  if (input.title !== undefined) result.title = text(input.title, "Title", 300);
  if (input.author !== undefined) {
    result.author = text(input.author, "Author", 300);
  }
  if (input.status !== undefined) result.status = parseStatus(input.status);
  if (input.rating !== undefined) result.rating = rating(input.rating);
  return result;
}

export function normalizeNewNote(input: CreateNoteInput) {
  return {
    bookId: normalizeId(input.bookId),
    body: text(input.body, "Note", 10_000),
    page: page(input.page),
  };
}

export function normalizeNotePatch(input: UpdateNoteInput) {
  return {
    body: text(input.body, "Note", 10_000),
    page: page(input.page),
  };
}
