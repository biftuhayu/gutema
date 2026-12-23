'use client';

import { useEffect, useState, useRef, useTransition } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import { TransportMethodIcon } from '@/components/tours/TransportMethodIcon';
import type {
  Role,
  VisitedPlace,
  VisitedPlaceCoordinate,
  VisitedPlaceTransportMethod,
} from '@app/types';
import {
  createVisitedPlace,
  deleteVisitedPlace,
  moveVisitedPlaceCoordinate,
  setVisitedPlaceCoordinateStay,
  updateVisitedPlace,
} from '@/app/dashboard/actions';
import {
  RESIDENCE_COORDINATES_STORAGE_KEY,
  getResidenceForYear,
  parseResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';
import { getVisitYear, getVisitedPlaceCoordinates } from '@/lib/travelDistance';

const transportMethods: { value: VisitedPlaceTransportMethod; label: string }[] = [
  { value: 'foot', label: 'Foot' },
  { value: 'car', label: 'Car' },
  { value: 'plane', label: 'Plane' },
  { value: 'ship', label: 'Ship' },
  { value: 'train', label: 'Train' },
  { value: 'horse', label: 'Horse' },
  { value: 'trucks', label: 'Trucks' },
  { value: 'jet', label: 'Jet' },
  { value: 'helicopter', label: 'Helicopter' },
  { value: 'naval_defense', label: 'Naval defense' },
  { value: 'others', label: 'Others' },
];

function OvernightStayIcon() {
  return (
    <svg
      className="visited-overnight-icon"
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
  );
}

function VisitedStopIcon() {
  return (
    <svg
      className="visited-stop-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function CoordinateStayButton({
  placeId,
  placeName,
  coordinates,
  coordinateIndex,
  stayedOvernight,
}: {
  placeId: number;
  placeName: string;
  coordinates: VisitedPlaceCoordinate[];
  coordinateIndex: number;
  stayedOvernight: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [isOvernight, setIsOvernight] = useState(stayedOvernight);
  const router = useRouter();
  const coordinateName = coordinates[coordinateIndex]?.name?.trim()
    || (coordinateIndex === 0 ? placeName : `Stop ${coordinateIndex + 1}`);

  useEffect(() => {
    setIsOvernight(stayedOvernight);
  }, [stayedOvernight]);

  return (
    <>
      <button
        className={`visited-place-coordinate-status${isOvernight ? ' stayed' : ''}`}
        type="button"
        title={isOvernight
          ? `Mark ${coordinateName} as reached without an overnight stay`
          : `Mark ${coordinateName} as an overnight stay`}
        aria-label={isOvernight
          ? `Mark ${coordinateName} as reached without an overnight stay`
          : `Mark ${coordinateName} as an overnight stay`}
        aria-pressed={isOvernight}
        disabled={pending}
        onClick={() => {
          setError('');
          const previousStatus = isOvernight;
          const nextStatus = !previousStatus;
          setIsOvernight(nextStatus);
          startTransition(async () => {
            try {
              const result = await setVisitedPlaceCoordinateStay(
                placeId,
                coordinates,
                coordinateIndex,
                nextStatus,
              );
              if (result?.error) {
                setIsOvernight(previousStatus);
                setError(result.error);
                return;
              }
              router.refresh();
            } catch (saveError) {
              setIsOvernight(previousStatus);
              setError(saveError instanceof Error ? saveError.message : 'Could not update this stop.');
            }
          });
        }}
      >
        {isOvernight ? <OvernightStayIcon /> : <VisitedStopIcon />}
      </button>
      {error && <span className="visited-place-coordinate-error" role="alert">{error}</span>}
    </>
  );
}

function CoordinateMoveActions({
  coordinateName,
  coordinateIndex,
  coordinateCount,
  pending,
  onMove,
}: {
  coordinateName: string;
  coordinateIndex: number;
  coordinateCount: number;
  pending: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <div className="visited-place-coordinate-move-actions" role="group" aria-label={`Reorder ${coordinateName}`}>
      <button
        className="visited-place-coordinate-move-button"
        type="button"
        aria-label={`Move ${coordinateName} up`}
        title="Move up"
        disabled={pending || coordinateIndex === 0}
        onClick={() => onMove(-1)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 19V5m-6 6 6-6 6 6" />
        </svg>
      </button>
      <button
        className="visited-place-coordinate-move-button"
        type="button"
        aria-label={`Move ${coordinateName} down`}
        title="Move down"
        disabled={pending || coordinateIndex === coordinateCount - 1}
        onClick={() => onMove(1)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 5v14m6-6-6 6-6-6" />
        </svg>
      </button>
    </div>
  );
}

function TransportMethodField({
  initialValues,
  initialCounts,
  coordinateIndex,
  coordinateName,
  unassignedLegacy = false,
  showHelp = true,
}: {
  initialValues?: VisitedPlaceTransportMethod[] | null;
  initialCounts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
  coordinateIndex?: number;
  coordinateName?: string;
  unassignedLegacy?: boolean;
  showHelp?: boolean;
}) {
  const [selectedMethods, setSelectedMethods] = useState<Set<VisitedPlaceTransportMethod>>(
    () => new Set(initialValues ?? []),
  );
  const [counts, setCounts] = useState<Partial<Record<VisitedPlaceTransportMethod, string>>>(() => {
    const initial: Partial<Record<VisitedPlaceTransportMethod, string>> = {};
    transportMethods.forEach(({ value }) => {
      initial[value] = String(initialCounts?.[value] ?? 1);
    });
    return initial;
  });
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const methodsFieldName = coordinateIndex === undefined
    ? 'transportMethods'
    : `coordinateTransportMethods_${coordinateIndex}`;
  const stopLabel = coordinateName?.trim() || 'unknown trip';
  const coordinateGroupClass = coordinateIndex === undefined
    ? ''
    : ` visited-coordinate-group-${coordinateIndex % 4}`;
  const countFieldName = (method: VisitedPlaceTransportMethod) => coordinateIndex === undefined
    ? `transportMethodCount_${method}`
    : `coordinateTransportMethodCount_${coordinateIndex}_${method}`;

  useEffect(() => {
    const reset = () => {
      setSelectedMethods(new Set(initialValues ?? []));
      setCounts(() => {
        const initial: Partial<Record<VisitedPlaceTransportMethod, string>> = {};
        transportMethods.forEach(({ value }) => {
          initial[value] = String(initialCounts?.[value] ?? 1);
        });
        return initial;
      });
    };
    reset();
    const form = fieldsetRef.current?.closest('form');
    if (!form) return;
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [initialCounts, initialValues]);

  return (
    <fieldset
      className={`visited-transport-method-field${coordinateIndex === undefined ? '' : ' visited-coordinate-transport-field'}${coordinateGroupClass}`}
      ref={fieldsetRef}
    >
      <legend>
        {coordinateIndex === undefined
          ? 'Unassigned visit-level transport'
          : `Stop ${coordinateIndex + 1} · Transport used to reach ${stopLabel}`}
      </legend>
      {unassignedLegacy && <input type="hidden" name="hasLegacyTransport" value="true" />}
      {showHelp && (
        <p className="visited-transport-method-help">
          {coordinateIndex === undefined
            ? 'These saved methods are not linked to a specific stop. Assign them to coordinates above, then clear them here.'
            : 'Select methods used to reach this stop and set their frequency.'}
        </p>
      )}
      <div className="visited-transport-method-options">
        {transportMethods.map(({ value, label }) => (
          <div className="visited-transport-method-option" key={value}>
            <label title={label}>
              <input
                type="checkbox"
                name={methodsFieldName}
                value={value}
                aria-label={coordinateIndex === undefined ? label : `${stopLabel}: ${label}`}
                checked={selectedMethods.has(value)}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setSelectedMethods((current) => {
                    const next = new Set(current);
                    if (checked) next.add(value);
                    else next.delete(value);
                    return next;
                  });
                }}
              />
              <TransportMethodIcon method={value} />
              <span className="sr-only">{label}</span>
            </label>
            <input
              className="visited-transport-method-count"
              type="number"
              min="1"
              step="1"
              name={countFieldName(value)}
              aria-label={coordinateIndex === undefined ? `${label} frequency` : `${stopLabel} ${label} frequency`}
              title={coordinateIndex === undefined ? `${label} frequency` : `${stopLabel} ${label} frequency`}
              value={selectedMethods.has(value) ? counts[value] ?? '' : ''}
              disabled={!selectedMethods.has(value)}
              onChange={(event) => {
                const count = event.currentTarget.value;
                setCounts((current) => ({
                  ...current,
                  [value]: count,
                }));
              }}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function formatTransportMethods(
  methods: VisitedPlaceTransportMethod[] | null,
  counts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null,
) {
  const labels = [...new Set(methods ?? [])]
    .map((method) => {
      const label = transportMethods.find(({ value }) => value === method)?.label;
      return label ? `${label} (${counts?.[method] ?? 1})` : undefined;
    })
    .filter((label): label is string => label !== undefined);
  return labels.length > 0 ? labels.join(', ') : '—';
}

function TransportMethodSummary({
  methods,
  counts,
}: {
  methods: VisitedPlaceTransportMethod[] | null;
  counts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
}) {
  const selectedMethods = [...new Set(methods ?? [])]
    .map((method) => transportMethods.find((item) => item.value === method))
    .filter((method): method is (typeof transportMethods)[number] => method !== undefined);

  return selectedMethods.length > 0 ? (
    <div className="visited-transport-method-summary">
      {selectedMethods.map(({ value, label }) => (
        <span
          className="visited-transport-method-summary-item"
          key={value}
          title={`${label}: ${counts?.[value] ?? 1}`}
          role="img"
          aria-label={`${label}: ${counts?.[value] ?? 1}`}
        >
          <TransportMethodIcon method={value} />
          <span>{label} {counts?.[value] ?? 1}</span>
        </span>
      ))}
    </div>
  ) : '—';
}

function GpsFields({
  initialCoordinates,
  initialLatitude,
  initialLongitude,
  initialStayedOvernight,
  initialTransportMethods,
  initialTransportMethodCounts,
  children,
}: {
  initialCoordinates?: VisitedPlaceCoordinate[] | null;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  initialStayedOvernight?: boolean;
  initialTransportMethods?: VisitedPlaceTransportMethod[] | null;
  initialTransportMethodCounts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
  children?: (fields: { coordinates: ReactNode; transportMethods: ReactNode }) => ReactNode;
}) {
  const nextCoordinateId = useRef(0);
  const getInitialRows = () => {
    const savedCoordinates = initialCoordinates?.length
      ? initialCoordinates
      : initialLatitude != null && initialLongitude != null
      ? [{ latitude: initialLatitude, longitude: initialLongitude, stayedOvernight: initialStayedOvernight }]
        : [];
    if (savedCoordinates.length === 0) {
      nextCoordinateId.current = 1;
      return [{
        id: 0,
        name: '',
        nameEdited: false,
        latitude: '',
        longitude: '',
        stayedOvernight: initialStayedOvernight ?? false,
        transportMethods: [],
        transportMethodCounts: {},
      }];
    }
    nextCoordinateId.current = savedCoordinates.length;
    return savedCoordinates.map(({
      name,
      latitude,
      longitude,
      stayedOvernight,
      transportMethods,
      transportMethodCounts,
    }, id) => ({
      id,
      name: name ?? '',
      nameEdited: false,
      latitude: String(latitude),
      longitude: String(longitude),
      stayedOvernight: stayedOvernight ?? (id === 0 && (initialStayedOvernight ?? false)),
      transportMethods: transportMethods ?? [],
      transportMethodCounts: transportMethodCounts ?? {},
    }));
  };
  const [rows, setRows] = useState(getInitialRows);
  const [readingCoordinateId, setReadingCoordinateId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [destinationName, setDestinationName] = useState('');
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    setRows(getInitialRows());
    setError('');
    const form = fieldsetRef.current?.closest('form');
    if (!form) return;
    const destinationInput = form.querySelector<HTMLInputElement>('input[name="name"]');
    const syncDestinationName = () => setDestinationName(destinationInput?.value.trim() ?? '');
    let resetFrame = 0;
    syncDestinationName();
    const reset = () => {
      setRows(getInitialRows());
      setError('');
      window.cancelAnimationFrame(resetFrame);
      resetFrame = window.requestAnimationFrame(syncDestinationName);
    };
    destinationInput?.addEventListener('input', syncDestinationName);
    form.addEventListener('reset', reset);
    return () => {
      window.cancelAnimationFrame(resetFrame);
      destinationInput?.removeEventListener('input', syncDestinationName);
      form.removeEventListener('reset', reset);
    };
  }, [initialCoordinates, initialLatitude, initialLongitude, initialStayedOvernight]);

  function useCurrentLocation(coordinateId: number) {
    if (!navigator.geolocation) {
      setError('GPS location is not available in this browser.');
      return;
    }

    setReadingCoordinateId(coordinateId);
    setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setRows((current) => current.map((row) => row.id === coordinateId
          ? {
            ...row,
            latitude: coords.latitude.toFixed(7),
            longitude: coords.longitude.toFixed(7),
          }
          : row));
        setReadingCoordinateId(null);
      },
      (reason) => {
        setError(reason.code === reason.PERMISSION_DENIED
          ? 'Allow location access in your browser to use GPS.'
          : 'Could not get your location. Try again or enter the coordinates.');
        setReadingCoordinateId(null);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function updateCoordinate(coordinateId: number, field: 'name' | 'latitude' | 'longitude', value: string) {
    setRows((current) => current.map((row) => row.id === coordinateId
      ? { ...row, [field]: value, ...(field === 'name' ? { nameEdited: true } : {}) }
      : row));
  }

  const coordinateFields = (
    <>
      <p className="visited-coordinate-help">Add a coordinate for each stop on this trip.</p>
      {rows.map((row, index) => (
        <div className={`visited-coordinate-row visited-coordinate-group-${index % 4}`} key={row.id}>
          <div className="visited-coordinate-inputs">
            <label>
              Place name
              <input
                name="coordinateNames"
                type="text"
                maxLength={160}
                value={row.name || (
                  !row.nameEdited
                  && index === 0
                  && row.latitude !== ''
                  && row.longitude !== ''
                    ? destinationName
                    : ''
                )}
                placeholder={index === 0 ? destinationName || 'Destination' : 'e.g. hotel, city'}
                aria-label={`Stop ${index + 1} place name`}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  updateCoordinate(row.id, 'name', value);
                }}
              />
            </label>
            <label>
              Latitude
              <input
                name="coordinateLatitudes"
                type="number"
                min={-90}
                max={90}
                step="any"
                value={row.latitude}
                placeholder="e.g. 9.03"
                aria-label={`Stop ${index + 1} latitude`}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  updateCoordinate(row.id, 'latitude', value);
                }}
              />
            </label>
            <label>
              Longitude
              <input
                name="coordinateLongitudes"
                type="number"
                min={-180}
                max={180}
                step="any"
                value={row.longitude}
                placeholder="e.g. 38.74"
                aria-label={`Stop ${index + 1} longitude`}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  updateCoordinate(row.id, 'longitude', value);
                }}
              />
            </label>
          </div>
          <div className="visited-coordinate-actions">
            <span className="visited-coordinate-index-badge" aria-hidden="true">{index + 1}</span>
            <label
              className="visited-coordinate-overnight"
              title={row.stayedOvernight
                ? `Stayed overnight at ${row.name || `stop ${index + 1}`}`
                : `Reached ${row.name || `stop ${index + 1}`} without staying overnight`}
            >
              <input
                type="checkbox"
                name={`coordinateStayedOvernight_${index}`}
                checked={row.stayedOvernight}
                aria-label={row.stayedOvernight
                  ? `Stayed overnight at ${row.name || `stop ${index + 1}`}`
                  : `Reached ${row.name || `stop ${index + 1}`} without staying overnight`}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setRows((current) => current.map((item) => item.id === row.id
                    ? { ...item, stayedOvernight: checked }
                    : item));
                }}
              />
              <OvernightStayIcon />
              <span className="sr-only">Select to mark an overnight stay</span>
            </label>
            <button
              className="action-link visited-coordinate-icon-action"
              type="button"
              aria-label={readingCoordinateId === row.id
                ? `Getting location for stop ${index + 1}`
                : `Use current location for stop ${index + 1}`}
              title={readingCoordinateId === row.id ? 'Getting current location…' : 'Use current location'}
              onClick={() => useCurrentLocation(row.id)}
              disabled={readingCoordinateId !== null}
            >
              <NavigationIcon name="tours" />
            </button>
            {rows.length > 1 && (
              <button
                className="action-link action-link-danger visited-coordinate-icon-action"
                type="button"
                aria-label={`Remove stop ${index + 1}`}
                title={`Remove stop ${index + 1}`}
                onClick={() => setRows((current) => current.length <= 1
                  ? current
                  : current.filter(({ id }) => id !== row.id))}
              >
                <NavigationIcon name="trash" />
              </button>
            )}
          </div>
          <TransportMethodField
            coordinateIndex={index}
            coordinateName={row.name || (index === 0 ? destinationName : '')}
            initialValues={row.transportMethods}
            initialCounts={row.transportMethodCounts}
            showHelp={false}
          />
        </div>
      ))}
      <button
        className="action-link visited-coordinate-add visited-coordinate-add-icon"
        type="button"
        aria-label="Add another coordinate"
        title="Add another coordinate"
        onClick={() => setRows((current) => [
          ...current,
          {
            id: nextCoordinateId.current++,
            name: '',
            nameEdited: false,
            latitude: '',
            longitude: '',
            stayedOvernight: false,
            transportMethods: [],
            transportMethodCounts: {},
          },
        ])}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </>
  );
  const transportMethodsPanel = (
    initialTransportMethods?.length ? (
      <details className="visited-coordinate-transport-group">
        <summary>Unassigned transport methods</summary>
        <div className="visited-coordinate-transport-group-content">
          <TransportMethodField
            initialValues={initialTransportMethods}
            initialCounts={initialTransportMethodCounts}
            unassignedLegacy
          />
        </div>
      </details>
    ) : null
  );
  const coordinateError = error && <p className="error" role="alert">{error}</p>;
  const coordinates = (
    <fieldset className="visited-gps-fields" ref={fieldsetRef}>
      <legend>Visited coordinates</legend>
      {coordinateFields}
      {coordinateError}
    </fieldset>
  );

  if (children) return children({ coordinates, transportMethods: transportMethodsPanel });

  return (
    <fieldset className="visited-gps-fields" ref={fieldsetRef}>
      <legend>Visited coordinates</legend>
      {coordinateFields}
      {transportMethodsPanel}
      {coordinateError}
    </fieldset>
  );
}

