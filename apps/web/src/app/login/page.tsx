'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login } from './actions';

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <main className="login">
      <h1>Sign in</h1>
      <p className="meta">For admins and operators.</p>
      <form action={action} className="stack">
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        <button className="btn" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p style={{ marginTop: '1.5rem' }}><Link href="/">Back to the blog</Link></p>
    </main>
  );
}
