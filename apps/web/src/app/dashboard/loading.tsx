export default function DashboardLoading() {
  return (
    <div
      aria-label="Loading dashboard page"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="h-9 w-64 animate-pulse rounded bg-[var(--line)]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-xl border border-[var(--line)] p-5"
          >
            <div className="h-4 w-28 animate-pulse rounded bg-[var(--line)]" />
            <div className="h-7 w-36 animate-pulse rounded bg-[var(--line)]" />
          </div>
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl border border-[var(--line)]" />
    </div>
  );
}
