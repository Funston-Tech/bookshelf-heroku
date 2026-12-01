"use client";

import { useTransition, useState } from "react";
import { setBookStatusAction } from "@/app/actions";
import { STATUSES, type Status } from "@/lib/library";

export function StatusSelect({
  bookId,
  status,
}: {
  bookId: number;
  status: Status;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function onChange(nextStatus: Status) {
    setFailed(false);
    startTransition(async () => {
      try {
        await setBookStatusAction(bookId, nextStatus);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="mt-6 flex items-center gap-2">
      <select
        aria-label="Reading status"
        value={status}
        disabled={pending}
        onChange={(event) => onChange(event.target.value as Status)}
        className="rounded border border-gray-300 px-2 py-1 text-sm"
      >
        {STATUSES.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <span aria-live="polite" className="text-xs text-gray-500">
        {pending ? "Saving…" : failed ? "Could not save. Try again." : ""}
      </span>
    </div>
  );
}
