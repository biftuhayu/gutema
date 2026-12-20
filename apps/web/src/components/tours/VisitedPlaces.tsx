'use client';

import { useEffect, useState, useRef } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import type { Role, VisitedPlace, VisitedPlaceTransportMethod } from '@app/types';
import { createVisitedPlace, deleteVisitedPlace, updateVisitedPlace } from '@/app/dashboard/actions';
import {
  RESIDENCE_COORDINATES_STORAGE_KEY,
  getResidenceForYear,
  parseResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';
import { getVisitYear } from '@/lib/travelDistance';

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

function TransportMethodIcon({ method }: { method: VisitedPlaceTransportMethod }) {
  let shape;
  switch (method) {
    case 'foot':
      shape = <><path d="M8 13c1.4 0 2.3-1.7 2.3-3.5S9.4 6 8 6 5.7 7.7 5.7 9.5 6.6 13 8 13Z" /><path d="M16.5 20c1.4 0 2.3-1.7 2.3-3.5S17.9 13 16.5 13s-2.3 1.7-2.3 3.5 1 3.5 2.3 3.5Z" /><circle cx="5.6" cy="5.8" r=".7" /><circle cx="7.5" cy="4.8" r=".6" /><circle cx="9.3" cy="5.2" r=".55" /><circle cx="18.2" cy="12.6" r=".7" /><circle cx="16.2" cy="11.9" r=".6" /><circle cx="14.5" cy="12.7" r=".55" /></>;
      break;
    case 'car':
      shape = <><path d="M4 15.5h16l-1.4-5.1a2 2 0 0 0-1.9-1.4H7.3a2 2 0 0 0-1.9 1.4L4 15.5Z" /><path d="M4 15.5v3h2M20 15.5v3h-2M7 18.5h10" /><circle cx="7.5" cy="15.5" r="1" /><circle cx="16.5" cy="15.5" r="1" /></>;
      break;
    case 'plane':
      shape = <path d="m2 14 8-2.5V4a2 2 0 0 1 4 0v7.5l8 2.5v2l-8-1.5V20l2 1v1l-4-1-4 1v-1l2-1v-5.5L2 16v-2Z" />;
      break;
    case 'ship':
      shape = <><path d="M4 14h16l-2.5 5H6.5L4 14Z" /><path d="M12 4v10M12 5h5l-5 5" /><path d="M3 21c1.5-1 2.5-1 4 0s2.5 1 4 0 2.5-1 4 0 2.5 1 4 0 2.5-1 3 0" /></>;
      break;
    case 'train':
      shape = <><rect x="5" y="3" width="14" height="15" rx="3" /><path d="M8 7h3v4H8zM13 7h3v4h-3zM8 18l-2 3M16 18l2 3M8 15h.01M16 15h.01M5 13h14" /></>;
      break;
    case 'horse':
      shape = <><path d="M5 12c2-3 6-4 9-2l2-4 3-1 2 2-1 3 2 2-2 2-3-1-2 4-2 1H8l-1 4M10 16v4M15 15v5M5 12l-2-1-1 2 3 3M8 20h3M14 20h3M15 7l-1-3" /><circle cx="19" cy="8" r=".45" /></>;
      break;
    case 'trucks':
      shape = <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" /><path d="M16 10v4h5M7 18.5a1.5 1.5 0 1 0 3 0M16 18.5a1.5 1.5 0 1 0 3 0" /></>;
      break;
    case 'jet':
      shape = <><path d="m12 2-3 9-6 3 1 2 7-1 1 7 1-7 7 1 1-2-6-3-3-9Z" /><path d="M2 7h4M1 10h3" /></>;
      break;
    case 'helicopter':
      shape = <><path d="M6 13a5 5 0 0 1 5-5h3a4 4 0 0 1 0 8H8a2 2 0 0 1-2-2v-1ZM14 8l3-3M5 5h15M11 5v3M5 18h13M8 16v2M16 16v2" /></>;
      break;
    case 'naval_defense':
      shape = <><path d="M3 14h18l-3 5H6l-3-5ZM7 14V9h5v5M12 11h5l2 3M3 21c1.5-1 2.5-1 4 0s2.5 1 4 0 2.5-1 4 0 2.5 1 4 0 2.5-1 3 0" /><path d="m16 4 2-2 2 2v3h-4V4Z" /></>;
      break;
    case 'others':
      shape = <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>;
      break;
  }

  return (
    <svg
      className="visited-transport-method-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape}
    </svg>
  );
}

function TransportMethodField({
  initialValues = [],
}: {
  initialValues?: VisitedPlaceTransportMethod[] | null;
}) {
  return (
    <fieldset className="visited-transport-method-field">
      <legend>Transport methods</legend>
      <div className="visited-transport-method-options">
        {transportMethods.map(({ value, label }) => (
          <label key={value} title={label}>
            <input
              type="checkbox"
              name="transportMethods"
              value={value}
              aria-label={label}
              defaultChecked={initialValues?.includes(value) ?? false}
            />
            <TransportMethodIcon method={value} />
            <span className="sr-only">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function formatTransportMethods(methods: VisitedPlaceTransportMethod[] | null) {
  const labels = [...new Set(methods ?? [])]
    .map((method) => transportMethods.find(({ value }) => value === method)?.label)
    .filter((label): label is string => label !== undefined);
  return labels.length > 0 ? labels.join(', ') : '—';
}

function TransportMethodSummary({ methods }: { methods: VisitedPlaceTransportMethod[] | null }) {
  const selectedMethods = [...new Set(methods ?? [])]
    .map((method) => transportMethods.find((item) => item.value === method))
    .filter((method): method is (typeof transportMethods)[number] => method !== undefined);

  return selectedMethods.length > 0 ? (
    <div className="visited-transport-method-summary">
      {selectedMethods.map(({ value, label }) => (
        <span
          className="visited-transport-method-summary-item"
          key={value}
          title={label}
          role="img"
          aria-label={label}
        >
          <TransportMethodIcon method={value} />
        </span>
      ))}
    </div>
  ) : '—';
}

function GpsFields({ initialLatitude, initialLongitude }: { initialLatitude?: number | null; initialLongitude?: number | null }) {
  const latitude = useRef<HTMLInputElement>(null);
  const longitude = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('GPS location is not available in this browser.');
      return;
    }

    setReading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (latitude.current) latitude.current.value = coords.latitude.toFixed(7);
        if (longitude.current) longitude.current.value = coords.longitude.toFixed(7);
        setReading(false);
      },
      (reason) => {
        setError(reason.code === reason.PERMISSION_DENIED
          ? 'Allow location access in your browser to use GPS.'
          : 'Could not get your location. Try again or enter the coordinates.');
        setReading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <>
      <div className="visited-gps-fields">
        <label>Latitude<input ref={latitude} name="latitude" type="number" min={-90} max={90} step="any" defaultValue={initialLatitude ?? ''} placeholder="e.g. 9.03" /></label>
        <label>Longitude<input ref={longitude} name="longitude" type="number" min={-180} max={180} step="any" defaultValue={initialLongitude ?? ''} placeholder="e.g. 38.74" /></label>
        <button className="action-link" type="button" onClick={useCurrentLocation} disabled={reading}>
          {reading ? 'Getting GPS…' : 'Use my current location'}
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

function VisitedDateRangeFields({
  initialStartDate,
  initialEndDate,
  residences,
  residencesReady,
  residenceError,
  selectedResidenceNames = [],
}: {
  initialStartDate?: string | null;
  initialEndDate?: string | null;
  residences: ResidencePeriod[];
  residencesReady: boolean;
  residenceError: string;
  selectedResidenceNames?: string[];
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
      <ConnectedResidencePreview
        startDate={startDate}
        residences={residences}
        ready={residencesReady}
        error={residenceError}
        selectedResidenceNames={selectedResidenceNames}
      />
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
  const [residences, setResidences] = useState<ResidencePeriod[]>([]);
  const [residencesReady, setResidencesReady] = useState(false);
  const [residenceError, setResidenceError] = useState('');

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

  const exportRows = places.map((place) => {
    return [
      place.name,
      place.location ?? '',
      formatVisitedDate(place.startDate) ?? '',
      formatVisitedDate(place.endDate) ?? '',
      place.latitude ?? '',
      place.longitude ?? '',
      formatTransportMethods(place.transportMethods),
      place.description ?? '',
      getConnectedResidenceNames(place).join(', '),
    ];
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
                columns: ['Destination', 'Location', 'Start date', 'End date', 'Latitude', 'Longitude', 'Transport methods', 'Description', 'Connected places'],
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
                <div className="grid">
                  <label><span className="visited-place-field-label">Destination<span className="required-field-marker" aria-hidden="true">*</span></span><input name="name" required minLength={2} maxLength={160} /></label>
                  <label>Location or address<input name="location" maxLength={255} placeholder="City, region, or address" /></label>
                </div>
                <VisitedDateRangeFields
                  residences={residences}
                  residencesReady={residencesReady}
                  residenceError={residenceError}
                />
                <GpsFields />
                <TransportMethodField />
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
                <th scope="col">Destination</th>
                <th scope="col">Location</th>
                <th scope="col">Start date</th>
                <th scope="col">End date</th>
                <th scope="col">Latitude</th>
                <th scope="col">Longitude</th>
                <th scope="col">Transport<br />methods</th>
                <th scope="col">Description</th>
                <th scope="col">Connected<br />places</th>
                {role === 'admin' && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {places.map((place) => {
                const connectedResidenceNames = getConnectedResidenceNames(place);
                return (
                  <tr key={place.id} id={`visited-place-${place.id}`}>
                    <td>{place.name}</td>
                    <td>{place.location || '—'}</td>
                    <td>{formatVisitedDate(place.startDate) ?? '—'}</td>
                    <td>{formatVisitedDate(place.endDate) ?? '—'}</td>
                    <td>{place.latitude == null ? '—' : Number(place.latitude).toFixed(6)}</td>
                    <td>{place.longitude == null ? '—' : Number(place.longitude).toFixed(6)}</td>
                    <td><TransportMethodSummary methods={place.transportMethods} /></td>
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
                              <div className="grid">
                                <label><span className="visited-place-field-label">Destination<span className="required-field-marker" aria-hidden="true">*</span></span><input name="name" required minLength={2} maxLength={160} defaultValue={place.name} /></label>
                                <label>Location or address<input name="location" maxLength={255} defaultValue={place.location ?? ''} /></label>
                              </div>
                              <VisitedDateRangeFields
                                initialStartDate={place.startDate}
                                initialEndDate={place.endDate}
                                residences={residences}
                                residencesReady={residencesReady}
                                residenceError={residenceError}
                                selectedResidenceNames={place.connectedResidenceNames ?? []}
                              />
                              <GpsFields initialLatitude={place.latitude} initialLongitude={place.longitude} />
                              <TransportMethodField initialValues={place.transportMethods} />
                              <label>Description<textarea name="description" rows={3} defaultValue={place.description ?? ''} /></label>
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
