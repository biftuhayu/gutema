export function CurrentPasswordField() {
  return (
    <label className="current-password-field">
      <span>
        Current password
        <span className="required-field-marker" aria-hidden="true">
          *
        </span>
      </span>
      <input
        className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[var(--ink)]"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
      />
    </label>
  );
}
