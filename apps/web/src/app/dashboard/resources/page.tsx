import { NavigationIcon } from '@/components/common/NavigationIcon';
import { AsantiResourceDialog } from '@/components/resources/AsantiResourceDialog';
import { AsantiAnalysisTabs } from '@/components/resources/AsantiAnalysisTabs';
import { AsantiResourceTable } from '@/components/resources/AsantiResourceTable';
import { AsantiTabs } from '@/components/resources/AsantiTabs';
import { api, getMe } from '@/lib/api';
import type { Resource, ResourceLocation } from '@app/types';
import { createResourceAtLocation } from '../actions';

type AnalysisGroup = { label: string; amount: number; entries: number; colors: Set<string>; latestDate: string | null };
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
  const colorGroups = new Map<string, { label: string; amount: number; entries: number }>();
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
    if (date && (!group.latestDate || date > group.latestDate)) group.latestDate = date;
    goodsGroups.set(nameKey, group);

    const colorLabel = resource.color?.trim() || 'Not specified';
    const colorKey = colorLabel.toLowerCase();
    const colorGroup = colorGroups.get(colorKey) ?? { label: colorLabel, amount: 0, entries: 0 };
    colorGroup.amount += resource.quantity;
    colorGroup.entries += 1;
    colorGroups.set(colorKey, colorGroup);

    if (date) {
      const month = date.slice(0, 7);
      monthGroups.set(month, (monthGroups.get(month) ?? 0) + resource.quantity);
    }
  }

  const goods = [...goodsGroups.values()].sort(
    (a, b) => (b.latestDate ?? '').localeCompare(a.latestDate ?? '') || b.amount - a.amount,
  );
  const goodsByAmount = [...goodsGroups.values()].sort((a, b) => b.amount - a.amount);
  const colors = [...colorGroups.values()].sort((a, b) => b.amount - a.amount);
  const months = [...monthGroups.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12);
  const goodsBars: ChartValue[] = goodsByAmount.slice(0, 7).map(({ label, amount }) => ({ label, value: amount }));
  if (goodsByAmount.length > 7) {
    goodsBars.push({ label: 'Other goods', value: goodsByAmount.slice(7).reduce((sum, item) => sum + item.amount, 0) });
  }
  const monthBars = months.map(([month, value]) => ({
    label: new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })
      .format(new Date(`${month}-01T12:00:00`)),
    value,
  }));
  return {
    totalAmount: resources.reduce((sum, resource) => sum + resource.quantity, 0),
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
        <div className="stat"><b>{analysis.totalAmount.toLocaleString('en-US')}</b><span>Total amount</span></div>
        <div className="stat"><b>{resources.length.toLocaleString('en-US')}</b><span>Registered entries</span></div>
        <div className="stat"><b>{analysis.goods.length.toLocaleString('en-US')}</b><span>Unique goods</span></div>
        <div className="stat"><b>{analysis.colors.filter(({ label }) => label !== 'Not specified').length.toLocaleString('en-US')}</b><span>Colors recorded</span></div>
      </div>
      {resources.length === 0 && <p className="empty">Register {location} goods to start tracking totals and trends.</p>}
    </section>
  );
}