function VisitedDateRangeFields({
  initialStartDate,
  initialEndDate,
  residences,
  residencesReady,
  residenceError,
  selectedResidenceNames = [],
  description,
}: {
  initialStartDate?: string | null;
  initialEndDate?: string | null;
  residences: ResidencePeriod[];
  residencesReady: boolean;
  residenceError: string;
  selectedResidenceNames?: string[];
  description?: ReactNode;
}) {
  const [startDate, setStartDate] = useState(initialStartDate ?? '');
  const [endDate, setEndDate] = useState(initialEndDate ?? '');

  function updateStartDate(value: string) {
    setStartDate(value);
    if (value && (!endDate || endDate < value)) {
      setEndDate(value);
    }
  }

  return (
    <>
      <fieldset className="visited-date-range-group">
        <legend>Trip dates</legend>
        <div className="visited-date-fields">
          <label>Start date
            <input
              name="startDate"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => updateStartDate(event.currentTarget.value)}
            />
          </label>
          <label>End date
            <input
              name="endDate"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.currentTarget.value)}
            />
          </label>
        </div>
      </fieldset>
      <div className="visited-place-details-side-column">
        <ConnectedResidencePreview
          startDate={startDate}
          residences={residences}
          ready={residencesReady}
          error={residenceError}
          selectedResidenceNames={selectedResidenceNames}
        />
        {description}
      </div>
    </>
  );
}

