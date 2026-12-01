"use client";

import { useCallback, useId, useRef } from "react";
import { createOtherSaving } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { SavingsPeriodFields } from "@/components/savings/AddSavingsForm";

export function OtherSavingDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      <button
        className="btn btn-secondary"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={() => dialogRef.current?.showModal()}
      >
        Add Edir saving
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
            <p className="eyebrow">EDIR SAVINGS</p>
            <h2 id={`${dialogId}-title`}>Add Edir saving</h2>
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
          action={createOtherSaving}
          submit="Add Edir saving"
          className="other-saving-form"
          onSuccess={closeDialog}
        >
          <label className="grid gap-1.5 text-sm font-medium">
            Group or saving name
            <input
              name="name"
              placeholder="Edir group name"
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Current amount
            <CurrencyInput
              name="amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <SavingsPeriodFields />
          <label className="other-saving-note grid gap-1.5 text-sm font-medium">
            <span>
              Note <span className="optional">(optional)</span>
            </span>
            <input name="description" maxLength={500} />
          </label>
        </ActionForm>
      </dialog>
    </>
  );
}
