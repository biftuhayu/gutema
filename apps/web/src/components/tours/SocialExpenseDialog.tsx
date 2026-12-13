"use client";

import { useCallback, useId, useRef } from "react";
import { createExpense } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";

export function SocialExpenseDialog({
  categories,
  date,
}: {
  categories: { value: string; label: string }[];
  date: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      <button
        className="btn plus-icon-button social-expense-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label="Add social expense"
        title="Add social expense"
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
          <p className="eyebrow" id={`${dialogId}-title`}>
            SOCIAL EXPENSE
          </p>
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
          submit="Save"
          className="social-expense-form"
          onSuccess={closeDialog}
        >
          <div className="social-expense-fields">
            <label className="grid gap-1.5 text-sm font-medium">
              <span>
                Activity
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <select name="category" defaultValue="" required>
                <option value="" disabled>
                  Select an activity
                </option>
                {categories.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              <span>
                Amount
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <CurrencyInput
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
          </div>
          <div className="social-expense-fields">
            <label className="grid gap-1.5 text-sm font-medium">
              <span>
                Date
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <input name="date" type="date" defaultValue={date} required />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              <span>Note</span>
              <textarea name="description" maxLength={500} rows={2} />
            </label>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}
