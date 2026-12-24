import type { VisitedPlace, VisitedPlaceCoordinate } from '@app/types';
import { getResidenceForYear, type ResidencePeriod } from '@/lib/residenceCoordinates';

export type AnnualTravelDistance = {
  year: number;
  distance: number;
  visits: number;
};

export type TravelDistanceSummary = {
  years: AnnualTravelDistance[];
  withoutEndDate: number;
  withoutCoordinates: number;
  withoutResidencePeriod: number;
};

export function getRecentTravelDistanceYears(summary: TravelDistanceSummary) {
  return summary.years.slice(-8);
}

export function getVisitedPlaceCoordinates(place: VisitedPlace): VisitedPlaceCoordinate[] {
  const savedCoordinates = (place.coordinates ?? []).filter(({ latitude, longitude }) => (
    Number.isFinite(latitude)
    && latitude >= -90
    && latitude <= 90
    && Number.isFinite(longitude)
    && longitude >= -180
    && longitude <= 180
  ));
  if (savedCoordinates.length > 0) {
    return savedCoordinates.map((coordinate, index) => ({
      ...coordinate,
      stayedOvernight: coordinate.stayedOvernight ?? (index === 0 && (place.stayedOvernight ?? false)),
    }));
  }
  return typeof place.latitude === 'number'
    && Number.isFinite(place.latitude)
    && typeof place.longitude === 'number'
    && Number.isFinite(place.longitude)
    ? [{
      latitude: place.latitude,
      longitude: place.longitude,
      stayedOvernight: place.stayedOvernight ?? false,
    }]
    : [];
}

export function countOvernightVisitedCoordinates(places: VisitedPlace[]) {
  return places.reduce(
    (total, place) => total + getVisitedPlaceCoordinates(place)
      .filter((coordinate) => coordinate.stayedOvernight).length,
    0,
  );
}

export function getVisitYear(date: string | null) {
  const year = date?.match(/^(\d{4})(?:-|$)/)?.[1];
  return year ? Number(year) : null;
}

export function getVisitEndYear(place: VisitedPlace) {
  return getVisitYear(place.endDate);
}

function distanceInKilometers(
  start: { latitude: number; longitude: number },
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
  let withoutEndDate = 0;
  let withoutCoordinates = 0;
  let withoutResidencePeriod = 0;

  places.forEach((place) => {
    const year = getVisitEndYear(place);
    if (year === null) {
      withoutEndDate += 1;
      return;
    }

    const coordinates = getVisitedPlaceCoordinates(place);
    const summary = byYear.get(year) ?? { distance: 0, visits: 0 };
    summary.visits += coordinates.length > 0 ? coordinates.length : 1;
    byYear.set(year, summary);

    const residence = getResidenceForYear(year, residences);
    if (!residence) {
      withoutResidencePeriod += 1;
      return;
    }
    if (residence.tripDistancePerYearKm == null && coordinates.length === 0) {
      withoutCoordinates += 1;
      return;
    }
    if (coordinates.length > 0) {
      let previousCoordinate: { latitude: number; longitude: number } = residence;
      coordinates.forEach((coordinate) => {
        summary.distance += distanceInKilometers(previousCoordinate, coordinate);
        previousCoordinate = coordinate;
      });
    } else if (residence.tripDistancePerYearKm !== null
      && !yearsWithSavedDistance.has(year)) {
      summary.distance += residence.tripDistancePerYearKm;
      yearsWithSavedDistance.add(year);
    }
  });

  return {
    years: [...byYear.entries()]
      .sort(([yearA], [yearB]) => yearA - yearB)
      .map(([year, summary]) => ({ year, ...summary })),
    withoutEndDate,
    withoutCoordinates,
    withoutResidencePeriod,
  };
}

export function formatKilometers(distance: number) {
  return Math.round(distance).toLocaleString();
}
