"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

export function ExpenseDateFilter({
  selectedDate,
  today,
  searchQuery,
}: {
  selectedDate: string;
  today: string;
  searchQuery: string;
}) {
  const router = useRouter();
  const todayHref = `/dashboard/finance?date=${today}&section=expense#expense-management`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const date = String(formData.get("date") ?? "");
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const action =
      submitter instanceof HTMLButtonElement ? submitter.value : "search";
    const query =
      action === "search" ? String(formData.get("q") ?? "").trim() : "";
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (query) params.set("q", query);
    params.set("section", "expense");
    router.push(`/dashboard/finance?${params.toString()}#expense-management`);
  }

  return (
    <form
      action="/dashboard/finance?section=expense#expense-management"
      method="get"
      className="date-filter"
      key={`${selectedDate}:${searchQuery}`}
      onSubmit={handleSubmit}
    >
      <div className="expense-date-control">
        <label htmlFor="expense-date">View date</label>
        <input
          id="expense-date"
          type="date"
          name="date"
          defaultValue={selectedDate}
        />
        <div className="date-filter-actions">
          <button
            className="btn btn-secondary"
            type="submit"
            name="action"
            value="day"
          >
            View day
          </button>
          {selectedDate !== today && (
            <Link className="clear-filter" href={todayHref}>
              Today
            </Link>
          )}
        </div>
      </div>
      <div className="expense-search-control">
        <input
          type="search"
          name="q"
          aria-label="Search all expenses"
          placeholder="Search all expenses"
          defaultValue={searchQuery}
        />
        <button
          className="btn btn-secondary"
          type="submit"
          name="action"
          value="search"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          Search
        </button>
      </div>
    </form>
  );
}
