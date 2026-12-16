'use client';

import { useActionState } from 'react';
import type { PasswordPolicy } from '@app/types';
import { changePassword } from '@/app/change-password/actions';

export function ChangePasswordForm({
  passwordPolicy,
}: {
  passwordPolicy: PasswordPolicy;
}) {
  const [state, action, pending] = useActionState(changePassword, undefined);

  return (
    <form action={action} className="stack password-change-form">
      <label>
        New password
        <input
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={passwordPolicy.minimumPasswordLength}
          required
        />
      </label>
      <label>
        Confirm new password
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={passwordPolicy.minimumPasswordLength}
          required
        />
      </label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>
        {pending ? 'Updating password…' : 'Update password'}
      </button>
    </form>
  );
}
