'use client';

import { useActionState } from 'react';
import { login } from '@/app/login/actions';

export function SignInForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="stack sign-in-form">
      <label>Username
        <input name="email" type="email" autoComplete="username" placeholder="you@example.com" required />
      </label>
      <label>Password
        <input name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
      </label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
