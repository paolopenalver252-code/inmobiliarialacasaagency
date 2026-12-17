/**
 * Potenaris: TAR-INM-002 · Tarjeta de propiedad con galería navegable.
 * Procedencia: Potenaris-Code/ui/inmobiliarias/property-card/PropertyCard.tsx (MyM).
 * Cambios: modelo de La Casa, favoritos, estado «Reservado», acceso directo a la visita virtual 3D,
 * sincronización con el mapa (hover/selección). Variante «feature» para la home: foto protagonista,
 * zona como antetítulo, precio destacado con €/m² calculado del anuncio. Sin dependencias nuevas.
 */
import { useRef, useState, type SyntheticEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bath, BedDouble, ChevronLeft, ChevronRight, Heart, MapPin, Maximize2, Rotate3d } from 'lucide-react';
import type { Property } from '../data/types';
import { propertyPath } from '../data/catalog';
import { toggleFavorite, useFavorites } from '../lib/favorites';
import { placeLabel, priceLabel, n0 } from '../lib/format';
import { Img } from './ui';

function CardGallery({ p, eager, tall }: { p: Property; eager?: boolean; tall?: boolean }) {
  const imgs = p.images.slice(0, 6);
  const [i, setI] = useState(0);
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const go = (d: number) => setI((v) => (v + d + imgs.length) % imgs.length);
  const stop = (e: SyntheticEvent) => (e.preventDefault(), e.stopPropagation());
  return (
    <div
      className={`rounded-box group/g relative w-full overflow-hidden bg-sand-2 ${tall ? 'aspect-[4/3] lg:aspect-[5/4]' : 'aspect-[4/3]'}`}
      onPointerDown={(e) => ((start.current = e.clientX), (swiped.current = false))}
      onClickCapture={(e) => swiped.current && (e.preventDefault(), e.stopPropagation())}
      onPointerUp={(e) => {
        if (start.current === null) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 40) ((swiped.current = true), go(dx < 0 ? 1 : -1));
      }}
    >
      <div className="flex h-full transition-transform duration-500 ease-[var(--ease-out-expo)]" style={{ transform: `translateX(-${i * 100}%)` }}>
        {imgs.map((im, k) => (
          <div key={im.large} className="h-full w-full shrink-0">
            {Math.abs(k - i) <= 1 && (
              <Img src={im.large} alt={k === 0 ? `${p.title} · foto principal` : ''} eager={eager && k === 0} className="h-full w-full object-cover transition-[scale] duration-[1.1s] ease-[var(--ease-out-expo)] group-hover:scale-[1.035]" />
            )}
          </div>
        ))}
      </div>
      {imgs.length > 1 && (
        <>
          <button onClick={(e) => (stop(e), go(-1))} aria-label="Foto anterior" className="absolute top-1/2 left-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow-sm transition-opacity group-hover/g:opacity-100 focus-visible:opacity-100">
            <ChevronLeft className="size-4" />
          </button>
          <button onClick={(e) => (stop(e), go(1))} aria-label="Foto siguiente" className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow-sm transition-opacity group-hover/g:opacity-100 focus-visible:opacity-100">
            <ChevronRight className="size-4" />
          </button>
          <span className="num absolute right-2.5 bottom-2.5 rounded-[2px] bg-ink/70 px-1.5 py-0.5 text-[0.68rem] font-medium text-white">
            {i + 1} / {p.images.length}
          </span>
        </>
      )}
    </div>
  );
}

export function FavButton({ id, className = '' }: { id: string; className?: string }) {
  const favs = useFavorites();
  const on = favs.includes(id);
  const [pop, setPop] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id);
        if (!on) (setPop(true), setTimeout(() => setPop(false), 380));
      }}
      aria-pressed={on}
      aria-label={on ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      className={`grid size-9 place-items-center rounded-full bg-white/95 shadow-sm transition-transform duration-300 hover:scale-105 ${pop ? 'scale-125' : ''} ${className}`}
    >
      <Heart className={`size-[18px] transition-colors ${on ? 'fill-accent text-accent' : 'text-ink'}`} />
    </button>
  );
}

