'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { VisitedPlace } from '@app/types';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import {
  RESIDENCE_COORDINATES_STORAGE_KEY,
  parseResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';
import {
  calculateTravelDistanceByYear,
  formatKilometers,
  getRecentTravelDistanceYears,
} from '@/lib/travelDistance';

export function TravelDistanceByYear({ places }: { places: VisitedPlace[] }) {
  const [residences, setResidences] = useState<ResidencePeriod[]>([]);
  const [settingsReady, setSettingsReady] = useState(false);
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    const loadResidence = () => {
      try {
        setResidences(parseResidencePeriods(
          window.localStorage.getItem(RESIDENCE_COORDINATES_STORAGE_KEY),
        ) ?? []);
        setSettingsError('');
      } catch (cause) {
        setResidences([]);
        setSettingsError(
          cause instanceof Error ? cause.message : 'Could not read residence history.',
        );
      } finally {
        setSettingsReady(true);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === RESIDENCE_COORDINATES_STORAGE_KEY || event.key === null) {
        loadResidence();
      }
    };

    loadResidence();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const travelSummary = useMemo(
    () => calculateTravelDistanceByYear(places, residences),
    [places, residences],
  );
  const recentYears = getRecentTravelDistanceYears(travelSummary)
    .sort((yearA, yearB) => yearB.visits - yearA.visits || yearA.year - yearB.year);
  const yearsByVisits = [...recentYears]
    .sort((yearA, yearB) => yearB.visits - yearA.visits || yearB.distance - yearA.distance || yearB.year - yearA.year);
  const yearsByDistance = [...recentYears]
    .sort((yearA, yearB) => yearB.distance - yearA.distance || yearB.visits - yearA.visits || yearB.year - yearA.year);
  const maxVisits = Math.max(1, ...yearsByVisits.map(({ visits }) => visits));
  const maxDistance = Math.max(1, ...yearsByDistance.map(({ distance }) => distance));

  const rankLabel = (rankIndex: number) => (
    `${rankIndex + 1}${rankIndex === 0 ? 'st' : rankIndex === 1 ? 'nd' : rankIndex === 2 ? 'rd' : 'th'}`
  );

  return (
    <article className="tour-overview-chart-card tour-overview-distance-card" data-expandable-graph>
      <header className="graph-card-heading">
        <div>
          <p className="eyebrow">DISTANCE BY YEAR</p>
          <h3>Travel from residence</h3>
          <p className="section-copy">Saved annual trip distance, with straight-line estimates when none is set, by visit end year (latest 8 active years).</p>
        </div>
        {recentYears.length > 0 && (
          <GraphExpandButton viewName="yearly travel distance" />
        )}
      </header>
      {!settingsReady ? (
        <p className="empty">Loading residence coordinates…</p>
      ) : settingsError ? (
        <p className="error" role="alert">{settingsError}</p>
      ) : residences.length === 0 ? (
        <div className="tour-overview-distance-empty">
          <p className="meta">Add residence periods to see yearly travel distance.</p>
          <Link className="btn btn-secondary" href="/dashboard/settings#other-settings">
            Set residence history
          </Link>
        </div>
      ) : recentYears.length === 0 ? (
        <p className="empty">No dated, coordinate-mapped visits fall within the saved residence year ranges.</p>
      ) : (
        <>
          <div className="tour-overview-distance-groups">
            <section className="tour-overview-distance-group" aria-label="Years ranked by visits">
              <h4>By visits</h4>
              <div className="tour-overview-comparison">
                {yearsByVisits.map(({ year, distance, visits }, rankIndex) => (
                  <a
                    className="tour-overview-comparison-row tour-overview-distance-link"
                    href={`#visited-place-year-${year}`}
                    aria-label={`Show ${visits} visits ending in ${year} in the visited places table`}
                    key={year}
                  >
                    <div className="tour-overview-distance-row-heading">
                      <span className="tour-overview-distance-rank">{rankLabel(rankIndex)}</span>
                      <div className="tour-overview-distance-visits">
                        <strong>{visits}</strong>
                        <span>{visits === 1 ? 'visit' : 'visits'}</span>
                      </div>
                      <div className="tour-overview-distance-meta">
                        <span>{year}</span>
                        <strong>{formatKilometers(distance)} km</strong>
                      </div>
                    </div>
                    <div className="tour-overview-track">
                      <span
                        style={{
                          width: `${(visits / maxVisits) * 100}%`,
                          backgroundColor: 'var(--chart-category-4)',
                        }}
                      />
                    </div>
                  </a>
                ))}
              </div>
            </section>
            <section className="tour-overview-distance-group" aria-label="Years ranked by distance">
              <h4>By km</h4>
              <div className="tour-overview-comparison">
                {yearsByDistance.map(({ year, distance, visits }, rankIndex) => (
                  <a
                    className="tour-overview-comparison-row tour-overview-distance-link"
                    href={`#visited-place-year-${year}`}
                    aria-label={`Show ${visits} visits ending in ${year} in the visited places table`}
                    key={year}
                  >
                    <div className="tour-overview-distance-row-heading">
                      <span className="tour-overview-distance-rank">{rankLabel(rankIndex)}</span>
                      <div className="tour-overview-distance-visits">
                        <strong>{visits}</strong>
                        <span>{visits === 1 ? 'visit' : 'visits'}</span>
                      </div>
                      <div className="tour-overview-distance-meta">
                        <span>{year}</span>
                        <strong>{formatKilometers(distance)} km</strong>
                      </div>
                    </div>
                    <div className="tour-overview-track">
                      <span
                        style={{
                          width: `${(distance / maxDistance) * 100}%`,
                          backgroundColor: 'var(--chart-category-2)',
                        }}
                      />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          </div>
          {(travelSummary.withoutEndDate > 0
            || travelSummary.withoutCoordinates > 0
            || travelSummary.withoutResidencePeriod > 0) && (
            <p className="meta">
              Excludes {travelSummary.withoutEndDate} visits without an end date,{' '}
              {travelSummary.withoutCoordinates} dated visits without coordinates or a saved annual distance, and{' '}
              {travelSummary.withoutResidencePeriod} visits outside saved residence years.
            </p>
          )}
        </>
      )}
    </article>
  );
}
