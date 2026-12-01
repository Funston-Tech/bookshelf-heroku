import Link from "next/link";
import { connection } from "next/server";
import {
  createNoteAction,
  deleteBookAction,
  deleteNoteAction,
  updateBookAction,
  updateNoteAction,
} from "@/app/actions";
import { getLibrary } from "@/lib/server";
import { StatusSelect } from "./status-select";

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connection();
  const bookId = Number(id);
  const library = getLibrary();
  const book =
    Number.isSafeInteger(bookId) && bookId > 0
      ? await library.getBook(bookId)
      : null;

  if (!book) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <Link href="/" className="text-sm underline">
          Back
        </Link>
        <p className="mt-6 text-sm text-gray-500">That book is not on the shelf.</p>
      </main>
    );
  }

  const bookNotes = await library.listNotes(book.id);

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm underline">
        Back
      </Link>

      <h1 className="mt-6 text-2xl font-semibold">{book.title}</h1>
      <p className="text-gray-500">{book.author}</p>

      <StatusSelect bookId={book.id} status={book.status} />

      <details className="mt-6 text-sm">
        <summary className="cursor-pointer underline">Edit book</summary>
        <form action={updateBookAction} className="mt-4 space-y-3">
          <input type="hidden" name="bookId" value={book.id} />
          <input
            name="title"
            aria-label="Title"
            defaultValue={book.title}
            required
            maxLength={300}
            className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <input
            name="author"
            aria-label="Author"
            defaultValue={book.author}
            required
            maxLength={300}
            className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <select
            name="rating"
            aria-label="Rating"
            defaultValue={book.rating?.toString() ?? ""}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="">No rating</option>
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating}/5
              </option>
            ))}
          </select>
          <div>
            <button type="submit" className="text-sm underline">
              Save changes
            </button>
          </div>
        </form>
        <form action={deleteBookAction} className="mt-4">
          <input type="hidden" name="bookId" value={book.id} />
          <button type="submit" className="text-sm underline">
            Delete book and its notes
          </button>
        </form>
      </details>

      <h2 className="mt-10 text-lg font-medium">Notes</h2>
      {bookNotes.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">No notes yet.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {bookNotes.map((note) => (
            <li key={note.id} className="text-sm">
              {note.page ? (
                <span className="text-gray-500">p.{note.page} — </span>
              ) : null}
              {note.body}
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-gray-500 underline">
                  Edit or delete note
                </summary>
                <form action={updateNoteAction} className="mt-3 space-y-2">
                  <input type="hidden" name="bookId" value={book.id} />
                  <input type="hidden" name="noteId" value={note.id} />
                  <textarea
                    name="body"
                    aria-label="Note"
                    defaultValue={note.body}
                    rows={3}
                    required
                    maxLength={10_000}
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      name="page"
                      aria-label="Page"
                      defaultValue={note.page ?? ""}
                      min={1}
                      className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
                    />
                    <button type="submit" className="text-sm underline">
                      Save note
                    </button>
                  </div>
                </form>
                <form action={deleteNoteAction} className="mt-2">
                  <input type="hidden" name="bookId" value={book.id} />
                  <input type="hidden" name="noteId" value={note.id} />
                  <button type="submit" className="text-xs underline">
                    Delete note
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}

      <form action={createNoteAction} className="mt-6 space-y-2">
        <input type="hidden" name="bookId" value={book.id} />
        <textarea
          name="body"
          rows={3}
          placeholder="Add a note"
          required
          maxLength={10_000}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <div className="flex items-center gap-2">
          <input
            type="number"
            name="page"
            placeholder="Page"
            min={1}
            className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <button type="submit" className="text-sm underline">
            Save note
          </button>
        </div>
      </form>
    </main>
  );
}
