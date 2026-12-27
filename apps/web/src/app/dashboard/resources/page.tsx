import Link from "next/link";
import { NavigationIcon } from "@/components/common/NavigationIcon";
import { CollapsibleSideNav } from "@/components/common/CollapsibleSideNav";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { AsantiResourceDialog } from "@/components/resources/AsantiResourceDialog";
import { AsantiAnalysisTabs } from "@/components/resources/AsantiAnalysisTabs";
import { AsantiResourceTable } from "@/components/resources/AsantiResourceTable";
import { AsantiTabs } from "@/components/resources/AsantiTabs";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { api, getMe } from "@/lib/api";
import { ProfilePhoto } from "@/components/common/ProfilePhoto";
import { ResourceDefaultSection } from "./ResourceDefaultSection";
import type { Resource, ResourceLocation, User } from "@app/types";
import { createResourceAtHome, createResourceAtLocation } from "../actions";

const etbFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "ETB",
});

const goodsExportColumns = [
  "Goods",
  "Quantity",
  "Price (ETB)",
  "Color",
  "Date",
  "Remark",
  "Status",
];

function goodsExportRows(resources: Resource[]) {
  return resources.map((resource) => [
    resource.name,
    `${resource.quantity.toLocaleString("en-US", { maximumFractionDigits: 3 })}${resource.unit ? ` ${resource.unit}` : ""}`,
    resource.purchaseAmount,
    resource.color ?? "",
    resource.date?.slice(0, 10) ?? "",
    resource.notes ?? "",
    resource.status,
  ]);
}

function overviewExportSections(location: string, resources: Resource[], analysis: ResourceAnalysisData) {
  return [{
    title: `${location} overview`,
    columns: ["Metric", "Value"],
    rows: [
      ["Price (ETB)", analysis.totalPrice],
      ["Registered entries", resources.length],
      ["Unique goods", analysis.uniqueGoods],
      ["Colors recorded", analysis.uniqueColors],
    ],
  }];
}

function analyticsExportSections(location: string, analysis: ResourceAnalysisData) {
  return [
    {
      title: `${location} goods totals`,
      columns: ["Goods", "Value"],
      rows: analysis.goodsBars.map((item) => [item.label, item.displayValue ?? item.value]),
    },
    {
      title: `${location} purchase months`,
      columns: ["Month", "Value"],
      rows: analysis.monthBars.map((item) => [item.label, item.displayValue ?? item.value]),
    },
    {
      title: `${location} statuses`,
      columns: ["Status", "Value"],
      rows: analysis.statusBars.map((item) => [item.label, item.displayValue ?? item.value]),
    },
    {
      title: `${location} annual purchases`,
      columns: ["Year", "Paid (ETB)", "Entries", "Unique goods"],
      rows: analysis.annualPurchases.map((item) => [item.year, item.totalPaid, item.entries, item.uniqueGoods]),
    },
  ];
}

type AnalysisGroup = {
  key: string;
  label: string;
  unit: string;
  amount: number;
  entries: number;
  colors: Set<string>;
  latestDate: string | null;
};
type ChartValue = {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
};
type AnnualPurchaseSummary = {
  year: string;
  totalPaid: number;
  quantities: { unit: string; quantity: number }[];
  entries: number;
  uniqueGoods: number;
};
type QuantityTotal = { unit: string; quantity: number };
type AccountPriceRank = {
  userId: number;
  name: string;
  totalPrice: number;
  rank: number;
};
type ResourceAreaKind = "home" | "location" | "disposal";
type ResourceAreaSummary = {
  kind: ResourceAreaKind;
  label: string;
  entries: number;
  uniqueGoods: number;
  quantityByUnit: QuantityTotal[];
  recordedValue: number;
};
type ResourceAnalysisData = {
  quantityByUnit: QuantityTotal[];
  totalPrice: number;
  goods: AnalysisGroup[];
  uniqueGoods: number;
  uniqueColors: number;
  colors: { label: string; unit: string; amount: number; entries: number }[];
  goodsBars: ChartValue[];
  monthBars: ChartValue[];
  statusBars: ChartValue[];
  annualPurchases: AnnualPurchaseSummary[];
};

function quantityTotals(resources: Resource[]): QuantityTotal[] {
  const totals = new Map<string, QuantityTotal>();
  for (const resource of resources) {
    const unit = resource.unit?.trim() || "unspecified";
    const key = unit.toLowerCase();
    const current = totals.get(key);
    totals.set(key, {
      unit: current?.unit ?? unit,
      quantity: (current?.quantity ?? 0) + resource.quantity,
    });
  }
  return [...totals.values()].sort((a, b) => a.unit.localeCompare(b.unit));
}

function buildResourceAreaSummary(
  kind: ResourceAreaKind,
  label: string,
  resources: Resource[],
): ResourceAreaSummary {
  return {
    kind,
    label,
    entries: resources.length,
    uniqueGoods: new Set(resources.map((resource) => resource.name.trim().toLowerCase())).size,
    quantityByUnit: quantityTotals(resources),
    recordedValue: resources.reduce((total, resource) => total + resource.purchaseAmount, 0),
  };
}

function findAreaLeader(
  summaries: ResourceAreaSummary[],
  getValue: (summary: ResourceAreaSummary) => number,
) {
  const maximum = Math.max(0, ...summaries.map(getValue));
  if (maximum === 0) return null;
  return {
    labels: summaries.filter((summary) => getValue(summary) === maximum).map((summary) => summary.label),
    value: maximum,
  };
}

function formatQuantityTotals(totals: QuantityTotal[]): string {
  return totals
    .map(({ unit, quantity }) =>
      `${quantity.toLocaleString("en-US", { maximumFractionDigits: 3 })} ${unit}`,
    )
    .join(" · ") || "0";
}

