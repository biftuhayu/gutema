import Link from "next/link";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { api, money } from "@/lib/api";
import type {
  Resource,
  SavingsContributionMonth,
  SavingsGoal,
} from "@app/types";

type SearchParams = Promise<{ period?: string }>;
type InventoryAsset = { resource: Resource; source: string };
type TrendPoint = { label: string; period: string; amount: number };

const compactMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "ETB",
  notation: "compact",
  maximumFractionDigits: 1,
});

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function createTrend(
  contributions: SavingsContributionMonth[],
  period: "monthly" | "annual",
  currentMonth: string,
): TrendPoint[] {
  const [year, month] = currentMonth.split("-").map(Number);

  if (period === "monthly") {
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(year, month - 12 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      return {
        label: new Intl.DateTimeFormat("en", { month: "short" }).format(date),
        period: key,
        amount: contributions.reduce(
          (total, contribution) =>
            contribution.month === key && contribution.datePrecision !== "year"
              ? total + Number(contribution.amount)
              : total,
          0,
        ),
      };
    });
  }

  return Array.from({ length: 5 }, (_, index) => {
    const trendYear = year - 4 + index;
    return {
      label: String(trendYear),
      period: String(trendYear),
      amount: contributions.reduce(
        (total, contribution) =>
          contribution.month.slice(0, 4) === String(trendYear)
            ? total + Number(contribution.amount)
            : total,
        0,
      ),
    };
  });
}

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const period = params.period === "annual" ? "annual" : "monthly";
  const monthKey = currentMonthKey();
  const yearKey = monthKey.slice(0, 4);
  const [savingsGoals, contributions, businessResources, homeResources] =
    await Promise.all([
      api<SavingsGoal[]>("/finance/savings"),
      api<SavingsContributionMonth[]>("/finance/savings/analysis"),
      api<Resource[]>("/resources"),
      api<Resource[]>("/resources/home"),
    ]);

  const assets: InventoryAsset[] = [
    ...homeResources.map((resource) => ({ resource, source: "Home" })),
    ...businessResources.map((resource) => ({
      resource,
      source: resource.location?.trim() || "Inventory",
    })),
  ].sort(
    (left, right) =>
      Number(right.resource.purchaseAmount) -
        Number(left.resource.purchaseAmount) ||
      left.resource.name.localeCompare(right.resource.name),
  );
  const savingsBalance = savingsGoals.reduce(
    (total, goal) => total + Number(goal.currentAmount),
    0,
  );
  const inventoryValue = assets.reduce(
    (total, asset) => total + Number(asset.resource.purchaseAmount),
    0,
  );
  const totalAssets = savingsBalance + inventoryValue;
  const savedThisMonth = contributions.reduce(
    (total, contribution) =>
      contribution.month === monthKey && contribution.datePrecision !== "year"
        ? total + Number(contribution.amount)
        : total,
    0,
  );
  const savedThisYear = contributions.reduce(
    (total, contribution) =>
      contribution.month.slice(0, 4) === yearKey
        ? total + Number(contribution.amount)
        : total,
    0,
  );
  const selectedPeriodTotal =
    period === "annual" ? savedThisYear : savedThisMonth;
  const periodLabel =
    period === "annual"
      ? yearKey
      : new Intl.DateTimeFormat("en", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(`${monthKey}-01T12:00:00Z`));
  const trend = createTrend(contributions, period, monthKey);
  const maxTrend = Math.max(0, ...trend.map(({ amount }) => amount));
  const inventoryGroups = new Map<string, { value: number; count: number }>();
  for (const { resource } of assets) {
    const category = resource.type?.trim() || "Uncategorized";
    const group = inventoryGroups.get(category) ?? { value: 0, count: 0 };
    group.value += Number(resource.purchaseAmount);
    group.count += 1;
    inventoryGroups.set(category, group);
  }
  const inventoryByCategory = [...inventoryGroups.entries()]
    .map(([category, summary]) => ({ category, ...summary }))
    .sort((left, right) => right.value - left.value);
  const savingsShare =
    totalAssets > 0 ? (savingsBalance / totalAssets) * 100 : 0;
  const inventoryShare = totalAssets > 0 ? 100 - savingsShare : 0;
  const savingsRows = [...savingsGoals].sort(
    (left, right) =>
      Number(right.currentAmount) - Number(left.currentAmount) ||
      (left.bankName || left.name).localeCompare(right.bankName || right.name),
  );

  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--primary)_20%,var(--line))] bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary)]">
            Asset overview
          </p>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">
            A combined view of savings balances and active inventory, valued
            using recorded purchase amounts.
          </p>
        </div>
      </header>

      <section
        aria-label="Asset totals"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        {[
          {
            label: "Total assets",
            value: totalAssets,
            accent: "text-[var(--primary)]",
          },
          {
            label: "Savings balance",
            value: savingsBalance,
            accent: "text-emerald-700",
          },
          {
            label: "Inventory purchase value",
            value: inventoryValue,
            accent: "text-amber-700",
          },
          {
            label: `Saved in ${monthKey}`,
            value: savedThisMonth,
            accent: "text-emerald-700",
          },
          {
            label: `Saved in ${yearKey}`,
            value: savedThisYear,
            accent: "text-emerald-700",
          },
        ].map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            data-expandable-graph
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-h-10 text-sm font-medium leading-5 text-[var(--muted)]">
                {stat.label}
              </p>
              <GraphExpandButton viewName={stat.label} />
            </div>
            <p className={`mt-2 text-xl font-bold tabular-nums ${stat.accent}`}>
              {money(stat.value)}
            </p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <article
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
          data-expandable-graph
        >
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
              Portfolio mix
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              Where your assets are held
            </h2>
            </div>
            <GraphExpandButton viewName="asset portfolio mix" />
          </div>
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
            <svg
              viewBox="0 0 160 160"
              role="img"
              aria-label={`Savings ${savingsShare.toFixed(1)} percent, inventory ${inventoryShare.toFixed(1)} percent`}
              className="h-44 w-44 shrink-0"
            >
              <circle
                cx="80"
                cy="80"
                r="58"
                fill="none"
                stroke="var(--line)"
                strokeWidth="20"
              />
              {totalAssets > 0 && (
                <>
                  <circle
                    cx="80"
                    cy="80"
                    r="58"
                    fill="none"
                    stroke="#16834f"
                    strokeWidth="20"
                    strokeDasharray={`${(savingsShare / 100) * 364.42} 364.42`}
                    transform="rotate(-90 80 80)"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="58"
                    fill="none"
                    stroke="#b7791f"
                    strokeWidth="20"
                    strokeDasharray={`${(inventoryShare / 100) * 364.42} 364.42`}
                    strokeDashoffset={`${-((savingsShare / 100) * 364.42)}`}
                    transform="rotate(-90 80 80)"
                  />
                </>
              )}
              <text
                x="80"
                y="76"
                textAnchor="middle"
                className="fill-[var(--muted)] text-[9px] font-semibold uppercase"
              >
                Total assets
              </text>
              <text
                x="80"
                y="94"
                textAnchor="middle"
                className="fill-[var(--ink)] text-[11px] font-bold"
              >
                {compactMoney.format(totalAssets)}
              </text>
            </svg>
            <div className="grid w-full gap-3 sm:max-w-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[color-mix(in_srgb,#16834f_7%,var(--surface))] p-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="h-3 w-3 rounded-full bg-[#16834f]" />
                  Savings balance
                </span>
                <span className="ml-auto flex items-center gap-3">
                  <span className="rounded-full bg-[color-mix(in_srgb,#16834f_12%,var(--surface))] px-2 py-1 text-xs font-bold tabular-nums text-emerald-800">
                    {savingsShare.toFixed(1)}%
                  </span>
                  <strong className="text-sm tabular-nums">
                    {money(savingsBalance)}
                  </strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[color-mix(in_srgb,#b7791f_8%,var(--surface))] p-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="h-3 w-3 rounded-full bg-[#b7791f]" />
                  Inventory purchase value
                </span>
                <span className="ml-auto flex items-center gap-3">
                  <span className="rounded-full bg-[color-mix(in_srgb,#b7791f_14%,var(--surface))] px-2 py-1 text-xs font-bold tabular-nums text-amber-800">
                    {inventoryShare.toFixed(1)}%
                  </span>
                  <strong className="text-sm tabular-nums">
                    {money(inventoryValue)}
                  </strong>
                </span>
              </div>
              <p className="text-xs leading-5 text-[var(--muted)]">
                Inventory values use recorded purchase amounts; they are not
                depreciated or market valuations.
              </p>
            </div>
          </div>
        </article>

        <article
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
          data-expandable-graph
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                Savings trend
              </p>
              <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
                Contributions over time
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {periodLabel} total:{" "}
                <strong className="text-[var(--ink)]">
                  {money(selectedPeriodTotal)}
                </strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div
                className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--bg)] p-1"
                aria-label="Savings trend period"
              >
                {(["monthly", "annual"] as const).map((option) => (
                  <Link
                    key={option}
                    href={`/dashboard/assets?period=${option}`}
                    aria-current={period === option ? "page" : undefined}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold capitalize transition ${
                      period === option
                        ? "bg-[var(--surface)] text-[var(--primary)] shadow-sm"
                        : "text-[var(--muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {option}
                  </Link>
                ))}
              </div>
              <GraphExpandButton viewName="savings trend" />
            </div>
          </div>
          <div
            className="mt-6 flex h-48 items-end gap-2 border-b border-l border-[var(--line)] px-2 pb-2 pt-4 sm:gap-3"
            role="img"
            aria-label={`${period === "monthly" ? "Monthly" : "Annual"} savings contribution chart`}
          >
            {trend.map(({ label, amount, period: trendPeriod }) => (
              <div
                key={trendPeriod}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                title={`${label}: ${money(amount)}`}
              >
                <div className="flex h-full w-full items-end">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-emerald-700 to-emerald-400 transition-all"
                    style={{
                      height: `${maxTrend > 0 ? Math.max(3, (amount / maxTrend) * 100) : 0}%`,
                    }}
                  />
                </div>
                <span className="truncate text-[10px] font-medium text-[var(--muted)] sm:text-xs">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
          data-expandable-graph
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-semibold text-[var(--ink)]">
              Inventory value by type
            </h2>
            <GraphExpandButton viewName="inventory value by type" />
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Active stock grouped by its recorded purchase price.
          </p>
          {inventoryByCategory.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-[var(--line)] p-5 text-sm text-[var(--muted)]">
              No inventory values are recorded yet.
            </p>
          ) : (
            <ul className="mt-5 space-y-4">
              {inventoryByCategory.map(({ category, value, count }) => (
                <li key={category}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium">
                      {category}
                    </span>
                    <strong className="shrink-0 tabular-nums">
                      {money(value)}
                    </strong>
                  </div>
                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-[var(--bg)]"
                    role="img"
                    aria-label={`${category}: ${money(value)} across ${count} entries`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-300"
                      style={{
                        width: `${inventoryValue > 0 ? (value / inventoryValue) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {count} {count === 1 ? "item" : "items"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
          data-expandable-graph
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-semibold text-[var(--ink)]">
              Asset composition
            </h2>
            <GraphExpandButton viewName="asset composition" />
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Summary of the two asset sources included in this view.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-3 py-3 font-semibold">Asset source</th>
                  <th className="px-3 py-3 text-right font-semibold">
                    Entries
                  </th>
                  <th className="px-3 py-3 text-right font-semibold">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[var(--line)]">
                  <th className="px-3 py-3 font-medium">Savings accounts</th>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {savingsGoals.length}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">
                    {money(savingsBalance)}
                  </td>
                </tr>
                <tr className="border-b border-[var(--line)]">
                  <th className="px-3 py-3 font-medium">Inventory items</th>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {assets.length}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">
                    {money(inventoryValue)}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th className="px-3 py-3 font-bold">Total assets</th>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">
                    {savingsGoals.length + assets.length}
                  </td>
                  <td className="px-3 py-3 text-right font-bold text-[var(--primary)] tabular-nums">
                    {money(totalAssets)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
          data-expandable-graph
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-semibold text-[var(--ink)]">
              Savings account balances
            </h2>
            <GraphExpandButton viewName="savings account balances" />
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-3 py-3 font-semibold">Account</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Saved</th>
                </tr>
              </thead>
              <tbody>
                {savingsRows.map((goal) => (
                  <tr
                    key={goal.id}
                    className="border-b border-[var(--line)] last:border-0"
                  >
                    <th className="px-3 py-3 font-medium">
                      {goal.bankName || goal.name}
                    </th>
                    <td className="px-3 py-3 capitalize text-[var(--muted)]">
                      {goal.accountStatus}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">
                      {money(Number(goal.currentAmount))}
                    </td>
                  </tr>
                ))}
                {savingsRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-8 text-center text-[var(--muted)]"
                    >
                      No savings accounts are recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
          data-expandable-graph
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                Inventory items by price
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {assets.length} active items · {money(inventoryValue)} total
                recorded value
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/resources"
                className="text-sm font-semibold text-[var(--primary)] hover:underline"
              >
                Manage inventory
              </Link>
              <GraphExpandButton viewName="inventory items by price" />
            </div>
          </div>
          <div className="mt-4 max-h-[34rem] overflow-auto rounded-xl border border-[var(--line)]">
            <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
              <thead className="sticky top-0 bg-[var(--bg)]">
                <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-3 py-3 font-semibold">Item</th>
                  <th className="px-3 py-3 font-semibold">Type</th>
                  <th className="px-3 py-3 font-semibold">Location</th>
                  <th className="px-3 py-3 text-right font-semibold">Price</th>
                </tr>
              </thead>
              <tbody>
                {assets.map(({ resource, source }) => (
                  <tr
                    key={`${source}-${resource.id}`}
                    className="border-b border-[var(--line)] last:border-0"
                  >
                    <th className="px-3 py-3 font-medium">{resource.name}</th>
                    <td className="px-3 py-3 text-[var(--muted)]">
                      {resource.type || "Uncategorized"}
                    </td>
                    <td className="px-3 py-3 text-[var(--muted)]">{source}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">
                      {money(Number(resource.purchaseAmount))}
                    </td>
                  </tr>
                ))}
                {assets.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-8 text-center text-[var(--muted)]"
                    >
                      No inventory items are recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </main>
  );
}
