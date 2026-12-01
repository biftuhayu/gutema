"use client";

import { useCallback, useId, useRef } from "react";
import { createDebt } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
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
  const title =
    direction === "borrowed" ? "Add a debt" : "Add money owed to you";

  return (
    <>
      <button
        className="btn plus-icon-button debt-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label={title}
        title={title}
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
            <p className="eyebrow">FINANCIAL TRACKING</p>
            <h2 id={`${dialogId}-title`}>{title}</h2>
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
        <p className="mb-5 text-sm text-[var(--muted)]">
          Track the original amount, current balance, and important dates.
        </p>
        <ActionForm
          action={createDebt}
          submit="Add record"
          className="grid gap-3"
          onSuccess={closeDialog}
        >
          <input type="hidden" name="direction" value={direction} />
          <label className="grid gap-1.5 text-sm font-medium">
            Name or purpose
            <input name="title" minLength={2} maxLength={120} required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {counterpartyLabel}
            <input name="counterparty" minLength={2} maxLength={120} required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Original amount
            <CurrencyInput
              name="principalAmount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Start date
              <input name="startDate" type="date" defaultValue={today} required />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Due date <span className="optional">(optional)</span>
              <input name="dueDate" type="date" />
            </label>
          </div>
          <label className="grid gap-1.5 text-sm font-medium">
            Annual interest rate (%){" "}
            <span className="optional">(optional)</span>
            <input
              name="annualInterestRate"
              type="number"
              min="0"
              max="999.99"
              step="0.01"
              placeholder="0.00"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Notes <span className="optional">(optional)</span>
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
