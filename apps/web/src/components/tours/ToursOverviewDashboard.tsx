import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import type { Tour, VisitedPlace, VisitedPlaceTransportMethod } from '@app/types';
import { TravelDistanceByYear } from '@/components/tours/TravelDistanceByYear';
import { DistanceByYearVisitCount } from '@/components/tours/DistanceByYearVisitCount';
import { TransportMethodIcon } from '@/components/tours/TransportMethodIcon';
import {
  countOvernightVisitedCoordinates,
  getVisitEndYear,
  getVisitedPlaceCoordinates,
} from '@/lib/travelDistance';

const chartSize = { width: 640, height: 250, left: 36, right: 12, top: 16, bottom: 34 };
const transportMethodCategories: { method: VisitedPlaceTransportMethod; label: string; color: string }[] = [
  { method: 'foot', label: 'Foot', color: 'var(--chart-category-1)' },
  { method: 'car', label: 'Car', color: 'var(--chart-category-2)' },
  { method: 'plane', label: 'Plane', color: 'var(--chart-category-3)' },
  { method: 'ship', label: 'Ship', color: 'var(--chart-category-4)' },
  { method: 'train', label: 'Train', color: 'var(--chart-category-5)' },
  { method: 'horse', label: 'Horse', color: 'var(--chart-category-6)' },
  { method: 'trucks', label: 'Trucks', color: 'var(--chart-category-7)' },
  { method: 'jet', label: 'Jet', color: 'var(--chart-category-8)' },
  { method: 'helicopter', label: 'Helicopter', color: '#16a34a' },
  { method: 'naval_defense', label: 'Naval defense', color: '#1d4ed8' },
  { method: 'others', label: 'Others', color: 'var(--chart-category-5)' },
];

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
  const comparisonMax = Math.max(
    1,
    countOvernightVisitedCoordinates(visitedPlaces),
    ...comparison.map(({ value }) => value),
  );
  const placeAnalysis: {
    method: VisitedPlaceTransportMethod | 'unspecified';
    label: string;
    color: string;
    count: number;
  }[] = [
    ...transportMethodCategories.map((category) => ({
      ...category,
      count: visitedPlaces.reduce((total, place) => {
        const coordinates = getVisitedPlaceCoordinates(place);
        const hasCoordinateTransport = coordinates.some(
          (coordinate) => (coordinate.transportMethods?.length ?? 0) > 0,
        );
        if (hasCoordinateTransport) {
          return total + coordinates.reduce((coordinateTotal, coordinate) => (
            coordinateTotal + (coordinate.transportMethods?.includes(category.method)
              ? coordinate.transportMethodCounts?.[category.method] ?? 1
              : 0)
          ), 0);
        }
        return total + (place.transportMethods?.includes(category.method)
          ? place.transportMethodCounts?.[category.method] ?? 1
          : 0);
      }, 0),
    })),
    {
      method: 'unspecified',
      label: 'Not specified',
      color: 'var(--muted)',
      count: visitedPlaces.filter((place) => (
        !getVisitedPlaceCoordinates(place).some(
          (coordinate) => (coordinate.transportMethods?.length ?? 0) > 0,
        )
        && !place.transportMethods?.length
      )).length,
    },
  ];
  const placeTotal = visitedPlaces.length;
  const totalTransportFrequency = placeAnalysis.reduce(
    (total, item) => total + (item.method === 'unspecified' ? 0 : item.count),
    0,
  );
  const placeAnalysisTotal = placeAnalysis.reduce((total, item) => total + item.count, 0);
  const circumference = 2 * Math.PI * 42;
  let placeAnalysisOffset = 0;
  const placeAnalysisSegments = placeAnalysis.map((item) => {
    const length = placeAnalysisTotal ? (item.count / placeAnalysisTotal) * circumference : 0;
    const segment = { ...item, length, offset: placeAnalysisOffset };
    placeAnalysisOffset += length;
    return segment;
  });

  const visitFrequencyByDestination = new Map<string, { name: string; count: number }>();
  const visitDestinations = [
    ...visitedTours.map((tour) => tour.destination),
    ...visitedPlaces.flatMap((place) => [
      place.name,
      ...getVisitedPlaceCoordinates(place)
        .map((coordinate) => coordinate.name?.trim())
        .filter((name): name is string => typeof name === 'string' && name.length > 0)
        .filter((name) => name.toLowerCase() !== place.name.trim().toLowerCase()),
    ]),
  ];
  visitDestinations.forEach((destination) => {
    const name = destination.trim();
    if (!name) return;
    const key = name.toLowerCase();
    const existing = visitFrequencyByDestination.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      visitFrequencyByDestination.set(key, { name, count: 1 });
    }
  });
  const destinationVisitFrequencies = [...visitFrequencyByDestination.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const maxDestinationVisitFrequency = Math.max(
    1,
    ...destinationVisitFrequencies.map(({ count }) => count),
  );

  const activityByYear = new Map<number, { trips: number; places: number }>();
  const addActivity = (year: number | null, kind: 'trips' | 'places') => {
    if (year === null) return;
    const activity = activityByYear.get(year) ?? { trips: 0, places: 0 };
    activity[kind] += 1;
    activityByYear.set(year, activity);
  };
  tours.forEach((tour) => addActivity(getYear(tour.startDate), 'trips'));
  visitedPlaces.forEach((place) => addActivity(getVisitEndYear(place), 'places'));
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
        <article className="tour-overview-chart-card tour-overview-record-card" data-expandable-graph>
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

        <article className="tour-overview-chart-card tour-overview-place-analysis-card" data-expandable-graph>
          <header className="graph-card-heading">
            <div>
              <p className="eyebrow">VISITED PLACES</p>
              <h3>Place analysis</h3>
              <p className="section-copy">
                {totalTransportFrequency} transport uses total; repeat uses and multiple methods per place are included.
              </p>
            </div>
            <GraphExpandButton viewName="visited-place transport analysis" />
          </header>
          <div className="tour-overview-donut-layout">
            <svg
              className="tour-overview-donut"
              viewBox="0 0 120 120"
              role="img"
              aria-label={`Transport method frequency: ${totalTransportFrequency} total uses across ${placeTotal} visited places; repeat uses and multiple methods per place are included`}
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
                  <span
                    className="tour-overview-legend-icon"
                    role="img"
                    aria-label={label}
                    title={label}
                    style={{ color }}
                  >
                    <TransportMethodIcon method={method} />
                  </span>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="tour-overview-chart-card tour-overview-place-frequency-card" data-expandable-graph>
          <header className="graph-card-heading">
            <div>
              <p className="eyebrow">DESTINATION FREQUENCY</p>
              <h3>Visits by destination</h3>
              <p className="section-copy">Completed tour destinations and visited-place/coordinate names, grouped by matching name.</p>
            </div>
            <GraphExpandButton viewName="destination visit frequency" />
          </header>
          {destinationVisitFrequencies.length > 0 ? (
            <div className="tour-overview-place-frequency-list">
              {destinationVisitFrequencies.map(({ name, count }) => (
                <div className="tour-overview-comparison-row" key={name}>
                  <div className="tour-overview-row-heading">
                    <span>{name}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="tour-overview-track">
                    <span
                      style={{
                        width: `${(count / maxDestinationVisitFrequency) * 100}%`,
                        backgroundColor: 'var(--chart-category-4)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty">Add visited places to analyze destination frequency.</p>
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

        <TravelDistanceByYear places={visitedPlaces} />
      </section>
    </div>
  );
}
