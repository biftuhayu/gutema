'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useId, useRef, type ReactNode } from 'react';
import { EditDialogContext } from './EditDialogContext';

export function EditButton({ title = 'Edit item', children }: { title?: string; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const router = useRouter();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const returnToPage = useCallback(() => {
    closeDialog();
    router.refresh();
  }, [closeDialog, router]);

  return (
    <>
      <button
        className="link action-link"
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Edit
      </button>
      <dialog
        ref={dialogRef}
        className="profile-dialog edit-dialog"
        aria-labelledby={`${dialogId}-title`}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow">EDIT</p>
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
        <EditDialogContext.Provider value={returnToPage}>
          <div className="edit-dialog-body">{children}</div>
        </EditDialogContext.Provider>
      </dialog>
    </>
  );
}

export function DeleteButton({ action, what = 'this item' }: { action: () => Promise<void>; what?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();

  return (
    <>
      <button
        className="link danger action-link action-link-danger"
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Delete
      </button>
      <dialog
        ref={dialogRef}
        className="profile-dialog delete-confirmation-dialog"
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow">CONFIRM DELETE</p>
            <h2 id={`${dialogId}-title`}>Delete {what}?</h2>
          </div>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            ×
          </button>
        </div>
        <p id={`${dialogId}-description`}>
          This action cannot be undone.
        </p>
        <form action={action} className="profile-dialog-actions">
          <button
            className="link"
            type="button"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button className="btn btn-danger" type="submit">Delete</button>
        </form>
      </dialog>
    </>
  );
}

export function StatusSelect({
  action, name, value, options,
}: {
  action: (data: FormData) => Promise<void>;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <form action={action} className="status">
      <select name={name} defaultValue={value} aria-label="Status" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </form>
  );
}
