'use client';

import { useActionState, useEffect, useRef, type ReactNode } from 'react';
import type { FormState } from '@/lib/types';

export function ActionForm({
  action, submit, children, resetOnSuccess = true,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  children: ReactNode;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (resetOnSuccess && state?.ok) ref.current?.reset(); }, [resetOnSuccess, state]);

  return (
    <form ref={ref} action={formAction} className="stack">
      {children}
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Saving…' : submit}</button>
    </form>
  );
}
