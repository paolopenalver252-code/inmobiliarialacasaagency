// Potenaris: mapa de búsqueda independiente (patrón «¿Dónde?» de BUS-INM-003, como el MapPicker de MyM).
// Se abre en una ventana desde el buscador del hero, sin salir de la página, y reutiliza MapPanel sin cambios:
// precios en el mapa, vista previa del inmueble y «Buscar en esta zona». «Ver inmuebles» lleva al catálogo filtrado.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Operation } from '../../data/types';
import { PROPERTIES } from '../../data/catalog';
import { EMPTY_FILTERS, filtersToParams, matches, placesFrom, type Bounds, type Filters } from '../../lib/search';
import { track } from '../../lib/analytics';
import { Modal } from '../../components/ui';
import { MapPanel } from './MapPanel';

type Place = { municipality?: string; zone?: string };

function Row({ label, count, on, depth, onClick }: { label: string; count: number; on: boolean; depth: number; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex w-full items-baseline justify-between gap-3 py-2 pr-5 text-left transition-colors ${on ? 'bg-sand shadow-[inset_2px_0_0_var(--color-brand)]' : 'hover:bg-sand/60'}`}
      style={{ paddingLeft: 20 + depth * 14 }}
    >
      <span className={depth === 0 ? 'text-[0.92rem] font-semibold text-ink' : 'text-[0.86rem] text-ink-2'}>{label}</span>
      <span className="num text-[0.78rem] text-muted">{count}</span>
    </button>
  );
}

export function MapSearch({ initial, onClose }: { initial: Filters; onClose: () => void }) {
  const navigate = useNavigate();
  const [op, setOp] = useState<Operation>(initial.op ?? 'venta');
  const [place, setPlace] = useState<Place>({ municipality: initial.municipality, zone: initial.zone });
  const [bounds, setBounds] = useState<Bounds | undefined>();
  const [picked, setPicked] = useState<string[]>([]);

  // Resto de filtros del buscador (tipo, precio, habitaciones…). Si se cambia de operación, solo cuenta la operación.
  const rest: Filters = op === initial.op ? { ...initial, municipality: undefined, zone: undefined, bounds: undefined } : { ...EMPTY_FILTERS, op };
  const base = PROPERTIES.filter((p) => matches(p, rest));
  const places = placesFrom(base);
  const towns = places.filter((p) => !p.zone);
  const draft: Filters = { ...rest, municipality: place.municipality, zone: place.zone, bounds };
  const results = base.filter((p) => matches(p, draft));
  const mapItems = bounds ? base.filter((p) => matches(p, { ...draft, bounds: undefined })) : results;
  const fitKey = `${op}|${place.municipality ?? ''}|${place.zone ?? ''}|${bounds ? 'b' : ''}`;

  const pick = (p: Place) => (setPlace(p), setBounds(undefined), setPicked([]));
  const isOn = (p: Place) => !bounds && place.municipality === p.municipality && place.zone === p.zone;
  const label = bounds ? 'Zona del mapa' : place.zone ? `${place.zone} · ${place.municipality}` : (place.municipality ?? 'Toda la provincia');
  const apply = () => {
    track('search', { from: 'hero-map', op, mode: bounds ? 'area' : place.municipality ? 'place' : 'all', results: results.length });
    navigate(`${op === 'alquiler' ? '/alquilar' : '/comprar'}?${filtersToParams(draft)}`);
  };

  return (
    <Modal open onClose={onClose} title="Buscar en el mapa" panelClass="h-[100svh] w-full sm:m-auto sm:h-[min(820px,92svh)] sm:w-[calc(100%-2rem)] sm:max-w-6xl sm:rounded-box">
      <div className="flex h-[calc(100svh-65px)] flex-col sm:h-[calc(min(820px,92svh)-65px)]">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain md:flex-row md:overflow-hidden">
          {/* Mapa */}
          <div className="relative h-[52svh] shrink-0 md:h-auto md:flex-1">
            <div role="radiogroup" aria-label="Operación" className="absolute top-3 left-3 z-[600] flex gap-0.5 rounded-ui bg-white p-1 shadow-[0_8px_24px_-12px_rgb(22_28_40/0.45)]">
              {(
                [
                  ['venta', 'Comprar'],
                  ['alquiler', 'Alquilar'],
                ] as const
              ).map(([o, text]) => (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={op === o}
                  onClick={() => (setOp(o), pick({}))}
                  className={`h-8 rounded-ui px-3 text-[0.8rem] font-semibold transition-colors ${op === o ? 'bg-ink text-white' : 'text-ink hover:bg-sand'}`}
                >
                  {text}
                </button>
              ))}
            </div>
            <MapPanel items={mapItems} selected={picked} onPick={(ids) => setPicked(ids ?? [])} onSearchArea={(b) => (setBounds(b), setPlace({}), setPicked([]))} fit={{ key: fitKey, bounds }} className="h-full" />
          </div>

          {/* Zonas con inmuebles */}
          <aside className="flex flex-col md:min-h-0 md:w-[20rem] md:shrink-0 md:border-l md:border-line" aria-label="Municipios y barrios">
            <p className="border-b border-line px-5 py-4 text-[0.84rem] leading-relaxed text-muted">Pulsa un precio para ver el inmueble, elige un municipio o barrio, o mueve el mapa y pulsa «Buscar en esta zona».</p>
            <div className="py-2 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain">
              <Row label="Toda la provincia" count={base.length} on={!bounds && !place.municipality} depth={0} onClick={() => pick({})} />
              {towns.map((t) => {
                const zones = places.filter((z) => z.zone && z.municipality === t.municipality);
                return (
                  <div key={t.municipality} className="mt-1 border-t border-line/70 pt-1">
                    <Row label={t.municipality} count={t.count} on={isOn({ municipality: t.municipality })} depth={0} onClick={() => pick({ municipality: t.municipality })} />
                    {zones.length > 1 && zones.map((z) => <Row key={z.zone} label={z.zone!} count={z.count} on={isOn({ municipality: z.municipality, zone: z.zone })} depth={1} onClick={() => pick({ municipality: z.municipality, zone: z.zone })} />)}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Selección y acceso al catálogo */}
        <div className="flex shrink-0 flex-col gap-3 border-t border-line bg-white px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="min-w-0 text-[0.9rem]" aria-live="polite">
            <span className="text-muted">Selección: </span>
            <strong className="font-semibold text-ink">{label}</strong>
            <span className="num text-muted">
              {' '}
              · {results.length} {results.length === 1 ? 'inmueble' : 'inmuebles'}
            </span>
          </p>
          <div className="flex gap-2">
            {(bounds || place.municipality) && (
              <button type="button" onClick={() => pick({})} className="btn btn-outline">
                Limpiar
              </button>
            )}
            <button type="button" onClick={apply} disabled={!results.length} className="btn btn-primary flex-1 disabled:opacity-50 sm:flex-none sm:px-7">
              Ver {results.length === 1 ? 'el inmueble' : `${results.length} inmuebles`} <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
