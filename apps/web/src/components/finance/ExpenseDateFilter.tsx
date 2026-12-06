"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

export function ExpenseDateFilter({
  selectedDate,
  today,
}: {
  selectedDate: string;
  today: string;
}) {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const date = String(formData.get("date") ?? "");
    router.push(
      `/dashboard/finance?date=${encodeURIComponent(date)}#expense-management`,
    );
  }

  return (
    <form
      action="/dashboard/finance#expense-management"
      method="get"
      className="date-filter"
      key={selectedDate}
      onSubmit={handleSubmit}
    >
      <label htmlFor="expense-date">View date</label>
      <input
        id="expense-date"
        type="date"
        name="date"
        defaultValue={selectedDate}
      />
      <div className="date-filter-actions">
        <button className="btn btn-secondary" type="submit">
          View day
        </button>
        {selectedDate !== today && (
          <Link
            className="clear-filter"
            href="/dashboard/finance#expense-management"
          >
            Today
          </Link>
        )}
      </div>
    </form>
  );
}
