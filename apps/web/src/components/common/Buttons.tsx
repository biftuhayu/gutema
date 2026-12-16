'use client';

import { useRouter } from 'next/navigation';
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { EditDialogContext } from './EditDialogContext';
import type { FormState } from '@app/types';
import { NavigationIcon } from './NavigationIcon';

export function EditButton({
  title = 'Edit item',
  eyebrow = 'EDIT',
  dialogClassName,
  buttonLabel = '',
  buttonClassName = 'link action-link',
  buttonIcon,
  buttonAriaLabel,
  children,
}: {
  title?: string;
  eyebrow?: string;
  dialogClassName?: string;
  buttonLabel?: string;
  buttonClassName?: string;
  buttonIcon?: ReactNode;
  buttonAriaLabel?: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const router = useRouter();
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const accessibleLabel =
    buttonAriaLabel ?? (buttonLabel ? undefined : title || 'Edit item');
  const returnToPage = useCallback(() => {
    closeDialog();
    router.refresh();
  }, [closeDialog, router]);

  return (
    <>
      <button
        className={buttonClassName}
        type="button"
        aria-label={accessibleLabel}
        title={accessibleLabel}
        onClick={(event) => {
          if (event.currentTarget.closest('summary')) {
            event.preventDefault();
            event.stopPropagation();
          }
          dialogRef.current?.showModal();
        }}
      >
        {buttonIcon ?? (buttonLabel ? null : <NavigationIcon name="edit" />)}
        {buttonLabel}
      </button>
      <dialog
        ref={dialogRef}
        className={`profile-dialog edit-dialog ${dialogClassName ?? ''}`}
        aria-labelledby={title ? `${dialogId}-title` : undefined}
        aria-label={!title ? eyebrow || 'Edit dialog' : undefined}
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
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h2 id={`${dialogId}-title`}>{title}</h2>}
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

export function DeleteButton({
  action,
  what = 'this item',
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  what?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const closeDialog = useCallback(() => {
    formRef.current?.reset();
    dialogRef.current?.close();
  }, []);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      closeDialog();
      router.refresh();
    }
  }, [closeDialog, router, state]);

  return (
    <>
      <button
        className="link danger action-link action-link-danger"
        type="button"
        aria-label={`Delete ${what}`}
        title={`Delete ${what}`}
        onClick={() => dialogRef.current?.showModal()}
      >
        <NavigationIcon name="trash" />
      </button>
      <dialog
        ref={dialogRef}
        className="profile-dialog delete-confirmation-dialog"
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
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
            <h2 id={`${dialogId}-title`}>Delete {what}?</h2>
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
        <p id={`${dialogId}-description`}>
          This action cannot be undone.
        </p>
        <form
          ref={formRef}
          action={formAction}
          className="delete-confirmation-form"
        >
          <label className="delete-confirmation-password">
            Confirm your password
            <input
              className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {state?.error && (
            <p className="error" role="alert">
              {state.error}
            </p>
          )}
          <div className="profile-dialog-actions">
            <button className="btn btn-danger" type="submit" disabled={pending}>
              {pending ? 'Verifying…' : 'Delete'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function ResetButton({
  action,
  what,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  what: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const closeDialog = useCallback(() => {
    formRef.current?.reset();
    dialogRef.current?.close();
  }, []);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      closeDialog();
      router.refresh();
    }
  }, [closeDialog, router, state]);

  return (
    <>
      <button
        className="link action-link"
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Reset
      </button>
      <dialog
        ref={dialogRef}
        className="profile-dialog delete-confirmation-dialog"
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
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
            <p className="eyebrow">RESET SAVINGS</p>
            <h2 id={`${dialogId}-title`}>Reset saved amount?</h2>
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
        <p id={`${dialogId}-description`}>
          This sets the saved amount for {what} to ETB 0. The goal and account
          details will remain unchanged.
        </p>
        <form
          ref={formRef}
          action={formAction}
          className="delete-confirmation-form"
        >
          <label className="delete-confirmation-password">
            Confirm your password
            <input
              className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {state?.error && (
            <p className="error" role="alert">
              {state.error}
            </p>
          )}
          <div className="profile-dialog-actions">
            <button
              className="link"
              type="button"
              onClick={closeDialog}
            >
              Cancel
            </button>
            <button className="btn" type="submit" disabled={pending}>
              {pending ? "Verifying…" : "Reset amount"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function StatusSelect({
  action, name, value, options, ariaLabel = 'Status',
}: {
  action: (previousState: FormState, data: FormData) => Promise<FormState>;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  ariaLabel?: string;
}) {
  const normalizedValue = options.some((option) => option.value === value) ? value : options[0]?.value ?? value;
  const [selectedValue, setSelectedValue] = useState(normalizedValue);
  const [state, formAction, pending] = useActionState(action, undefined);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setSelectedValue(normalizedValue);
  }, [normalizedValue]);

  useEffect(() => {
    if (state?.error) setSelectedValue(normalizedValue);
  }, [normalizedValue, state]);

  return (
    <div className="status-control">
      <form action={formAction} className="status" onSubmit={(event) => event.preventDefault()}>
        <select
          name={name}
          value={selectedValue}
          aria-label={ariaLabel}
          disabled={pending}
          onChange={(event) => {
            const nextValue = event.currentTarget.value;
            const form = event.currentTarget.form;
            if (!form) return;
            const data = new FormData(form);
            data.set(name, nextValue);
            setSelectedValue(nextValue);
            startTransition(() => formAction(data));
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </form>
      {pending && <span className="status-message" role="status">Saving…</span>}
      {!pending && state?.error && <span className="status-error" role="alert">{state.error}</span>}
      {!pending && state?.ok && selectedValue === normalizedValue && <span className="status-message" role="status">Saved</span>}
    </div>
  );
}
