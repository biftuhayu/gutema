"use client";

import { useCallback, useId, useRef } from "react";
import { createDebt } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { debtSources } from "@/components/finance/debtSources";
import type { DebtDirection } from "@app/types";

export function DebtFormDialog({
  direction,
  today,
}: {
  direction: DebtDirection;
  today: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const counterpartyLabel = direction === "borrowed" ? "Lender" : "Borrower";
  const triggerTitle =
    direction === "borrowed" ? "Add a debt" : "Add money owed to you";
  const title =
    direction === "borrowed" ? "Loan from ..." : "I am lending money to someone";

  return (
    <>
      <button
        className="btn plus-icon-button debt-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label={triggerTitle}
        title={triggerTitle}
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
        className="profile-dialog overflow-y-auto debt-create-dialog"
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
            <p className="eyebrow">FINANCIAL TRACKING</p>
            <h2
              id={`${dialogId}-title`}
              className={
                direction === "lent" ? "debt-caution-title" : undefined
              }
            >
              {title}
              {direction === "lent" && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  role="img"
                  aria-label="Caution"
                >
                  <path d="M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                  <path d="M12 9v4m0 3h.01" />
                </svg>
              )}
            </h2>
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
          action={createDebt}
          submit="Add record"
          className="debt-create-form"
          onSuccess={closeDialog}
        >
          <input type="hidden" name="direction" value={direction} />
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="debt-field-label">
              Name or purpose
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input name="title" minLength={2} maxLength={120} required />
          </label>
          {direction === "borrowed" && (
            <label className="grid gap-1.5 text-sm font-medium">
              <span className="debt-field-label">
                Source
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <select name="source" defaultValue="" required>
                <option value="" disabled>
                  Choose a source
                </option>
                {debtSources.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="debt-create-financial-fields">
            <label className="grid gap-1.5 text-sm font-medium">
              <span className="debt-field-label">
                {counterpartyLabel}
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                name="counterparty"
                minLength={2}
                maxLength={120}
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              <span className="debt-field-label">
                Original amount
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <CurrencyInput
                name="principalAmount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              <span className="debt-field-label">
                Annual interest rate (%){" "}
              </span>
              <input
                name="annualInterestRate"
                type="number"
                min="0"
                max="999.99"
                step="0.01"
                placeholder="0.00"
              />
            </label>
          </div>
          <div className="debt-create-date-fields">
            <label className="grid gap-1.5 text-sm font-medium">
              <span className="debt-field-label">
                Start date
                <span className="required-field-marker" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                name="startDate"
                type="date"
                defaultValue={today}
                required
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              <span className="debt-field-label">Due date</span>
              <input name="dueDate" type="date" />
            </label>
          </div>
          <label className="debt-create-notes-field grid gap-1.5 text-sm font-medium">
            <span className="debt-field-label">Notes</span>
            <textarea name="description" rows={2} maxLength={500} />
          </label>
          <p className="text-xs text-[var(--muted)]">
            Interest is for reference only. Balances change when you record
            payments.
          </p>
        </ActionForm>
      </dialog>
    </>
  );
}
