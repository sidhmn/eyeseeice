import { lazy, Suspense, useState } from 'react';
import { useText } from '../i18n/language';
import type { MapViewProps } from './MapView';

const MapView = lazy(() => import('./MapView'));

interface MapPanelProps extends MapViewProps {
  openLabel: string;
  /** Contacts the map provider as soon as the page loads, instead of when the visitor chooses. */
  startOpen?: boolean;
}

export function MapPanel({ openLabel, startOpen = false, ...map }: MapPanelProps) {
  const [open, setOpen] = useState(startOpen);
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
      {open && (
        <Suspense fallback={<p role="status">{text.map.loading}</p>}>
          {/* The key redraws the map's own controls when the language changes. */}
          <MapView key={text.language} {...map} />
        </Suspense>
      )}
      <p className="hint">{text.map.privacy}</p>
    </div>
  );
}
