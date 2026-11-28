'use client';

import { useCallback, useId, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { FormState, ResourceLocation } from '@app/types';
import { ActionForm } from '@/components/common/ActionForm';

export function AsantiResourceDialog({
  location,
  action,
  locations,
}: {
  location: string;
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  locations?: ResourceLocation[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const router = useRouter();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const handleSuccess = useCallback(() => {
    closeDialog();
    router.refresh();
  }, [closeDialog, router]);

  return (
    <>
      <button
        className="table-add-icon-button"
        type="button"
        aria-label={`Register goods for ${location}`}
        title={`Register goods for ${location}`}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog resource-register-dialog"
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
          <h2 id={`${dialogId}-title`}>Register goods for {location}</h2>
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
          action={action}
          submit="Register goods"
          onSuccess={handleSuccess}
          className="stack resource-register-form"
        >
          <div className="grid">
            <label><span className="resource-field-label">Goods<span className="required-field-marker" aria-hidden="true">*</span></span><input name="goods" required minLength={2} /></label>
            <label><span className="resource-field-label">Quantity<span className="required-field-marker" aria-hidden="true">*</span></span><input name="quantity" type="number" min={0} step="0.001" required defaultValue={1} placeholder="1" /></label>
            <label><span className="resource-field-label">Unit<span className="required-field-marker" aria-hidden="true">*</span></span><input name="unit" required maxLength={40} defaultValue="pcs" placeholder="pcs, m, L, kg" /></label>
            <label><span className="resource-field-label">Price (ETB)<span className="required-field-marker" aria-hidden="true">*</span></span><input name="purchaseAmount" type="number" min={0} step="0.01" required /></label>
            <label>Color<input name="color" /></label>
            <label><span className="resource-field-label">Date<span className="required-field-marker" aria-hidden="true">*</span></span><input name="date" type="date" required /></label>
            {locations && (
              <label><span className="resource-field-label">Location
                {locations.length > 0 && <span className="required-field-marker" aria-hidden="true">*</span>}
              </span>
                <select
                  name="location"
                  required={locations.length > 0}
                  defaultValue={location === 'Home' ? 'Home' : ''}
                >
                  {locations.length === 0 ? (
                    <option value="">Unassigned</option>
                  ) : (
                    <>
                      {location === 'Home' ? (
                        <option value="Home">Home</option>
                      ) : (
                        <option value="" disabled>Select a location</option>
                      )}
                      {locations.map((item) => (
                        <option key={item.name} value={item.name}>{item.name}</option>
                      ))}
                    </>
                  )}
                </select>
              </label>
            )}
          </div>
          <label>Remark<textarea name="remark" rows={3} /></label>
        </ActionForm>
      </dialog>
    </>
  );
}
