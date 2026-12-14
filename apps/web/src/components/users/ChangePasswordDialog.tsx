'use client';

import { useEffect, useRef } from 'react';
import { ChangePasswordForm } from './ChangePasswordForm';

export function ChangePasswordDialog({
  minimumPasswordLength,
}: {
  minimumPasswordLength: number;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="password-change-dialog"
      aria-labelledby="password-change-title"
      onCancel={(event) => event.preventDefault()}
    >
      <section className="password-change-card">
        <h1 id="password-change-title">Change your password</h1>
        <p>
          Your administrator reset your password. Choose at least {minimumPasswordLength} characters with
          uppercase and lowercase letters, a number, and a symbol. Avoid your name, username, and sequential
          numbers.
        </p>
        <ChangePasswordForm minimumPasswordLength={minimumPasswordLength} />
      </section>
    </dialog>
  );
}
