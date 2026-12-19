'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { VisitedPlace } from '@app/types';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import 'leaflet/dist/leaflet.css';

function hasCoordinates(
  place: VisitedPlace,
): place is VisitedPlace & { latitude: number; longitude: number } {
  return typeof place.latitude === 'number'
    && Number.isFinite(place.latitude)
    && typeof place.longitude === 'number'
    && Number.isFinite(place.longitude);
}

export function VisitedPlacesFootprint({ places }: { places: VisitedPlace[] }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const [mapError, setMapError] = useState(false);
  const placesWithCoordinates = useMemo(() => places.filter(hasCoordinates), [places]);

  useEffect(() => {
    if (placesWithCoordinates.length === 0 || !mapElement.current) return;

    let cancelled = false;
    let map: import('leaflet').Map | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let animationFrame = 0;

    async function initializeMap() {
      const { default: L } = await import('leaflet');
      if (cancelled || !mapElement.current) return;

      const coordinates = placesWithCoordinates.map(({ latitude, longitude }) => [latitude, longitude] as [number, number]);

      const activeMap = L.map(mapElement.current, {
        scrollWheelZoom: false,
        attributionControl: false,
      });
      map = activeMap;
      L.control.attribution({ prefix: false }).addTo(activeMap);
      const streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(activeMap);
      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, Vantor, Earthstar Geographics, and the GIS User Community',
          maxZoom: 19,
        },
      );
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
          Satellite: satelliteLayer,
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

      placesWithCoordinates.forEach((place) => {
        const popup = document.createElement('span');
        popup.textContent = place.name;
        L.marker([place.latitude, place.longitude], { icon: markerIcon, title: place.name })
          .bindPopup(popup)
          .addTo(activeMap);
      });

      const fitMapToPlaces = () => {
        if (!mapElement.current?.clientWidth || !mapElement.current.clientHeight) return;
        activeMap.invalidateSize();
        if (coordinates.length === 1) {
          activeMap.setView(coordinates[0], 11);
        } else {
          activeMap.fitBounds(L.latLngBounds(coordinates).pad(0.15), { maxZoom: 12 });
        }
      };

      resizeObserver = new ResizeObserver(fitMapToPlaces);
      resizeObserver.observe(mapElement.current);
      animationFrame = window.requestAnimationFrame(fitMapToPlaces);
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
  }, [placesWithCoordinates]);

  return (
    <div className="visited-footprint" data-expandable-graph>
      <div className="visited-footprint-heading">
        <div>
          <h2>My foot print</h2>
          <p className="meta">A map of the places I have visited.</p>
        </div>
        {placesWithCoordinates.length > 0 && !mapError && (
          <GraphExpandButton viewName="visited places map" />
        )}
      </div>
      {placesWithCoordinates.length > 0 && !mapError ? (
        <div
          ref={mapElement}
          className="visited-footprint-map"
          role="region"
          aria-label="Map of visited places"
        />
      ) : (
        <p className={mapError ? 'error' : 'visited-footprint-empty'} role={mapError ? 'alert' : 'status'}>
          {mapError
            ? 'The map could not be loaded. Please try again later.'
            : 'Add GPS coordinates to your visited places to see them on the map.'}
        </p>
      )}
      {placesWithCoordinates.length > 0 && placesWithCoordinates.length < places.length && (
        <p className="meta">
          Showing {placesWithCoordinates.length} of {places.length} places.
        </p>
      )}
    </div>
  );
}
