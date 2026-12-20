'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { VisitedPlace } from '@app/types';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import {
  RESIDENCE_COORDINATES_STORAGE_KEY,
  getResidenceForYear,
  parseResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';
import { getVisitYear, getVisitedPlaceCoordinates } from '@/lib/travelDistance';
import 'leaflet/dist/leaflet.css';

function googleMapsSearchUrl(latitude: number, longitude: number) {
  const params = new URLSearchParams({
    api: '1',
    query: `${latitude},${longitude}`,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

export function VisitedPlacesFootprint({
  places,
  compact = false,
}: {
  places: VisitedPlace[];
  compact?: boolean;
}) {
  const mapElement = useRef<HTMLDivElement>(null);
  const [mapError, setMapError] = useState(false);
  const [residences, setResidences] = useState<ResidencePeriod[]>([]);
  const [residenceError, setResidenceError] = useState('');
  const placesWithCoordinates = useMemo(() => places
    .map((place) => ({ place, coordinates: getVisitedPlaceCoordinates(place) }))
    .filter(({ coordinates }) => coordinates.length > 0), [places]);
  const hasMapPoints = placesWithCoordinates.length > 0 || residences.length > 0;
  const residenceTripCoordinatePairs = useMemo(() => (
    placesWithCoordinates.flatMap(({ place, coordinates }) => {
      const year = getVisitYear(place.startDate);
      const automaticResidence = year === null ? null : getResidenceForYear(year, residences);
      const manualResidenceNames = new Set(place.connectedResidenceNames ?? []);

      return residences.flatMap((residence) => {
        const manuallyConnected = manualResidenceNames.has(residence.placeName);
        const automaticallyConnected = residence === automaticResidence
          && residence.tripDistancePerYearKm !== null;
        return manuallyConnected || automaticallyConnected
          ? [{ residence, place, coordinates, manuallyConnected }]
          : [];
      });
    })
  ), [placesWithCoordinates, residences]);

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
          cause instanceof Error ? cause.message : 'Could not read residence history.',
        );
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

  useEffect(() => {
    if (!hasMapPoints || !mapElement.current) return;

    let cancelled = false;
    let map: import('leaflet').Map | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let animationFrame = 0;

    async function initializeMap() {
      const { default: L } = await import('leaflet');
      if (cancelled || !mapElement.current) return;

      const coordinates = [
        ...placesWithCoordinates.flatMap(({ coordinates: placeCoordinates }) => (
          placeCoordinates.map(({ latitude, longitude }) => [latitude, longitude] as [number, number])
        )),
        ...residences.map(({ latitude, longitude }) => [latitude, longitude] as [number, number]),
      ];

      const activeMap = L.map(mapElement.current, {
        scrollWheelZoom: false,
        attributionControl: false,
        zoomControl: false,
      });
      map = activeMap;
      L.control.attribution({ prefix: false }).addTo(activeMap);
      L.control.zoom({ position: 'topleft' }).addTo(activeMap);
      const streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(activeMap);
      const satelliteImageryLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery &copy; <a href="https://www.esri.com/">Esri</a>, Vantor, Earthstar Geographics, and the GIS User Community',
          maxZoom: 19,
        },
      );
      const satellitePlacesLayer = L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Labels: Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS user community',
          maxZoom: 19,
        },
      );
      const satelliteTransportationLayer = L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Roads: Esri, HERE, Garmin, &copy; OpenStreetMap contributors',
          maxZoom: 19,
        },
      );
      const satelliteLayer = L.layerGroup([
        satelliteImageryLayer,
        satellitePlacesLayer,
        satelliteTransportationLayer,
      ]);
      const topographicLayer = L.tileLayer(
        'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        {
          attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org/">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
          subdomains: 'abc',
          maxNativeZoom: 17,
          maxZoom: 19,
        },
      );
      L.control.layers(
        {
          'Street map': streetLayer,
          'Satellite (with labels)': satelliteLayer,
          Topographic: topographicLayer,
        },
        undefined,
        { position: 'topright' },
      ).addTo(activeMap);

      const markerIcon = L.divIcon({
        className: 'footprint-map-marker',
        html: '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31S2 19.7 2 12a10 10 0 1 1 20 0c0 7.7-10 19-10 19Z" fill="#15803d" stroke="white" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="white"/></svg>',
        iconSize: [30, 40],
        iconAnchor: [15, 40],
        popupAnchor: [0, -36],
      });
      const residenceMarkerIcon = L.divIcon({
        className: 'footprint-map-marker',
        html: '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31S2 19.7 2 12a10 10 0 1 1 20 0c0 7.7-10 19-10 19Z" fill="#dc2626" stroke="white" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="white"/></svg>',
        iconSize: [30, 40],
        iconAnchor: [15, 40],
        popupAnchor: [0, -36],
      });
      const planeRouteIcon = L.divIcon({
        className: 'footprint-plane-route-marker',
        html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5v4.4l-2.2 1.4V21l3.7-1.2 3.7 1.2v-1.7L13 17.9v-4.4l8 2.5Z" fill="#c026d3" stroke="white" stroke-width="1"/></svg>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      residenceTripCoordinatePairs.forEach(({ residence, place, coordinates: placeCoordinates, manuallyConnected }) => {
        const firstCoordinate = placeCoordinates[0];
        const hasCoordinateTransport = placeCoordinates.some(
          (coordinate) => (coordinate.transportMethods?.length ?? 0) > 0,
        );
        const isPlaneTrip = hasCoordinateTransport
          ? firstCoordinate.transportMethods?.includes('plane') ?? false
          : place.transportMethods?.includes('plane') ?? false;
        L.polyline(
          [
            [residence.latitude, residence.longitude],
            [firstCoordinate.latitude, firstCoordinate.longitude],
          ],
          {
            color: isPlaneTrip ? '#c026d3' : manuallyConnected ? '#2563eb' : '#d97706',
            opacity: isPlaneTrip ? 0.85 : manuallyConnected ? 0.8 : 0.65,
            weight: isPlaneTrip || manuallyConnected ? 2.5 : 2,
            dashArray: isPlaneTrip || manuallyConnected ? undefined : '4 6',
          },
        ).addTo(activeMap);
        if (isPlaneTrip) {
          L.marker(
            [
              (residence.latitude + firstCoordinate.latitude) / 2,
              (residence.longitude + firstCoordinate.longitude) / 2,
            ],
            {
              icon: planeRouteIcon,
              title: `Plane route to ${place.name}`,
              interactive: false,
              keyboard: false,
            },
          ).addTo(activeMap);
        }
      });

      placesWithCoordinates.forEach(({ place, coordinates: placeCoordinates }) => {
        const hasCoordinateTransport = placeCoordinates.some(
          (coordinate) => (coordinate.transportMethods?.length ?? 0) > 0,
        );
        for (let index = 1; index < placeCoordinates.length; index += 1) {
          const previous = placeCoordinates[index - 1];
          const current = placeCoordinates[index];
          const isPlaneTrip = hasCoordinateTransport
            ? current.transportMethods?.includes('plane') ?? false
            : place.transportMethods?.includes('plane') ?? false;
          L.polyline(
            [
              [previous.latitude, previous.longitude],
              [current.latitude, current.longitude],
            ],
            {
              color: isPlaneTrip ? '#c026d3' : '#15803d',
              opacity: 0.8,
              weight: 2.5,
            },
          ).addTo(activeMap);
          if (isPlaneTrip) {
            L.marker(
              [
                (previous.latitude + current.latitude) / 2,
                (previous.longitude + current.longitude) / 2,
              ],
              {
                icon: planeRouteIcon,
                title: `Plane route within ${place.name}`,
                interactive: false,
                keyboard: false,
              },
            ).addTo(activeMap);
          }
        }

        placeCoordinates.forEach((coordinate, index) => {
          const stopName = coordinate.name?.trim()
            || (index === 0 ? place.name : `${place.name} - Stop ${index + 1}`);
          const popup = document.createElement('div');
          const placeName = document.createElement('p');
          placeName.textContent = stopName;
          placeName.style.margin = '0 0 .35rem';
          const googleMapsLink = document.createElement('a');
          googleMapsLink.href = googleMapsSearchUrl(coordinate.latitude, coordinate.longitude);
          googleMapsLink.target = '_blank';
          googleMapsLink.rel = 'noopener noreferrer';
          googleMapsLink.textContent = 'Open this pin in Google Maps';
          popup.append(placeName, googleMapsLink);
          L.marker([coordinate.latitude, coordinate.longitude], {
            icon: markerIcon,
            title: stopName,
          })
            .bindPopup(popup)
            .addTo(activeMap);
        });
      });

      residences.forEach((residence) => {
        const popup = document.createElement('div');
        const residenceName = document.createElement('p');
        const yearRange = residence.toYear === null
          ? `${residence.fromYear} - Present`
          : `${residence.fromYear} - ${residence.toYear}`;
        residenceName.textContent = `${residence.placeName} (${yearRange})`;
        popup.append(residenceName);
        L.marker(
          [residence.latitude, residence.longitude],
          { icon: residenceMarkerIcon, title: `Residence: ${residence.placeName}` },
        )
          .bindPopup(popup)
          .addTo(activeMap);
      });

      const fitMapToPoints = () => {
        if (!mapElement.current?.clientWidth || !mapElement.current.clientHeight) return;
        activeMap.invalidateSize();
        if (coordinates.length === 1) {
          activeMap.setView(coordinates[0], 11);
        } else {
          activeMap.fitBounds(L.latLngBounds(coordinates).pad(0.15), { maxZoom: 12 });
        }
      };

      resizeObserver = new ResizeObserver(fitMapToPoints);
      resizeObserver.observe(mapElement.current);
      animationFrame = window.requestAnimationFrame(fitMapToPoints);
    }

    initializeMap().catch(() => {
      if (!cancelled) setMapError(true);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      map?.remove();
    };
  }, [
    hasMapPoints,
    placesWithCoordinates,
    residenceTripCoordinatePairs,
    residences,
  ]);

  useEffect(() => {
    const element = mapElement.current;
    if (!element) return;

    let animationFrame = 0;
    const updateControlPosition = () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = 0;
        const bounds = element.getBoundingClientRect();
        const header = document.querySelector('.dashboard-topbar');
        const fixedTop = (header?.getBoundingClientRect().bottom ?? 0) + 8;
        const visibleBottom = Math.min(bounds.bottom, window.innerHeight);
        const shouldPin =
          !element.closest('.graph-card-expanded')
          && bounds.top < fixedTop
          && visibleBottom > fixedTop + 96;

        if (shouldPin) {
          element.dataset.controlsPinned = 'true';
          element.style.setProperty(
            '--visited-map-controls-left',
            `${Math.max(8, Math.min(bounds.left + 8, window.innerWidth - 48))}px`,
          );
          element.style.setProperty(
            '--visited-map-controls-right',
            `${Math.max(8, Math.min(window.innerWidth - bounds.right + 8, window.innerWidth - 48))}px`,
          );
          element.style.setProperty('--visited-map-controls-top', `${fixedTop}px`);
        } else {
          delete element.dataset.controlsPinned;
        }
      });
    };

    const card = element.closest('[data-expandable-graph]');
    const mutationObserver = new MutationObserver(updateControlPosition);
    if (card) mutationObserver.observe(card, { attributes: true, attributeFilter: ['class'] });
    const resizeObserver = new ResizeObserver(updateControlPosition);
    resizeObserver.observe(element);
    window.addEventListener('scroll', updateControlPosition, { passive: true });
    window.addEventListener('resize', updateControlPosition);
    window.addEventListener('hashchange', updateControlPosition);
    updateControlPosition();

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      mutationObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('scroll', updateControlPosition);
      window.removeEventListener('resize', updateControlPosition);
      window.removeEventListener('hashchange', updateControlPosition);
      delete element.dataset.controlsPinned;
    };
  }, [mapError, placesWithCoordinates.length, residences.length]);

  return (
    <div
      className={`visited-footprint${compact ? ' visited-footprint-compact' : ''}`}
      data-expandable-graph
    >
      <div className="visited-footprint-heading">
        <div>
          <h2><NavigationIcon name="map" />{compact ? 'Connected places' : 'Maps'}</h2>
          <ul className="visited-footprint-legend" aria-label="Map legend">
            <li><span className="visited-footprint-legend-marker visited" aria-hidden="true" />Visited coordinates</li>
            <li><span className="visited-footprint-legend-marker residence" aria-hidden="true" />Residences</li>
            <li><span className="visited-footprint-legend-line visited-route" aria-hidden="true" />Visited-place route</li>
            <li><span className="visited-footprint-legend-line connected" aria-hidden="true" />Linked residence</li>
            <li><span className="visited-footprint-legend-line automatic" aria-hidden="true" />Automatic match</li>
            <li><span className="visited-footprint-legend-line plane" aria-hidden="true" />Plane route</li>
          </ul>
        </div>
        <div className="visited-footprint-heading-actions">
          {hasMapPoints && !mapError && (
            <GraphExpandButton viewName={compact ? 'connected places and residences map' : 'visited places and residences map'} />
          )}
        </div>
      </div>
      {hasMapPoints && !mapError ? (
        <div
          ref={mapElement}
          className="visited-footprint-map"
          role="region"
          aria-label="Map of visited places, saved residences, and residence travel routes"
        />
      ) : (
        <p className={mapError ? 'error' : 'visited-footprint-empty'} role={mapError ? 'alert' : 'status'}>
          {mapError
            ? 'The map could not be loaded. Please try again later.'
            : 'Add GPS coordinates to visited places or add residence coordinates to see them on the map.'}
        </p>
      )}
      {residenceError && <p className="error" role="alert">{residenceError}</p>}
      {placesWithCoordinates.length > 0 && placesWithCoordinates.length < places.length && (
        <p className="meta">
          Showing {placesWithCoordinates.length} of {places.length} places.
        </p>
      )}
    </div>
  );
}
