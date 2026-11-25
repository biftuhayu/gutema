import { NavigationIcon } from "@/components/common/NavigationIcon";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import { AsantiResourceDialog } from "@/components/resources/AsantiResourceDialog";
import { AsantiAnalysisTabs } from "@/components/resources/AsantiAnalysisTabs";
import { AsantiResourceTable } from "@/components/resources/AsantiResourceTable";
import { AsantiTabs } from "@/components/resources/AsantiTabs";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { api, getMe } from "@/lib/api";
import type { Resource, ResourceLocation, User } from "@app/types";
import { createResourceAtHome, createResourceAtLocation } from "../actions";

type AnalysisGroup = {
  label: string;
  amount: number;
  entries: number;
  colors: Set<string>;
  latestDate: string | null;
};
type ChartValue = { label: string; value: number };
type ResourceAnalysisData = {
  totalAmount: number;
  goods: AnalysisGroup[];
  colors: { label: string; amount: number; entries: number }[];
  goodsBars: ChartValue[];
  monthBars: ChartValue[];
};

function buildResourceAnalysis(resources: Resource[]): ResourceAnalysisData {
  const goodsGroups = new Map<string, AnalysisGroup>();
  const colorGroups = new Map<
    string,
    { label: string; amount: number; entries: number }
  >();
  const monthGroups = new Map<string, number>();

  for (const resource of resources) {
    const nameKey = resource.name.trim().toLowerCase();
    const group = goodsGroups.get(nameKey) ?? {
      label: resource.name,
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
    goodsGroups.set(nameKey, group);

    const colorLabel = resource.color?.trim() || "Not specified";
    const colorKey = colorLabel.toLowerCase();
    const colorGroup = colorGroups.get(colorKey) ?? {
      label: colorLabel,
      amount: 0,
      entries: 0,
    };
    colorGroup.amount += resource.quantity;
    colorGroup.entries += 1;
    colorGroups.set(colorKey, colorGroup);

    if (date) {
      const month = date.slice(0, 7);
      monthGroups.set(month, (monthGroups.get(month) ?? 0) + resource.quantity);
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
  const months = [...monthGroups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12);
  const goodsBars: ChartValue[] = goodsByAmount
    .slice(0, 7)
    .map(({ label, amount }) => ({ label, value: amount }));
  if (goodsByAmount.length > 7) {
    goodsBars.push({
      label: "Other goods",
      value: goodsByAmount.slice(7).reduce((sum, item) => sum + item.amount, 0),
    });
  }
  const monthBars = months.map(([month, value]) => ({
    label: new Intl.DateTimeFormat("en", {
      month: "short",
      year: "numeric",
    }).format(new Date(`${month}-01T12:00:00`)),
    value,
  }));
  return {
    totalAmount: resources.reduce(
      (sum, resource) => sum + resource.quantity,
      0,
    ),
    goods,
    colors,
    goodsBars,
    monthBars,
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
          <b>{analysis.totalAmount.toLocaleString("en-US")}</b>
          <span>Total amount</span>
        </div>
        <div className="stat">
          <b>{resources.length.toLocaleString("en-US")}</b>
          <span>Registered entries</span>
        </div>
        <div className="stat">
          <b>{analysis.goods.length.toLocaleString("en-US")}</b>
          <span>Unique goods</span>
        </div>
        <div className="stat">
          <b>
            {analysis.colors
              .filter(({ label }) => label !== "Not specified")
              .length.toLocaleString("en-US")}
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
}: {
  headingId: string;
  analysis: ResourceAnalysisData;
}) {
  const { goods, colors, goodsBars, monthBars } = analysis;
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId}>Trends and breakdowns</h3>
      <div className="resource-analysis-charts">
        <div className="resource-analysis-chart" data-expandable-graph>
          <div className="graph-card-heading">
            <h4>Amount by goods</h4>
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
            <h4>Amount by month</h4>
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
      </div>

      <AsantiAnalysisTabs
        goods={
          <div className="scroll">
            {goods.length ? (
              <table className="asanti-table">
                <thead>
                  <tr>
                    <th scope="col">Goods</th>
                    <th scope="col" className="num">
                      Total amount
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
                    <tr key={group.label}>
                      <td>{group.label}</td>
                      <td className="num">
                        {group.amount.toLocaleString("en-US")}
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
                    <th scope="col" className="num">
                      Total amount
                    </th>
                    <th scope="col" className="num">
                      Entries
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {colors.map((color) => (
                    <tr key={color.label}>
                      <td>{color.label}</td>
                      <td className="num">
                        {color.amount.toLocaleString("en-US")}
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

function ResourceBarChart({ values }: { values: ChartValue[] }) {
  const max = Math.max(1, ...values.map(({ value }) => value));

  return (
    <div className="resource-analysis-bars" role="list">
      {values.map(({ label, value }) => (
        <div className="resource-analysis-bar-row" key={label} role="listitem">
          <span className="resource-analysis-bar-label">{label}</span>
          <span className="resource-analysis-bar-track">
            <span
              style={{
                width: `${value > 0 ? Math.max((value / max) * 100, 1) : 0}%`,
              }}
            />
          </span>
          <b className="resource-analysis-bar-value">
            {value.toLocaleString("en-US")}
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
  quantity: number;
  uniqueGoods: number;
};

function AdminResourceDashboard({
  users,
  resources,
  locations,
}: {
  users: User[];
  resources: Resource[];
  locations: ResourceLocation[];
}) {
  const summaries = new Map<number, ResourceAccountSummary>(
    users.map((user) => [
      user.id,
      { user, locationIndices: [], entries: 0, quantity: 0, uniqueGoods: 0 },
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
    summary.quantity += resource.quantity;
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
  const totalQuantity = resources.reduce(
    (sum, resource) => sum + resource.quantity,
    0,
  );
  const uniqueGoods = new Set(
    resources.map((resource) => resource.name.trim().toLowerCase()),
  ).size;
  const accountEntryChart = accounts.map(({ user, entries }) => ({
    label: user.name,
    value: entries,
  }));
  const accountQuantityChart = [...accounts]
    .sort((a, b) => b.quantity - a.quantity)
    .map(({ user, quantity }) => ({ label: user.name, value: quantity }));
  const resourceExportRows = resources.map((resource) => {
    const location = resource.location
      ? locationByName.get(resource.location.trim().toLowerCase())?.location
      : undefined;
    const owner = location?.ownerName
      ?? userNameById.get(location?.ownerId ?? resource.createdById ?? -1)
      ?? "Unassigned";
    return [
      resource.name,
      resource.type,
      resource.quantity,
      resource.unit,
      resource.status,
      resource.location,
      owner,
      resource.color,
      resource.date,
      resource.costPerDay,
      resource.notes,
    ];
  });

  return (
    <section className="panel resource-admin-dashboard" id="resource-dashboard">
      <header className="page-heading">
        <div>
          <h2>Attachments dashboard</h2>
          <p className="meta">
            All accounts, their locations, and registered goods.
          </p>
        </div>
        <DataExportMenu
          title="Attachments dashboard"
          sections={[
            {
              title: "Account activity",
              columns: ["Account", "Email", "Status", "Role", "Locations", "Entries", "Total amount", "Unique goods"],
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
                account.quantity,
                account.uniqueGoods,
              ]),
            },
            {
              title: "Registered goods",
              columns: ["Name", "Type", "Quantity", "Unit", "Status", "Location", "Owner", "Color", "Date", "Cost per day", "Notes"],
              rows: resourceExportRows,
            },
          ]}
        />
      </header>
      <div className="stats">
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
          <b>{totalQuantity.toLocaleString("en-US")}</b>
          <span>Total amount</span>
        </div>
        <div className="stat">
          <b>{uniqueGoods.toLocaleString("en-US")}</b>
          <span>Unique goods</span>
        </div>
      </div>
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
          <h3>Amount by account</h3>
          {accountQuantityChart.length ? (
            <ResourceBarChart values={accountQuantityChart} />
          ) : (
            <p className="empty">No amounts to compare yet.</p>
          )}
        </div>
      </div>
      <h3>Account activity</h3>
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
                Total amount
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
                          <a
                            key={locations[index].name}
                            href={`#resource-location-${index}`}
                          >
                            {locations[index].name}
                          </a>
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
                    {account.quantity.toLocaleString("en-US")}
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
    </section>
  );
}

export default async function ResourcesPage() {
  const me = await getMe();
  const [resources, homeResources, locations, users, disposalResources, moveLocations] = await Promise.all([
    api<Resource[]>("/resources"),
    me.role === "admin" ? api<Resource[]>("/resources/home") : Promise.resolve([]),
    api<ResourceLocation[]>(
      me.role === "admin"
        ? "/resource-locations/manage"
        : "/resource-locations",
    ),
    me.role === "admin" ? api<User[]>("/users") : Promise.resolve([]),
    me.role === "admin" ? api<Resource[]>("/resources/disposal") : Promise.resolve([]),
    api<ResourceLocation[]>("/resource-locations/transfer-options"),
  ]);
  const configuredLocations = new Set(
    locations.map((location) => location.name.trim().toLowerCase()),
  );
  const homeAnalysis = buildResourceAnalysis(homeResources);
  const resourcesByLocation = new Map<string, Resource[]>();
  const unassignedResources: Resource[] = [];
  for (const resource of resources) {
    const locationKey = resource.location?.trim().toLowerCase();
    if (!locationKey || !configuredLocations.has(locationKey)) {
      unassignedResources.push(resource);
      continue;
    }

    const locationResources = resourcesByLocation.get(locationKey);
    if (locationResources) locationResources.push(resource);
    else resourcesByLocation.set(locationKey, [resource]);
  }

  return (
    <div className="finance-layout resource-layout">
      <nav
        className="finance-sidenav resource-sidenav"
        aria-label="Attachments sections"
      >
        <p className="finance-sidenav-title">Attachments</p>
        {me.role === "admin" && (
          <a className="resource-dashboard-nav-link" href="#resource-dashboard">
            <NavigationIcon name="overview" />
            Dashboard
          </a>
        )}
        <a className="resource-home-nav-link" href="#resource-home">
          <NavigationIcon name="overview" />
          Home
        </a>
        {locations.map((location, index) => (
          <a
            key={location.name}
            className="resource-location-nav-link"
            data-location-color={index % 6}
            href={`#resource-location-${index}`}
          >
            <NavigationIcon name="resources" />
            {location.name}
          </a>
        ))}
        {me.role === "admin" && (
          <a
            className="resource-disposal-nav-link"
            href="#resource-disposal"
            aria-label={`Disposal: ${disposalResources.length} ${disposalResources.length === 1 ? "good" : "goods"}`}
          >
            <NavigationIcon name="resources" />
            Disposal
            <span className="badge resource-disposal-count" aria-hidden="true">
              {disposalResources.length}
            </span>
          </a>
        )}
        {unassignedResources.length > 0 && (
          <a href="#resource-unassigned">
            <NavigationIcon name="resources" />
            Unassigned
          </a>
        )}
      </nav>
      <div className="finance-page">
        {me.role === "admin" && (
          <AdminResourceDashboard
            users={users}
            resources={resources}
            locations={locations}
          />
        )}
        <section className="panel scroll resource-home" id="resource-home">
          <header className="page-heading">
            <h2>Home</h2>
            {(me.role === "admin" || locations.length > 0) && (
              <AsantiResourceDialog
                location="Home"
                locations={locations}
                action={createResourceAtHome}
              />
            )}
          </header>
          <AsantiTabs
            location="Home"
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
              />
            }
          />
        </section>
        {locations.map(({ name: locationName }, index) => {
          const locationResources =
            resourcesByLocation.get(locationName.trim().toLowerCase()) ?? [];
          const analysis = buildResourceAnalysis(locationResources);
          const idPrefix = `resource-location-${index}`;
          return (
            <section
              className="panel scroll resource-location-card"
              data-location-color={index % 6}
              id={idPrefix}
              key={locationName}
            >
              <header className="page-heading">
                <h2>{locationName}</h2>
                <AsantiResourceDialog
                  location={locationName}
                  action={createResourceAtLocation.bind(null, locationName)}
                />
              </header>
              <AsantiTabs
                location={locationName}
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
        {me.role === "admin" && (
          <section className="panel scroll" id="resource-disposal">
            <header className="page-heading">
              <h2>Disposal</h2>
              <p className="meta">Goods marked for disposal across all users.</p>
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
        {unassignedResources.length > 0 && (
          <section className="panel scroll" id="resource-unassigned">
            <header className="page-heading">
              <h2>Unassigned goods</h2>
              <p className="meta">
                Choose a location in Edit to move goods into a managed section.
              </p>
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
        {locations.length === 0 && unassignedResources.length === 0 && (
          <section className="panel">
            <p className="empty">No attachment locations are configured.</p>
            <a href="/dashboard/settings#attachments">
              Manage attachment locations
            </a>
          </section>
        )}
      </div>
    </div>
  );
}
