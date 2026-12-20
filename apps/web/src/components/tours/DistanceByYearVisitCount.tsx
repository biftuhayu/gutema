'use client';

import { useEffect, useState } from 'react';
import type { VisitedPlace } from '@app/types';
import { countOvernightVisitedCoordinates } from '@/lib/travelDistance';
import {
  DEFAULT_OVERNIGHT_STAY_LABEL,
  OVERNIGHT_STAY_LABEL_CHANGE_EVENT,
  OVERNIGHT_STAY_LABEL_STORAGE_KEY,
} from '@/lib/overnightStayLabel';

export function DistanceByYearVisitCount({
  places,
  presentation,
  comparisonMax = 1,
}: {
  places: VisitedPlace[];
  presentation: 'metric' | 'comparison';
  comparisonMax?: number;
}) {
  const overnightCoordinateCount = countOvernightVisitedCoordinates(places);
  const [metricLabel, setMetricLabel] = useState(DEFAULT_OVERNIGHT_STAY_LABEL);
  const [labelError, setLabelError] = useState('');

  useEffect(() => {
    const loadLabel = () => {
      try {
        const savedLabel = window.localStorage.getItem(OVERNIGHT_STAY_LABEL_STORAGE_KEY);
        setMetricLabel(savedLabel?.trim() || DEFAULT_OVERNIGHT_STAY_LABEL);
        setLabelError('');
      } catch {
        setMetricLabel(DEFAULT_OVERNIGHT_STAY_LABEL);
        setLabelError('Could not load the saved overview label.');
      }
    };

    loadLabel();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === OVERNIGHT_STAY_LABEL_STORAGE_KEY || event.key === null) loadLabel();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(OVERNIGHT_STAY_LABEL_CHANGE_EVENT, loadLabel);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(OVERNIGHT_STAY_LABEL_CHANGE_EVENT, loadLabel);
    };
  }, []);

  const labelNode = (
    <span className="distance-visit-count-label">
      <svg
        className="distance-visit-count-bed-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 18V7M3 15h18v6M3 11h6a4 4 0 0 1 4 4M13 13h4a4 4 0 0 1 4 4" />
      </svg>
      {metricLabel}
    </span>
  );

  if (presentation === 'comparison') {
    return (
      <div className="tour-overview-comparison-row">
        <div className="tour-overview-row-heading">
          {labelNode}
          <strong>{overnightCoordinateCount}</strong>
        </div>
        <div className="tour-overview-track">
          <span
            style={{
              width: `${(overnightCoordinateCount / comparisonMax) * 100}%`,
              backgroundColor: 'var(--chart-category-4)',
            }}
          />
        </div>
        {labelError && <p className="error" role="alert">{labelError}</p>}
      </div>
    );
  }

  return (
    <article className="tour-overview-metric mapped">
      {labelNode}
      <strong>{overnightCoordinateCount}</strong>
      <small>Places where I slept, stayed, or lodged</small>
      {labelError && <small className="error" role="alert">{labelError}</small>}
    </article>
  );
}
