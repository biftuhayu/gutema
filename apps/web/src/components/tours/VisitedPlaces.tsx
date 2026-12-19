'use client';

import { useState, useRef } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import type { Role, VisitedPlace } from '@app/types';
import { createVisitedPlace, deleteVisitedPlace, updateVisitedPlace } from '@/app/dashboard/actions';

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

function LinkedPlaceOptions({
  places, selectedIds = [], currentId,
}: {
  places: VisitedPlace[];
  selectedIds?: number[];
  currentId?: number;
}) {
  const choices = places.filter((place) => place.id !== currentId);
  return (
    <fieldset className="visited-place-links">
      <legend>Link to other places</legend>
      {choices.length === 0
        ? <p className="meta">Add another place to create links between places.</p>
        : choices.map((place) => (
          <label key={place.id}>
            <input type="checkbox" name="linkedPlaceIds" value={place.id} defaultChecked={selectedIds.includes(place.id)} />
            {place.name}
          </label>
        ))}
    </fieldset>
  );
}

function VisitedDateRangeFields({
  initialStartDate,
  initialEndDate,
}: {
  initialStartDate?: string | null;
  initialEndDate?: string | null;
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
  );
}

function formatVisitedDate(date: string | null) {
  if (!date) return null;
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-US', options).format(new Date(`${date}T00:00:00.000Z`));
}

export function VisitedPlaces({ places, role }: { places: VisitedPlace[]; role: Role }) {
  const exportRows = places.map((place) => {
    const linkedPlaces = [...place.linkedPlaces, ...place.linkedFrom]
      .filter((linked, index, list) => list.findIndex((entry) => entry.id === linked.id) === index);
    return [
      place.name,
      place.location ?? '',
      formatVisitedDate(place.startDate) ?? '',
      formatVisitedDate(place.endDate) ?? '',
      place.latitude ?? '',
      place.longitude ?? '',
      place.description ?? '',
      linkedPlaces.map(({ name }) => name).join(', '),
    ];
  });

  return (
    <div className="visited-places-manager" data-expandable-graph>
      <div className="visited-place-section-heading">
        <h2>Visited places</h2>
        <div className="visited-place-heading-actions">
          <DataExportMenu
            className="tours-page-export"
            title="Visited places"
            sections={[
              {
                title: 'Visited places',
                columns: ['Place', 'Location', 'Start date', 'End date', 'Latitude', 'Longitude', 'Description', 'Connected places'],
                rows: exportRows,
              },
            ]}
          />
          <GraphExpandButton viewName="visited places table" />
          {role === 'admin' && (
            <EditButton
              title=""
              eyebrow="VISITED PLACE"
              buttonLabel=""
              buttonClassName="table-add-icon-button"
              buttonAriaLabel="Add a visited place"
              buttonIcon={(
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
              dialogClassName="visited-place-dialog"
            >
              <ActionForm action={createVisitedPlace} submit="Add place" className="stack visited-place-create-form">
                <div className="grid">
                  <label><span className="visited-place-field-label">Place name<span className="required-field-marker" aria-hidden="true">*</span></span><input name="name" required minLength={2} maxLength={160} /></label>
                  <label>Location or address<input name="location" maxLength={255} placeholder="City, region, or address" /></label>
                </div>
                <VisitedDateRangeFields />
                <GpsFields />
                <label>Description<textarea name="description" rows={3} /></label>
                <LinkedPlaceOptions places={places} />
              </ActionForm>
            </EditButton>
          )}
        </div>
      </div>
      {places.length === 0 ? (
        <p className="empty">No visited places saved yet.</p>
      ) : (
        <div className="visited-place-table-wrap">
          <table className="visited-place-list-table">
            <thead>
              <tr>
                <th scope="col">Place</th>
                <th scope="col">Location</th>
                <th scope="col">Start date</th>
                <th scope="col">End date</th>
                <th scope="col">Latitude</th>
                <th scope="col">Longitude</th>
                <th scope="col">Description</th>
                <th scope="col">Connected places</th>
                {role === 'admin' && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {places.map((place) => {
            const linkedPlaces = [...place.linkedPlaces, ...place.linkedFrom]
              .filter((linked, index, list) => list.findIndex((entry) => entry.id === linked.id) === index);
                return (
                  <tr key={place.id} id={`visited-place-${place.id}`}>
                    <td>{place.name}</td>
                    <td>{place.location || '—'}</td>
                    <td>{formatVisitedDate(place.startDate) ?? '—'}</td>
                    <td>{formatVisitedDate(place.endDate) ?? '—'}</td>
                    <td>{place.latitude == null ? '—' : Number(place.latitude).toFixed(6)}</td>
                    <td>{place.longitude == null ? '—' : Number(place.longitude).toFixed(6)}</td>
                    <td>{place.description || '—'}</td>
                    <td>
                      {linkedPlaces.length === 0
                        ? '—'
                        : linkedPlaces.map((linked) => (
                          <a key={linked.id} href={`#visited-place-${linked.id}`} className="action-link">
                            {linked.name}
                          </a>
                        ))}
                    </td>
                    {role === 'admin' && (
                      <td className="visited-place-actions">
                        <EditButton
                          title={`Edit ${place.name}`}
                          eyebrow="VISITED PLACE"
                          dialogClassName="visited-place-dialog"
                        >
                          <ActionForm action={updateVisitedPlace.bind(null, place.id)} submit="Save changes" className="stack visited-place-edit-form" resetOnSuccess={false}>
                            <div className="grid">
                              <label><span className="visited-place-field-label">Place name<span className="required-field-marker" aria-hidden="true">*</span></span><input name="name" required minLength={2} maxLength={160} defaultValue={place.name} /></label>
                              <label>Location or address<input name="location" maxLength={255} defaultValue={place.location ?? ''} /></label>
                            </div>
                            <GpsFields initialLatitude={place.latitude} initialLongitude={place.longitude} />
                            <VisitedDateRangeFields
                              initialStartDate={place.startDate}
                              initialEndDate={place.endDate}
                            />
                            <label>Description<textarea name="description" rows={3} defaultValue={place.description ?? ''} /></label>
                            <LinkedPlaceOptions
                              places={places}
                              currentId={place.id}
                              selectedIds={linkedPlaces.map(({ id }) => id)}
                            />
                          </ActionForm>
                        </EditButton>
                        <DeleteButton action={deleteVisitedPlace.bind(null, place.id)} what={place.name} />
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
