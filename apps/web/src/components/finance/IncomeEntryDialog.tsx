"use client";

import { useCallback, useId, useRef } from "react";
import { createTransaction } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";

export function IncomeEntryDialog({ date }: { date: string }) {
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
        aria-label="Add income"
        title="Add income"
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
        className="profile-dialog income-entry-dialog overflow-y-auto"
        aria-label="Record income"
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
          <p className="eyebrow">INCOME</p>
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
          action={createTransaction}
          submit="Save transaction"
          className="income-entry-form"
          onSuccess={closeDialog}
        >
          <input type="hidden" name="type" value="income" />
          <div className="income-entry-fields">
            <label className="grid gap-1.5 text-sm font-medium">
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
                <option value="Salaries">Salaries</option>
                <option value="Perdiem">Perdiem</option>
                <option value="Bonuses">Bonuses</option>
                <option value="Business">Business</option>
                <option value="Capital Gains">Capital Gains</option>
                <option value="Dividends">Dividends</option>
                <option value="Interest Income">Interest Income</option>
                <option value="Rental Income">Rental Income</option>
                <option value="Royalties">Royalties</option>
                <option value="Residual / Digital Revenue">
                  Residual / Digital Revenue
                </option>
                <option value="Government Assistance">
                  Government Assistance
                </option>
                <option value="Gifts">Gifts</option>
                <option value="Inheritances">Inheritances</option>
                <option value="Tips and Commissions">
                  Tips and Commissions
                </option>
                <option value="Stocks">Stocks</option>
                <option value="Others">Others</option>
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
                step="0.01"
                min="0.01"
                placeholder="0.00"
                required
              />
            </label>
          </div>
          <div className="income-entry-fields">
            <label className="grid gap-1.5 text-sm font-medium">
              <span>
                Date
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <input name="date" type="date" defaultValue={date} required />
            </label>
            <label className="income-entry-description grid gap-1.5 text-sm font-medium">
              Description
              <textarea name="description" rows={3} />
            </label>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}
