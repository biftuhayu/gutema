export const RESIDENCE_COORDINATES_STORAGE_KEY = 'gutema_residence_coordinates';

export type ResidenceCoordinates = {
  latitude: number;
  longitude: number;
};

export type ResidencePeriod = ResidenceCoordinates & {
  placeName: string;
  fromYear: number;
  toYear: number | null;
  tripDistancePerYearKm: number | null;
};

export function getResidenceForYear(year: number, residences: ResidencePeriod[]) {
  return residences.find((period) =>
    year >= period.fromYear && (period.toYear === null || year <= period.toYear),
  ) ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function validateResidencePeriods(periods: ResidencePeriod[]) {
  const sorted = [...periods].sort((a, b) => a.fromYear - b.fromYear);
  sorted.forEach((period, index) => {
    if (period.placeName.trim().length < 2) {
      throw new Error('Enter a place name with at least two characters for each residence.');
    }
    if (!Number.isInteger(period.fromYear) || period.fromYear < 1900 || period.fromYear > 9999) {
      throw new Error('Residence start years must be whole years between 1900 and 9999.');
    }
    if (
      period.toYear !== null
      && (!Number.isInteger(period.toYear)
        || period.toYear < period.fromYear
        || period.toYear > 9999)
    ) {
      throw new Error('Residence end years must be whole years on or after their start year.');
    }
    if (
      !Number.isFinite(period.latitude)
      || period.latitude < -90
      || period.latitude > 90
      || !Number.isFinite(period.longitude)
      || period.longitude < -180
      || period.longitude > 180
    ) {
      throw new Error('Residence coordinates are outside the valid latitude or longitude range.');
    }
    if (
      period.tripDistancePerYearKm !== null
      && (!Number.isFinite(period.tripDistancePerYearKm) || period.tripDistancePerYearKm < 0)
    ) {
      throw new Error('Trip distance per year must be a non-negative number of kilometers.');
    }

    const previous = sorted[index - 1];
    if (previous && (previous.toYear === null || previous.toYear >= period.fromYear)) {
      throw new Error('Residence year ranges cannot overlap.');
    }
  });
  return sorted;
}

export function parseResidencePeriods(
  value: string | null,
  currentYear = new Date().getFullYear(),
): ResidencePeriod[] | null {
  if (value === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error('Saved residence history is invalid. Please enter it again.');
  }

  if (Array.isArray(parsed)) {
    const periods = parsed.map((item, index) => {
      if (
        !isRecord(item)
        || typeof item.fromYear !== 'number'
        || (item.toYear !== null && typeof item.toYear !== 'number')
        || typeof item.latitude !== 'number'
        || typeof item.longitude !== 'number'
        || (
          item.tripDistancePerYearKm !== undefined
          && item.tripDistancePerYearKm !== null
          && typeof item.tripDistancePerYearKm !== 'number'
        )
      ) {
        throw new Error('Saved residence history is invalid. Please enter it again.');
      }
      return {
        placeName: typeof item.placeName === 'string' && item.placeName.trim()
          ? item.placeName.trim()
          : `Residence ${index + 1}`,
        fromYear: item.fromYear,
        toYear: item.toYear,
        latitude: item.latitude,
        longitude: item.longitude,
        tripDistancePerYearKm: typeof item.tripDistancePerYearKm === 'number'
          ? item.tripDistancePerYearKm
          : null,
      };
    });
    validateResidencePeriods(periods);
    return periods;
  }

  if (
    isRecord(parsed)
    && typeof parsed.latitude === 'number'
    && typeof parsed.longitude === 'number'
  ) {
    return validateResidencePeriods([{
      placeName: 'Current residence',
      fromYear: currentYear,
      toYear: null,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      tripDistancePerYearKm: null,
    }]);
  }

  throw new Error('Saved residence history is invalid. Please enter it again.');
}
