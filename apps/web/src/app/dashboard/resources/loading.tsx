export default function ResourcesLoading() {
  return (
    <div
      className="finance-layout resource-layout"
      id="resource-layout"
      data-resource-section="resource-dashboard"
      aria-busy="true"
    >
      <div className="resource-sidenav" aria-hidden="true">
        <div className="h-7 w-32 animate-pulse rounded bg-[var(--line)]" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-8 animate-pulse rounded bg-[var(--line)]"
            />
          ))}
        </div>
      </div>
      <div className="finance-page space-y-6">
        <section
          id="resource-dashboard"
          aria-label="Loading inventory dashboard"
          className="panel space-y-4 p-6"
        >
          <div className="h-8 w-64 animate-pulse rounded bg-[var(--line)]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-xl border border-[var(--line)]"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-xl border border-[var(--line)]" />
        </section>
        <section
          id="resource-home"
          aria-label="Loading home inventory"
          className="panel h-48 animate-pulse"
        />
      </div>
    </div>
  );
}
