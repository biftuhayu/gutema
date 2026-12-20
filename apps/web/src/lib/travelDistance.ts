import type { VisitedPlace } from '@app/types';
import type { ResidencePeriod } from '@/lib/residenceCoordinates';

type GeolocatedPlace = VisitedPlace & { latitude: number; longitude: number };

export type AnnualTravelDistance = {
  year: number;
  distance: number;
  visits: number;
};

export type TravelDistanceSummary = {
  years: AnnualTravelDistance[];
  withoutStartDate: number;
  withoutCoordinates: number;
  withoutResidencePeriod: number;
};

export function getRecentTravelDistanceYears(summary: TravelDistanceSummary) {
  return summary.years.slice(-8);
}

function hasCoordinates(place: VisitedPlace): place is GeolocatedPlace {
  return typeof place.latitude === 'number'
    && Number.isFinite(place.latitude)
    && typeof place.longitude === 'number'
    && Number.isFinite(place.longitude);
}

export function getVisitYear(date: string | null) {
  const year = date?.match(/^(\d{4})(?:-|$)/)?.[1];
  return year ? Number(year) : null;
}

function distanceInKilometers(
  start: ResidencePeriod,
  destination: { latitude: number; longitude: number },
) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(destination.latitude - start.latitude);
  const longitudeDelta = radians(destination.longitude - start.longitude);
  const startLatitude = radians(start.latitude);
  const destinationLatitude = radians(destination.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(startLatitude)
    * Math.cos(destinationLatitude)
    * Math.sin(longitudeDelta / 2) ** 2;
  const clampedHaversine = Math.min(1, Math.max(0, haversine));
  const centralAngle = 2 * Math.atan2(
    Math.sqrt(clampedHaversine),
    Math.sqrt(1 - clampedHaversine),
  );
  return 6371.0088 * centralAngle;
}

export function calculateTravelDistanceByYear(
  places: VisitedPlace[],
  residences: ResidencePeriod[],
): TravelDistanceSummary {
  const byYear = new Map<number, { distance: number; visits: number }>();
  const yearsWithSavedDistance = new Set<number>();
  let withoutStartDate = 0;
  let withoutCoordinates = 0;
  let withoutResidencePeriod = 0;

  places.forEach((place) => {
    const year = getVisitYear(place.startDate);
    if (year === null) {
      withoutStartDate += 1;
      return;
    }

    const residence = residences.find((period) =>
      year >= period.fromYear && (period.toYear === null || year <= period.toYear),
    );
    if (residence?.tripDistancePerYearKm == null && !hasCoordinates(place)) {
      withoutCoordinates += 1;
      return;
    }
    if (!residence) {
      withoutResidencePeriod += 1;
      return;
    }

    const summary = byYear.get(year) ?? { distance: 0, visits: 0 };
    if (residence.tripDistancePerYearKm !== null) {
      if (!yearsWithSavedDistance.has(year)) {
        summary.distance += residence.tripDistancePerYearKm;
        yearsWithSavedDistance.add(year);
      }
    } else if (hasCoordinates(place)) {
      summary.distance += distanceInKilometers(residence, place);
    }
    summary.visits += 1;
    byYear.set(year, summary);
  });

  return {
    years: [...byYear.entries()]
      .sort(([yearA], [yearB]) => yearA - yearB)
      .map(([year, summary]) => ({ year, ...summary })),
    withoutStartDate,
    withoutCoordinates,
    withoutResidencePeriod,
  };
}

export function formatKilometers(distance: number) {
  return Math.round(distance).toLocaleString();
}