function ConnectedResidencePreview({
  startDate,
  residences,
  ready,
  error,
  selectedResidenceNames,
}: {
  startDate: string;
  residences: ResidencePeriod[];
  ready: boolean;
  error: string;
  selectedResidenceNames: string[];
}) {
  const year = getVisitYear(startDate);
  const residence = year === null ? null : getResidenceForYear(year, residences);
  const yearRange = residence
    ? residence.toYear === null
      ? `${residence.fromYear} - Present`
      : `${residence.fromYear} - ${residence.toYear}`
    : null;

  return (
    <fieldset className="visited-place-residence-connection">
      <legend>Connected places</legend>
      {error ? (
        <p className="error" role="alert">{error}</p>
      ) : !ready ? (
        <p className="meta">Loading residences from Other Settings…</p>
      ) : year === null ? (
        <p className="meta">Choose a start date to find its automatic residence match.</p>
      ) : residence ? (
        <p>Automatic match: <strong>{residence.placeName}</strong> <span className="meta">({yearRange})</span></p>
      ) : (
        <p className="meta">No residence in Other Settings covers {year}.</p>
      )}
      {ready && (
        residences.length > 0 ? (
          <div className="visited-place-residence-options">
            <p className="meta">Also connect places you visited:</p>
            {[...new Set([
              ...residences.map(({ placeName }) => placeName),
              ...selectedResidenceNames,
            ])].map((placeName) => {
              const isConfigured = residences.some((item) => item.placeName === placeName);
              return (
                <label key={placeName}>
                  <input
                    type="checkbox"
                    name="connectedResidenceNames"
                    value={placeName}
                    defaultChecked={selectedResidenceNames.includes(placeName)}
                  />
                  {placeName}
                  {!isConfigured && <span className="meta"> (not in Other Settings)</span>}
                </label>
              );
            })}
          </div>
        ) : selectedResidenceNames.length > 0 ? (
          <div className="visited-place-residence-options">
            <p className="meta">Saved connections (no longer in Other Settings):</p>
            {selectedResidenceNames.map((placeName) => (
              <label key={placeName}>
                <input
                  type="checkbox"
                  name="connectedResidenceNames"
                  value={placeName}
                  defaultChecked
                />
                {placeName}
              </label>
            ))}
          </div>
        ) : (
          <p className="meta">Add places in Other Settings to select them here.</p>
        )
      )}
    </fieldset>
  );
}

