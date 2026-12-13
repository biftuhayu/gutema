"use client";

import { useCallback, useId, useRef } from "react";
import { createBusinessInitiative } from "@/app/dashboard/actions";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { businessSectorOptions, businessStatusOptions } from "./business-options";

export function BusinessDialog({ today }: { today: string }) {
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
        Add business
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog business-dialog overflow-y-auto"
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
            <p className="eyebrow">BUSINESS TRACKER</p>
            <h2 id={`${dialogId}-title`}>Register business initiative</h2>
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
          action={createBusinessInitiative}
          submit="Save business"
          className="business-form"
          onSuccess={closeDialog}
        >
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Business name <span className="required-field-marker" aria-hidden="true">*</span></span>
            <input name="title" minLength={2} maxLength={120} placeholder="Enter business name" required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Sector <span className="required-field-marker" aria-hidden="true">*</span></span>
            <select name="sector" defaultValue="other" required>
              {businessSectorOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Location
            <input name="location" maxLength={160} placeholder="Enter location" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Status <span className="required-field-marker" aria-hidden="true">*</span></span>
            <select name="status" defaultValue="planned" required>
              {businessStatusOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Capital invested <span className="required-field-marker" aria-hidden="true">*</span></span>
            <CurrencyInput
              name="capitalInvested"
              type="number"
              min="0"
              step="0.01"
              defaultValue={0}
              placeholder="Enter amount"
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Revenue to date <span className="required-field-marker" aria-hidden="true">*</span></span>
            <CurrencyInput
              name="revenueToDate"
              type="number"
              min="0"
              step="0.01"
              defaultValue={0}
              placeholder="Enter amount"
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Operating costs to date <span className="required-field-marker" aria-hidden="true">*</span></span>
            <CurrencyInput
              name="operatingCosts"
              type="number"
              min="0"
              step="0.01"
              defaultValue={0}
              placeholder="Enter amount"
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>Start date <span className="required-field-marker" aria-hidden="true">*</span></span>
            <input name="startDate" type="date" defaultValue={today} required />
          </label>
          <label className="business-form-full grid gap-1.5 text-sm font-medium">
            Notes
            <textarea name="description" rows={2} maxLength={500} placeholder="Enter notes" />
          </label>
        </ActionForm>
      </dialog>
    </>
  );
}
