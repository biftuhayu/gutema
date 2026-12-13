"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState } from "react";
import { createOtherSaving } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { SavingsPeriodFields } from "@/components/savings/AddSavingsForm";
import type { EdirName } from "@app/types";

export function OtherSavingDialog({ names }: { names: EdirName[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const [selectedName, setSelectedName] = useState(names[0]?.name ?? "");
  const [amount, setAmount] = useState(
    String(names[0]?.defaultContributionAmount ?? ""),
  );
  const [specialAmount, setSpecialAmount] = useState(
    String(names[0]?.defaultSpecialContributionAmount ?? ""),
  );
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const resetFormAndClose = useCallback(() => {
    const firstName = names[0];
    setSelectedName(firstName?.name ?? "");
    setAmount(String(firstName?.defaultContributionAmount ?? ""));
    setSpecialAmount(
      String(firstName?.defaultSpecialContributionAmount ?? ""),
    );
    closeDialog();
  }, [closeDialog, names]);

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
            onSuccess={resetFormAndClose}
          >
          <label className="grid gap-1.5 text-sm font-medium">
            <span>
              Edir name
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <select
              name="name"
              value={selectedName}
              onChange={(event) => {
                const nextName = event.currentTarget.value;
                const nextEdir = names.find(({ name }) => name === nextName);
                setSelectedName(nextName);
                setAmount(String(nextEdir?.defaultContributionAmount ?? ""));
                setSpecialAmount(
                  String(nextEdir?.defaultSpecialContributionAmount ?? ""),
                );
              }}
              required
            >
              {names.map((name) => (
                <option key={name.id} value={name.name}>
                  {name.name}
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
              min="0.01"
              max="9999999999.99"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.currentTarget.value)}
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Special contribution
            <CurrencyInput
              name="specialContributionAmount"
              type="number"
              min="0"
              max="9999999999.99"
              step="0.01"
              placeholder="0.00"
              value={specialAmount}
              onChange={(event) =>
                setSpecialAmount(event.currentTarget.value)
              }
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
