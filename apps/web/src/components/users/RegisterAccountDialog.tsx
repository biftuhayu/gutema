'use client';

import type { ReactNode } from 'react';
import { useCallback, useId, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { FormState } from '@app/types';
import { RegisterAccountForm } from './RegisterAccountForm';

export function RegisterAccountDialog({
  action,
  triggerClassName = 'btn user-register-button',
  triggerLabel = 'Register account',
  triggerIcon,
  triggerAriaLabel,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  triggerClassName?: string;
  triggerLabel?: string;
  triggerIcon?: ReactNode;
  triggerAriaLabel?: string;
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
        className={triggerClassName}
        type="button"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-label={triggerAriaLabel}
        title={triggerAriaLabel}
        onClick={() => dialogRef.current?.showModal()}
      >
        {triggerIcon}
        {triggerLabel}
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
          <h2 id={`${dialogId}-title`}>Register account</h2>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close"
            onClick={closeDialog}
          >
            ×
          </button>
        </div>
        <RegisterAccountForm action={action} onSuccess={handleSuccess} />
      </dialog>
    </>
  );
}
