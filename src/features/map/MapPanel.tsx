/**
 * Mapa del catálogo: elige el adaptador (Google con clave, Leaflet/OSM en modo demostración),
 * muestra la vista previa del inmueble al pulsar un marcador y el botón «Buscar en esta zona».
 */
import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, X } from 'lucide-react';
import type { Property } from '../../data/types';
import { propertyPath } from '../../data/catalog';
import type { Bounds } from '../../lib/search';
import { placeLabel, priceLabel } from '../../lib/format';
import { track } from '../../lib/analytics';
import { Img } from '../../components/ui';
import { Specs } from '../../components/PropertyCard';
import type { MapAdapterProps } from './types';

export const HAS_GOOGLE = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
const Adapter = lazy<ComponentType<MapAdapterProps>>(() => (HAS_GOOGLE ? import('./GoogleMap') : import('./LeafletMap')));

export function MapNotice({ className = '' }: { className?: string }) {
  return (
    <p className={`pointer-events-none rounded-[2px] bg-white/95 px-2 py-1 text-[0.68rem] leading-tight text-ink-2 shadow-sm ${className}`}>
      Ubicaciones aproximadas (±500 m)
      {!HAS_GOOGLE && <span className="font-semibold text-[#8a4100]"> · Modo demostración: OpenStreetMap</span>}
    </p>
  );
}

function Preview({ items, onClose }: { items: Property[]; onClose: () => void }) {
  if (items.length === 1) {
    const p = items[0];
    return (
      <div className="seq-in relative flex w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-ui bg-white shadow-[0_16px_40px_-12px_rgb(22_28_40/0.45)]">
        <Link to={propertyPath(p)} className="rounded-box block w-[38%] shrink-0 bg-sand-2" tabIndex={-1} aria-hidden>
          <Img src={p.images[0]?.large} alt="" className="h-full min-h-[118px] w-full object-cover" />
        </Link>
        <div className="min-w-0 flex-1 p-3 pr-9">
          <p className="num text-[1.02rem] font-bold text-ink">{priceLabel(p)}</p>
          <Link to={propertyPath(p)} className="mt-0.5 line-clamp-2 text-[0.8rem] font-medium leading-snug text-ink after:absolute after:inset-0 hover:text-brand">
            {p.title}
          </Link>
          <p className="mt-0.5 truncate text-[0.72rem] text-muted">{placeLabel(p)}{p.status === 'reservado' ? ' · Reservado' : ''}</p>
          <Specs p={p} className="mt-1.5 text-[0.74rem]" />
        </div>
        <button onClick={onClose} className="absolute top-1.5 right-1.5 z-10 grid size-7 place-items-center rounded-ui text-muted hover:bg-sand hover:text-ink" aria-label="Cerrar vista previa">
          <X className="size-4" />
        </button>
      </div>
    );
  }
  return (
    <div className="seq-in w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-ui bg-white shadow-[0_16px_40px_-12px_rgb(22_28_40/0.45)]">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <p className="text-[0.78rem] font-semibold text-ink">{items.length} inmuebles en esta zona aproximada</p>
        <button onClick={onClose} className="grid size-7 place-items-center rounded-ui text-muted hover:bg-sand" aria-label="Cerrar">
          <X className="size-4" />
        </button>
      </div>
      <ul className="max-h-64 overflow-auto">
        {items.map((p) => (
          <li key={p.id}>
            <Link to={propertyPath(p)} className="flex items-center gap-3 px-3 py-2 hover:bg-sand">
              <Img src={p.images[0]?.large} alt="" className="h-11 w-16 shrink-0 object-cover" />
              <span className="min-w-0">
                <span className="num block text-[0.84rem] font-bold text-ink">{priceLabel(p)}</span>
                <span className="block truncate text-[0.74rem] text-muted">{p.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MapPanel({
  items,
  highlight = null,
  selected,
  onPick,
  onSearchArea,
  fit,
  scrollZoom = true,
  className = '',
}: {
  items: Property[];
  highlight?: string | null;
  selected: string[];
  onPick: (ids: string[] | null) => void;
  onSearchArea?: (b: Bounds) => void;
  fit: { key: string; bounds?: Bounds };
  scrollZoom?: boolean;
  className?: string;
}) {
  const [moved, setMoved] = useState<Bounds | null>(null);
  useEffect(() => setMoved(null), [fit.key]);
  const sel = items.filter((p) => selected.includes(p.id));
  useEffect(() => {
    if (sel.length) track('map_open', { preview: sel.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected.join()]);

  return (
    <div className={`rounded-box relative overflow-hidden bg-sand-2 ${className}`}>
      <Suspense fallback={<div className="rounded-box h-full w-full animate-pulse bg-sand-2" />}>
        <Adapter items={items} highlight={highlight} selected={selected} onPick={onPick} onUserMove={onSearchArea ? setMoved : undefined} fit={fit} scrollZoom={scrollZoom} />
      </Suspense>
      {moved && onSearchArea && (
        <button onClick={() => (onSearchArea(moved), setMoved(null), track('map_area_search'))} className="btn btn-dark btn-sm fade-in absolute top-3 left-1/2 z-[500] -translate-x-1/2 shadow-lg">
          <RefreshCw className="size-3.5" aria-hidden /> Buscar en esta zona
        </button>
      )}
      <MapNotice className="absolute bottom-6 left-2 z-[400] sm:bottom-2" />
      {sel.length > 0 && (
        <div className="absolute inset-x-3 bottom-10 z-[500] flex justify-center sm:inset-x-auto sm:bottom-8 sm:left-3">
          <Preview items={sel} onClose={() => onPick(null)} />
        </div>
      )}
    </div>
  );
}
