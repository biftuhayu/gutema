'use client';

import { useCallback, useId, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { FormState } from '@app/types';
import { ActionForm } from '@/components/common/ActionForm';

export function AsantiResourceDialog({
  location,
  action,
}: {
  location: string;
  action: (previous: FormState, data: FormData) => Promise<FormState>;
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
        className="btn user-register-button"
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={() => dialogRef.current?.showModal()}
      >
        Register goods
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="profile-dialog"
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
        <ActionForm action={action} submit="Register goods" onSuccess={handleSuccess}>
          <div className="grid">
            <label>Goods<input name="goods" required minLength={2} /></label>
            <label>Amount<input name="amount" type="number" min={0} step={1} required /></label>
            <label>Color<input name="color" /></label>
            <label>Date<input name="date" type="date" required /></label>
          </div>
          <label>Remark<textarea name="remark" rows={3} /></label>
        </ActionForm>
      </dialog>
    </>
  );
}
