'use client';

import { useEffect, useState } from 'react';
import type { VisitedPlace } from '@app/types';
import {
  RESIDENCE_COORDINATES_STORAGE_KEY,
  parseResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';
import {
  calculateTravelDistanceByYear,
  getRecentTravelDistanceYears,
} from '@/lib/travelDistance';

export function DistanceByYearVisitCount({
  places,
  presentation,
  comparisonMax = 1,
}: {
  places: VisitedPlace[];
  presentation: 'metric' | 'comparison';
  comparisonMax?: number;
}) {
  const [residences, setResidences] = useState<ResidencePeriod[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadResidence = () => {
      try {
        setResidences(parseResidencePeriods(
          window.localStorage.getItem(RESIDENCE_COORDINATES_STORAGE_KEY),
        ) ?? []);
        setError('');
      } catch (cause) {
        setResidences([]);
        setError(cause instanceof Error ? cause.message : 'Could not read residence history.');
      } finally {
        setReady(true);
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

  const travelSummary = calculateTravelDistanceByYear(places, residences);
  const recentYears = getRecentTravelDistanceYears(travelSummary);
  const visitCount = recentYears.reduce((total, { visits }) => total + visits, 0);
  const displayedCount = ready && !error ? visitCount : '—';

  if (presentation === 'comparison') {
    return (
      <div className="tour-overview-comparison-row">
        <div className="tour-overview-row-heading">
          <span>Destination</span>
          <strong>{displayedCount}</strong>
        </div>
        <div className="tour-overview-track">
          <span
            style={{
              width: `${ready && !error ? (visitCount / comparisonMax) * 100 : 0}%`,
              backgroundColor: 'var(--chart-category-4)',
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <article className="tour-overview-metric mapped">
      <span>Destination</span>
      <strong>{displayedCount}</strong>
      <small>
        {error
          ? 'Residence history unavailable'
          : !ready
            ? 'Loading residence ranges…'
            : 'Visits in the Distance by year card (latest 8 active years)'}
      </small>
    </article>
  );
}
