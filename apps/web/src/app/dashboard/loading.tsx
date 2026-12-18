export default function DashboardLoading() {
  return (
    <section
      className="panel dashboard-loading-skeleton"
      aria-busy="true"
      aria-label="Loading dashboard page"
    >
      <span className="sr-only" role="status">
        Loading dashboard page
      </span>
      <div className="dashboard-loading-title animate-pulse rounded bg-[var(--line)]" />
      <div className="dashboard-loading-hero animate-pulse rounded-2xl bg-[var(--line)]" />
      <div className="dashboard-loading-stats">
        <div className="dashboard-loading-stat animate-pulse rounded-xl bg-[var(--line)]" />
        <div className="dashboard-loading-stat animate-pulse rounded-xl bg-[var(--line)]" />
        <div className="dashboard-loading-stat animate-pulse rounded-xl bg-[var(--line)]" />
      </div>
    </section>
  );
}
