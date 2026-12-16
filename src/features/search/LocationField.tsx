/**
 * Ubicación o barrio: combobox accesible con los municipios y barrios REALES del inventario
 * (con recuento). No ofrece lugares sin inmuebles.
 */
import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { MapPin, X } from 'lucide-react';
import { PROPERTIES } from '../../data/catalog';
import type { Operation } from '../../data/types';
import { norm, placesFrom, type Place } from '../../lib/search';

export interface LocationValue {
  municipality?: string;
  zone?: string;
}

export const locationLabel = (v: LocationValue) => (v.zone ? `${v.zone} · ${v.municipality ?? 'Valladolid'}` : v.municipality ?? '');

/** `trailing`: acción opcional dentro del campo, a la derecha (p. ej. «Ver en el mapa») */
export function LocationField({ op, value, onChange, className = '', inputClass = 'field', label = 'Ubicación o barrio', hideLabel, trailing }: { op?: Operation; value: LocationValue; onChange: (v: LocationValue) => void; className?: string; inputClass?: string; label?: string; hideLabel?: boolean; trailing?: ReactNode }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMemo(() => placesFrom(op ? PROPERTIES.filter((p) => p.operation === op) : PROPERTIES), [op]);
  const shown = text ?? locationLabel(value);
  const options = useMemo(() => {
    const q = norm(text ?? '');
    return (q ? places.filter((p) => norm(p.label).includes(q)) : places).slice(0, 9);
  }, [places, text]);

  const pick = (p: Place | null) => {
    onChange(p ? { municipality: p.municipality, zone: p.zone } : {});
    setText(null);
    setOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'label'}>
        {label}
      </label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${id}-o${active}` : undefined}
          autoComplete="off"
          value={shown}
          placeholder="Valladolid, Parquesol, Centro…"
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => (setOpen(false), setText(null)), 120)}
          onChange={(e) => (setText(e.target.value), setOpen(true), setActive(0), e.target.value === '' && onChange({}))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') (e.preventDefault(), setOpen(true), setActive((a) => Math.min(a + 1, options.length - 1)));
            else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)));
            else if (e.key === 'Enter' && open && options[active] && text !== null) (e.preventDefault(), pick(options[active]));
            else if (e.key === 'Escape') (setOpen(false), setText(null));
          }}
          className={`${inputClass} pl-9 ${trailing ? 'pr-[7.5rem]' : shown ? 'pr-9' : ''}`}
        />
        <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
          {shown && (
            <button type="button" onClick={() => (pick(null), inputRef.current?.focus())} className="grid size-7 place-items-center rounded-ui text-muted hover:bg-sand hover:text-ink" aria-label="Quitar ubicación">
              <X className="size-4" />
            </button>
          )}
          {trailing}
        </div>
      </div>
      {open && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-auto rounded-ui border border-line bg-white py-1 shadow-[0_16px_40px_-16px_rgb(22_28_40/0.35)]">
          {options.length === 0 && <li className="px-3 py-2.5 text-[0.84rem] text-muted">Sin inmuebles en esa ubicación ahora mismo.</li>}
          {options.map((p, i) => (
            <li
              key={p.label}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => (e.preventDefault(), pick(p))}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-[0.86rem] ${i === active ? 'bg-sand' : ''}`}
            >
              <span className={p.zone ? 'pl-3 text-ink-2' : 'font-medium text-ink'}>{p.zone ?? p.municipality}</span>
              <span className="num text-[0.74rem] text-muted">{p.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
