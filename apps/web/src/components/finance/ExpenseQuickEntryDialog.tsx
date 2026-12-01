"use client";

import { useCallback, useId, useRef } from "react";
import { createExpense } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";

export function ExpenseQuickEntryDialog({ date }: { date: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      <button
        className="btn expense-quick-entry-button"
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
            <p className="eyebrow">QUICK ENTRY</p>
            <h2 id={`${dialogId}-title`}>Add an expense</h2>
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
          className="grid gap-3"
          onSuccess={closeDialog}
        >
          <label className="grid gap-1.5 text-sm font-medium">
            Category
            <select name="category" defaultValue="" required>
              <option value="" disabled>
                Select a category
              </option>
              <option value="Intertainment">Intertainment</option>
              <option value="Cafe spending">Cafe Spending</option>
              <option value="Home expenses">Home Expenses</option>
              <option value="Transport">Transport</option>
              <option value="Accommodation">Accommodation</option>
              <option value="debt">Debt Repayment</option>
              <option value="Social issue support">Social issue support</option>
              <option value="Community support">Community support</option>
              <option value="Encouragement">Encouragement</option>
              <option value="social activities">Social activities</option>
              <option value="family activities">Family activities</option>
              <option value="lobby">Lobby</option>
              <option value="Other">Other</option>
              <option value="None">None</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Amount
              <CurrencyInput
                name="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Date
              <input name="date" type="date" defaultValue={date} required />
            </label>
          </div>
          <label className="grid gap-1.5 text-sm font-medium">
            Note <span className="optional">(optional)</span>
            <input name="description" placeholder="Add a short note" />
          </label>
        </ActionForm>
      </dialog>
    </>
  );
}
