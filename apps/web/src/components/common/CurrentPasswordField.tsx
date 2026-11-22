export function CurrentPasswordField() {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      Current password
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
