import { lazy, Suspense, useState } from 'react';
import type { MapViewProps } from './MapView';

const MapView = lazy(() => import('./MapView'));

/** Contacts the map provider only after the visitor chooses to open the map. */
export function MapPanel({ openLabel, ...map }: MapViewProps & { openLabel: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="map-panel">
      <button
        type="button"
        className="button secondary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close map' : openLabel}
      </button>
      {open ? (
        <Suspense fallback={<p role="status">Loading map…</p>}>
          <MapView {...map} />
        </Suspense>
      ) : (
        <p className="hint">
          The map comes from OpenStreetMap, which will see your IP address and the area you view.
        </p>
      )}
    </div>
  );
}
