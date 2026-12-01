import Link from "next/link";
import { createBookAction } from "@/app/actions";

export default function NewBookPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/" className="text-sm underline">
        Back
      </Link>

      <h1 className="mt-6 text-2xl font-semibold">Add a book</h1>

      <form action={createBookAction} className="mt-6 space-y-3">
        <input
          name="title"
          placeholder="Title"
          required
          maxLength={300}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <input
          name="author"
          placeholder="Author"
          required
          maxLength={300}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <select
          name="status"
          defaultValue="want-to-read"
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        >
          <option value="want-to-read">want-to-read</option>
          <option value="reading">reading</option>
          <option value="finished">finished</option>
        </select>
        <div>
          <button type="submit" className="text-sm underline">
            Save
          </button>
        </div>
      </form>
    </main>
  );
}
