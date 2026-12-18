"use client";

import { useCallback, useId, useRef } from "react";
import { createExpense } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { expenseCategories } from "@/components/finance/expenseCategories";

export function ExpenseQuickEntryDialog({
  date,
  todayAtDefaultValue,
}: {
  date: string;
  todayAtDefaultValue: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      <button
        className="btn plus-icon-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label="Add expense"
        title="Add expense"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog overflow-y-auto"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const outside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (outside) closeDialog();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow" id={`${dialogId}-title`}>
              ADD AN EXPENSE
            </p>
          </div>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close"
            onClick={closeDialog}
          >
            ×
          </button>
        </div>
        <ActionForm
          action={createExpense}
          submit="Add expense"
          className="grid gap-3 expense-quick-entry-form"
          onSuccess={closeDialog}
        >
          <label className="grid gap-1.5 text-sm font-medium expense-category-field">
            <span>
              Category
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <select name="category" defaultValue="" required>
              <option value="" disabled>
                Select a category
              </option>
              {expenseCategories.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium expense-amount-field">
            <span>
              Amount
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <CurrencyInput
              name="amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium expense-date-field">
            <span>
              Date
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input name="date" type="date" defaultValue={date} required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium expense-today-at-field">
            <span>
              Today at
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input
              name="todayAt"
              type="text"
              maxLength={160}
              defaultValue={todayAtDefaultValue}
              placeholder={todayAtDefaultValue || "e.g. At home"}
              required
            />
            <small>Shared by all expenses on this date.</small>
          </label>
          <label className="grid gap-1.5 text-sm font-medium expense-note-field">
            Note
            <textarea
              name="description"
              placeholder="Add a short note"
              rows={3}
            />
          </label>
        </ActionForm>
      </dialog>
    </>
  );
}
