// Potenaris: BUS-INM-003 (buscador comercial: operación, ubicación con acceso al mapa, tipo, precio, habitaciones y «Más filtros») + búsqueda inteligente
import { lazy, Suspense, useId, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Map as MapIcon, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { Feature, Operation } from '../../data/types';
import { BY_REF, PROPERTIES, propertyPath } from '../../data/catalog';
import { EMPTY_FILTERS, FEATURE_LABEL, filtersToParams, matches, TYPE_GROUPS, type Filters } from '../../lib/search';
import { track } from '../../lib/analytics';
import { eur } from '../../lib/format';
import { LocationField, type LocationValue } from './LocationField';
import { SmartSearch } from './SmartSearch';
import type { SmartResult } from '../../lib/smartSearch';

// Mapa independiente (ventana sobre la página); se carga solo al abrirlo
const MapSearch = lazy(() => import('../map/MapSearch').then((m) => ({ default: m.MapSearch })));

export const PRICE_STEPS: Record<Operation, number[]> = {
  venta: [100_000, 150_000, 200_000, 250_000, 300_000, 400_000, 600_000],
  alquiler: [700, 800, 900, 1000, 1200],
};
export const catalogPath = (op: Operation) => (op === 'alquiler' ? '/alquilar' : '/comprar');

/** Navega al catálogo con los filtros y el texto interpretado (o directo a la ficha si es una referencia) */
export function useApplySmart() {
  const navigate = useNavigate();
  return (r: SmartResult, query: string, fallbackOp: Operation, extra: Record<string, string> = {}) => {
    const byRef = r.filters.ref ? BY_REF.get(r.filters.ref.toUpperCase()) : undefined;
    if (byRef) return navigate(propertyPath(byRef));
    const op = r.filters.op ?? fallbackOp;
    const sp = filtersToParams({ ...r.filters, op }, { q: query.slice(0, 160), motor: r.source, ...extra });
    navigate(`${catalogPath(op)}?${sp}`);
  };
}

type Mode = Operation | 'texto';
type Estado = '' | 'obra-nueva' | 'reformado' | 'a-reformar';

const AREA_STEPS = [50, 70, 90, 120, 150, 200];
const ESTADOS: { key: Estado; label: string }[] = [
  { key: '', label: 'Cualquiera' },
  { key: 'obra-nueva', label: 'Obra nueva' },
  { key: 'reformado', label: 'Reformado' },
  { key: 'a-reformar', label: 'Para reformar' },
];

export function HeroSearch() {
  const navigate = useNavigate();
  const applySmart = useApplySmart();
  const panelId = useId();
  const [mode, setMode] = useState<Mode>('venta');
  const [lastOp, setLastOp] = useState<Operation>('venta');
  const [loc, setLoc] = useState<LocationValue>({});
  const [group, setGroup] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [beds, setBeds] = useState('');
  // Más filtros (solo datos que publica el anuncio)
  const [more, setMore] = useState(false);
  const [areaMin, setAreaMin] = useState('');
  const [baths, setBaths] = useState('');
  const [estado, setEstado] = useState<Estado>('');
  const [feats, setFeats] = useState<Feature[]>([]);
  const [withTour, setWithTour] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const op: Operation = mode === 'texto' ? lastOp : mode;

  const filters: Filters = {
    ...EMPTY_FILTERS,
    op,
    municipality: loc.municipality,
    zone: loc.zone,
    types: TYPE_GROUPS.find((g) => g.key === group)?.types ?? [],
    priceMax: priceMax ? Number(priceMax) : undefined,
    beds: beds ? Number(beds) : undefined,
    baths: baths ? Number(baths) : undefined,
    areaMin: areaMin ? Number(areaMin) : undefined,
    features: feats,
    newBuild: estado === 'obra-nueva' || undefined,
    condition: estado === 'reformado' || estado === 'a-reformar' ? estado : undefined,
    withTour: withTour || undefined,
  };
  const count = PROPERTIES.filter((p) => matches(p, filters)).length;
  const advanced = (areaMin ? 1 : 0) + (baths ? 1 : 0) + (estado ? 1 : 0) + feats.length + (withTour ? 1 : 0);
  // Características con al menos un inmueble en la operación elegida
  const featCounts = useMemo(() => {
    const items = PROPERTIES.filter((p) => p.operation === op);
    return (Object.keys(FEATURE_LABEL) as Feature[]).map((f) => [f, items.filter((p) => p.features.includes(f)).length] as const).filter(([, n]) => n > 0);
  }, [op]);

  const go = () => {
    track('search', { from: 'hero', op, advanced });
    navigate(`${catalogPath(op)}?${filtersToParams(filters)}`);
  };
  const openMap = () => (track('map_open', { from: 'hero', op, advanced }), setMapOpen(true));
  const submit = (e: FormEvent) => (e.preventDefault(), go());
  const clearMore = () => (setAreaMin(''), setBaths(''), setEstado(''), setFeats([]), setWithTour(false));

  const tabs: { key: Mode; label: string; short?: string }[] = [
    { key: 'venta', label: 'Comprar' },
    { key: 'alquiler', label: 'Alquilar' },
    { key: 'texto', label: 'Búsqueda inteligente', short: 'Inteligente' },
  ];

  return (
    <div className="rounded-box w-full bg-white text-ink shadow-[0_30px_70px_-30px_rgb(8_14_28/0.6)]">
      <div className="flex items-stretch justify-between border-b border-line px-1 sm:px-2">
        <div role="tablist" aria-label="Tipo de búsqueda" className="flex">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={mode === t.key}
              onClick={() => {
                setMode(t.key);
                if (t.key !== 'texto') (setLastOp(t.key), setPriceMax(''));
              }}
              className={`relative inline-flex h-12 items-center gap-1.5 px-3 text-[0.86rem] font-semibold transition-colors sm:px-4 after:absolute after:inset-x-3 after:bottom-[-1px] after:h-[2px] after:bg-brand after:transition-transform after:duration-300 sm:after:inset-x-4 ${mode === t.key ? 'text-ink after:scale-x-100' : 'text-muted after:scale-x-0 hover:text-ink'}`}
            >
              {t.key === 'texto' && <Sparkles className="size-4 text-accent" aria-hidden />}
              {t.short ? (
                <>
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </>
              ) : (
                t.label
              )}
            </button>
          ))}
        </div>
        {mode !== 'texto' && (
          <p className="num hidden items-center pr-3 text-[0.78rem] text-muted md:flex" aria-live="polite">
            <span className="mr-1 font-semibold text-ink">{count}</span> {count === 1 ? 'inmueble coincide' : 'inmuebles coinciden'}
          </p>
        )}
      </div>

      <div className="p-3 sm:p-4">
        {mode === 'texto' ? (
          <SmartSearch op={lastOp} onResult={(r, q) => applySmart(r, q, lastOp)} autoFocus />
        ) : (
          <form onSubmit={submit} role="search" aria-label={`Buscar inmuebles en ${op}`}>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.85fr)_auto_auto] lg:items-end">
              <LocationField
                op={op}
                value={loc}
                onChange={setLoc}
                className="col-span-2 lg:col-span-1"
                trailing={
                  <button type="button" onClick={openMap} className="inline-flex h-8 items-center gap-1.5 rounded-ui px-2.5 text-[0.78rem] font-semibold text-brand transition-colors hover:bg-brand-50" aria-label="Ver los inmuebles en el mapa">
                    <MapIcon className="size-4" aria-hidden /> Ver mapa
                  </button>
                }
              />
              <div className="col-span-2 sm:col-span-1">
                <label className="label" htmlFor="h-tipo">
                  Tipo de inmueble
                </label>
                <select id="h-tipo" className="field" value={group} onChange={(e) => setGroup(e.target.value)}>
                  <option value="">Todos</option>
                  {TYPE_GROUPS.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="h-precio">
                  {op === 'alquiler' ? 'Renta máxima' : 'Precio máximo'}
                </label>
                <select id="h-precio" className="field" value={priceMax} onChange={(e) => setPriceMax(e.target.value)}>
                  <option value="">Sin límite</option>
                  {PRICE_STEPS[op].map((v) => (
                    <option key={v} value={v}>
                      Hasta {eur(v)}
                      {op === 'alquiler' ? '/mes' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="h-hab">
                  Habitaciones
                </label>
                <select id="h-hab" className="field" value={beds} onChange={(e) => setBeds(e.target.value)}>
                  <option value="">Cualquiera</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} o más
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} aria-controls={panelId} className={`btn h-11 border px-4 ${more || advanced ? 'border-brand bg-brand-50 text-brand' : 'border-ink/20 bg-white text-ink hover:border-ink'}`}>
                <SlidersHorizontal className="size-4" aria-hidden /> Más filtros
                {advanced > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.66rem] text-white">{advanced}</span>}
              </button>
              <button type="submit" className="btn btn-accent h-11 px-6">
                <Search className="size-4" aria-hidden /> Buscar
              </button>
            </div>

            {more && (
              <div id={panelId} className="drop-in mt-3 border-t border-line pt-4">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <label className="label" htmlFor="h-m2">
                      Superficie mínima
                    </label>
                    <select id="h-m2" className="field" value={areaMin} onChange={(e) => setAreaMin(e.target.value)}>
                      <option value="">Cualquiera</option>
                      {AREA_STEPS.map((v) => (
                        <option key={v} value={v}>
                          Desde {v} m²
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="h-banos">
                      Baños
                    </label>
                    <select id="h-banos" className="field" value={baths} onChange={(e) => setBaths(e.target.value)}>
                      <option value="">Cualquiera</option>
                      {[1, 2, 3].map((n) => (
                        <option key={n} value={n}>
                          {n} o más
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="h-estado">
                      Estado de conservación
                    </label>
                    <select id="h-estado" className="field" value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
                      {ESTADOS.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="rounded-box flex h-11 cursor-pointer items-center gap-2.5 self-end border border-line px-3 text-[0.84rem] font-medium text-ink-2 hover:border-ink/30">
                    <input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={withTour} onChange={(e) => setWithTour(e.target.checked)} />
                    Con visita virtual
                  </label>
                </div>
                <fieldset className="mt-4">
                  <legend className="label">Características</legend>
                  <div className="flex flex-wrap gap-2">
                    {featCounts.map(([f, n]) => {
                      const on = feats.includes(f);
                      return (
                        <button key={f} type="button" aria-pressed={on} onClick={() => setFeats((v) => (on ? v.filter((x) => x !== f) : [...v, f]))} className="chip">
                          {FEATURE_LABEL[f]} <span className={`num text-[0.7rem] ${on ? 'text-white/75' : 'text-muted'}`}>{n}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <button type="button" onClick={clearMore} className="text-[0.8rem] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-40" disabled={!advanced}>
                    Limpiar filtros avanzados
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Ver {count} {count === 1 ? 'inmueble' : 'inmuebles'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
      {mapOpen && (
        <Suspense fallback={null}>
          <MapSearch initial={filters} onClose={() => setMapOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