export function Specs({ p, className = '' }: { p: Property; className?: string }) {
  return (
    <ul className={`num flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.82rem] text-ink-2 ${className}`}>
      {p.area !== null && (
        <li className="flex items-center gap-1.5">
          <Maximize2 className="size-3.5 text-muted" aria-hidden /> {n0(p.area)} m²
        </li>
      )}
      {p.beds > 0 && (
        <li className="flex items-center gap-1.5">
          <BedDouble className="size-4 text-muted" aria-hidden /> {p.beds} <span className="text-muted">hab.</span>
        </li>
      )}
      {p.baths > 0 && (
        <li className="flex items-center gap-1.5">
          <Bath className="size-4 text-muted" aria-hidden /> {p.baths} <span className="text-muted">{p.baths === 1 ? 'baño' : 'baños'}</span>
        </li>
      )}
    </ul>
  );
}

export function PropertyCard({ p, eager, active, onHover, compact, variant }: { p: Property; eager?: boolean; active?: boolean; onHover?: (id: string | null) => void; compact?: boolean; variant?: 'feature' }) {
  const href = propertyPath(p);
  const reserved = p.status === 'reservado';
  const feature = variant === 'feature';
  return (
    <article
      className={`rounded-box group relative flex flex-col bg-white transition-shadow ${active ? 'shadow-[0_0_0_2px_var(--color-brand)]' : ''}`}
      onMouseEnter={() => onHover?.(p.id)}
      onMouseLeave={() => onHover?.(null)}
      data-id={p.id}
    >
      <Link to={href} className="relative block" tabIndex={-1} aria-hidden>
        <CardGallery p={p} eager={eager} tall={feature} />
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1">
          {reserved && <span className="tag bg-ink/85 text-white">Reservado</span>}
          {p.tags.includes('obra-nueva') && <span className="tag bg-brand text-white">Obra nueva</span>}
          {p.tags.includes('exclusiva') && <span className="tag bg-white text-ink">Exclusiva</span>}
        </div>
      </Link>
      <FavButton id={p.id} className="absolute top-2.5 right-2.5 z-10" />
      {p.tour && (
        <Link to={`${href}?tour=1`} className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-[2px] bg-white/95 px-2 py-1 text-[0.72rem] font-semibold text-brand shadow-sm hover:bg-white" aria-label={`Abrir visita virtual 3D de ${p.title}`}>
          <Rotate3d className="size-3.5" /> Visita 3D
        </Link>
      )}
      {feature ? (
        <div className="flex flex-1 flex-col pt-4 pb-1">
          <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-muted">
            <MapPin className="size-3.5 text-brand" aria-hidden /> <span className="truncate">{placeLabel(p)}</span>
          </p>
          <h3 className="mt-2 line-clamp-1 font-display text-[1.05rem] font-bold leading-snug tracking-[-0.01em] text-ink">
            <Link to={href} className="after:absolute after:inset-0 after:content-[''] hover:text-brand">
              {p.title}
            </Link>
          </h3>
          <div className="mt-3 flex items-baseline justify-between gap-3">
            <p className={`num font-display text-[1.45rem] font-extrabold tracking-[-0.02em] ${reserved ? 'text-ink-2' : 'text-ink'}`}>{priceLabel(p)}</p>
            {p.operation === 'venta' && p.price && p.area ? <span className="num shrink-0 text-[0.74rem] text-muted">{n0(Math.round(p.price / p.area))} €/m²</span> : <span className="num shrink-0 text-[0.7rem] text-muted">{p.ref}</span>}
          </div>
          <Specs p={p} className="mt-3 border-t border-line pt-3" />
        </div>
      ) : (
      <div className={`flex flex-1 flex-col ${compact ? 'pt-3' : 'pt-3.5'} pb-1`}>
        <div className="flex items-baseline justify-between gap-3">
          <p className={`num text-[1.25rem] font-bold tracking-tight ${reserved ? 'text-ink-2' : 'text-ink'}`}>{priceLabel(p)}</p>
          <span className="num shrink-0 text-[0.7rem] text-muted">{p.ref}</span>
        </div>
        <h3 className="mt-1 line-clamp-1 text-[0.92rem] font-medium leading-snug text-ink">
          <Link to={href} className="after:absolute after:inset-0 after:content-[''] hover:text-brand">
            {p.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-[0.8rem] text-muted">
          {p.typeLabel} · {placeLabel(p)}
        </p>
        <Specs p={p} className="mt-2.5 border-t border-line pt-2.5" />
      </div>
      )}
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="rounded-box aspect-[4/3] bg-sand" />
      <div className="mt-4 h-5 w-1/2 bg-sand" />
      <div className="mt-2 h-4 w-3/4 bg-sand" />
    </div>
  );
}
