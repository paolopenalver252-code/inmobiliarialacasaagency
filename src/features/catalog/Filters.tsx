// Potenaris: CAT-INM-001 (filtros del catálogo) · barra compacta + panel de filtros avanzados
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { PROPERTIES } from '../../data/catalog';
import type { Feature, Operation, PropertyType } from '../../data/types';
import { countActive, EMPTY_FILTERS, FEATURE_LABEL, matches, TYPE_GROUPS, TYPE_LABEL, type Filters } from '../../lib/search';
import { eur, n0 } from '../../lib/format';
import { Modal } from '../../components/ui';
import { LocationField } from '../search/LocationField';
import { PRICE_STEPS } from '../search/HeroSearch';

const PRICE_MIN: Record<Operation, number[]> = { venta: [50_000, 100_000, 150_000, 200_000, 300_000], alquiler: [500, 600, 700, 800] };

export function groupOf(types: PropertyType[]): string {
  return TYPE_GROUPS.find((g) => g.types.length === types.length && g.types.every((t) => types.includes(t)))?.key ?? (types.length ? 'custom' : '');
}

/** Selects compactos de la barra (escritorio) */
export function InlineFilters({ op, f, set }: { op: Operation; f: Filters; set: (f: Filters) => void }) {
  const g = groupOf(f.types);
  return (
    <>
      <LocationField op={op} value={{ municipality: f.municipality, zone: f.zone }} onChange={(v) => set({ ...f, ...v })} className="w-full lg:w-[260px]" inputClass="field h-10" hideLabel label="Ubicación o barrio" />
      <label className="sr-only" htmlFor="f-tipo">
        Tipo
      </label>
      <select id="f-tipo" className="field hidden h-10 w-auto min-w-[170px] lg:block" value={g} onChange={(e) => set({ ...f, types: TYPE_GROUPS.find((x) => x.key === e.target.value)?.types ?? [] })}>
        <option value="">Todos los tipos</option>
        {g === 'custom' && <option value="custom">{f.types.map((t) => TYPE_LABEL[t]).join(', ')}</option>}
        {TYPE_GROUPS.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="f-precio">
        Precio máximo
      </label>
      <select id="f-precio" className="field hidden h-10 w-auto min-w-[150px] lg:block" value={f.priceMax ?? ''} onChange={(e) => set({ ...f, priceMax: e.target.value ? Number(e.target.value) : undefined })}>
        <option value="">Precio máx.</option>
        {f.priceMax !== undefined && !PRICE_STEPS[op].includes(f.priceMax) && <option value={f.priceMax}>Hasta {eur(f.priceMax)}</option>}
        {PRICE_STEPS[op].map((v) => (
          <option key={v} value={v}>
            Hasta {eur(v)}
          </option>
        ))}
      </select>
      <div className="hidden h-10 items-center rounded-ui border border-line bg-white p-0.5 2xl:flex" role="group" aria-label="Habitaciones mínimas">
        {[0, 1, 2, 3, 4].map((n) => (
          <button key={n} onClick={() => set({ ...f, beds: n || undefined })} aria-pressed={(f.beds ?? 0) === n} className={`h-full rounded-[2px] px-2.5 text-[0.8rem] font-medium ${(f.beds ?? 0) === n ? 'bg-ink text-white' : 'text-ink-2 hover:bg-sand'}`}>
            {n === 0 ? 'Hab.' : `${n}+`}
          </button>
        ))}
      </div>
    </>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-[0.88rem] text-ink-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
      {children}
    </label>
  );
}

function Seg({ label, value, options, onChange }: { label: string; value: number | undefined; options: number[]; onChange: (v: number | undefined) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex gap-1.5">
        {[0, ...options].map((n) => (
          <button type="button" key={n} onClick={() => onChange(n || undefined)} aria-pressed={(value ?? 0) === n} className="chip flex-1 justify-center">
            {n === 0 ? 'Todas' : `${n}+`}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Panel completo de filtros. Trabaja sobre un borrador y enseña cuántos resultados saldrán. */
export function FiltersDrawer({ open, onClose, op, f, set }: { open: boolean; onClose: () => void; op: Operation; f: Filters; set: (f: Filters) => void }) {
  const [d, setD] = useState<Filters>(f);
  useEffect(() => {
    if (open) setD(f);
  }, [open, f]);
  const count = useMemo(() => PROPERTIES.filter((p) => matches(p, { ...d, op })).length, [d, op]);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const typesInOp = useMemo(() => new Set(PROPERTIES.filter((p) => p.operation === op).map((p) => p.type)), [op]);

  return (
    <Modal open={open} onClose={onClose} title="Filtros" side="right">
      <div className="grid gap-6 p-5 pb-28">
        <LocationField op={op} value={{ municipality: d.municipality, zone: d.zone }} onChange={(v) => setD({ ...d, ...v })} />

        <fieldset>
          <legend className="label">Tipo de inmueble</legend>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(TYPE_LABEL) as PropertyType[])
              .filter((t) => typesInOp.has(t) || d.types.includes(t))
              .map((t) => (
                <button type="button" key={t} className="chip" aria-pressed={d.types.includes(t)} onClick={() => setD({ ...d, types: toggle(d.types, t) })}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
          </div>
        </fieldset>

        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="label col-span-2">{op === 'alquiler' ? 'Renta mensual' : 'Precio'}</legend>
          <select aria-label="Precio mínimo" className="field" value={d.priceMin ?? ''} onChange={(e) => setD({ ...d, priceMin: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">Mínimo</option>
            {PRICE_MIN[op].map((v) => (
              <option key={v} value={v}>
                Desde {eur(v)}
              </option>
            ))}
          </select>
          <select aria-label="Precio máximo" className="field" value={d.priceMax ?? ''} onChange={(e) => setD({ ...d, priceMax: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">Máximo</option>
            {d.priceMax !== undefined && !PRICE_STEPS[op].includes(d.priceMax) && <option value={d.priceMax}>Hasta {eur(d.priceMax)}</option>}
            {PRICE_STEPS[op].map((v) => (
              <option key={v} value={v}>
                Hasta {eur(v)}
              </option>
            ))}
          </select>
        </fieldset>

        <Seg label="Habitaciones" value={d.beds} options={[1, 2, 3, 4]} onChange={(beds) => setD({ ...d, beds })} />
        <Seg label="Baños" value={d.baths} options={[1, 2, 3]} onChange={(baths) => setD({ ...d, baths })} />

        <div>
          <label className="label" htmlFor="f-m2">
            Superficie mínima
          </label>
          <select id="f-m2" className="field" value={d.areaMin ?? ''} onChange={(e) => setD({ ...d, areaMin: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">Cualquiera</option>
            {[50, 70, 90, 110, 150, 200].map((v) => (
              <option key={v} value={v}>
                {n0(v)} m² o más
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="label">Características</legend>
          <div className="grid grid-cols-2">
            {(Object.keys(FEATURE_LABEL) as Feature[]).map((x) => (
              <Check key={x} checked={d.features.includes(x)} onChange={() => setD({ ...d, features: toggle(d.features, x) })}>
                {FEATURE_LABEL[x]}
              </Check>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Estado y extras</legend>
          <Check checked={!!d.onlyAvailable} onChange={(v) => setD({ ...d, onlyAvailable: v || undefined })}>
            Solo disponibles (ocultar reservados)
          </Check>
          <Check checked={!!d.newBuild} onChange={(v) => setD({ ...d, newBuild: v || undefined })}>
            Obra nueva
          </Check>
          <Check checked={!!d.withTour} onChange={(v) => setD({ ...d, withTour: v || undefined })}>
            Con visita virtual 3D
          </Check>
        </fieldset>

        <div>
          <label className="label" htmlFor="f-ref">
            Referencia
          </label>
          <input id="f-ref" className="field uppercase" placeholder="LCVA44363" value={d.ref ?? ''} onChange={(e) => setD({ ...d, ref: e.target.value.trim() || undefined })} maxLength={14} />
        </div>
      </div>
      <div className="fixed right-0 bottom-0 z-10 flex w-full max-w-[440px] gap-2 border-t border-line bg-white p-4">
        <button className="btn btn-ghost" onClick={() => setD({ ...EMPTY_FILTERS, op })}>
          Limpiar
        </button>
        <button className="btn btn-primary flex-1" onClick={() => (set({ ...d, op }), onClose())} disabled={count === 0}>
          {count === 0 ? 'Sin resultados' : `Ver ${count} ${count === 1 ? 'inmueble' : 'inmuebles'}`}
        </button>
      </div>
    </Modal>
  );
}

export function FiltersButton({ f, onClick, className = '' }: { f: Filters; onClick: () => void; className?: string }) {
  const n = countActive(f);
  return (
    <button onClick={onClick} className={`btn btn-outline h-10 px-3.5 ${className}`}>
      <SlidersHorizontal className="size-4" aria-hidden /> Filtros
      {n > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.68rem] text-white">{n}</span>}
    </button>
  );
}

/** Chips de filtros activos, cada uno se puede quitar */
export function ActiveChips({ f, set, op }: { f: Filters; set: (f: Filters) => void; op: Operation }) {
  const chips: { label: string; next: Filters }[] = [];
  if (f.zone) chips.push({ label: f.zone, next: { ...f, zone: undefined } });
  else if (f.municipality) chips.push({ label: f.municipality, next: { ...f, municipality: undefined } });
  if (f.types.length) chips.push({ label: TYPE_GROUPS.find((g) => g.key === groupOf(f.types))?.label ?? f.types.map((t) => TYPE_LABEL[t]).join(', '), next: { ...f, types: [] } });
  if (f.priceMin !== undefined) chips.push({ label: `Desde ${eur(f.priceMin)}`, next: { ...f, priceMin: undefined } });
  if (f.priceMax !== undefined) chips.push({ label: `Hasta ${eur(f.priceMax)}${op === 'alquiler' ? '/mes' : ''}`, next: { ...f, priceMax: undefined } });
  if (f.beds) chips.push({ label: `${f.beds}+ hab.`, next: { ...f, beds: undefined } });
  if (f.baths) chips.push({ label: `${f.baths}+ baños`, next: { ...f, baths: undefined } });
  if (f.areaMin) chips.push({ label: `${f.areaMin}+ m²`, next: { ...f, areaMin: undefined } });
  for (const x of f.features) chips.push({ label: FEATURE_LABEL[x], next: { ...f, features: f.features.filter((y) => y !== x) } });
  if (f.ref) chips.push({ label: `Ref. ${f.ref}`, next: { ...f, ref: undefined } });
  if (f.onlyAvailable) chips.push({ label: 'Solo disponibles', next: { ...f, onlyAvailable: undefined } });
  if (f.newBuild) chips.push({ label: 'Obra nueva', next: { ...f, newBuild: undefined } });
  if (f.withTour) chips.push({ label: 'Visita virtual 3D', next: { ...f, withTour: undefined } });
  if (f.bounds) chips.push({ label: 'Zona del mapa', next: { ...f, bounds: undefined } });
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((c) => (
        <button key={c.label} onClick={() => set(c.next)} className="inline-flex h-7 items-center gap-1 rounded-ui bg-brand-50 pr-1.5 pl-2.5 text-[0.76rem] font-medium text-brand hover:bg-brand-100" aria-label={`Quitar filtro ${c.label}`}>
          {c.label} <X className="size-3.5" aria-hidden />
        </button>
      ))}
      <button onClick={() => set({ ...EMPTY_FILTERS, op })} className="ml-1 text-[0.76rem] font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
        Limpiar todo
      </button>
    </div>
  );
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  const list = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1);
  return (
    <nav aria-label="Paginación" className="mt-10 flex items-center justify-center gap-1">
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Anterior
      </button>
      {list.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && list[i - 1] !== p - 1 && <span className="px-1 text-muted">…</span>}
          <button onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined} className={`num grid size-9 place-items-center rounded-ui text-[0.84rem] font-semibold ${p === page ? 'bg-ink text-white' : 'text-ink-2 hover:bg-sand'}`}>
            {p}
          </button>
        </span>
      ))}
      <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Siguiente
      </button>
    </nav>
  );
}
