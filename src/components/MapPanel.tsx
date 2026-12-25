import { lazy, Suspense, useState } from 'react';
import { useText } from '../i18n/language';
import type { MapViewProps } from './MapView';

const MapView = lazy(() => import('./MapView'));

/** Contacts the map provider only after the visitor chooses to open the map. */
export function MapPanel({ openLabel, ...map }: MapViewProps & { openLabel: string }) {
  const [open, setOpen] = useState(false);
  const text = useText();

  return (
    <div className="map-panel">
      <button
        type="button"
        className="button secondary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? text.map.close : openLabel}
      </button>
      {open ? (
        <Suspense fallback={<p role="status">{text.map.loading}</p>}>
          {/* The key redraws the map's own controls when the language changes. */}
          <MapView key={text.language} {...map} />
        </Suspense>
      ) : (
        <p className="hint">{text.map.privacy}</p>
      )}
    </div>
  );
}
