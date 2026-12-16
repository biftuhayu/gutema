"use client";

import { useState, type FormEvent } from "react";
import type { SecurityAuditEvent, SecuritySettings } from "@app/types";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";

export function SecuritySettingsCards({
  settings,
  mfaEnabled: initialMfaEnabled,
}: {
  settings: SecuritySettings;
  mfaEnabled: boolean;
}) {
  const [values, setValues] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(initialMfaEnabled);
  const [mfaPassword, setMfaPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [enrollment, setEnrollment] = useState<{
    secret: string;
    otpauthUrl: string;
  } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [mfaError, setMfaError] = useState("");
  const [mfaBusy, setMfaBusy] = useState(false);
  const [auditEvents, setAuditEvents] = useState<SecurityAuditEvent[]>([]);
  const [auditError, setAuditError] = useState("");
  const [auditLoading, setAuditLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/security-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result?.message;
        throw new Error(
          typeof message === "string"
            ? message
            : Array.isArray(message) &&
                message.every((item: unknown) => typeof item === "string")
              ? message.join(" ")
              : "Could not save security settings.",
        );
      }
      if (!result || typeof result !== "object") {
        throw new Error("Security settings service returned an empty response.");
      }
      const updatedSettings = result as SecuritySettings;
      setValues(updatedSettings);
      window.dispatchEvent(
        new CustomEvent("security-settings-updated", {
          detail: updatedSettings,
        }),
      );
      setSaved(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save security settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  const update = (key: keyof SecuritySettings, value: string) => {
    setValues((current) => ({ ...current, [key]: Number(value) }));
    setSaved(false);
  };

  const updateBoolean = (key: keyof SecuritySettings, value: boolean) => {
    setValues((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const mfaRequest = async (action: "enroll" | "confirm" | "disable", body: object) => {
    const response = await fetch(`/api/auth/me/mfa/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const message = result?.message;
      throw new Error(
        typeof message === "string"
          ? message
          : Array.isArray(message) &&
              message.every((item: unknown) => typeof item === "string")
            ? message.join(" ")
            : "Could not update authenticator settings.",
      );
    }
    if (!result || typeof result !== "object") {
      throw new Error("Authenticator service returned an empty response.");
    }
    return result;
  };

  const startMfaEnrollment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaBusy(true);
    setMfaError("");
    try {
      const result = await mfaRequest("enroll", { password: mfaPassword });
      setEnrollment({ secret: result.secret, otpauthUrl: result.otpauthUrl });
      setMfaCode("");
    } catch (cause) {
      setMfaError(cause instanceof Error ? cause.message : "Could not start authenticator setup.");
    } finally {
      setMfaBusy(false);
    }
  };

  const confirmMfaEnrollment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaBusy(true);
    setMfaError("");
    try {
      const result = await mfaRequest("confirm", { code: mfaCode });
      setMfaEnabled(true);
      setRecoveryCodes(Array.isArray(result.recoveryCodes) ? result.recoveryCodes : []);
      setEnrollment(null);
      setMfaPassword("");
      setMfaCode("");
    } catch (cause) {
      setMfaError(cause instanceof Error ? cause.message : "Could not enable authenticator.");
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaBusy(true);
    setMfaError("");
    try {
      await mfaRequest("disable", { password: mfaPassword, code: mfaCode });
      setMfaEnabled(false);
      setMfaPassword("");
      setMfaCode("");
      setRecoveryCodes([]);
    } catch (cause) {
      setMfaError(cause instanceof Error ? cause.message : "Could not disable authenticator.");
    } finally {
      setMfaBusy(false);
    }
  };

  const loadAuditEvents = async () => {
    setAuditLoading(true);
    setAuditError("");
    try {
      const response = await fetch("/api/security-settings/audit?limit=50");
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "Could not load security audit history.",
        );
      }
      if (!Array.isArray(result)) {
        throw new Error("Security audit service returned an invalid response.");
      }
      setAuditEvents(result as SecurityAuditEvent[]);
    } catch (cause) {
      setAuditError(cause instanceof Error ? cause.message : "Could not load security audit history.");
    } finally {
      setAuditLoading(false);
    }
  };

  return (
    <>
      <form
        className="panel settings-section security-settings-form"
        data-expandable-graph
        onSubmit={submit}
      >
        <div className="security-settings-heading">
          <div>
            <h2>Security controls</h2>
            <p className="meta">
              Set workspace-wide sign-in and session limits.
            </p>
          </div>
          <GraphExpandButton viewName="security controls" />
        </div>
        <div className="security-settings-grid">
          <article className="security-setting-card">
            <h3>Automatic logout</h3>
            <p className="meta">Sign out after this period without activity.</p>
            <label>
              Inactivity limit
              <select
                value={values.inactivityTimeoutMinutes}
                onChange={(event) =>
                  update("inactivityTimeoutMinutes", event.currentTarget.value)
                }
              >
                {[5, 15, 30, 60, 120, 240].map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
            </label>
          </article>
          <article className="security-setting-card">
            <h3>Temporary sign-in lock</h3>
            <p className="meta">
              Pause sign-in after repeated incorrect passwords.
            </p>
            <label>
              Failed attempts before lock
              <select
                value={values.failedLoginLimit}
                onChange={(event) =>
                  update("failedLoginLimit", event.currentTarget.value)
                }
              >
                {[2, 3, 4, 5, 7, 10, 15, 20].map((limit) => (
                  <option key={limit} value={limit}>
                    {limit} attempts
                  </option>
                ))}
              </select>
            </label>
            <label>
              Lock duration
              <select
                value={values.lockoutDurationMinutes}
                onChange={(event) =>
                  update("lockoutDurationMinutes", event.currentTarget.value)
                }
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 10, 15, 30, 60, 240, 1440].map(
                  (minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes < 60
                        ? `${minutes} minutes`
                        : `${minutes / 60} hours`}
                    </option>
                  ),
                )}
              </select>
            </label>
          </article>
          <article className="security-setting-card">
            <h3>Browser session limit</h3>
            <p className="meta">
              Maximum simultaneous signed-in browsers per account.
            </p>
            <label>
              Active browsers
              <select
                value={values.maxBrowserSessions}
                onChange={(event) =>
                  update("maxBrowserSessions", event.currentTarget.value)
                }
              >
                {[1, 2, 3, 5, 10, 20].map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? "browser" : "browsers"}
                  </option>
                ))}
              </select>
            </label>
          </article>
          <article className="security-setting-card">
            <h3>Password policy</h3>
            <p className="meta">
              Apply requirements to new and administrator-reset passwords.
            </p>
            <label>
              Minimum password length
              <input
                type="number"
                min={12}
                max={64}
                step={1}
                value={values.minimumPasswordLength}
                onChange={(event) =>
                  update("minimumPasswordLength", event.currentTarget.value)
                }
              />
            </label>
            <label>
              Previous passwords to block
              <select
                value={values.passwordHistoryCount}
                onChange={(event) =>
                  update("passwordHistoryCount", event.currentTarget.value)
                }
              >
                {[1, 3, 5, 10, 15, 20].map((count) => (
                  <option key={count} value={count}>{count} passwords</option>
                ))}
              </select>
            </label>
            <div className="security-policy-checkboxes">
              {([
                ["passwordRequiresUppercase", "Require uppercase letters"],
                ["passwordRequiresLowercase", "Require lowercase letters"],
                ["passwordRequiresNumber", "Require a number"],
                ["passwordRequiresSymbol", "Require a symbol"],
              ] as const).map(([key, label]) => (
                <label key={key} className="security-checkbox-label">
                  <input
                    type="checkbox"
                    checked={values[key]}
                    onChange={(event) => updateBoolean(key, event.currentTarget.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </article>
          <article className="security-setting-card security-permanent-lock-card">
            <h3>Permanent account lock</h3>
            <p className="meta">
              Disable accounts after repeated failures. An admin must unlock
              them.
            </p>
            <label>
              Failed attempts before permanent lock
              <select
                value={values.permanentLockoutLimit}
                onChange={(event) =>
                  update("permanentLockoutLimit", event.currentTarget.value)
                }
              >
                {[2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30].map((limit) => (
                  <option key={limit} value={limit}>
                    {limit} attempts
                  </option>
                ))}
              </select>
            </label>
          </article>
          <article className="security-setting-card">
            <h3>Network sign-in rate limit</h3>
            <p className="meta">
              Temporarily block repeated failed sign-ins from the same network.
            </p>
            <label>
              Failed attempts
              <select
                value={values.signInRateLimitAttempts}
                onChange={(event) =>
                  update("signInRateLimitAttempts", event.currentTarget.value)
                }
              >
                {[5, 10, 15, 20, 30, 50, 75, 100].map((count) => (
                  <option key={count} value={count}>{count} attempts</option>
                ))}
              </select>
            </label>
            <label>
              Time window
              <select
                value={values.signInRateLimitWindowMinutes}
                onChange={(event) =>
                  update("signInRateLimitWindowMinutes", event.currentTarget.value)
                }
              >
                {[1, 5, 10, 15, 30, 60, 240, 1440].map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes < 60
                      ? `${minutes} minutes`
                      : `${minutes / 60} hours`}
                  </option>
                ))}
              </select>
            </label>
          </article>
          <article className="security-setting-card">
            <h3>Administrator multi-factor authentication</h3>
            <p className="meta">
              Require an authenticator app when administrators sign in.
              Administrators already signed in will be prompted at their next
              sign-in.
            </p>
            <label className="security-checkbox-label">
              <input
                type="checkbox"
                checked={values.requireMfaForAdmins}
                onChange={(event) =>
                  updateBoolean("requireMfaForAdmins", event.currentTarget.checked)
                }
              />
              Enforce authenticator setup for administrators
            </label>
          </article>
        </div>
        <div className="security-settings-actions">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
          {saved && (
            <p className="good" role="status">
              Saved successfully.
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
      </form>

      <section className="panel settings-section" aria-labelledby="security-mfa-heading">
        <div>
          <h2 id="security-mfa-heading">Authenticator app</h2>
          <p className="meta">
            {mfaEnabled
              ? "An authenticator is connected to your account."
              : "Set up a time-based one-time password authenticator for this account."}
          </p>
        </div>
        {mfaEnabled && !values.requireMfaForAdmins ? (
          <form className="security-mfa-form" onSubmit={disableMfa}>
            <label>
              Current password
              <input
                type="password"
                autoComplete="current-password"
                value={mfaPassword}
                onChange={(event) => setMfaPassword(event.currentTarget.value)}
                required
              />
            </label>
            <label>
              Authenticator or recovery code
              <input
                value={mfaCode}
                onChange={(event) => setMfaCode(event.currentTarget.value)}
                minLength={6}
                maxLength={64}
                required
              />
            </label>
            <button className="btn btn-danger" disabled={mfaBusy}>
              {mfaBusy ? "Disabling..." : "Disable authenticator"}
            </button>
          </form>
        ) : !mfaEnabled && !enrollment ? (
          <form className="security-mfa-form" onSubmit={startMfaEnrollment}>
            <label>
              Confirm your password
              <input
                type="password"
                autoComplete="current-password"
                value={mfaPassword}
                onChange={(event) => setMfaPassword(event.currentTarget.value)}
                required
              />
            </label>
            <button className="btn" disabled={mfaBusy}>
              {mfaBusy ? "Starting setup..." : "Set up authenticator"}
            </button>
          </form>
        ) : null}
        {enrollment && (
          <form className="security-mfa-enrollment" onSubmit={confirmMfaEnrollment}>
            <p>
              Add this setup key to your authenticator app, then enter its
              current code to verify the connection.
            </p>
            <code className="security-mfa-secret">{enrollment.secret}</code>
            <details>
              <summary>Show authenticator setup link</summary>
              <code className="security-mfa-secret">{enrollment.otpauthUrl}</code>
            </details>
            <label>
              Verification code
              <input
                autoComplete="one-time-code"
                value={mfaCode}
                onChange={(event) => setMfaCode(event.currentTarget.value)}
                minLength={6}
                maxLength={6}
                required
              />
            </label>
            <button className="btn" disabled={mfaBusy}>
              {mfaBusy ? "Verifying..." : "Verify and enable"}
            </button>
          </form>
        )}
        {values.requireMfaForAdmins && mfaEnabled && (
          <p className="meta">Authenticator cannot be disabled while administrator MFA is enforced.</p>
        )}
        {recoveryCodes.length > 0 && (
          <div className="security-recovery-codes" role="status">
            <h3>Save these one-time recovery codes</h3>
            <p className="meta">They will not be shown again after you leave this page.</p>
            <ul className="mfa-recovery-codes">
              {recoveryCodes.map((code) => <li key={code}><code>{code}</code></li>)}
            </ul>
            <button className="btn btn-ghost" type="button" onClick={() => setRecoveryCodes([])}>
              I have saved these codes
            </button>
          </div>
        )}
        {mfaError && <p className="error" role="alert">{mfaError}</p>}
      </section>

      <section className="panel settings-section" aria-labelledby="security-audit-heading">
        <div className="security-audit-heading">
          <div>
            <h2 id="security-audit-heading">Security audit history</h2>
            <p className="meta">Recent authentication and account-security events.</p>
          </div>
          <button className="btn btn-ghost" type="button" onClick={loadAuditEvents} disabled={auditLoading}>
            {auditLoading ? "Loading..." : auditEvents.length ? "Refresh history" : "Load history"}
          </button>
        </div>
        {auditError && <p className="error" role="alert">{auditError}</p>}
        {auditEvents.length > 0 ? (
          <ol className="security-audit-list">
            {auditEvents.map((event) => (
              <li key={event.id}>
                <div>
                  <strong>{event.eventType.replace(/\./g, " ")}</strong>
                  <span>
                    {event.actorUserId ? `Actor #${event.actorUserId}` : "System"}
                    {event.targetUserId ? ` · Account #${event.targetUserId}` : ""}
                    {event.details ? ` · ${event.details}` : ""}
                  </span>
                </div>
                <time dateTime={event.createdAt}>
                  {new Date(event.createdAt).toLocaleString()}
                </time>
              </li>
            ))}
          </ol>
        ) : !auditLoading && !auditError ? (
          <p className="meta">Load the latest events to review account activity.</p>
        ) : null}
      </section>
    </>
  );
}
