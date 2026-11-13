'use client';

import { useActionState, useContext, useEffect, useRef, type ReactNode } from 'react';
import type { FormState } from '@/lib/types';
import { EditDialogContext } from './EditDialogContext';

export function ActionForm({
  action, submit, children, resetOnSuccess = true, onSuccess,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  children: ReactNode;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  const closeEditDialog = useContext(EditDialogContext);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      (onSuccess ?? closeEditDialog)?.();
    }
  }, [closeEditDialog, onSuccess, resetOnSuccess, state]);

  return (
    <form ref={ref} action={formAction} className="stack">
      {children}
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Saving…' : submit}</button>
    </form>
  );
}