function buildAccountPriceRanking(
  users: User[],
  resources: Resource[],
  locations: ResourceLocation[],
): AccountPriceRank[] {
  const totals = new Map(users.map((user) => [user.id, 0]));
  const ownerByLocation = new Map(
    locations.map((location) => [
      location.name.trim().toLowerCase(),
      location.ownerId,
    ]),
  );

  for (const resource of resources) {
    const ownerId = resource.location
      ? ownerByLocation.get(resource.location.trim().toLowerCase())
      : undefined;
    const accountId = ownerId ?? resource.createdById;
    if (accountId != null && totals.has(accountId)) {
      totals.set(accountId, (totals.get(accountId) ?? 0) + resource.purchaseAmount);
    }
  }

  const rankedAccounts = users
    .map((user) => ({
      userId: user.id,
      name: user.name,
      totalPrice: totals.get(user.id) ?? 0,
    }))
    .sort((a, b) => b.totalPrice - a.totalPrice || a.name.localeCompare(b.name));

  return rankedAccounts.map((account) => ({
    ...account,
    rank: 1 + rankedAccounts.filter((other) => other.totalPrice > account.totalPrice).length,
  }));
}

function buildResourceAnalysis(resources: Resource[]): ResourceAnalysisData {
  const goodsGroups = new Map<string, AnalysisGroup>();
  const colorGroups = new Map<string, { label: string; unit: string; amount: number; entries: number }>();
  const monthGroups = new Map<string, { month: string; unit: string; amount: number }>();
  const colorsSeen = new Set<string>();
  const yearlyPurchaseGroups = new Map<
    string,
    {
      totalPaid: number;
      quantities: Map<string, { unit: string; quantity: number }>;
      entries: number;
      goods: Set<string>;
    }
  >();
  const statusCounts: Record<Resource["status"], number> = {
    available: 0,
    in_use: 0,
    maintenance: 0,
    new: 0,
    excellent: 0,
    good: 0,
    faded_worn: 0,
    damaged_needs_repair: 0,
    retired_end_of_life: 0,
  };

  for (const resource of resources) {
    statusCounts[resource.status] += 1;
    const nameKey = resource.name.trim().toLowerCase();
    const unit = resource.unit?.trim() || "unspecified";
    const unitKey = unit.toLowerCase();
    const groupKey = `${nameKey}\u0000${unitKey}`;
    const group = goodsGroups.get(groupKey) ?? {
      key: groupKey,
      label: resource.name,
      unit,
      amount: 0,
      entries: 0,
      colors: new Set<string>(),
      latestDate: null,
    };
    group.amount += resource.quantity;
    group.entries += 1;
    if (resource.color?.trim()) group.colors.add(resource.color.trim());
    const date = resource.date?.slice(0, 10);
    if (date && (!group.latestDate || date > group.latestDate))
      group.latestDate = date;
    goodsGroups.set(groupKey, group);

    const colorLabel = resource.color?.trim() || "Not specified";
    const colorKey = colorLabel.toLowerCase();
    const colorGroupKey = `${colorKey}\u0000${unitKey}`;
    const colorGroup = colorGroups.get(colorGroupKey) ?? {
      label: colorLabel,
      unit,
      amount: 0,
      entries: 0,
    };
    colorGroup.amount += resource.quantity;
    colorGroup.entries += 1;
    colorGroups.set(colorGroupKey, colorGroup);
    if (colorLabel !== "Not specified") colorsSeen.add(colorKey);

    if (date) {
      const month = date.slice(0, 7);
      const monthKey = `${month}\u0000${unitKey}`;
      const monthGroup = monthGroups.get(monthKey) ?? { month, unit, amount: 0 };
      monthGroup.amount += resource.quantity;
      monthGroups.set(monthKey, monthGroup);

      const year = date.slice(0, 4);
      if (/^\d{4}$/.test(year)) {
        const yearlyGroup = yearlyPurchaseGroups.get(year) ?? {
          totalPaid: 0,
          quantities: new Map<string, { unit: string; quantity: number }>(),
          entries: 0,
          goods: new Set<string>(),
        };
        yearlyGroup.totalPaid += resource.purchaseAmount;
        const unit = resource.unit?.trim() || "unspecified";
        const unitKey = unit.toLowerCase();
        const unitTotal = yearlyGroup.quantities.get(unitKey);
        yearlyGroup.quantities.set(unitKey, {
          unit: unitTotal?.unit ?? unit,
          quantity: (unitTotal?.quantity ?? 0) + resource.quantity,
        });
        yearlyGroup.entries += 1;
        yearlyGroup.goods.add(nameKey);
        yearlyPurchaseGroups.set(year, yearlyGroup);
      }
    }
  }

  const goods = [...goodsGroups.values()].sort(
    (a, b) =>
      (b.latestDate ?? "").localeCompare(a.latestDate ?? "") ||
      b.amount - a.amount,
  );
  const goodsByAmount = [...goodsGroups.values()].sort(
    (a, b) => b.amount - a.amount,
  );
  const colors = [...colorGroups.values()].sort((a, b) => b.amount - a.amount);
  const months = [...monthGroups.values()]
    .sort((a, b) => a.month.localeCompare(b.month) || a.unit.localeCompare(b.unit))
    .slice(-12);
  const goodsBars: ChartValue[] = goodsByAmount
    .slice(0, 7)
    .map(({ label, unit, amount }) => ({ label: `${label} (${unit})`, value: amount }));
  if (goodsByAmount.length > 7) {
    const otherGoods = new Map<string, { unit: string; amount: number }>();
    for (const item of goodsByAmount.slice(7)) {
      const key = item.unit.toLowerCase();
      const group = otherGoods.get(key) ?? { unit: item.unit, amount: 0 };
      group.amount += item.amount;
      otherGoods.set(key, group);
    }
    goodsBars.push(...[...otherGoods.values()].map(({ unit, amount }) => ({
      label: `Other goods (${unit})`,
      value: amount,
    })));
  }
  const monthBars = months.map(({ month, unit, amount }) => ({
    label: `${new Intl.DateTimeFormat("en", {
      month: "short",
      year: "numeric",
    }).format(new Date(`${month}-01T12:00:00`))} (${unit})`,
    value: amount,
  }));
  const statuses: { status: Resource["status"]; label: string; color: string }[] = [
    { status: "available", label: "Available", color: "var(--chart-category-3)" },
    { status: "in_use", label: "In use", color: "var(--chart-category-1)" },
    { status: "maintenance", label: "Maintenance", color: "var(--chart-category-2)" },
    { status: "new", label: "New", color: "var(--chart-category-5)" },
    { status: "excellent", label: "Excellent", color: "var(--chart-category-6)" },
    { status: "good", label: "Good", color: "var(--chart-category-3)" },
    { status: "faded_worn", label: "Faded / Worn", color: "var(--chart-category-2)" },
    { status: "damaged_needs_repair", label: "Damaged / Needs Repair", color: "var(--chart-category-1)" },
    { status: "retired_end_of_life", label: "Retired / End of Life", color: "var(--chart-category-4)" },
  ];
  const statusBars: ChartValue[] = statuses.map(({ status, label, color }) => {
    const entries = statusCounts[status];
    const percentage = resources.length
      ? Math.round((entries / resources.length) * 100)
      : 0;
    return {
      label,
      value: percentage,
      displayValue: `${entries} · ${percentage}%`,
      color,
    };
  });
  const annualPurchases: AnnualPurchaseSummary[] = [...yearlyPurchaseGroups]
    .map(([year, group]) => ({
      year,
      totalPaid: group.totalPaid,
      quantities: [...group.quantities.values()],
      entries: group.entries,
      uniqueGoods: group.goods.size,
    }))
    .sort((a, b) => b.year.localeCompare(a.year));
  return {
    quantityByUnit: quantityTotals(resources),
    totalPrice: resources.reduce((total, resource) => total + resource.purchaseAmount, 0),
    goods,
    uniqueGoods: new Set(resources.map((resource) => resource.name.trim().toLowerCase())).size,
    uniqueColors: colorsSeen.size,
    colors,
    goodsBars,
    monthBars,
    statusBars,
    annualPurchases,
  };
}

