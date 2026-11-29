'use client';

import { useEffect, useState, useRef } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import type { Role, VisitedPlace } from '@app/types';
import { createVisitedPlace, deleteVisitedPlace, updateVisitedPlace, updateVisitedPlaceCoordinates } from '@/app/dashboard/actions';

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

function VisitedDateFields({
  initialDate,
  initialPrecision,
}: {
  initialDate?: string | null;
  initialPrecision?: VisitedPlace['visitedDatePrecision'];
}) {
  const [precision, setPrecision] = useState<VisitedPlace['visitedDatePrecision']>(initialPrecision ?? null);
  const [date, setDate] = useState(initialDate ?? '');

  function changePrecision(value: string) {
    const next = value === 'day' || value === 'month' || value === 'year' ? value : null;
    setPrecision(next);
    setDate((current) => {
      if (!next) return '';
      if (next === 'year') return current.slice(0, 4);
      if (next === 'month') return /^\d{4}-\d{2}/.test(current) ? current.slice(0, 7) : '';
      return /^\d{4}-\d{2}-\d{2}$/.test(current) ? current : '';
    });
  }

  return (
    <div className="visited-date-fields">
      <label>Date precision
        <select
          name="visitedDatePrecision"
          value={precision ?? ''}
          onChange={(event) => changePrecision(event.currentTarget.value)}
        >
          <option value="">Not specified</option>
          <option value="day">Day</option>
          <option value="month">Month</option>
          <option value="year">Year</option>
        </select>
      </label>
      {precision && (
        <label>{precision === 'day' ? 'Date visited' : precision === 'month' ? 'Month visited' : 'Year visited'}
          <input
            name="visitedDate"
            type={precision === 'day' ? 'date' : precision === 'month' ? 'month' : 'number'}
            min={precision === 'year' ? 1 : undefined}
            max={precision === 'year' ? 9999 : undefined}
            step={precision === 'year' ? 1 : undefined}
            value={date}
            onChange={(event) => setDate(event.currentTarget.value)}
            required
          />
        </label>
      )}
    </div>
  );
}

