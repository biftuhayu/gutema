"use client";

import { useState, type FormEvent } from "react";
import type { SecuritySettings } from "@app/types";

export function SecuritySettingsCards({
  settings,
}: {
  settings: SecuritySettings;
}) {
  const [values, setValues] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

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
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result.message === "string"
            ? result.message
            : "Could not save security settings.",
        );
      }
      const updatedSettings = result as SecuritySettings;
      setValues(updatedSettings);
      window.dispatchEvent(
        new CustomEvent("security-settings-updated", { detail: updatedSettings }),
      );
      setSaved(true);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save security settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  const update = (key: keyof SecuritySettings, value: string) => {
    setValues((current) => ({ ...current, [key]: Number(value) }));
    setSaved(false);
  };

  return (
    <>
      <form className="panel settings-section" onSubmit={submit}>
        <div>
          <h2>Security controls</h2>
          <p className="meta">Set workspace-wide sign-in and session limits.</p>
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
            <p className="meta">Pause sign-in after repeated incorrect passwords.</p>
            <label>
              Failed attempts before lock
              <select
                value={values.failedLoginLimit}
                onChange={(event) =>
                  update("failedLoginLimit", event.currentTarget.value)
                }
              >
                {[3, 5, 10, 15, 20].map((limit) => (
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
                {[5, 15, 30, 60, 240, 1440].map((minutes) => (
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
            <h3>Browser session limit</h3>
            <p className="meta">Maximum simultaneous signed-in browsers per account.</p>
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
            <p className="meta">Minimum length required when a user changes a reset password.</p>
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
          </article>
          <article className="security-setting-card security-management-card">
            <h3>User management</h3>
            <p className="meta">
              Review accounts, roles, and access. Disable accounts that no longer
              need workspace access.
            </p>
            <a className="link" href="/dashboard/users/manage">
              Manage workspace accounts
            </a>
          </article>
        </div>
        <div className="security-settings-actions">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save security settings"}
          </button>
          {saved && <p className="good" role="status">Security settings saved.</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </form>

      <section className="panel settings-section" aria-labelledby="security-recommendations-heading">
        <div>
          <h2 id="security-recommendations-heading">Additional security safeguards</h2>
          <p className="meta">
            Recommended next steps; these protections are not enabled in the app yet.
          </p>
        </div>
        <div className="security-settings-grid">
          <article className="security-setting-card">
            <h3>Multi-factor authentication</h3>
            <p className="meta">
              Require a second verification factor, especially for administrator accounts.
            </p>
            <span className="badge">Recommended</span>
          </article>
          <article className="security-setting-card">
            <h3>Security audit history</h3>
            <p className="meta">
              Record sign-ins, lockouts, password changes, role changes, and account disables.
            </p>
            <span className="badge">Recommended</span>
          </article>
          <article className="security-setting-card">
            <h3>Password protection</h3>
            <p className="meta">
              Add stronger password rules and prevent reuse of recent passwords.
            </p>
            <span className="badge">Recommended</span>
          </article>
          <article className="security-setting-card">
            <h3>Sign-in rate limiting</h3>
            <p className="meta">
              Slow repeated attempts from the same network and monitor suspicious sign-in patterns.
            </p>
            <span className="badge">Recommended</span>
          </article>
        </div>
      </section>
    </>
  );
}
