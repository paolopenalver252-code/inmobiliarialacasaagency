/**
 * Adaptador Google Maps (solo si existe VITE_GOOGLE_MAPS_API_KEY). Mismo contrato que LeafletMap.
 * - Marcadores avanzados con precio y la misma agrupación propia (sin librerías extra).
 * - Map ID configurado (VITE_GOOGLE_MAPS_MAP_ID) → mapa vectorial con botón de vista inclinada 3D.
 *   Sin él se usa DEMO_MAP_ID (solo para desarrollo).
 * - Autocompletado de Places solo con VITE_GOOGLE_PLACES_ENABLED=1 (API de pago por uso).
 * No se usan Photorealistic 3D Tiles ni otras API con coste adicional.
 */
import { useEffect, useRef, useState } from 'react';
import { shortPrice } from '../../lib/format';
import { clusterProperties, focusExtent, VALLADOLID } from './cluster';
import type { MapAdapterProps } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type G = any;
declare global {
  interface Window {
    google?: G;
    __lcGmapsReady?: () => void;
  }
}

const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
const MAP_ID = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined) || undefined;
export const PLACES_ENABLED = import.meta.env.VITE_GOOGLE_PLACES_ENABLED === '1';

let loading: Promise<G> | null = null;
export function loadGoogleMaps(): Promise<G> {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google);
  loading ??= new Promise((resolve, reject) => {
    window.__lcGmapsReady = () => resolve(window.google);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY ?? '')}&v=weekly&loading=async&language=es&region=ES&callback=__lcGmapsReady`;
    s.async = true;
    s.onerror = () => reject(new Error('maps'));
    document.head.appendChild(s);
  });
  return loading;
}

function pinEl(text: string, cls: string, label: string) {
  const el = document.createElement('span');
  el.className = cls;
  el.textContent = text;
  el.setAttribute('aria-label', label);
  el.style.transform = cls.startsWith('cluster') ? 'translate(0, 50%)' : 'translate(0, -7px)';
  return el;
}

export default function GoogleMap({ items, highlight, selected, onPick, onUserMove, fit, circle, scrollZoom = true, onReady }: MapAdapterProps) {
  const el = useRef<HTMLDivElement>(null);
  const placesHost = useRef<HTMLDivElement>(null);
  const map = useRef<G>(null);
  const markers = useRef<G[]>([]);
  const programmatic = useRef(false);
  const libs = useRef<{ AdvancedMarkerElement: G } | null>(null);
  const [tilted, setTilted] = useState(false);
  const [failed, setFailed] = useState(false);
  const cb = useRef({ onPick, onUserMove });
  cb.current = { onPick, onUserMove };
  const state = useRef({ items, highlight, selected });
  state.current = { items, highlight, selected };

  const render = () => {
    const m = map.current;
    if (!m || !libs.current) return;
    markers.current.forEach((mk) => (mk.map = null));
    markers.current = [];
    const { items, highlight, selected } = state.current;
    const byId = new Map(items.map((p) => [p.id, p]));
    for (const c of clusterProperties(items, m.getZoom() ?? 13)) {
      let content: HTMLElement;
      if (c.ids.length === 1) {
        const p = byId.get(c.ids[0])!;
        content = pinEl(shortPrice(p), ['price-pin', p.status === 'reservado' ? 'is-reserved' : '', highlight === p.id || selected.includes(p.id) ? 'is-active' : ''].join(' '), `${shortPrice(p)}, ${p.title}`);
      } else {
        content = pinEl(String(c.ids.length), `cluster-pin${c.ids.includes(highlight ?? '') ? ' is-active' : ''}`, `${c.ids.length} inmuebles`);
      }
      const mk = new libs.current.AdvancedMarkerElement({ map: m, position: { lat: c.lat, lng: c.lng }, content, gmpClickable: true, zIndex: c.ids.includes(highlight ?? '') ? 1000 : c.ids.length > 1 ? 500 : 1 });
      mk.addListener('click', () => {
        if (c.ids.length === 1 || c.samePlace || (m.getZoom() ?? 0) >= 16) return cb.current.onPick(c.ids);
        programmatic.current = false;
        m.panTo({ lat: c.lat, lng: c.lng });
        m.setZoom(Math.min((m.getZoom() ?? 13) + 2, 17));
      });
      markers.current.push(mk);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let listeners: G[] = [];
    (async () => {
      try {
        const g = await loadGoogleMaps();
        const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([g.maps.importLibrary('maps'), g.maps.importLibrary('marker')]);
        if (cancelled || !el.current) return;
        libs.current = { AdvancedMarkerElement };
        const m = new Map(el.current, {
          center: VALLADOLID,
          zoom: 13,
          mapId: MAP_ID ?? 'DEMO_MAP_ID',
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: scrollZoom ? 'greedy' : 'cooperative',
          clickableIcons: false,
        });
        map.current = m;
        let dragging = false;
        listeners = [
          m.addListener('dragstart', () => (dragging = true)),
          m.addListener('zoom_changed', () => render()),
          m.addListener('click', () => cb.current.onPick(null)),
          m.addListener('idle', () => {
            if (programmatic.current && !dragging) return void (programmatic.current = false);
            dragging = false;
            const b = m.getBounds();
            if (!b) return;
            const ne = b.getNorthEast();
            const sw = b.getSouthWest();
            cb.current.onUserMove?.({ north: ne.lat(), east: ne.lng(), south: sw.lat(), west: sw.lng() });
          }),
        ];
        // Places (opcional, de pago): mueve el mapa al lugar elegido; el filtrado sigue siendo por zona visible
        if (PLACES_ENABLED && placesHost.current) {
          const places = await g.maps.importLibrary('places');
          const ac = new places.PlaceAutocompleteElement({ includedRegionCodes: ['es'], locationBias: { center: VALLADOLID, radius: 30000 } });
          ac.setAttribute('placeholder', 'Calle, barrio o lugar');
          placesHost.current.appendChild(ac);
          const onSelect = async (ev: G) => {
            const place = ev.placePrediction?.toPlace?.() ?? ev.place;
            if (!place) return;
            await place.fetchFields?.({ fields: ['viewport', 'location'] });
            programmatic.current = false;
            if (place.viewport) m.fitBounds(place.viewport);
            else if (place.location) (m.panTo(place.location), m.setZoom(16));
          };
          ac.addEventListener('gmp-select', onSelect);
          ac.addEventListener('gmp-placeselect', onSelect);
        }
        render();
        onReady?.();
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      listeners.forEach((l) => l.remove?.());
      markers.current.forEach((mk) => (mk.map = null));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    programmatic.current = true;
    if (circle) return void (m.setCenter({ lat: circle.lat, lng: circle.lng }), m.setZoom(15));
    const b = fit.bounds ?? focusExtent(items);
    if (!b) return void (m.setCenter(VALLADOLID), m.setZoom(13));
    m.fitBounds({ north: b.north, south: b.south, east: b.east, west: b.west }, fit.bounds ? 0 : 36);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit.key, circle?.lat, circle?.lng, map.current]);

  useEffect(() => {
    const m = map.current;
    if (!m || !circle || !window.google) return;
    const c = new window.google.maps.Circle({ map: m, center: { lat: circle.lat, lng: circle.lng }, radius: circle.radius, strokeColor: '#1d4e9b', strokeWeight: 1.5, fillColor: '#1d4e9b', fillOpacity: 0.12 });
    return () => c.setMap(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circle, map.current]);

  useEffect(render, [items, highlight, selected]);

  const toggleTilt = () => {
    const m = map.current;
    if (!m) return;
    const next = !tilted;
    if (next && (m.getZoom() ?? 0) < 16) m.setZoom(17);
    m.setTilt(next ? 45 : 0);
    m.setHeading(next ? 20 : 0);
    setTilted(next);
  };

  if (failed)
    return (
      <div className="rounded-box grid h-full place-items-center bg-sand p-6 text-center text-[0.86rem] text-muted">
        No se ha podido cargar Google Maps. Revisa la clave y sus restricciones de dominio.
      </div>
    );
  return (
    <div className="relative h-full w-full">
      <div ref={el} className="h-full w-full" />
      {PLACES_ENABLED && <div ref={placesHost} className="absolute top-3 left-3 z-10 w-[min(320px,calc(100%-90px))]" />}
      {MAP_ID && !circle && (
        <button onClick={toggleTilt} className="btn btn-light btn-sm absolute right-3 bottom-8 z-10 shadow" aria-pressed={tilted}>
          {tilted ? 'Vista 2D' : 'Vista 3D'}
        </button>
      )}
    </div>
  );
}
