"use client";

import { useCallback, useId, useRef } from "react";
import { createInvestment } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import {
  investmentStatusOptions,
  investmentTypeOptions,
} from "./investment-options";

export function InvestmentDialog({ today }: { today: string }) {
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
        Add investment
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog overflow-y-auto investment-dialog"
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
            <p className="eyebrow">INVESTMENT TRACKER</p>
            <h2 id={`${dialogId}-title`}>Register investment</h2>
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
          action={createInvestment}
          submit="Save investment"
          className="investment-form"
          onSuccess={closeDialog}
        >
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Initiative name
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input name="title" minLength={2} maxLength={120} required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Investment type
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <select name="type" defaultValue="business" required>
              {investmentTypeOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">Provider or partner</span>
            <input name="provider" maxLength={120} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Status
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <select name="status" defaultValue="active" required>
              {investmentStatusOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Amount invested
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <CurrencyInput
              name="investedAmount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Current value{" "}
              <span className="optional">(defaults to amount invested)</span>
            </span>
            <CurrencyInput
              name="currentValue"
              type="number"
              min="0"
              step="0.01"
              placeholder="Same as amount invested"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Start date
              <span className="required-field-marker" aria-hidden="true">
                *
              </span>
            </span>
            <input name="startDate" type="date" defaultValue={today} required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">
              Expected review or exit date
            </span>
            <input name="targetDate" type="date" />
          </label>
          <label className="investment-form-full grid gap-1.5 text-sm font-medium">
            <span className="investment-field-label">Notes</span>
            <textarea name="description" rows={2} maxLength={500} />
          </label>
        </ActionForm>
      </dialog>
    </>
  );
}