function formatVisitedDate(date: string | null) {
  if (!date) return null;
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-US', options).format(new Date(`${date}T00:00:00.000Z`));
}

export function VisitedPlaces({ places, role }: { places: VisitedPlace[]; role: Role }) {
  const router = useRouter();
  const [residences, setResidences] = useState<ResidencePeriod[]>([]);
  const [residencesReady, setResidencesReady] = useState(false);
  const [residenceError, setResidenceError] = useState('');
  const [reorderingPlaceId, setReorderingPlaceId] = useState<number | null>(null);
  const [coordinateOrderError, setCoordinateOrderError] = useState<{ placeId: number; message: string } | null>(null);

  useEffect(() => {
    const loadResidences = () => {
      try {
        setResidences(parseResidencePeriods(
          window.localStorage.getItem(RESIDENCE_COORDINATES_STORAGE_KEY),
        ) ?? []);
        setResidenceError('');
      } catch (cause) {
        setResidences([]);
        setResidenceError(
          cause instanceof Error ? cause.message : 'Could not load residence history.',
        );
      } finally {
        setResidencesReady(true);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === RESIDENCE_COORDINATES_STORAGE_KEY || event.key === null) {
        loadResidences();
      }
    };

    loadResidences();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const getConnectedResidenceNames = (place: VisitedPlace) => {
    const year = getVisitYear(place.startDate);
    const automaticResidence = year === null ? null : getResidenceForYear(year, residences);
    return [...new Set([
      ...(automaticResidence ? [automaticResidence.placeName] : []),
      ...(place.connectedResidenceNames ?? []),
    ])];
  };

  const moveCoordinate = async (
    placeId: number,
    coordinates: VisitedPlaceCoordinate[],
    coordinateIndex: number,
    direction: -1 | 1,
  ) => {
    const targetIndex = coordinateIndex + direction;
    if (
      reorderingPlaceId !== null
      || targetIndex < 0
      || targetIndex >= coordinates.length
    ) {
      return;
    }

    setReorderingPlaceId(placeId);
    setCoordinateOrderError(null);
    try {
      const result = await moveVisitedPlaceCoordinate(placeId, coordinates, coordinateIndex, direction);
      if (!result) {
        setCoordinateOrderError({ placeId, message: 'Could not move this stop.' });
        return;
      }
      if (result.error) {
        setCoordinateOrderError({ placeId, message: result.error });
        return;
      }
      router.refresh();
    } catch (cause) {
      setCoordinateOrderError({
        placeId,
        message: cause instanceof Error ? cause.message : 'Could not move this stop.',
      });
    } finally {
      setReorderingPlaceId(null);
    }
  };

  const exportRows = places.map((place) => {
    const coordinates = getVisitedPlaceCoordinates(place);
    const overnightStops = coordinates.flatMap((coordinate, index) => (
      coordinate.stayedOvernight
        ? [coordinate.name?.trim() || (index === 0 ? place.name : `Stop ${index + 1}`)]
        : []
    ));
    return [
      place.name,
      overnightStops.length > 0
        ? overnightStops.join('; ')
        : place.stayedOvernight && coordinates.length === 0 ? 'Yes (coordinates not recorded)' : 'No',
      place.location ?? '',
      formatVisitedDate(place.startDate) ?? '',
      formatVisitedDate(place.endDate) ?? '',
      coordinates.map((coordinate, index) => (
        `${coordinate.name?.trim() || (index === 0 ? place.name : `Stop ${index + 1}`)} (${coordinate.latitude.toFixed(6)}, ${coordinate.longitude.toFixed(6)})${coordinate.transportMethods?.length ? ` - ${formatTransportMethods(coordinate.transportMethods, coordinate.transportMethodCounts)}` : ''}`
      )).join('; '),
      formatTransportMethods(place.transportMethods, place.transportMethodCounts),
      place.description ?? '',
      getConnectedResidenceNames(place).join(', '),
    ];
  });
  const firstPlaceByYear = new Map<number, number>();
  places.forEach((place) => {
    const year = getVisitYear(place.startDate);
    if (year !== null && !firstPlaceByYear.has(year)) {
      firstPlaceByYear.set(year, place.id);
    }
  });

  return (
    <div className="visited-places-manager" data-expandable-graph>
      <div className="visited-place-section-heading">
        <h2><NavigationIcon name="tours" />Visited places</h2>
        <div className="visited-place-heading-actions">
          <DataExportMenu
            className="tours-page-export"
            title="Visited places"
            sections={[
              {
                title: 'Visited places',
                columns: ['Destination', 'Stayed overnight', 'Location', 'Start date', 'End date', 'Visited coordinates and transport', 'Unassigned visit-level transport', 'Description', 'Connected places'],
                rows: exportRows,
              },
            ]}
          />
          <GraphExpandButton viewName="visited places table" />
          {role === 'admin' && (
            <EditButton
              title=""
              eyebrow=""
              buttonLabel=""
              buttonClassName="table-add-icon-button"
              buttonAriaLabel="Add a visited place"
              buttonIcon={(
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
              dialogClassName="visited-place-dialog visited-place-create-dialog"
            >
              <ActionForm action={createVisitedPlace} submit="Add place" className="stack visited-place-create-form">
                <fieldset className="visited-place-basic-fields">
                  <legend>Trip details</legend>
                  <div className="grid">
                  <label><span className="visited-place-field-label">Destination<span className="required-field-marker" aria-hidden="true">*</span></span><input name="name" required minLength={2} maxLength={160} /></label>
                  <label>Location or address<input name="location" maxLength={255} placeholder="City, region, or address" /></label>
                  </div>
                </fieldset>
                <VisitedDateRangeFields
                  residences={residences}
                  residencesReady={residencesReady}
                  residenceError={residenceError}
                />
                <GpsFields />
                <label>Description<textarea name="description" rows={3} /></label>
              </ActionForm>
            </EditButton>
          )}
        </div>
      </div>
      {places.length === 0 ? (
        <p className="empty">No visited places saved yet.</p>
      ) : (
        <div className="visited-place-table-wrap">
          <table className={`visited-place-list-table${role === 'admin' ? ' has-actions' : ''}`}>
            <thead>
              <tr>
                <th scope="col"><span className="visited-place-header-label">Destination</span></th>
                <th scope="col"><span className="visited-place-header-label">Location</span></th>
                <th scope="col"><span className="visited-place-header-label">Start date</span></th>
                <th scope="col"><span className="visited-place-header-label">End date</span></th>
                <th scope="col"><span className="visited-place-header-label">Visited coordinates &amp; transport</span></th>
                <th scope="col"><span className="visited-place-header-label">Description</span></th>
                <th scope="col"><span className="visited-place-header-label">Connected places</span></th>
                {role === 'admin' && (
                  <th scope="col">
                    <span className="visited-place-header-label">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {places.map((place) => {
                const connectedResidenceNames = getConnectedResidenceNames(place);
                const coordinates = getVisitedPlaceCoordinates(place);
                const year = getVisitYear(place.startDate);
                const yearAnchorId = year !== null && firstPlaceByYear.get(year) === place.id
                  ? `visited-place-year-${year}`
                  : undefined;
                return (
                  <tr key={place.id} id={`visited-place-${place.id}`}>
                    <td>
                      {yearAnchorId && <span id={yearAnchorId} className="visited-place-year-anchor" aria-hidden="true" />}
                      <span className="visited-place-vertical-destination">{place.name}</span>
                      {coordinates.length === 0 && place.stayedOvernight && (
                        <span
                          className="visited-place-overnight-indicator"
                          title="Stayed overnight; coordinates not recorded"
                          role="img"
                          aria-label="Stayed overnight; coordinates not recorded"
                        >
                          <OvernightStayIcon />
                        </span>
                      )}
                    </td>
                    <td>{place.location || '—'}</td>
                    <td>{formatVisitedDate(place.startDate) ?? '—'}</td>
                    <td>{formatVisitedDate(place.endDate) ?? '—'}</td>
                    <td>
                      <div className="visited-place-coordinate-cell">
                        {coordinates.length > 0
                          ? (
                            <div className="visited-place-coordinate-list">
                              {coordinates.map((coordinate, index) => (
                                <div
                                  className={`visited-place-coordinate-card${coordinate.transportMethods?.length ? ' has-transport' : ''}`}
                                  key={`${place.id}-coordinate-${index}`}
                                >
                                  <div className="visited-place-coordinate-main">
                                    <span className="visited-place-coordinate-number">{index + 1}</span>
                                    {role === 'admin' ? (
                                      <CoordinateStayButton
                                        placeId={place.id}
                                        placeName={place.name}
                                        coordinates={coordinates}
                                        coordinateIndex={index}
                                        stayedOvernight={coordinate.stayedOvernight ?? false}
                                      />
                                    ) : (
                                      <span
                                        className={`visited-place-coordinate-status${coordinate.stayedOvernight ? ' stayed' : ''}`}
                                        title={coordinate.stayedOvernight ? 'Stayed overnight here' : 'Reached this stop; did not stay overnight'}
                                        role="img"
                                        aria-label={coordinate.stayedOvernight ? 'Stayed overnight here' : 'Reached this stop; did not stay overnight'}
                                      >
                                        {coordinate.stayedOvernight ? <OvernightStayIcon /> : <VisitedStopIcon />}
                                      </span>
                                    )}
                                    <span className="visited-place-coordinate-details">
                                      <strong>{coordinate.name?.trim() || (index === 0 ? place.name : `Stop ${index + 1}`)}</strong>
                                      <span>{coordinate.latitude.toFixed(6)}, {coordinate.longitude.toFixed(6)}</span>
                                    </span>
                                    {role === 'admin' && coordinates.length > 1 && (
                                      <CoordinateMoveActions
                                        coordinateName={coordinate.name?.trim() || (index === 0 ? place.name : `Stop ${index + 1}`)}
                                        coordinateIndex={index}
                                        coordinateCount={coordinates.length}
                                        pending={reorderingPlaceId !== null}
                                        onMove={(direction) => {
                                          void moveCoordinate(place.id, coordinates, index, direction);
                                        }}
                                      />
                                    )}
                                  </div>
                                  {coordinate.transportMethods?.length ? (
                                    <div className="visited-place-stop-transport">
                                      <span>Transport</span>
                                      <TransportMethodSummary
                                        methods={coordinate.transportMethods}
                                        counts={coordinate.transportMethodCounts}
                                      />
                                    </div>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          )
                          : <span>—</span>}
                        {coordinateOrderError?.placeId === place.id && (
                          <p className="error visited-place-coordinate-order-error" role="alert">
                            {coordinateOrderError.message}
                          </p>
                        )}
                        {place.transportMethods?.length ? (
                          <div className="visited-place-coordinate-transport">
                            <strong>Unassigned visit-level transport</strong>
                            <TransportMethodSummary methods={place.transportMethods} counts={place.transportMethodCounts} />
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td>{place.description || '—'}</td>
                    <td>
                      {connectedResidenceNames.length > 0
                        ? connectedResidenceNames.map((placeName, index) => (
                          <span key={placeName}>
                            {index > 0 && ', '}
                            <a href="/dashboard/settings#other-settings" className="action-link visited-place-connected-link">
                              {placeName}
                            </a>
                          </span>
                        ))
                        : '—'}
                    </td>
                    {role === 'admin' && (
                      <td className="visited-place-actions">
                        <div className="visited-place-action-buttons">
                          <EditButton
                            title={`Edit ${place.name}`}
                            eyebrow=""
                            dialogClassName="visited-place-dialog"
                          >
                            <ActionForm action={updateVisitedPlace.bind(null, place.id)} submit="Save" className="stack visited-place-edit-form" resetOnSuccess={false}>
                              <fieldset className="visited-place-basic-fields">
                                <legend>Trip details</legend>
                                <div className="grid">
                                  <label><span className="visited-place-field-label">Destination<span className="required-field-marker" aria-hidden="true">*</span></span><input name="name" required minLength={2} maxLength={160} defaultValue={place.name} /></label>
                                  <label>Location or address<input name="location" maxLength={255} defaultValue={place.location ?? ''} /></label>
                                </div>
                              </fieldset>
                              <GpsFields
                                initialCoordinates={place.coordinates}
                                initialLatitude={place.latitude}
                                initialLongitude={place.longitude}
                                initialStayedOvernight={place.stayedOvernight}
                                initialTransportMethods={place.transportMethods}
                                initialTransportMethodCounts={place.transportMethodCounts}
                              >
                                {({ coordinates, transportMethods }) => (
                                  <div className="visited-place-details-grid">
                                    <VisitedDateRangeFields
                                      initialStartDate={place.startDate}
                                      initialEndDate={place.endDate}
                                      residences={residences}
                                      residencesReady={residencesReady}
                                      residenceError={residenceError}
                                      selectedResidenceNames={place.connectedResidenceNames ?? []}
                                      description={
                                        <fieldset className="visited-place-description-transport-group">
                                          <legend>Description</legend>
                                          <label><span className="sr-only">Description</span><textarea name="description" rows={3} defaultValue={place.description ?? ''} /></label>
                                          {transportMethods}
                                        </fieldset>
                                      }
                                    />
                                    {coordinates}
                                  </div>
                                )}
                              </GpsFields>
                            </ActionForm>
                          </EditButton>
                          <DeleteButton action={deleteVisitedPlace.bind(null, place.id)} what={place.name} />
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
