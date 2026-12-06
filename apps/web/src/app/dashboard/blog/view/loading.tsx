export default function BlogViewLoading() {
  return (
    <div
      aria-label="Loading published stories"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="h-9 w-72 animate-pulse rounded bg-[var(--line)]" />
      <div className="space-y-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-xl border border-[var(--line)] p-6"
          >
            <div className="h-4 w-32 animate-pulse rounded bg-[var(--line)]" />
            <div className="h-7 w-3/4 animate-pulse rounded bg-[var(--line)]" />
            <div className="h-4 w-full animate-pulse rounded bg-[var(--line)]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--line)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
