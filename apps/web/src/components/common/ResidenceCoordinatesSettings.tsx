'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import {
  RESIDENCE_COORDINATES_STORAGE_KEY,
  parseResidencePeriods,
  validateResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';

type ResidenceEntry = ResidencePeriod & { id: string };
type ResidenceDraft = {
  id: string;
  placeName: string;
  fromYear: string;
  toYear: string;
  latitude: string;
  longitude: string;
  tripDistancePerYearKm: string;
};

let nextResidenceId = 0;

function createId() {
  return `residence-${Date.now()}-${nextResidenceId++}`;
}

function createDraft(period?: ResidenceEntry): ResidenceDraft {
  return {
    id: period?.id ?? createId(),
    placeName: period?.placeName ?? '',
    fromYear: String(period?.fromYear ?? new Date().getFullYear()),
    toYear: period?.toYear == null ? '' : String(period.toYear),
    latitude: period ? String(period.latitude) : '',
    longitude: period ? String(period.longitude) : '',
    tripDistancePerYearKm: period?.tripDistancePerYearKm == null
      ? ''
      : String(period.tripDistancePerYearKm),
  };
}

export function ResidenceCoordinatesSettings() {
  const [residences, setResidences] = useState<ResidenceEntry[]>([]);
  const [draft, setDraft] = useState<ResidenceDraft | null>(null);
  const [ready, setReady] = useState(false);
  const [readingLocation, setReadingLocation] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const residenceDialogRef = useRef<HTMLDialogElement>(null);
  const residenceDialogTitleId = useId();

  useEffect(() => {
    const dialog = residenceDialogRef.current;
    if (!dialog) return;
    if (draft && !dialog.open) dialog.showModal();
    else if (!draft && dialog.open) dialog.close();
  }, [draft]);

  useEffect(() => {
    try {
      const saved = parseResidencePeriods(
        window.localStorage.getItem(RESIDENCE_COORDINATES_STORAGE_KEY),
      ) ?? [];
      setResidences(saved.map((period) => ({ ...period, id: createId() })));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load residence history.');
    } finally {
      setReady(true);
    }
  }, []);

  function persistResidences(next: ResidenceEntry[]) {
    const periods = next.map(({ id: _id, ...period }) => period);
    validateResidencePeriods(periods);
    window.localStorage.setItem(
      RESIDENCE_COORDINATES_STORAGE_KEY,
      JSON.stringify(periods),
    );
    setResidences(next);
  }

  function updateDraft(field: Exclude<keyof ResidenceDraft, 'id'>, value: string) {
    setDraft((current) => current ? { ...current, [field]: value } : current);
    setError('');
    setStatus('');
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('GPS location is not available in this browser.');
      return;
    }

    setReadingLocation(true);
    setError('');
    setStatus('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDraft((current) => current
          ? {
            ...current,
            latitude: coords.latitude.toFixed(7),
            longitude: coords.longitude.toFixed(7),
          }
          : current);
        setStatus('Current location captured. Save the residence to keep it.');
        setReadingLocation(false);
      },
      (reason) => {
        setError(reason.code === reason.PERMISSION_DENIED
          ? 'Allow location access in your browser to use GPS.'
          : 'Could not get your location. Enter the coordinates manually or try again.');
        setReadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function saveResidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setError('');
    setStatus('');

    try {
      const [period] = validateResidencePeriods([{
        placeName: draft.placeName.trim(),
        fromYear: Number(draft.fromYear),
        toYear: draft.toYear.trim() ? Number(draft.toYear) : null,
        latitude: Number(draft.latitude),
        longitude: Number(draft.longitude),
        tripDistancePerYearKm: draft.tripDistancePerYearKm.trim()
          ? Number(draft.tripDistancePerYearKm)
          : null,
      }]);
      const exists = residences.some(({ id }) => id === draft.id);
      const next = exists
        ? residences.map((residence) => (
          residence.id === draft.id ? { ...period, id: draft.id } : residence
        ))
        : [...residences, { ...period, id: draft.id }];

      persistResidences(next);
      setDraft(null);
      setStatus(exists ? 'Residence updated.' : 'Residence added.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save residence.');
    }
  }

  function deleteResidence(residence: ResidenceEntry) {
    if (!window.confirm(`Delete residence "${residence.placeName}"?`)) return;
    setError('');
    setStatus('');
    try {
      persistResidences(residences.filter(({ id }) => id !== residence.id));
      setStatus('Residence deleted.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete residence.');
    }
  }

  function moveResidence(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= residences.length) return;

    const next = [...residences];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setError('');
    setStatus('');
    try {
      persistResidences(next);
      setStatus(`Residence moved ${direction === -1 ? 'up' : 'down'}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reorder residences.');
    }
  }

  function saveAnnualDistance(id: string, value: string, savedValue: number | null) {
    setError('');
    setStatus('');
    try {
      const tripDistancePerYearKm = value.trim() ? Number(value) : null;
      if (tripDistancePerYearKm === savedValue) return;
      const next = residences.map((residence) => (
        residence.id === id ? { ...residence, tripDistancePerYearKm } : residence
      ));
      persistResidences(next);
      setStatus('Annual trip distance saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save annual trip distance.');
    }
  }

  return (
    <div className="residence-coordinates-settings">
      <div className="residence-history-periods" data-expandable-graph>
        <div className="residence-history-toolbar">
          <h3>Residence history</h3>
          <div className="residence-history-toolbar-actions">
            <GraphExpandButton viewName="saved residence periods table" />
            <button
              className="table-add-icon-button residence-add-icon-button"
              type="button"
              aria-label="Add residence"
              title="Add residence"
              onClick={() => {
                setDraft(createDraft());
                setError('');
                setStatus('');
              }}
              disabled={!ready || draft !== null}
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
          </div>
        </div>
        <div className="residence-history-table-wrap">
          <table className="residence-history-table">
            <thead>
              <tr>
                <th scope="col">Residence</th>
                <th scope="col">From year</th>
                <th scope="col">To year</th>
                <th scope="col">Latitude</th>
                <th scope="col">Longitude</th>
                <th scope="col" title="Manual annual distance in kilometers for this residence period">
                  Trip distance by year<br />(km)
                </th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {residences.length > 0 ? residences.map((residence, index) => {
                return (
                  <tr key={residence.id}>
                    <td>{residence.placeName}</td>
                    <td>{residence.fromYear}</td>
                    <td>{residence.toYear ?? 'Present'}</td>
                    <td>{residence.latitude.toFixed(6)}</td>
                    <td>{residence.longitude.toFixed(6)}</td>
                    <td>
                      <input
                        className="residence-annual-distance-input"
                        type="number"
                        min="0"
                        step="any"
                        aria-label={`Annual trip distance in kilometers for ${residence.placeName}`}
                        defaultValue={residence.tripDistancePerYearKm ?? ''}
                        disabled={!ready || draft !== null}
                        onBlur={(event) => saveAnnualDistance(
                          residence.id,
                          event.currentTarget.value,
                          residence.tripDistancePerYearKm,
                        )}
                      />
                    </td>
                    <td>
                      <div className="residence-history-actions">
                        <button
                          className="residence-history-icon-button move"
                          type="button"
                          aria-label={`Move ${residence.placeName} up`}
                          title={`Move ${residence.placeName} up`}
                          disabled={!ready || draft !== null || index === 0}
                          onClick={() => moveResidence(index, -1)}
                        >
                          <NavigationIcon name="move-up" />
                        </button>
                        <button
                          className="residence-history-icon-button move"
                          type="button"
                          aria-label={`Move ${residence.placeName} down`}
                          title={`Move ${residence.placeName} down`}
                          disabled={!ready || draft !== null || index === residences.length - 1}
                          onClick={() => moveResidence(index, 1)}
                        >
                          <NavigationIcon name="move-down" />
                        </button>
                        <button
                          className="residence-history-icon-button edit"
                          type="button"
                          aria-label={`Edit ${residence.placeName}`}
                          title={`Edit ${residence.placeName}`}
                          disabled={!ready || draft !== null}
                          onClick={() => {
                            setDraft(createDraft(residence));
                            setError('');
                            setStatus('');
                          }}
                        >
                          <NavigationIcon name="edit" />
                        </button>
                        <button
                          className="residence-history-icon-button delete"
                          type="button"
                          aria-label={`Delete ${residence.placeName}`}
                          title={`Delete ${residence.placeName}`}
                          disabled={!ready || draft !== null}
                          onClick={() => deleteResidence(residence)}
                        >
                          <NavigationIcon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td className="residence-history-empty" colSpan={7}>
                    No residence periods saved yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <dialog
        ref={residenceDialogRef}
        className="profile-dialog residence-editor-dialog"
        aria-labelledby={residenceDialogTitleId}
        onClose={() => {
          if (draft) {
            setDraft(null);
            setError('');
            setStatus('');
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {draft && (
          <>
            <div className="profile-dialog-heading">
              <div>
                <h2 id={residenceDialogTitleId}>
                  {residences.some(({ id }) => id === draft.id) ? 'Edit residence' : 'Add residence'}
                </h2>
              </div>
              <button
                className="profile-dialog-close"
                type="button"
                aria-label="Close residence form"
                onClick={() => residenceDialogRef.current?.close()}
              >
                ×
              </button>
            </div>
            <form className="residence-editor-form" onSubmit={saveResidence}>
              <div className="residence-period-fields">
                <label htmlFor="residence-place-name">
                  <span>Residence <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-place-name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={draft.placeName}
                    onChange={(event) => updateDraft('placeName', event.currentTarget.value)}
                    placeholder="e.g. Addis Ababa"
                  />
                </label>
                <label htmlFor="residence-from-year">
                  <span>From year <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-from-year"
                    type="number"
                    min={1900}
                    max={9999}
                    step={1}
                    required
                    value={draft.fromYear}
                    onChange={(event) => updateDraft('fromYear', event.currentTarget.value)}
                  />
                </label>
                <label htmlFor="residence-to-year">
                  To year
                  <input
                    id="residence-to-year"
                    type="number"
                    min={draft.fromYear || 1900}
                    max={9999}
                    step={1}
                    value={draft.toYear}
                    onChange={(event) => updateDraft('toYear', event.currentTarget.value)}
                    placeholder="Present"
                  />
                </label>
                <label htmlFor="residence-latitude">
                  <span>Latitude <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-latitude"
                    type="number"
                    min={-90}
                    max={90}
                    step="any"
                    required
                    value={draft.latitude}
                    onChange={(event) => updateDraft('latitude', event.currentTarget.value)}
                    placeholder="e.g. 9.03"
                  />
                </label>
                <label htmlFor="residence-longitude">
                  <span>Longitude <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-longitude"
                    type="number"
                    min={-180}
                    max={180}
                    step="any"
                    required
                    value={draft.longitude}
                    onChange={(event) => updateDraft('longitude', event.currentTarget.value)}
                    placeholder="e.g. 38.74"
                  />
                </label>
                <label htmlFor="residence-trip-distance">
                  Trip distance by year (km)
                  <input
                    id="residence-trip-distance"
                    type="number"
                    min="0"
                    step="any"
                    value={draft.tripDistancePerYearKm}
                    onChange={(event) => updateDraft('tripDistancePerYearKm', event.currentTarget.value)}
                  />
                </label>
              </div>
              <div className="residence-editor-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={readingLocation}
                >
                  {readingLocation ? 'Getting GPS...' : 'Use my current location'}
                </button>
                <div>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => residenceDialogRef.current?.close()}
                  >
                    Cancel
                  </button>
                  <button className="btn" type="submit">Save residence</button>
                </div>
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              {status && <p className="meta" role="status">{status}</p>}
            </form>
          </>
        )}
      </dialog>
      {!draft && error && <p className="error" role="alert">{error}</p>}
      {!draft && status && <p className="meta" role="status">{status}</p>}
    </div>
  );
}
