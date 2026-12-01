import Link from "next/link";
import { connection } from "next/server";
import { STATUS_LABELS } from "@/lib/library";
import { getLibrary } from "@/lib/server";

export default async function Home() {
  await connection();
  const books = await getLibrary().listBooks();

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-8 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Reading list</h1>
        <Link href="/books/new" className="text-sm underline">
          Add a book
        </Link>
      </div>

      {books.length === 0 ? (
        <p className="text-sm text-gray-500">
          Nothing here yet. Add the first book.
        </p>
      ) : (
        <ul className="divide-y divide-gray-200">
          {books.map((book) => (
            <li key={book.id} className="py-3">
              <Link href={`/books/${book.id}`} className="hover:underline">
                <span className="font-medium">{book.title}</span>
                <span className="text-gray-500"> — {book.author}</span>
              </Link>
              <div className="mt-1 text-xs text-gray-500">
                {STATUS_LABELS[book.status]}
                {book.rating ? ` · ${book.rating}/5` : ""}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
