import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useEffectEvent, useRef } from 'react';
import { useText } from '../i18n/language';
import { type Pin, roundPin } from '../../supabase/functions/_shared/reportRules.ts';

export interface MapPin extends Pin {
  id: string;
  label: string;
}

export interface MapViewProps {
  /** Keep the same array between renders, or open popups will close. */
  pins: MapPin[];
  /** When set, pressing the map chooses a spot. */
  onPick?: (pin: Pin) => void;
}

const BOSTON: L.LatLngTuple = [42.355, -71.06];

export default function MapView({ pins, onPick }: MapViewProps) {
  const { map: text } = useText();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>(null);

  const setUp = useEffectEvent((map: L.Map) => {
    L.control.zoom({ zoomInTitle: text.zoomIn, zoomOutTitle: text.zoomOut }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: `© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ${text.contributors}`,
    }).addTo(map);
    if (pins.length === 0) map.setView(BOSTON, 12);
    else showPins(map, pins);
  });
  // Reports can arrive after the map opens. While someone is choosing a spot, leave the view alone.
  const keepPinsInView = useEffectEvent((map: L.Map) => {
    if (!onPick && pins.length > 0) showPins(map, pins);
  });
  const pick = useEffectEvent((spot: L.LatLng) => onPick?.(toPin(spot)));

  useEffect(() => {
    const map = L.map(container.current!, { zoomControl: false });
    // Otherwise scrolling down the page would zoom the map as the pointer passes over it.
    map.scrollWheelZoom.disable();
    setUp(map);
    map.on('click', (event) => pick(event.latlng));
    mapRef.current = map;
    return () => {
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current!;
    const markers = L.layerGroup(pins.map(createMarker)).addTo(map);
    keepPinsInView(map);
    return () => {
      markers.remove();
    };
  }, [pins]);

  return (
    <>
      <div className="map" ref={container} role="region" aria-label={text.label} />
      {onPick && (
        <button
          type="button"
          className="button secondary"
          onClick={() => onPick(toPin(mapRef.current!.getCenter()))}
        >
          {text.pinAtCenter}
        </button>
      )}
    </>
  );
}

function toPin(spot: L.LatLng): Pin {
  const { lat, lng } = spot.wrap();
  return roundPin({ latitude: lat, longitude: lng });
}

function showPins(map: L.Map, pins: MapPin[]) {
  map.fitBounds(L.latLngBounds(pins.map(toLatLng)), {
    maxZoom: 14,
    padding: [40, 40],
    animate: false,
  });
}

const toLatLng = ({ latitude, longitude }: Pin): L.LatLngTuple => [latitude, longitude];

function createMarker(pin: MapPin) {
  // Leaflet treats a string popup as HTML. Labels come from the public, so pass a text element.
  const popup = document.createElement('span');
  popup.textContent = pin.label;
  return L.marker(toLatLng(pin), {
    title: pin.label,
    icon: L.divIcon({ className: 'map-pin', iconSize: [24, 24] }),
  }).bindPopup(popup);
}