function formatVisitedDate(place: VisitedPlace) {
  if (!place.visitedDate || !place.visitedDatePrecision) return null;
  if (place.visitedDatePrecision === 'year') return place.visitedDate;

  const value = place.visitedDatePrecision === 'month'
    ? `${place.visitedDate}-01T00:00:00.000Z`
    : `${place.visitedDate}T00:00:00.000Z`;
  const options: Intl.DateTimeFormatOptions = place.visitedDatePrecision === 'month'
    ? { month: 'long', year: 'numeric', timeZone: 'UTC' }
    : { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-US', options).format(new Date(value));
}

function mapEmbedUrl(place: VisitedPlace) {
  if (place.latitude == null || place.longitude == null) return null;
  const latitude = Number(place.latitude);
  const longitude = Number(place.longitude);
  const bbox = [
    Math.max(-180, longitude - 0.02),
    Math.max(-90, latitude - 0.015),
    Math.min(180, longitude + 0.02),
    Math.min(90, latitude + 0.015),
  ].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${latitude}%2C${longitude}`;
}

export function VisitedPlaces({ places, role }: { places: VisitedPlace[]; role: Role }) {
  const [activeId, setActiveId] = useState<number | null>(places[0]?.id ?? null);
  const activePlace = places.find(({ id }) => id === activeId) ?? places[0];

  useEffect(() => {
    const syncTab = () => {
      const match = window.location.hash.match(/^#visited-place-(\d+)$/);
      const id = match ? Number(match[1]) : null;
      if (id && places.some((place) => place.id === id)) setActiveId(id);
      else if (places.length > 0) setActiveId(places[0].id);
    };
    syncTab();
    window.addEventListener('hashchange', syncTab);
    return () => window.removeEventListener('hashchange', syncTab);
  }, [places]);

  function selectPlace(id: number) {
    setActiveId(id);
    window.history.pushState(null, '', `#visited-place-${id}`);
  }

  return (
    <div className="visited-places-manager">
      <div className="visited-place-section-heading">
        <h2>Visited places</h2>
        {role === 'admin' && (
          <EditButton
            title="Add a visited place"
            eyebrow="VISITED PLACE"
            buttonLabel="Add a visited place"
            buttonClassName="btn btn-secondary"
            dialogClassName="visited-place-dialog"
          >
            <ActionForm action={createVisitedPlace} submit="Add place" className="stack visited-place-create-form">
              <p className="meta">Save a place with its GPS coordinates, then connect it to other places you have visited.</p>
              <div className="grid">
                <label>Place name<input name="name" required minLength={2} maxLength={160} /></label>
                <label>Location or address<input name="location" maxLength={255} placeholder="City, region, or address" /></label>
              </div>
              <VisitedDateFields />
              <GpsFields />
              <label>Notes<textarea name="description" rows={3} /></label>
              <LinkedPlaceOptions places={places} />
            </ActionForm>
          </EditButton>
        )}
      </div>
      {places.length === 0 ? (
        <p className="empty">
          No visited places saved yet.{role === 'admin' ? ' Use Add a visited place to create your first map tab.' : ''}
        </p>
      ) : (
        <>
          <div className="visited-place-tabs" role="tablist" aria-label="Visited places">
            {places.map((place) => (
              <a
                key={place.id}
                id={`visited-place-tab-${place.id}`}
                href={`#visited-place-${place.id}`}
                role="tab"
                aria-selected={activePlace?.id === place.id}
                aria-controls={`visited-place-${place.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  selectPlace(place.id);
                }}
              >
                {place.name}
              </a>
            ))}
          </div>
          {places.map((place) => {
            const linkedPlaces = [...place.linkedPlaces, ...place.linkedFrom]
              .filter((linked, index, list) => list.findIndex((entry) => entry.id === linked.id) === index);
            const mapUrl = mapEmbedUrl(place);
            return (
              <article
                key={place.id}
                id={`visited-place-${place.id}`}
                className="visited-place-page"
                role="tabpanel"
                aria-labelledby={`visited-place-tab-${place.id}`}
                hidden={activePlace?.id !== place.id}
              >
                <div className="visited-place-heading">
                  <div>
                    <h3>{place.name}</h3>
                    {place.location && <p className="meta">{place.location}</p>}
                    {formatVisitedDate(place) && <p className="meta">Visited {formatVisitedDate(place)}</p>}
                    {place.latitude != null && place.longitude != null && (
                      <p className="meta">GPS: {Number(place.latitude).toFixed(6)}, {Number(place.longitude).toFixed(6)}</p>
                    )}
                  </div>
                  {role === 'admin' && <DeleteButton action={deleteVisitedPlace.bind(null, place.id)} what={place.name} />}
                </div>

                <div className={`visited-place-map-layout${role === 'admin' ? ' has-coordinate-editor' : ''}`}>
                  {mapUrl
                    ? <iframe className="visited-place-map" title={`Map of ${place.name}`} src={mapUrl} loading="lazy" />
                    : <p className="visited-map-empty">Add GPS coordinates below to show this place on the map.</p>}
                  {role === 'admin' && (
                    <div className="visited-place-map-editor">
                      <h4>Map point coordinates</h4>
                      <ActionForm
                        action={updateVisitedPlaceCoordinates.bind(null, place.id)}
                        submit="Update map point"
                        resetOnSuccess={false}
                      >
                        <GpsFields initialLatitude={place.latitude} initialLongitude={place.longitude} />
                      </ActionForm>
                    </div>
                  )}
                </div>

                {place.description && <p className="visited-place-description">{place.description}</p>}

                <div className="visited-place-connections">
                  <h4>Connected places</h4>
                  {linkedPlaces.length === 0
                    ? <p className="meta">No places linked yet.</p>
                    : linkedPlaces.map((linked) => (
                      <a
                        key={linked.id}
                        href={`#visited-place-${linked.id}`}
                        className="action-link"
                        onClick={(event) => {
                          event.preventDefault();
                          selectPlace(linked.id);
                        }}
                      >
                        {linked.name}
                      </a>
                    ))}
                </div>

                {role === 'admin' && (
                  <details className="visited-place-edit">
                    <summary>Edit place details and links</summary>
                    <ActionForm action={updateVisitedPlace.bind(null, place.id)} submit="Save changes" resetOnSuccess={false}>
                      <div className="grid">
                        <label>Place name<input name="name" required minLength={2} maxLength={160} defaultValue={place.name} /></label>
                        <label>Location or address<input name="location" maxLength={255} defaultValue={place.location ?? ''} /></label>
                      </div>
                      <VisitedDateFields
                        initialDate={place.visitedDate}
                        initialPrecision={place.visitedDatePrecision}
                      />
                      <label>Notes<textarea name="description" rows={3} defaultValue={place.description ?? ''} /></label>
                      <LinkedPlaceOptions
                        places={places}
                        currentId={place.id}
                        selectedIds={linkedPlaces.map(({ id }) => id)}
                      />
                    </ActionForm>
                  </details>
                )}
              </article>
            );
          })}
        </>
      )}
    </div>
  );
}
