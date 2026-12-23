"use client";

import { useActionState, useState } from "react";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { revealDnsAddressSecret } from "@/app/dashboard/actions";

function RevealDnsAddressSecretForm({
  id,
  onHide,
}: {
  id: number;
  onHide: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    revealDnsAddressSecret.bind(null, id),
    undefined,
  );

  if (state?.secret !== undefined) {
    return (
      <div className="dns-address-secret">
        <strong>Password / recovery secret</strong>
        <code>{state.secret}</code>
        <button className="link" type="button" onClick={onHide}>Hide secret</button>
      </div>
    );
  }

  return (
    <form action={formAction} className="dns-address-secret-form">
      <CurrentPasswordField />
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn btn-secondary" type="submit" disabled={pending}>
        {pending ? "Verifying…" : "Verify and reveal"}
      </button>
      <button className="link" type="button" onClick={onHide}>Cancel</button>
    </form>
  );
}

export function DnsAddressSecret({
  id,
  hasSecret,
}: {
  id: number;
  hasSecret: boolean;
}) {
  const [revealing, setRevealing] = useState(false);
  if (!hasSecret) {
    return <p className="dns-address-no-secret">No password or recovery secret saved.</p>;
  }
  if (!revealing) {
    return (
      <button
        aria-label="Reveal password or recovery secret"
        className="dns-address-reveal-button"
        title="Reveal password or recovery secret"
        type="button"
        onClick={() => setRevealing(true)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.25 12s3.5-6.5 9.75-6.5 9.75 6.5 9.75 6.5-3.5 6.5-9.75 6.5S2.25 12 2.25 12Z" />
          <circle cx="12" cy="12" r="2.75" />
        </svg>
      </button>
    );
  }
  return (
    <RevealDnsAddressSecretForm
      key={id}
      id={id}
      onHide={() => setRevealing(false)}
    />
  );
}
