"use client";

import Link from "next/link";
import { useCallback, useId, useRef } from "react";
import { createOtherSaving } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { SavingsPeriodFields } from "@/components/savings/AddSavingsForm";

export function OtherSavingDialog({ names }: { names: string[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      <button
        className="btn plus-icon-button edir-saving-add-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label="Add Edir saving"
        title="Add Edir saving"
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
        aria-label="Add Edir saving"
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
        {names.length === 0 ? (
          <div className="other-saving-empty">
            <p>Add an Edir name in Settings before recording a balance.</p>
            <Link href="/dashboard/settings#social-management" onClick={closeDialog}>
              Open Edir settings
            </Link>
          </div>
        ) : (
          <ActionForm
            action={createOtherSaving}
            submit="Save"
            className="other-saving-form"
            onSuccess={closeDialog}
          >
          <label className="grid gap-1.5 text-sm font-medium">
            <span>
              Edir name
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <select name="name" defaultValue={names[0] ?? ""} required>
              {names.length === 0 && (
                <option value="" disabled>
                  Add Edir names in Settings first
                </option>
              )}
              {names.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>
              Contribution
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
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
            Note
            <textarea
              name="description"
              maxLength={500}
              rows={3}
              placeholder="Add a note"
            />
          </label>
          </ActionForm>
        )}
      </dialog>
    </>
  );
}
