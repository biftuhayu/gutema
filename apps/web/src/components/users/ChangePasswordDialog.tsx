'use client';

import { useEffect, useRef } from 'react';
import type { PasswordPolicy } from '@app/types';
import { ChangePasswordForm } from './ChangePasswordForm';

export function ChangePasswordDialog({
  passwordPolicy,
}: {
  passwordPolicy: PasswordPolicy;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const requirements = [
    passwordPolicy.passwordRequiresUppercase && 'uppercase letters',
    passwordPolicy.passwordRequiresLowercase && 'lowercase letters',
    passwordPolicy.passwordRequiresNumber && 'a number',
    passwordPolicy.passwordRequiresSymbol && 'a symbol',
  ].filter((requirement): requirement is string => typeof requirement === 'string');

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
          Your administrator reset your password. Choose at least{" "}
          {passwordPolicy.minimumPasswordLength} characters
          {requirements.length > 0 ? ` with ${requirements.join(", ")}` : ""}.
          Avoid your name, username, and sequential numbers.
        </p>
        <ChangePasswordForm passwordPolicy={passwordPolicy} />
      </section>
    </dialog>
  );
}
