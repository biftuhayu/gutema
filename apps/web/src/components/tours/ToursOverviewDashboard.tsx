import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import type { Tour, VisitedPlace } from '@app/types';
import { VisitedPlacesFootprint } from '@/components/tours/VisitedPlacesFootprint';
import { TravelDistanceByYear } from '@/components/tours/TravelDistanceByYear';
import { DistanceByYearVisitCount } from '@/components/tours/DistanceByYearVisitCount';

const chartSize = { width: 640, height: 250, left: 36, right: 12, top: 16, bottom: 34 };
const transportMethodCategories = [
  { method: 'foot', label: 'Foot', color: 'var(--chart-category-1)' },
  { method: 'car', label: 'Car', color: 'var(--chart-category-2)' },
  { method: 'plane', label: 'Plane', color: 'var(--chart-category-3)' },
  { method: 'ship', label: 'Ship', color: 'var(--chart-category-4)' },
  { method: 'others', label: 'Others', color: 'var(--chart-category-5)' },
] as const;

function getYear(date: string | null | undefined) {
  const year = date?.match(/^(\d{4})(?:-|$)/)?.[1];
  return year ? Number(year) : null;
}

export function ToursOverviewDashboard({
  tours,
  visitedPlaces,
}: {
  tours: Tour[];
  visitedPlaces: VisitedPlace[];
}) {
  const visitedTours = tours.filter((tour) => tour.status === 'completed');
  const activeTrips = tours.filter((tour) => tour.status === 'planned' || tour.status === 'ongoing');
  const comparison = [
    { label: 'Trips', value: tours.length, color: 'var(--chart-category-1)' },
    { label: 'Visited tours', value: visitedTours.length, color: 'var(--chart-category-2)' },
    { label: 'Visited places', value: visitedPlaces.length, color: 'var(--chart-category-3)' },
  ];
  const comparisonMax = Math.max(1, ...comparison.map(({ value }) => value));
  const placeAnalysis = [
    ...transportMethodCategories.map((category) => ({
      ...category,
      count: visitedPlaces.filter((place) => place.transportMethod === category.method).length,
    })),
    {
      method: 'unspecified',
      label: 'Not specified',
      color: 'var(--muted)',
      count: visitedPlaces.filter((place) => !place.transportMethod).length,
    },
  ];
  const placeTotal = visitedPlaces.length;
  const circumference = 2 * Math.PI * 42;
  let placeAnalysisOffset = 0;
  const placeAnalysisSegments = placeAnalysis.map((item) => {
    const length = placeTotal ? (item.count / placeTotal) * circumference : 0;
    const segment = { ...item, length, offset: placeAnalysisOffset };
    placeAnalysisOffset += length;
    return segment;
  });

  const visitFrequencyByPlace = new Map<string, { name: string; count: number }>();
  let visitsWithoutStartDate = 0;
  visitedPlaces.forEach((place) => {
    if (!place.startDate) {
      visitsWithoutStartDate += 1;
      return;
    }

    const key = place.name.trim().toLowerCase();
    const existing = visitFrequencyByPlace.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      visitFrequencyByPlace.set(key, { name: place.name.trim(), count: 1 });
    }
  });
  const placeVisitFrequencies = [...visitFrequencyByPlace.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const topPlaceVisitFrequencies = placeVisitFrequencies.slice(0, 5);
  const maxPlaceVisitFrequency = Math.max(
    1,
    ...topPlaceVisitFrequencies.map(({ count }) => count),
  );

  const activityByYear = new Map<number, { trips: number; places: number }>();
  const addActivity = (year: number | null, kind: 'trips' | 'places') => {
    if (year === null) return;
    const activity = activityByYear.get(year) ?? { trips: 0, places: 0 };
    activity[kind] += 1;
    activityByYear.set(year, activity);
  };
  tours.forEach((tour) => addActivity(getYear(tour.startDate), 'trips'));
  visitedPlaces.forEach((place) => addActivity(getYear(place.startDate), 'places'));
  const yearlyActivity = [...activityByYear.entries()]
    .sort(([yearA], [yearB]) => yearA - yearB)
    .slice(-8)
    .map(([year, counts]) => ({ year, ...counts }));
  const yearMax = Math.max(
    1,
    ...yearlyActivity.flatMap(({ trips, places }) => [trips, places]),
  );
  const plotWidth = chartSize.width - chartSize.left - chartSize.right;
  const plotHeight = chartSize.height - chartSize.top - chartSize.bottom;
  const yearGroupWidth = plotWidth / Math.max(1, yearlyActivity.length);
  const yearBarWidth = Math.min(24, yearGroupWidth * 0.3);

  return (
    <div className="tour-overview-dashboard">
      <header className="tour-overview-header">
        <div>
          <p className="eyebrow">TRAVEL OVERVIEW</p>
          <h2>Overview</h2>
          <p className="meta">A snapshot of trips, visited places, and mapped locations.</p>
        </div>
      </header>

      <section className="tour-overview-metrics" aria-label="Travel summary">
        <article className="tour-overview-metric trip">
          <span>Trips</span>
          <strong>{tours.length}</strong>
          <small>{activeTrips.length} planned or ongoing</small>
        </article>
        <article className="tour-overview-metric visited">
          <span>Visited tours</span>
          <strong>{visitedTours.length}</strong>
          <small>{tours.length ? `${Math.round((visitedTours.length / tours.length) * 100)}% of all trips` : 'No trips recorded yet'}</small>
        </article>
        <article className="tour-overview-metric places">
          <span>Visited places</span>
          <strong>{visitedPlaces.length}</strong>
          <small>Recorded places visited</small>
        </article>
        <DistanceByYearVisitCount places={visitedPlaces} presentation="metric" />
      </section>

      <section className="tour-overview-charts" aria-label="Travel comparisons and charts">
        <article className="tour-overview-chart-card" data-expandable-graph>
          <header className="graph-card-heading">
            <div>
              <p className="eyebrow">RECORD COMPARISON</p>
              <h3>Travel records</h3>
              <p className="section-copy">Visited tours are included in the trip total.</p>
            </div>
            <GraphExpandButton viewName="travel record comparison" />
          </header>
          <div className="tour-overview-comparison">
            {comparison.map(({ label, value, color }) => (
              <div className="tour-overview-comparison-row" key={label}>
                <div className="tour-overview-row-heading">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
                <div className="tour-overview-track">
                  <span
                    style={{
                      width: `${(value / comparisonMax) * 100}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            ))}
            <DistanceByYearVisitCount
              places={visitedPlaces}
              presentation="comparison"
              comparisonMax={comparisonMax}
            />
          </div>
        </article>

        <article className="tour-overview-chart-card" data-expandable-graph>
          <header className="graph-card-heading">
            <div>
              <p className="eyebrow">VISITED PLACES</p>
              <h3>Place analysis</h3>
              <p className="section-copy">Visited places grouped by transport method.</p>
            </div>
            <GraphExpandButton viewName="visited-place transport analysis" />
          </header>
          <div className="tour-overview-donut-layout">
            <svg
              className="tour-overview-donut"
              viewBox="0 0 120 120"
              role="img"
              aria-label={`Visited places by transport method: ${placeTotal} total places`}
            >
              <circle className="tour-overview-donut-track" cx="60" cy="60" r="42" />
              {placeAnalysisSegments.map(({ method, count, color, length, offset }) => (
                <circle
                  key={method}
                  cx="60"
                  cy="60"
                  r="42"
                  fill="none"
                  stroke={color}
                  strokeWidth="14"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 60 60)"
                >
                  <title>{`${method}: ${count}`}</title>
                </circle>
              ))}
              <text className="tour-overview-donut-total" x="60" y="58" textAnchor="middle">{placeTotal}</text>
              <text className="tour-overview-donut-caption" x="60" y="74" textAnchor="middle">places</text>
            </svg>
            <div className="tour-overview-legend">
              {placeAnalysisSegments.map(({ method, label, count, color }) => (
                <div className="tour-overview-legend-item" key={method}>
                  <span className="tour-overview-legend-swatch" style={{ backgroundColor: color }} />
                  <span>{label}</span>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="tour-overview-chart-card" data-expandable-graph>
          <header className="graph-card-heading">
            <div>
              <p className="eyebrow">START DATE ANALYSIS</p>
              <h3>Visit frequency by place</h3>
              <p className="section-copy">Counts dated visits grouped by place name.</p>
            </div>
            <GraphExpandButton viewName="start-date place-visit analysis" />
          </header>
          {topPlaceVisitFrequencies.length > 0 ? (
            <>
              <div className="tour-overview-comparison">
                {topPlaceVisitFrequencies.map(({ name, count }) => (
                  <div className="tour-overview-comparison-row" key={name}>
                    <div className="tour-overview-row-heading">
                      <span>{name}</span>
                      <strong>{count}</strong>
                    </div>
                    <div className="tour-overview-track">
                      <span
                        style={{
                          width: `${(count / maxPlaceVisitFrequency) * 100}%`,
                          backgroundColor: 'var(--chart-category-4)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {(placeVisitFrequencies.length > 5 || visitsWithoutStartDate > 0) && (
                <p className="meta">
                  {placeVisitFrequencies.length > 5
                    ? `Showing the top 5 of ${placeVisitFrequencies.length} places. `
                    : ''}
                  {visitsWithoutStartDate > 0
                    ? `${visitsWithoutStartDate} visits without a start date are excluded.`
                    : ''}
                </p>
              )}
            </>
          ) : (
            <p className="empty">Add start dates to visited places to analyze visit frequency.</p>
          )}
        </article>

        <article className="tour-overview-chart-card tour-overview-year-card" data-expandable-graph>
          <header className="graph-card-heading">
            <div>
              <p className="eyebrow">YEARLY ACTIVITY</p>
              <h3>Trips and place visits</h3>
              <p className="section-copy">Counts by start year, showing up to the latest eight active years.</p>
            </div>
            <GraphExpandButton viewName="yearly travel activity chart" />
          </header>
          {yearlyActivity.length > 0 ? (
            <>
              <div className="tour-overview-year-chart-scroll">
                <svg
                  className="tour-overview-year-chart"
                  viewBox={`0 0 ${chartSize.width} ${chartSize.height}`}
                  role="img"
                  aria-label="Trip starts and visited places by year"
                >
                  {[0, 0.5, 1].map((fraction) => {
                    const y = chartSize.top + plotHeight * fraction;
                    return (
                      <line
                        key={fraction}
                        className="tour-overview-gridline"
                        x1={chartSize.left}
                        x2={chartSize.width - chartSize.right}
                        y1={y}
                        y2={y}
                      />
                    );
                  })}
                  {yearlyActivity.map(({ year, trips: tripCount, places: placeCount }, index) => {
                    const center = chartSize.left + (index + 0.5) * yearGroupWidth;
                    const tripHeight = (tripCount / yearMax) * plotHeight;
                    const placeHeight = (placeCount / yearMax) * plotHeight;
                    return (
                      <g key={year}>
                        <rect
                          className="tour-overview-year-bar trip"
                          x={center - yearBarWidth - 2}
                          y={chartSize.top + plotHeight - tripHeight}
                          width={yearBarWidth}
                          height={tripHeight}
                          rx="3"
                        >
                          <title>{`${year}: ${tripCount} trips`}</title>
                        </rect>
                        <rect
                          className="tour-overview-year-bar place"
                          x={center + 2}
                          y={chartSize.top + plotHeight - placeHeight}
                          width={yearBarWidth}
                          height={placeHeight}
                          rx="3"
                        >
                          <title>{`${year}: ${placeCount} visited places`}</title>
                        </rect>
                        <text
                          className="tour-overview-year-label"
                          x={center}
                          y={chartSize.height - 8}
                          textAnchor="middle"
                        >
                          {year}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="tour-overview-chart-legend">
                <span><i className="trip" />Trips</span>
                <span><i className="place" />Visited places</span>
              </div>
            </>
          ) : (
            <p className="empty">Add start dates to trips or places to see yearly activity.</p>
          )}
        </article>

        <article className="tour-overview-chart-card tour-overview-map-card">
          <VisitedPlacesFootprint places={visitedPlaces} compact />
        </article>
        <TravelDistanceByYear places={visitedPlaces} />
      </section>
    </div>
  );
}
