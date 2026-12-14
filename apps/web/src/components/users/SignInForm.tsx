'use client';

import { useActionState, useState } from 'react';
import { login } from '@/app/login/actions';

export function SignInForm({ initialExpanded = false }: { initialExpanded?: boolean }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [expanded, setExpanded] = useState(initialExpanded);

  return (
    <div className="sign-in-form-section">
      <button
        className="sign-in-form-toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls="sign-in-form"
        aria-label={expanded ? 'Hide login form' : 'Show login form'}
        onClick={() => setExpanded((value) => !value)}
      >
        <span aria-hidden="true">{expanded ? '‹' : '›'}</span>
      </button>
      {expanded && (
        <form id="sign-in-form" action={action} className="stack sign-in-form">
          <label>Email
            <input name="email" type="email" autoComplete="username" placeholder="you@example.com" required />
          </label>
          <label>Password
            <input name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
          </label>
          {state?.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
        </form>
      )}
    </div>
  );
}
