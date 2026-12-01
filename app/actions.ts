"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  normalizeId,
  parseStatus,
  type Status,
} from "@/lib/library";
import { getLibrary } from "@/lib/server";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function idField(formData: FormData, name: string): number {
  return normalizeId(Number(field(formData, name)));
}

function optionalNumber(formData: FormData, name: string): number | null {
  const value = field(formData, name).trim();
  return value ? Number(value) : null;
}

function refreshBook(id: number): void {
  revalidatePath("/");
  revalidatePath(`/books/${id}`);
}

export async function createBookAction(formData: FormData): Promise<void> {
  await getLibrary().createBook({
    title: field(formData, "title"),
    author: field(formData, "author"),
    status: parseStatus(field(formData, "status")),
    rating: null,
  });
  revalidatePath("/");
  redirect("/");
}

export async function updateBookAction(formData: FormData): Promise<void> {
  const id = idField(formData, "bookId");
  const book = await getLibrary().updateBook(id, {
    title: field(formData, "title"),
    author: field(formData, "author"),
    rating: optionalNumber(formData, "rating"),
  });
  if (!book) throw new Error("That book is not on the shelf.");
  refreshBook(id);
}

export async function setBookStatusAction(
  id: number,
  status: Status,
): Promise<void> {
  const book = await getLibrary().updateBook(normalizeId(id), {
    status: parseStatus(status),
  });
  if (!book) throw new Error("That book is not on the shelf.");
  refreshBook(id);
}

export async function deleteBookAction(formData: FormData): Promise<void> {
  const id = idField(formData, "bookId");
  await getLibrary().deleteBook(id);
  revalidatePath("/");
  redirect("/");
}

export async function createNoteAction(formData: FormData): Promise<void> {
  const bookId = idField(formData, "bookId");
  await getLibrary().createNote({
    bookId,
    body: field(formData, "body"),
    page: optionalNumber(formData, "page"),
  });
  refreshBook(bookId);
}

export async function updateNoteAction(formData: FormData): Promise<void> {
  const bookId = idField(formData, "bookId");
  const note = await getLibrary().updateNote(idField(formData, "noteId"), {
    body: field(formData, "body"),
    page: optionalNumber(formData, "page"),
  });
  if (!note) throw new Error("That note does not exist.");
  refreshBook(bookId);
}

export async function deleteNoteAction(formData: FormData): Promise<void> {
  const bookId = idField(formData, "bookId");
  await getLibrary().deleteNote(idField(formData, "noteId"));
  refreshBook(bookId);
}