function ResourceAnalytics({ headingId, analysis }: { headingId: string; analysis: ResourceAnalysisData }) {
  const { goods, colors, goodsBars, monthBars } = analysis;
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId}>Trends and breakdowns</h3>
      <div className="resource-analysis-charts">
        <div className="resource-analysis-chart">
          <h4>Amount by goods</h4>
          {goodsBars.length ? <ResourceBarChart values={goodsBars} /> : <p className="empty">Goods totals will appear after registration.</p>}
        </div>
        <div className="resource-analysis-chart">
          <h4>Amount by month</h4>
          {monthBars.length ? <ResourceBarChart values={monthBars} /> : <p className="empty">Monthly totals will appear when entries have dates.</p>}
        </div>
      </div>

      <AsantiAnalysisTabs
        goods={(
          <div className="scroll">
            {goods.length ? (
              <table className="asanti-table">
                <thead><tr><th scope="col">Goods</th><th scope="col" className="num">Total amount</th><th scope="col" className="num">Entries</th><th scope="col">Colors</th><th scope="col">Latest date</th></tr></thead>
                <tbody>{goods.map((group) => (
                  <tr key={group.label}>
                    <td>{group.label}</td><td className="num">{group.amount.toLocaleString('en-US')}</td>
                    <td className="num">{group.entries}</td><td>{[...group.colors].join(', ') || '-'}</td>
                    <td>{group.latestDate ?? '-'}</td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <p className="empty">No goods to analyze yet.</p>}
          </div>
        )}
        colors={(
          <div className="scroll">
            {colors.length ? (
              <table className="asanti-table">
                <thead><tr><th scope="col">Color</th><th scope="col" className="num">Total amount</th><th scope="col" className="num">Entries</th></tr></thead>
                <tbody>{colors.map((color) => (
                  <tr key={color.label}>
                    <td>{color.label}</td><td className="num">{color.amount.toLocaleString('en-US')}</td>
                    <td className="num">{color.entries}</td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <p className="empty">No colors to analyze yet.</p>}
          </div>
        )}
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
            <span style={{ width: `${value > 0 ? Math.max((value / max) * 100, 1) : 0}%` }} />
          </span>
          <b className="resource-analysis-bar-value">{value.toLocaleString('en-US')}</b>
        </div>
      ))}
    </div>
  );
}

export default async function ResourcesPage() {
  const [me, resources, locations] = await Promise.all([
    getMe(),
    api<Resource[]>('/resources'),
    api<ResourceLocation[]>('/resource-locations'),
  ]);
  const configuredLocations = new Set(locations.map((location) => location.name.trim().toLowerCase()));
  const unassignedResources = resources.filter(
    (resource) => !resource.location || !configuredLocations.has(resource.location.trim().toLowerCase()),
  );

  return (
    <div className="finance-layout">
      <nav className="finance-sidenav" aria-label="Attachments sections">
        <p className="finance-sidenav-title">Attachments</p>
        {locations.map((location, index) => (
          <a key={location.name} href={`#resource-location-${index}`}>
            <NavigationIcon name="resources" />{location.name}
          </a>
        ))}
        {unassignedResources.length > 0 && (
          <a href="#resource-unassigned"><NavigationIcon name="resources" />Unassigned</a>
        )}
      </nav>
      <div className="finance-page">
        {locations.map(({ name: locationName }, index) => {
          const locationResources = resources.filter(
            (resource) => resource.location?.trim().toLowerCase() === locationName.trim().toLowerCase(),
          );
          const analysis = buildResourceAnalysis(locationResources);
          const idPrefix = `resource-location-${index}`;
          return (
            <section className="panel scroll" id={idPrefix} key={locationName}>
              <header className="page-heading">
                <h2>{locationName}</h2>
                <AsantiResourceDialog
                  location={locationName}
                  action={createResourceAtLocation.bind(null, locationName)}
                />
              </header>
              <AsantiTabs
                location={locationName}
                overview={(
                  <ResourceOverview
                    location={locationName}
                    headingId={`${idPrefix}-overview-heading`}
                    resources={locationResources}
                    analysis={analysis}
                  />
                )}
                analytics={(
                  <ResourceAnalytics
                    headingId={`${idPrefix}-analytics-heading`}
                    analysis={analysis}
                  />
                )}
                goods={(
                  <AsantiResourceTable
                    resources={locationResources}
                    role={me.role}
                    location={locationName}
                    locations={locations}
                  />
                )}
              />
            </section>
          );
        })}
        {unassignedResources.length > 0 && (
          <section className="panel scroll" id="resource-unassigned">
            <header className="page-heading">
              <h2>Unassigned goods</h2>
              <p className="meta">Choose a location in Edit to move goods into a managed section.</p>
            </header>
            <AsantiResourceTable
              resources={unassignedResources}
              role={me.role}
              location="Unassigned"
              locations={locations}
            />
          </section>
        )}
        {locations.length === 0 && unassignedResources.length === 0 && (
          <section className="panel">
            <p className="empty">No attachment locations are configured.</p>
            <a href="/dashboard/settings#attachments">Manage attachment locations</a>
          </section>
        )}
      </div>
    </div>
  );
}
