// Potenaris: CAT-INM-001 (catálogo con filtros, orden, paginación y estado vacío) + vista dividida con mapa
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { List, Map as MapIcon, MessageCircle, X } from 'lucide-react';
import type { Operation } from '../data/types';
import { BY_REF, PROPERTIES, propertyPath } from '../data/catalog';
import { filtersFromParams, filtersToParams, matches, relaxations, sortProperties, SORTS, type Bounds, type Filters, type SortKey } from '../lib/search';
import { useMediaQuery } from '../lib/hooks';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { PropertyCard } from '../components/PropertyCard';
import { MobileContactBar } from '../components/layout';
import { ActiveChips, FiltersButton, FiltersDrawer, InlineFilters, Pagination } from '../features/catalog/Filters';
import { MapPanel } from '../features/map/MapPanel';
import { EngineBadge, SmartSearch } from '../features/search/SmartSearch';
import { useApplySmart } from '../features/search/HeroSearch';
import type { Engine } from '../lib/smartSearch';

const PER_PAGE = 12;

export default function CatalogPage({ op }: { op: Operation }) {
  const [sp, setSp] = useSearchParams();
  const f = useMemo(() => filtersFromParams(sp, op), [sp, op]);
  const sort = (SORTS.some((s) => s.key === sp.get('orden')) ? sp.get('orden') : 'relevance') as SortKey;
  const view = sp.get('vista') === 'mapa' ? 'mapa' : 'lista';
  const query = sp.get('q');
  const engine = (sp.get('motor') as Engine | null) ?? null;
  const page = Math.max(1, Number(sp.get('pagina')) || 1);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const [drawer, setDrawer] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const applySmart = useApplySmart();
  const listTop = useRef<HTMLDivElement>(null);
  const mobileMap = useRef<HTMLDivElement>(null);

  const results = useMemo(() => sortProperties(PROPERTIES.filter((p) => matches(p, f)), sort), [f, sort]);
  /** El mapa muestra todo lo que cumple los filtros salvo la zona (para poder ampliarla) */
  const mapItems = useMemo(() => (f.bounds ? PROPERTIES.filter((p) => matches(p, { ...f, bounds: undefined })) : results), [f, results]);
  const pages = Math.max(1, Math.ceil(results.length / PER_PAGE));
  const shown = view === 'mapa' && desktop ? results : results.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const exactRef = f.ref ? BY_REF.get(f.ref.toUpperCase()) : undefined;
  const fitKey = filtersToParams({ ...f, bounds: undefined }).toString() + (f.bounds ? '|b' : '');

  const write = (next: Filters, extra: Record<string, string | undefined> = {}) => {
    const params = filtersToParams({ ...next, op }, { orden: sort === 'relevance' ? undefined : sort, vista: view === 'mapa' ? 'mapa' : undefined, ...extra });
    setSp(params);
    setPicked([]);
  };
  const set = (next: Filters) => {
    write(next);
    track('search', { from: 'catalog', op });
  };
  const setParam = (k: string, v?: string) => {
    const next = new URLSearchParams(sp);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'pagina') next.delete('pagina');
    setSp(next);
  };

  useEffect(() => {
    if (page > 1) listTop.current?.scrollIntoView({ block: 'start' });
  }, [page]);

  // Móvil: al pasar a la vista de mapa, el mapa ocupa la pantalla
  useEffect(() => {
    if (view === 'mapa' && !desktop) mobileMap.current?.scrollIntoView({ block: 'start' });
  }, [view, desktop]);

  const title = op === 'alquiler' ? 'Pisos y casas en alquiler en Valladolid' : 'Pisos, casas y chalets en venta en Valladolid';
  useSeo({ title, description: `${results.length} inmuebles ${op === 'alquiler' ? 'en alquiler' : 'en venta'} de La Casa Agency Punto Mantería en Valladolid y provincia. Filtra por barrio, precio, habitaciones y extras.`, jsonLd: AGENCY_LD });

  const empty = results.length === 0;
  const tips = useMemo(() => (empty ? relaxations(f, PROPERTIES) : []), [empty, f]);

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <InlineFilters op={op} f={f} set={set} />
      <FiltersButton f={f} onClick={() => setDrawer(true)} />
      <div className="ml-auto flex items-center gap-2">
        <label className="sr-only" htmlFor="orden">
          Ordenar
        </label>
        <select id="orden" className="field h-10 w-auto max-w-[170px] text-[0.84rem] sm:max-w-[190px]" value={sort} onChange={(e) => setParam('orden', e.target.value === 'relevance' ? undefined : e.target.value)}>
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <div className="hidden h-10 rounded-ui border border-line bg-white p-0.5 sm:flex" role="group" aria-label="Vista">
          <button onClick={() => setParam('vista')} aria-pressed={view === 'lista'} className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 text-[0.8rem] font-semibold ${view === 'lista' ? 'bg-ink text-white' : 'text-ink-2 hover:bg-sand'}`}>
            <List className="size-4" aria-hidden /> Lista
          </button>
          <button onClick={() => (setParam('vista', 'mapa'), track('map_open', { from: 'toggle' }))} aria-pressed={view === 'mapa'} className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 text-[0.8rem] font-semibold ${view === 'mapa' ? 'bg-ink text-white' : 'text-ink-2 hover:bg-sand'}`}>
            <MapIcon className="size-4" aria-hidden /> Mapa
          </button>
        </div>
      </div>
    </div>
  );

  const emptyState = (
    <div className="rounded-box border border-line bg-sand px-6 py-12 text-center">
      <p className="h-sub">No hay inmuebles con todos estos criterios</p>
      <p className="mx-auto mt-2 max-w-md text-[0.9rem] text-muted">El inventario de la oficina cambia cada semana. Prueba a ampliar la búsqueda:</p>
      {tips.length > 0 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {tips.map((t) => (
            <button key={t.label} onClick={() => set(t.filters)} className="chip">
              {t.label} <span className="num text-muted">({t.count})</span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-6 text-[0.86rem] text-ink-2">
        ¿No encuentras lo que buscas?{' '}
        <Link to="/personal-shopper" className="link">
          Deja que nuestro Personal Shopper lo busque por ti
        </Link>
      </p>
    </div>
  );

  const grid = (cols: string) => (
    <div className={`grid gap-x-5 gap-y-9 ${cols}`}>
      {shown.map((p, i) => (
        <PropertyCard key={p.id} p={p} eager={i < 3} active={picked.includes(p.id)} onHover={setHover} compact={view === 'mapa'} />
      ))}
    </div>
  );

  const header = (
    <div className="border-b border-line bg-white">
      <div className="container-x pt-7 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <p className="kicker">{op === 'alquiler' ? 'Alquilar' : 'Comprar'} · Valladolid y provincia</p>
            <h1 className="mt-2 text-[clamp(1.4rem,2.2vw,1.9rem)] font-semibold tracking-[-0.02em] text-ink">{title}</h1>
          </div>
          <div className="w-full max-w-[560px]">
            <SmartSearch op={op} compact onResult={(r, q) => applySmart(r, q, op, view === 'mapa' ? { vista: 'mapa' } : {})} key={query ?? ''} />
          </div>
        </div>
        {query && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-l-2 border-brand bg-brand-50/60 py-2 pr-2 pl-3 text-[0.82rem] text-ink-2">
            <EngineBadge source={engine} />
            <span>
              Resultados para <q className="font-medium text-ink">{query}</q>
              {engine === 'local' && <span className="text-muted"> · interpretado con reglas locales, sin IA</span>}
            </span>
            <button
              onClick={() => {
                const n = new URLSearchParams(sp);
                n.delete('q');
                n.delete('motor');
                setSp(n);
              }}
className="ml-auto grid size-6 place-items-center rounded-ui hover:bg-white" aria-label="Quitar texto de búsqueda">
              <X className="size-3.5" />
            </button>
          </div>
        )}
        <div className="mt-5">{toolbar}</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="num text-[0.84rem] text-ink-2" aria-live="polite">
            <strong className="font-semibold text-ink">{results.length}</strong> {results.length === 1 ? 'inmueble' : 'inmuebles'}
            {f.bounds && ' en la zona del mapa'}
          </p>
          <ActiveChips f={f} set={set} op={op} />
        </div>
        {exactRef && (
          <p className="mt-3 text-[0.86rem]">
            Referencia encontrada:{' '}
            <Link className="link" to={propertyPath(exactRef)}>
              ver la ficha de {exactRef.ref}
            </Link>
          </p>
        )}
      </div>
    </div>
  );

  const onSearchArea = (b: Bounds) => write({ ...f, bounds: b }, { q: undefined });

  return (
    <>
      {header}
      {view === 'mapa' && desktop ? (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,46%)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,50%)]">
          <div className="min-w-0 px-5 py-7 sm:px-8 lg:px-10" ref={listTop}>
            {empty ? emptyState : grid('grid-cols-1 xl:grid-cols-2')}
          </div>
          <div className="sticky top-[var(--header-h)] h-[calc(100svh-var(--header-h))] border-l border-line">
            <MapPanel
              items={mapItems}
              highlight={hover}
              selected={picked}
              onPick={(ids) => {
                setPicked(ids ?? []);
                // Mapa → lista: lleva la tarjeta del marcador elegido a la vista
                if (ids?.length === 1) document.querySelector(`[data-id="${ids[0]}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }}
              onSearchArea={onSearchArea}
              fit={{ key: fitKey, bounds: f.bounds }}
              className="h-full"
            />
          </div>
        </div>
      ) : view === 'mapa' ? (
        <div ref={mobileMap} className="relative h-[calc(100svh-var(--header-h)-64px)]">
          <MapPanel items={mapItems} selected={picked} onPick={(ids) => setPicked(ids ?? [])} onSearchArea={onSearchArea} fit={{ key: fitKey, bounds: f.bounds }} className="h-full" />
          <button onClick={() => setParam('vista')} className="btn btn-dark btn-sm absolute bottom-24 left-1/2 z-[600] -translate-x-1/2 shadow-lg" style={{ display: picked.length ? 'none' : undefined }}>
            <List className="size-4" aria-hidden /> Ver lista ({results.length})
          </button>
        </div>
      ) : (
        <div className="container-x py-8" ref={listTop}>
          {empty ? emptyState : grid('sm:grid-cols-2 lg:grid-cols-3')}
          <Pagination page={Math.min(page, pages)} pages={pages} onPage={(p) => setParam('pagina', p > 1 ? String(p) : undefined)} />
          {!empty && (
            <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-line pt-8 sm:flex-row sm:items-center">
              <p className="max-w-xl text-[0.9rem] text-ink-2">¿No encuentras lo que buscas? Parte del inventario se comercializa antes de publicarse. Cuéntanos qué necesitas y te llamamos.</p>
              <Link to="/personal-shopper" className="btn btn-outline shrink-0">
                <MessageCircle className="size-4" aria-hidden /> Personal Shopper: te lo buscamos
              </Link>
            </div>
          )}
          {/* Mapa: botón flotante en móvil */}
          <button onClick={() => setParam('vista', 'mapa')} className="btn btn-dark btn-sm fixed bottom-20 left-1/2 z-30 -translate-x-1/2 shadow-lg lg:hidden">
            <MapIcon className="size-4" aria-hidden /> Mapa
          </button>
        </div>
      )}
      <FiltersDrawer open={drawer} onClose={() => setDrawer(false)} op={op} f={f} set={set} />
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
