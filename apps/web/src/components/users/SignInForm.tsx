'use client';

import { useActionState, useEffect, useState } from 'react';
import { login } from '@/app/login/actions';

function secondsUntil(timestamp: string) {
  return Math.max(0, Math.ceil((Date.parse(timestamp) - Date.now()) / 1000));
}

function LockoutCountdown({
  lockedUntil,
  failedAttempts,
  failedLoginLimit,
}: {
  lockedUntil: string;
  failedAttempts?: number;
  failedLoginLimit?: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    secondsUntil(lockedUntil),
  );

  useEffect(() => {
    const updateCountdown = () => setSecondsLeft(secondsUntil(lockedUntil));
    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [lockedUntil]);

  const countdown = `${Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0')}:${(secondsLeft % 60).toString().padStart(2, '0')}`;

  return (
    <div className="sign-in-lockout">
      {failedAttempts !== undefined && failedLoginLimit !== undefined && (
        <p className="sign-in-lockout-countdown" aria-live="off">
          Failed login attempts: {failedAttempts} of {failedLoginLimit}.
        </p>
      )}
      <p className="error" role="alert">
        Sign-in is temporarily locked for this account.
      </p>
      <p className="sign-in-lockout-countdown" aria-live="off">
        {secondsLeft > 0
          ? `Try again in ${countdown}.`
          : 'The lock has expired. You can try again now.'}
      </p>
    </div>
  );
}

export function SignInForm({ initialExpanded = false }: { initialExpanded?: boolean }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [expanded, setExpanded] = useState(initialExpanded);
  const [email, setEmail] = useState('');
  const [captcha, setCaptcha] = useState<{
    challengeToken: string;
    image: string;
  } | null>(null);
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [manualCaptchaRefresh, setManualCaptchaRefresh] = useState(0);
  const captchaRefreshKey = `${state?.captchaRefresh ?? 0}:${manualCaptchaRefresh}`;

  useEffect(() => {
    if (!state?.captchaRequired || state?.challengeToken || state?.mfaEnrolled) {
      setCaptcha(null);
      setCaptchaCode('');
      setCaptchaError('');
      setCaptchaLoading(false);
      return;
    }
    let active = true;
    setCaptcha(null);
    setCaptchaCode('');
    setCaptchaError('');
    setCaptchaLoading(true);
    void fetch('/api/auth/login-captcha', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            typeof result?.message === 'string'
              ? result.message
              : 'Could not load a verification code.',
          );
        }
        if (
          typeof result?.challengeToken !== 'string' ||
          typeof result?.image !== 'string'
        ) {
          throw new Error('Verification code service returned an invalid response.');
        }
        if (active) {
          setCaptcha({
            challengeToken: result.challengeToken,
            image: result.image,
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setCaptchaError(
            cause instanceof Error
              ? cause.message
              : 'Could not load a verification code.',
          );
        }
      })
      .finally(() => {
        if (active) setCaptchaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [captchaRefreshKey, state?.challengeToken, state?.mfaEnrolled]);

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
        state?.mfaEnrolled ? (
          <section className="stack sign-in-form" aria-live="polite">
            <h2>Save your recovery codes</h2>
            <p className="meta">
              These codes are shown once. Store them somewhere safe; each code
              can be used once if you lose access to your authenticator.
            </p>
            <ul className="mfa-recovery-codes">
              {(state.recoveryCodes ?? []).map((code: string) => (
                <li key={code}><code>{code}</code></li>
              ))}
            </ul>
            <a className="btn" href="/dashboard">Continue to Gutema</a>
          </section>
        ) : state?.challengeToken ? (
          <form id="sign-in-form" action={action} className="stack sign-in-form">
            <input type="hidden" name="challengeToken" value={state.challengeToken} />
            <input
              type="hidden"
              name="challengeType"
              value={state.mfaSetupRequired ? 'setup' : 'login'}
            />
            {state.mfaSetupRequired ? (
              <div className="sign-in-mfa-setup">
                <h2>Set up an authenticator</h2>
                <p>
                  Add this account in an authenticator app, then enter the
                  six-digit code it displays.
                </p>
                <p className="meta">Setup key</p>
                <code className="sign-in-mfa-secret">{state.setupSecret}</code>
                <details>
                  <summary>Show setup link</summary>
                  <code className="sign-in-mfa-secret">{state.otpauthUrl}</code>
                </details>
              </div>
            ) : (
              <div>
                <h2>Two-step verification</h2>
                <p className="meta">
                  Enter an authenticator code or an unused recovery code.
                </p>
              </div>
            )}
            <label>
              Verification code
              <input
                name="code"
                inputMode="text"
                autoComplete="one-time-code"
                minLength={6}
                maxLength={64}
                required
              />
            </label>
            {state.error && <p className="error" role="alert">{state.error}</p>}
            <button className="btn" disabled={pending}>
              {pending
                ? 'Verifying…'
                : state.mfaSetupRequired
                  ? 'Enable authenticator'
                  : 'Verify and sign in'}
            </button>
            <a href="/" className="meta">Use a different account</a>
          </form>
        ) : (
          <form id="sign-in-form" action={action} className="stack sign-in-form">
            <label>Email
              <input
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
                required
              />
            </label>
            <label>Password
              <input name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
            </label>
            {state?.captchaRequired && (
              <>
                <input
                  type="hidden"
                  name="captchaToken"
                  value={captcha?.challengeToken ?? ''}
                />
                <div className="sign-in-captcha-row">
                  <label>
                    Verification code
                    <input
                      name="captchaCode"
                      value={captchaCode}
                      onChange={(event) => setCaptchaCode(event.currentTarget.value)}
                      autoComplete="off"
                      autoCapitalize="characters"
                      maxLength={5}
                      required
                    />
                  </label>
                  <button
                    className="sign-in-captcha-refresh"
                    type="button"
                    onClick={() => setManualCaptchaRefresh((value) => value + 1)}
                    disabled={captchaLoading}
                    aria-label="Refresh verification code"
                  >
                    {captcha ? (
                      <img src={captcha.image} alt="Verification code" />
                    ) : (
                      <span>{captchaLoading ? 'Loading…' : 'Reload code'}</span>
                    )}
                  </button>
                </div>
                {captchaError && (
                  <p className="error" role="alert">{captchaError}</p>
                )}
              </>
            )}
            {state?.lockedUntil ? (
              <LockoutCountdown
                lockedUntil={state.lockedUntil}
                failedAttempts={state.failedAttempts}
                failedLoginLimit={state.failedLoginLimit}
              />
            ) : state?.permanentlyLocked ? (
              <div className="sign-in-lockout" role="alert">
                {state.failedAttempts !== undefined &&
                  state.failedLoginLimit !== undefined && (
                    <p className="sign-in-lockout-countdown" aria-live="off">
                      Failed login attempts: {state.failedAttempts} of{' '}
                      {state.failedLoginLimit}.
                    </p>
                  )}
                <p className="error">{state.error}</p>
              </div>
            ) : state?.failedAttempts !== undefined &&
              state.failedLoginLimit !== undefined ? (
              <div className="sign-in-login-feedback" role="alert">
                <p>
                  Failed login attempts: {state.failedAttempts} of{' '}
                  {state.failedLoginLimit}.
                </p>
                <p className="error">{state.error}</p>
              </div>
            ) : (
              state?.error && <p className="error" role="alert">{state.error}</p>
            )}
            <button
              className="btn"
              disabled={
                pending ||
                (state?.captchaRequired && (captchaLoading || !captcha))
              }
            >
              {pending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )
      )}
    </div>
  );
}
