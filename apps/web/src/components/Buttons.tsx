'use client';

export function DeleteButton({ action, what = 'this item' }: { action: () => Promise<void>; what?: string }) {
  return (
    <form
      action={action}
      onSubmit={(e) => { if (!confirm(`Delete ${what}? This cannot be undone.`)) e.preventDefault(); }}
    >
      <button className="link danger">Delete</button>
    </form>
  );
}

export function StatusSelect({
  action, name, value, options,
}: {
  action: (data: FormData) => Promise<void>;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <form action={action} className="status">
      <select name={name} defaultValue={value} aria-label="Status" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </form>
  );
}