function ResourceOverview({
  location,
  headingId,
  resources,
  analysis,
}: {
  location: string;
  headingId: string;
  resources: Resource[];
  analysis: ResourceAnalysisData;
}) {
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId}>{location} overview</h3>
      <div className="stats">
        <div className="stat">
          <b className="resource-summary-value">
            {etbFormatter.format(analysis.totalPrice)}
          </b>
          <span>Price (ETB)</span>
        </div>
        <div className="stat">
          <b>{resources.length.toLocaleString("en-US")}</b>
          <span>Registered entries</span>
        </div>
        <div className="stat">
          <b>{analysis.uniqueGoods.toLocaleString("en-US")}</b>
          <span>Unique goods</span>
        </div>
        <div className="stat">
          <b>
            {analysis.uniqueColors.toLocaleString("en-US")}
          </b>
          <span>Colors recorded</span>
        </div>
      </div>
      {resources.length === 0 && (
        <p className="empty">
          Register {location} goods to start tracking totals and trends.
        </p>
      )}
    </section>
  );
}

function ResourceAnalytics({
  headingId,
  analysis,
  accountPriceRanking,
  currentAccountId,
}: {
  headingId: string;
  analysis: ResourceAnalysisData;
  accountPriceRanking?: AccountPriceRank[];
  currentAccountId?: number;
}) {
  const { goods, colors, goodsBars, monthBars, statusBars, annualPurchases } = analysis;
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId}>Trends and breakdowns</h3>
      <div className="resource-analysis-charts">
        <div className="resource-analysis-chart" data-expandable-graph>
          <div className="graph-card-heading">
            <h4>Quantity by goods</h4>
            <GraphExpandButton />
          </div>
          {goodsBars.length ? (
            <ResourceBarChart values={goodsBars} />
          ) : (
            <p className="empty">
              Goods totals will appear after registration.
            </p>
          )}
        </div>
        <div className="resource-analysis-chart" data-expandable-graph>
          <div className="graph-card-heading">
            <h4>Quantity by month</h4>
            <GraphExpandButton />
          </div>
          {monthBars.length ? (
            <ResourceBarChart values={monthBars} />
          ) : (
            <p className="empty">
              Monthly totals will appear when entries have dates.
            </p>
          )}
        </div>
        <div className="resource-analysis-chart" data-expandable-graph>
          <div className="graph-card-heading">
            <h4>Status breakdown</h4>
            <GraphExpandButton />
          </div>
          <p className="meta">Registered entries · count and share</p>
          <ResourceBarChart values={statusBars} maxValue={100} />
          {accountPriceRanking && currentAccountId != null && (
            <AccountPriceRankCard
              accounts={accountPriceRanking}
              currentAccountId={currentAccountId}
            />
          )}
        </div>
        <div className="resource-analysis-chart" data-expandable-graph>
          <div className="graph-card-heading">
            <h4>Annual purchases</h4>
            <GraphExpandButton />
          </div>
          <p className="meta">Totals are grouped by purchase date.</p>
          {annualPurchases.length ? (
            <div className="resource-year-summary-list">
              {annualPurchases.map((summary) => (
                <article className="resource-year-summary" key={summary.year}>
                  <div className="resource-year-summary-heading">
                    <h5>{summary.year}</h5>
                    <strong>{etbFormatter.format(summary.totalPaid)}</strong>
                  </div>
                  <div className="resource-year-summary-metrics">
                    <div className="resource-year-summary-quantity">
                      <strong>{summary.quantities.map(({ unit, quantity }) => `${quantity.toLocaleString("en-US", { maximumFractionDigits: 3 })} ${unit}`).join(" · ") || "0"}</strong>
                      <span>Quantity by unit</span>
                    </div>
                    <div><strong>{summary.entries.toLocaleString("en-US")}</strong><span>Purchase entries</span></div>
                    <div><strong>{summary.uniqueGoods.toLocaleString("en-US")}</strong><span>Unique goods</span></div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty">Annual purchase summaries will appear for dated goods.</p>
          )}
          <p className="meta">Older entries show ETB 0 until their price is recorded. Goods without a unit appear as unspecified.</p>
        </div>
      </div>

      <AsantiAnalysisTabs
        goods={
          <div className="scroll">
            {goods.length ? (
              <table className="asanti-table">
                <thead>
                  <tr>
                    <th scope="col">Goods</th>
                    <th scope="col">Unit</th>
                    <th scope="col" className="num">
                      Total quantity
                    </th>
                    <th scope="col" className="num">
                      Entries
                    </th>
                    <th scope="col">Colors</th>
                    <th scope="col">Latest date</th>
                  </tr>
                </thead>
                <tbody>
                  {goods.map((group) => (
                    <tr key={group.key}>
                      <td>{group.label}</td>
                      <td>{group.unit}</td>
                      <td className="num">
                        {group.amount.toLocaleString("en-US", { maximumFractionDigits: 3 })}
                      </td>
                      <td className="num">{group.entries}</td>
                      <td>{[...group.colors].join(", ") || "-"}</td>
                      <td>{group.latestDate ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="empty">No goods to analyze yet.</p>
            )}
          </div>
        }
        colors={
          <div className="scroll">
            {colors.length ? (
              <table className="asanti-table">
                <thead>
                  <tr>
                    <th scope="col">Color</th>
                    <th scope="col">Unit</th>
                    <th scope="col" className="num">
                      Total quantity
                    </th>
                    <th scope="col" className="num">
                      Entries
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {colors.map((color) => (
                    <tr key={`${color.label}-${color.unit}`}>
                      <td>{color.label}</td>
                      <td>{color.unit}</td>
                      <td className="num">
                        {color.amount.toLocaleString("en-US", { maximumFractionDigits: 3 })}
                      </td>
                      <td className="num">{color.entries}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="empty">No colors to analyze yet.</p>
            )}
          </div>
        }
      />
    </section>
  );
}

function AccountPriceRankCard({
  accounts,
  currentAccountId,
}: {
  accounts: AccountPriceRank[];
  currentAccountId: number;
}) {
  const currentAccount = accounts.find(({ userId }) => userId === currentAccountId);
  if (!currentAccount) return null;

  return (
    <section className="resource-account-rank-card" aria-labelledby="resource-account-rank-heading">
      <h4 id="resource-account-rank-heading">Account price ranking</h4>
      <p className="resource-account-rank-summary">
        <strong>#{currentAccount.rank} of {accounts.length}</strong>
        <span>{etbFormatter.format(currentAccount.totalPrice)} total purchase price</span>
      </p>
      <ol className="resource-account-rank-list">
        {accounts.map((account) => (
          <li
            className={account.userId === currentAccountId ? "is-current" : undefined}
            key={account.userId}
          >
            <span className="resource-account-rank-position">#{account.rank}</span>
            <span className="resource-account-rank-name">
              {account.name}
              {account.userId === currentAccountId && <small>Current account</small>}
            </span>
            <strong>{etbFormatter.format(account.totalPrice)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ResourceBarChart({
  values,
  maxValue,
}: {
  values: ChartValue[];
  maxValue?: number;
}) {
  const max = Math.max(1, maxValue ?? 0, ...values.map(({ value }) => value));

  return (
    <div className="resource-analysis-bars" role="list">
      {values.map(({ label, value, displayValue, color }, index) => (
        <div className="resource-analysis-bar-row" key={`${label}-${index}`} role="listitem">
          <span className="resource-analysis-bar-label">{label}</span>
          <span className="resource-analysis-bar-track">
            <span
              style={{
                width: `${value > 0 ? Math.max((value / max) * 100, 1) : 0}%`,
                backgroundColor: color,
              }}
            />
          </span>
          <b className="resource-analysis-bar-value">
            {displayValue ?? value.toLocaleString("en-US")}
          </b>
        </div>
      ))}
    </div>
  );
}

type ResourceAccountSummary = {
  user: User;
  locationIndices: number[];
  entries: number;
  quantityByUnit: Map<string, QuantityTotal>;
  uniqueGoods: number;
};

function AdminResourceDashboard({
  users,
  resources,
  locations,
  homeResources,
  disposalResources,
}: {
  users: User[];
  resources: Resource[];
  locations: ResourceLocation[];
  homeResources: Resource[];
  disposalResources: Resource[];
}) {
  const summaries = new Map<number, ResourceAccountSummary>(
    users.map((user) => [
      user.id,
      { user, locationIndices: [], entries: 0, quantityByUnit: new Map(), uniqueGoods: 0 },
    ]),
  );
  const locationByName = new Map(
    locations.map((location, index) => [
      location.name.trim().toLowerCase(),
      { location, index },
    ]),
  );
  const userNameById = new Map(users.map((user) => [user.id, user.name]));
  const goodsByAccount = new Map<number, Set<string>>();
  const locationResourcesByName = new Map<string, Resource[]>();

  for (const resource of resources) {
    const locationName = resource.location?.trim().toLowerCase();
    if (!locationName) continue;
    const group = locationResourcesByName.get(locationName) ?? [];
    group.push(resource);
    locationResourcesByName.set(locationName, group);
  }

  locations.forEach((location, index) => {
    if (location.ownerId != null)
      summaries.get(location.ownerId)?.locationIndices.push(index);
  });

  for (const resource of resources) {
    const location = resource.location
      ? locationByName.get(resource.location.trim().toLowerCase())?.location
      : undefined;
    const accountId = location?.ownerId ?? resource.createdById;
    if (accountId == null) continue;
    const summary = summaries.get(accountId);
    if (!summary) continue;
    summary.entries += 1;
    const unit = resource.unit?.trim() || "unspecified";
    const unitKey = unit.toLowerCase();
    const unitTotal = summary.quantityByUnit.get(unitKey);
    summary.quantityByUnit.set(unitKey, {
      unit: unitTotal?.unit ?? unit,
      quantity: (unitTotal?.quantity ?? 0) + resource.quantity,
    });
    const goods = goodsByAccount.get(accountId) ?? new Set<string>();
    goods.add(resource.name.trim().toLowerCase());
    goodsByAccount.set(accountId, goods);
  }
  for (const [userId, goods] of goodsByAccount) {
    const summary = summaries.get(userId);
    if (summary) summary.uniqueGoods = goods.size;
  }

  const accounts = [...summaries.values()].sort(
    (a, b) => b.entries - a.entries || a.user.name.localeCompare(b.user.name),
  );
  const totalQuantity = quantityTotals(resources);
  const uniqueGoods = new Set(
    resources.map((resource) => resource.name.trim().toLowerCase()),
  ).size;
  const accountEntryChart = accounts.map(({ user, entries }) => ({
    label: user.name,
    value: entries,
  }));
  const accountQuantityChart = accounts
    .flatMap(({ user, quantityByUnit }) =>
      [...quantityByUnit.values()].map(({ unit, quantity }) => ({
        label: `${user.name} (${unit})`,
        value: quantity,
      })),
    )
    .sort((a, b) => b.value - a.value);
  const areaSummaries = [
    buildResourceAreaSummary("home", "Home", homeResources),
    ...locations.map((location) =>
      buildResourceAreaSummary(
        "location",
        location.name,
        locationResourcesByName.get(location.name.trim().toLowerCase()) ?? [],
      ),
    ),
    buildResourceAreaSummary("disposal", "Disposal", disposalResources),
  ];
  const entryLeader = findAreaLeader(areaSummaries, ({ entries }) => entries);
  const varietyLeader = findAreaLeader(areaSummaries, ({ uniqueGoods }) => uniqueGoods);
  const valueLeader = findAreaLeader(areaSummaries, ({ recordedValue }) => recordedValue);
  const areaColors = [
    "var(--chart-category-1)",
    "var(--chart-category-2)",
    "var(--chart-category-3)",
    "var(--chart-category-4)",
    "var(--chart-category-5)",
    "var(--chart-category-6)",
  ];
  const entryComparison = areaSummaries.map((summary, index) => ({
    label: summary.label,
    value: summary.entries,
    displayValue: `${summary.entries.toLocaleString("en-US")} entries`,
    color: summary.kind === "disposal" ? "var(--bad)" : areaColors[index % areaColors.length],
  }));
  const valueComparison = areaSummaries.map((summary, index) => ({
    label: summary.label,
    value: summary.recordedValue,
    displayValue: etbFormatter.format(summary.recordedValue),
    color: summary.kind === "disposal" ? "var(--bad)" : areaColors[index % areaColors.length],
  }));
  const disposalSummary = areaSummaries.find((summary) => summary.kind === "disposal");
  return (
    <section className="panel resource-admin-dashboard" id="resource-dashboard">
      <header className="page-heading">
        <div>
          <h2>Inventory dashboard</h2>
          <p className="meta">
            All accounts, their locations, and registered goods.
          </p>
        </div>
        <DataExportMenu
          className="resource-dashboard-export"
          title="Inventory dashboard"
          visualTarget="#inventory-dashboard-summary"
          sections={[
            {
              title: "Inventory summary",
              columns: ["Metric", "Value"],
              rows: [
                ["Accounts", users.length.toLocaleString("en-US")],
                ["Active accounts", users.filter((user) => user.active).length.toLocaleString("en-US")],
                ["Locations", locations.length.toLocaleString("en-US")],
                ["Registered entries", resources.length.toLocaleString("en-US")],
                ["Quantity by unit", formatQuantityTotals(totalQuantity)],
                ["Unique goods", uniqueGoods.toLocaleString("en-US")],
              ],
            },
          ]}
        />
      </header>
      <div className="stats" id="inventory-dashboard-summary">
        <div className="stat">
          <b>{users.length.toLocaleString("en-US")}</b>
          <span>Accounts</span>
        </div>
        <div className="stat">
          <b>
            {users.filter((user) => user.active).length.toLocaleString("en-US")}
          </b>
          <span>Active accounts</span>
        </div>
        <div className="stat">
          <b>{locations.length.toLocaleString("en-US")}</b>
          <span>Locations</span>
        </div>
        <div className="stat">
          <b>{resources.length.toLocaleString("en-US")}</b>
          <span>Registered entries</span>
        </div>
        <div className="stat">
          <b className="resource-summary-value">{formatQuantityTotals(totalQuantity)}</b>
          <span>Quantity by unit</span>
        </div>
        <div className="stat">
          <b>{uniqueGoods.toLocaleString("en-US")}</b>
          <span>Unique goods</span>
        </div>
      </div>
      <section className="resource-comparison" id="resource-area-comparison" aria-labelledby="resource-comparison-title">
        <header className="resource-comparison-heading">
          <div>
            <p className="resource-comparison-kicker">COMPARE BY AREA</p>
            <h3 id="resource-comparison-title">Home, locations &amp; disposal</h3>
            <p>Compare registered entries, variety, quantities and recorded purchase amounts.</p>
          </div>
          <div className="resource-comparison-actions">
            <DataExportMenu
              title="Compare by area"
              visualTarget="#resource-area-comparison"
              sections={[
                {
                  title: "Comparison highlights",
                  columns: ["Metric", "Area", "Value"],
                  rows: [
                    ["Most entries", entryLeader?.labels.join(", ") ?? "No entries yet", entryLeader?.value.toLocaleString("en-US") ?? ""],
                    ["Most unique goods", varietyLeader?.labels.join(", ") ?? "No entries yet", varietyLeader?.value.toLocaleString("en-US") ?? ""],
                    ["Highest recorded purchase total", valueLeader?.labels.join(", ") ?? "No amount recorded", valueLeader ? etbFormatter.format(valueLeader.value) : ""],
                    ["Marked for disposal", disposalSummary?.entries ? `${disposalSummary.entries} entries` : "0 entries", formatQuantityTotals(disposalSummary?.quantityByUnit ?? [])],
                  ],
                },
                {
                  title: "Areas",
                  columns: ["Area", "Type", "Entries", "Unique goods", "Recorded purchase", "Quantity by unit"],
                  rows: areaSummaries.map((summary) => [
                    summary.label,
                    summary.kind,
                    summary.entries,
                    summary.uniqueGoods,
                    etbFormatter.format(summary.recordedValue),
                    formatQuantityTotals(summary.quantityByUnit),
                  ]),
                },
              ]}
            />
          </div>
        </header>
        <div className="resource-comparison-insights">
          <article className="resource-comparison-insight" data-insight="entries">
            <span>Most entries</span>
            <strong>{entryLeader?.labels.join(", ") ?? "No entries yet"}</strong>
            {entryLeader && <small>{entryLeader.value.toLocaleString("en-US")} registered entries</small>}
          </article>
          <article className="resource-comparison-insight" data-insight="variety">
            <span>Most unique goods</span>
            <strong>{varietyLeader?.labels.join(", ") ?? "No entries yet"}</strong>
            {varietyLeader && <small>{varietyLeader.value.toLocaleString("en-US")} distinct goods</small>}
          </article>
          <article className="resource-comparison-insight" data-insight="value">
            <span>Highest recorded purchase total</span>
            <strong>{valueLeader?.labels.join(", ") ?? "No amount recorded"}</strong>
            {valueLeader && <small>{etbFormatter.format(valueLeader.value)}</small>}
          </article>
          <article className="resource-comparison-insight" data-insight="disposal">
            <span>Marked for disposal</span>
            <strong>{(disposalSummary?.entries ?? 0).toLocaleString("en-US")} entries</strong>
            <small>{formatQuantityTotals(disposalSummary?.quantityByUnit ?? [])} · separate from active stock</small>
          </article>
        </div>
        <div className="resource-comparison-cards">
          {areaSummaries.map((summary, index) => (
            <article
              className="resource-comparison-card"
              data-area-kind={summary.kind}
              data-location-color={summary.kind === "location" ? (index - 1) % 6 : undefined}
              key={`${summary.kind}-${summary.label}`}
            >
              <header className="resource-comparison-card-heading">
                {summary.kind !== "disposal" && (
                  <span className="resource-comparison-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      {summary.kind === "home" ? (
                        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
                      ) : (
                        <>
                          <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
                          <circle cx="12" cy="10" r="2" />
                        </>
                      )}
                    </svg>
                  </span>
                )}
                <div>
                  <span className="resource-comparison-area-type">
                    {summary.kind === "home" ? "HOME" : summary.kind === "disposal" ? "DISPOSAL" : "LOCATION"}
                  </span>
                  <h4>{summary.label}</h4>
                </div>
                <span className="resource-comparison-entry-badge">
                  {summary.entries.toLocaleString("en-US")} {summary.entries === 1 ? "entry" : "entries"}
                </span>
              </header>
              <div className="resource-comparison-card-metrics">
                <div>
                  <span>Unique goods</span>
                  <strong>{summary.uniqueGoods.toLocaleString("en-US")}</strong>
                </div>
                <div>
                  <span>Recorded purchase</span>
                  <strong>{etbFormatter.format(summary.recordedValue)}</strong>
                </div>
              </div>
              <div className="resource-comparison-card-quantity">
                <span>Total quantity by unit</span>
                <strong>{formatQuantityTotals(summary.quantityByUnit)}</strong>
              </div>
            </article>
          ))}
        </div>
        <div className="resource-comparison-charts">
          <div className="resource-analysis-chart">
            <h4>Registered entries by area</h4>
            <ResourceBarChart values={entryComparison} />
          </div>
          <div className="resource-analysis-chart">
            <h4>Recorded purchase amount by area</h4>
            <ResourceBarChart values={valueComparison} />
          </div>
        </div>
        <p className="resource-comparison-note">
          Quantities are grouped by unit. Purchase totals use recorded ETB amounts; disposal entries are excluded from active locations.
        </p>
      </section>
      <div className="resource-analysis-charts">
        <div className="resource-analysis-chart">
          <h3>Entries by account</h3>
          {accountEntryChart.length ? (
            <ResourceBarChart values={accountEntryChart} />
          ) : (
            <p className="empty">No goods have been registered.</p>
          )}
        </div>
        <div className="resource-analysis-chart">
          <h3>Quantity by account</h3>
          {accountQuantityChart.length ? (
            <ResourceBarChart values={accountQuantityChart} />
          ) : (
            <p className="empty">No quantities to compare yet.</p>
          )}
        </div>
      </div>
      <div className="account-activity-panel" id="account-activity-panel" data-expandable-graph>
        <header className="account-activity-heading">
          <h3>Account activity</h3>
          <div className="account-activity-actions">
            <DataExportMenu
              title="Account activity"
              sections={[
                {
                  title: "Account activity",
                  columns: ["Account", "Email", "Status", "Role", "Locations", "Entries", "Quantity by unit", "Unique goods"],
                  rows: accounts.map((account) => [
                    account.user.name,
                    account.user.email,
                    account.user.active ? "Active" : "Inactive",
                    account.user.role,
                    account.locationIndices
                      .map((index) => locations[index]?.name)
                      .filter(Boolean)
                      .join(", "),
                    account.entries,
                    formatQuantityTotals([...account.quantityByUnit.values()]),
                    account.uniqueGoods,
                  ]),
                },
              ]}
            />
            <GraphExpandButton viewName="account activity" />
          </div>
        </header>
        <div className="scroll">
          <table className="asanti-table">
            <thead>
              <tr>
                <th scope="col">Account</th>
                <th scope="col">Status</th>
                <th scope="col">Locations</th>
                <th scope="col" className="num">
                  Entries
                </th>
                <th scope="col" className="num">
                  Quantity by unit
                </th>
                <th scope="col" className="num">
                  Unique goods
                </th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => {
                return (
                  <tr key={account.user.id}>
                    <td>
                      {account.user.name}
                      <br />
                      <small>{account.user.email}</small>
                    </td>
                    <td>
                      {account.user.active ? "Active" : "Inactive"} ·{" "}
                      {account.user.role}
                    </td>
                    <td>
                      {account.locationIndices.length ? (
                        <div className="resource-admin-location-links">
                          {account.locationIndices.map((index) => (
                            <Link
                              key={locations[index].name}
                              href={`/dashboard/resources?section=resource-location-${index}#resource-location-${index}`}
                              prefetch={false}
                            >
                              {locations[index].name}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="meta">None</span>
                      )}
                    </td>
                    <td className="num">
                      {account.entries.toLocaleString("en-US")}
                    </td>
                    <td className="num">
                      {formatQuantityTotals([...account.quantityByUnit.values()])}
                    </td>
                    <td className="num">
                      {account.uniqueGoods.toLocaleString("en-US")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const params = await searchParams;
  const requestedSection = Array.isArray(params.section)
    ? params.section[0]
    : params.section;
  const mePromise = getMe();
  const roleDataPromise = mePromise.then(async (me) => {
    const defaultSection = me.role === "admin" ? "resource-dashboard" : "resource-home";
    const section = requestedSection === "resource-dashboard" && me.role !== "admin"
      ? "resource-home"
      : requestedSection ?? defaultSection;
    const [locations, users, disposalResources, moveLocations] = await Promise.all([
      api<ResourceLocation[]>(
        me.role === "admin"
          ? "/resource-locations/manage"
          : "/resource-locations",
      ),
      me.role === "admin" ? api<User[]>("/users") : Promise.resolve<User[]>([]),
      me.role === "admin" ? api<Resource[]>("/resources/disposal") : Promise.resolve<Resource[]>([]),
      section === "resource-dashboard"
        ? Promise.resolve<ResourceLocation[]>([])
        : api<ResourceLocation[]>("/resource-locations/transfer-options"),
    ]);
    return { locations, users, disposalResources, moveLocations };
  });
  const [me, resources, homeResources, roleData] = await Promise.all([
    mePromise,
    api<Resource[]>("/resources"),
    api<Resource[]>("/resources/home"),
    roleDataPromise,
  ]);
  const { locations, users, disposalResources, moveLocations } = roleData;
  const locationSection = requestedSection?.match(/^resource-location-(\d+)$/);
  const requestedLocationIndex = locationSection ? Number(locationSection[1]) : -1;
  const activeSection = requestedSection === "resource-dashboard" && me.role === "admin"
    ? "resource-dashboard"
    : requestedSection === "resource-home"
      ? "resource-home"
      : requestedSection === "resource-disposal" && me.role === "admin"
        ? "resource-disposal"
        : requestedSection === "resource-unassigned" && resources.some((resource) => {
          const locationKey = resource.location?.trim().toLowerCase();
          return !locationKey
            || !locations.some((location) => location.name.trim().toLowerCase() === locationKey);
        })
          ? "resource-unassigned"
          : requestedLocationIndex >= 0 && requestedLocationIndex < locations.length
            ? `resource-location-${requestedLocationIndex}`
            : me.role === "admin"
              ? "resource-dashboard"
              : "resource-home";
  const configuredLocations = new Set(
    locations.map((location) => location.name.trim().toLowerCase()),
  );
  const homeAnalysis = buildResourceAnalysis(
    activeSection === "resource-home" ? homeResources : [],
  );
  const accountPriceRanking = me.role === "admin" && activeSection.startsWith("resource-location-")
    ? buildAccountPriceRanking(users, resources, locations)
    : undefined;
  const currentAccountLocationIndex = locations.findIndex(
    (location) => location.ownerId === me.id,
  );
  const resourcesByLocation = new Map<string, Resource[]>();
  const unassignedResources: Resource[] = [];
  for (const resource of resources) {
    const locationKey = resource.location?.trim().toLowerCase();
    if (!locationKey || !configuredLocations.has(locationKey)) {
      unassignedResources.push(resource);
      continue;
    }

    if (activeSection.startsWith("resource-location-")) {
      const locationResources = resourcesByLocation.get(locationKey);
      if (locationResources) locationResources.push(resource);
      else resourcesByLocation.set(locationKey, [resource]);
    }
  }

  return (
    <div
      className="finance-layout resource-layout"
      id="resource-layout"
      data-resource-section={activeSection}
    >
      <ResourceDefaultSection id={activeSection} />
      <CollapsibleSideNav
        className="resource-sidenav"
        title="Inventory"
        ariaLabel="Inventory sections"
      >
        {me.role === "admin" && (
          <Link
            className="resource-dashboard-nav-link"
            href="/dashboard/resources?section=resource-dashboard#resource-dashboard"
            prefetch={false}
            aria-current={activeSection === "resource-dashboard" ? "location" : undefined}
          >
            <NavigationIcon name="summary" />
            <span className="finance-sidenav-label">Dashboard</span>
          </Link>
        )}
        <Link
          className="resource-home-nav-link"
          href="/dashboard/resources?section=resource-home#resource-home"
          prefetch={false}
          aria-current={activeSection === "resource-home" ? "location" : undefined}
        >
          <NavigationIcon name="overview" />
          <span className="finance-sidenav-label">Home</span>
        </Link>
        {locations.map((location, index) => (
          <Link
            key={location.name}
            className="resource-location-nav-link"
            data-location-color={index % 6}
            href={`/dashboard/resources?section=resource-location-${index}#resource-location-${index}`}
            prefetch={false}
            aria-current={activeSection === `resource-location-${index}` ? "location" : undefined}
          >
            {location.ownerId == null ? (
              <NavigationIcon name="resources" />
            ) : (
              <ProfilePhoto
                name={location.ownerName ?? location.name}
                src={location.ownerId === me.id
                  ? "/dashboard/profile/photo"
                  : `/dashboard/users/${location.ownerId}/photo`}
                className="resource-location-photo"
              />
            )}
            <span className="finance-sidenav-label">{location.name}</span>
          </Link>
        ))}
        {me.role === "admin" && (
          <Link
            className="resource-disposal-nav-link"
            href="/dashboard/resources?section=resource-disposal#resource-disposal"
            prefetch={false}
            aria-current={activeSection === "resource-disposal" ? "location" : undefined}
            aria-label={`Disposal: ${disposalResources.length} ${disposalResources.length === 1 ? "good" : "goods"}`}
          >
            <NavigationIcon name="trash" />
            <span className="finance-sidenav-label">Disposal</span>
            <span className="badge resource-disposal-count" aria-hidden="true">
              {disposalResources.length}
            </span>
          </Link>
        )}
        {unassignedResources.length > 0 && (
          <Link
            href="/dashboard/resources?section=resource-unassigned#resource-unassigned"
            prefetch={false}
            aria-current={activeSection === "resource-unassigned" ? "location" : undefined}
            aria-label="Unassigned"
          >
            <NavigationIcon name="resources" />
            <span className="finance-sidenav-label">Unassigned</span>
          </Link>
        )}
      </CollapsibleSideNav>
      <div className="finance-page">
        {me.role === "admin" && activeSection === "resource-dashboard" && (
          <AdminResourceDashboard
            users={users}
            resources={resources}
            locations={locations}
            homeResources={homeResources}
            disposalResources={disposalResources}
          />
        )}
        {activeSection === "resource-home" && (
        <section className="panel scroll resource-home" id="resource-home" data-expandable-graph>
          <AsantiTabs
            location="Home"
            trailing={{
              overview: (
                <>
                  <DataExportMenu
                    title="Home overview"
                    sections={overviewExportSections("Home", homeResources, homeAnalysis)}
                    layout="cards"
                    cardStyles={[
                      { accent: "#49657a", tint: "#eef3f7" },
                      { accent: "#49657a", tint: "#eef3f7" },
                      { accent: "#49657a", tint: "#eef3f7" },
                      { accent: "#49657a", tint: "#eef3f7" },
                    ]}
                  />
                  {me.role === "admin" && (
                    <AsantiResourceDialog
                      location="Home"
                      locations={locations}
                      action={createResourceAtHome}
                    />
                  )}
                  <GraphExpandButton viewName="goods table" targetSelector="#resource-home" />
                </>
              ),
              analytics: (
                <>
                  <DataExportMenu
                    title="Home analytics"
                    sections={analyticsExportSections("Home", homeAnalysis)}
                  />
                  {me.role === "admin" && (
                    <AsantiResourceDialog
                      location="Home"
                      locations={locations}
                      action={createResourceAtHome}
                    />
                  )}
                  <GraphExpandButton viewName="goods table" targetSelector="#resource-home" />
                </>
              ),
              goods: (
                <>
                  <DataExportMenu
                    title="Home goods"
                    sections={[{ title: "Home goods", columns: goodsExportColumns, rows: goodsExportRows(homeResources) }]}
                  />
                  {me.role === "admin" && (
                    <AsantiResourceDialog
                      location="Home"
                      locations={locations}
                      action={createResourceAtHome}
                    />
                  )}
                  <GraphExpandButton viewName="goods table" targetSelector="#resource-home" />
                </>
              ),
            }}
            overview={
              <ResourceOverview
                location="Home"
                headingId="resource-home-overview-heading"
                resources={homeResources}
                analysis={homeAnalysis}
              />
            }
            analytics={
              <ResourceAnalytics
                headingId="resource-home-analytics-heading"
                analysis={homeAnalysis}
              />
            }
            goods={
              <AsantiResourceTable
                resources={homeResources}
                role={me.role}
                location="Home"
                locations={locations}
                moveLocations={moveLocations}
                readOnly={me.role !== "admin"}
              />
            }
          />
        </section>
        )}
        {locations.map(({ name: locationName }, index) => {
          const idPrefix = `resource-location-${index}`;
          if (activeSection !== idPrefix) return null;
          const locationResources =
            resourcesByLocation.get(locationName.trim().toLowerCase()) ?? [];
          const analysis = buildResourceAnalysis(locationResources);
          return (
            <section
              className="panel scroll resource-location-card"
              data-location-color={index % 6}
              data-expandable-graph
              id={idPrefix}
              key={locationName}
            >
              <AsantiTabs
                location={locationName}
                trailing={{
                  overview: (
                    <>
                      <DataExportMenu
                        title={`${locationName} overview`}
                        sections={overviewExportSections(locationName, locationResources, analysis)}
                        layout="cards"
                        cardStyles={[
                          { accent: "#49657a", tint: "#eef3f7" },
                          { accent: "#49657a", tint: "#eef3f7" },
                          { accent: "#49657a", tint: "#eef3f7" },
                          { accent: "#49657a", tint: "#eef3f7" },
                        ]}
                      />
                      {me.role === "admin" && (
                        <AsantiResourceDialog
                          location={locationName}
                          action={createResourceAtLocation.bind(null, locationName)}
                        />
                      )}
                      <GraphExpandButton viewName="goods table" targetSelector={`#${idPrefix}`} />
                    </>
                  ),
                  analytics: (
                    <>
                      <DataExportMenu
                        title={`${locationName} analytics`}
                        sections={analyticsExportSections(locationName, analysis)}
                      />
                      {me.role === "admin" && (
                        <AsantiResourceDialog
                          location={locationName}
                          action={createResourceAtLocation.bind(null, locationName)}
                        />
                      )}
                      <GraphExpandButton viewName="goods table" targetSelector={`#${idPrefix}`} />
                    </>
                  ),
                  goods: (
                    <>
                      <DataExportMenu
                        title={`${locationName} goods`}
                        sections={[{ title: `${locationName} goods`, columns: goodsExportColumns, rows: goodsExportRows(locationResources) }]}
                      />
                      {me.role === "admin" && (
                        <AsantiResourceDialog
                          location={locationName}
                          action={createResourceAtLocation.bind(null, locationName)}
                        />
                      )}
                      <GraphExpandButton viewName="goods table" targetSelector={`#${idPrefix}`} />
                    </>
                  ),
                }}
                overview={
                  <ResourceOverview
                    location={locationName}
                    headingId={`${idPrefix}-overview-heading`}
                    resources={locationResources}
                    analysis={analysis}
                  />
                }
                analytics={
                  <ResourceAnalytics
                    headingId={`${idPrefix}-analytics-heading`}
                    analysis={analysis}
                    accountPriceRanking={
                      me.role === "admin" && index === currentAccountLocationIndex
                        ? accountPriceRanking
                        : undefined
                    }
                    currentAccountId={me.id}
                  />
                }
                goods={
                  <AsantiResourceTable
                    resources={locationResources}
                    role={me.role}
                    location={locationName}
                    locations={locations}
                    moveLocations={moveLocations}
                  />
                }
              />
            </section>
          );
        })}
        {me.role === "admin" && activeSection === "resource-disposal" && (
          <section className="panel scroll" id="resource-disposal" data-expandable-graph>
            <header className="page-heading">
              <p className="meta">Goods marked for disposal across all users.</p>
              <div className="resource-page-heading-tools">
                <DataExportMenu
                  title="Disposal goods"
                  sections={[{ title: "Disposal goods", columns: goodsExportColumns, rows: goodsExportRows(disposalResources) }]}
                />
                <GraphExpandButton viewName="disposal goods" />
              </div>
            </header>
            <AsantiResourceTable
              resources={disposalResources}
              role={me.role}
              location="Disposal"
              locations={locations}
              moveLocations={moveLocations}
              disposalMode
            />
          </section>
        )}
        {activeSection === "resource-unassigned" && unassignedResources.length > 0 && (
          <section className="panel scroll" id="resource-unassigned">
            <header className="page-heading">
              <p className="meta">
                Choose a location in Edit to move goods into a managed section.
              </p>
              <DataExportMenu
                title="Unassigned goods"
                sections={[{ title: "Unassigned goods", columns: goodsExportColumns, rows: goodsExportRows(unassignedResources) }]}
              />
            </header>
            <AsantiResourceTable
              resources={unassignedResources}
              role={me.role}
              location="Unassigned"
              locations={locations}
              moveLocations={moveLocations}
            />
          </section>
        )}
        {activeSection === "resource-home" && locations.length === 0 && unassignedResources.length === 0 && (
          <section className="panel">
            <p className="empty">No inventory locations are configured.</p>
            <a href="/dashboard/settings#attachments">
              Manage inventory locations
            </a>
          </section>
        )}
      </div>
    </div>
  );
}
