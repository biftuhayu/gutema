export default function FinanceLoading() {
  return (
    <div className="finance-layout" aria-label="Loading finance dashboard" aria-busy="true">
      <nav className="finance-sidenav" aria-hidden="true">
        <div className="finance-sidenav-heading">
          <div className="h-5 w-20 animate-pulse rounded bg-[var(--line)]" />
        </div>
        <div className="finance-sidenav-links">
          {Array.from({ length: 1 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-[var(--line)]" />
          ))}
        </div>
      </nav>
      <div className="finance-page space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="h-9 w-64 animate-pulse rounded bg-[var(--line)]" />
          <div className="h-10 w-48 animate-pulse rounded bg-[var(--line)]" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="space-y-3 rounded-xl border border-[var(--line)] p-5"
            >
              <div className="h-4 w-28 animate-pulse rounded bg-[var(--line)]" />
              <div className="h-7 w-36 animate-pulse rounded bg-[var(--line)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
