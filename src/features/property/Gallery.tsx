// Potenaris: FIC-INM-002 (galería de la ficha) · mosaico + visor a pantalla completa con teclado y gestos
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid2x2, Rotate3d } from 'lucide-react';
import type { Property } from '../../data/types';
import { Img, Modal } from '../../components/ui';
import { track } from '../../lib/analytics';

function Lightbox({ p, start, open, onClose }: { p: Property; start: number; open: boolean; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = p.images.length;
  const touch = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => setI(start), [start, open]);
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => (e.key === 'ArrowRight' ? go(1) : e.key === 'ArrowLeft' ? go(-1) : null);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, go]);
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [i]);
  return (
    <Modal open={open} onClose={onClose} title={`Fotos · ${p.title}`} side="full" dark>
      <div className="flex h-[calc(100svh-61px)] flex-col">
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center p-2 sm:p-6"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            touch.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
        >
          <img key={i} src={p.images[i].full} alt={`${p.title} · foto ${i + 1} de ${n}`} className="fade-in max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
          <button onClick={() => go(-1)} className="absolute left-2 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-5" aria-label="Foto anterior">
            <ChevronLeft className="size-6" />
          </button>
          <button onClick={() => go(1)} className="absolute right-2 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-5" aria-label="Foto siguiente">
            <ChevronRight className="size-6" />
          </button>
        </div>
        <div className="flex items-center gap-4 border-t border-white/10 px-4 py-3">
          <p className="num shrink-0 text-[0.8rem] text-white/70" aria-live="polite">
            {i + 1} / {n}
          </p>
          <div ref={strip} className="scrollbar-none flex flex-1 gap-1.5 overflow-x-auto">
            {p.images.map((im, k) => (
              <button key={im.large} data-i={k} onClick={() => setI(k)} className={`h-12 w-[72px] shrink-0 overflow-hidden ${k === i ? 'outline-2 outline-white' : 'opacity-50 hover:opacity-90'}`} aria-label={`Foto ${k + 1}`} aria-current={k === i}>
                <img src={im.large} alt="" loading="lazy" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function Gallery({ p, onTour }: { p: Property; onTour?: () => void }) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(0);
  const show = (k: number) => (setStart(k), setOpen(true), track('gallery_open', { ref: p.ref }));
  const imgs = p.images.slice(0, 5);
  return (
    <div className="relative">
      <div className="grid h-[52svh] min-h-[300px] gap-1.5 sm:h-[460px] lg:h-[540px] lg:grid-cols-[2fr_1fr_1fr] lg:grid-rows-2">
        {imgs.map((im, k) => (
          <button key={im.large} onClick={() => show(k)} className={`rounded-ui group relative overflow-hidden bg-sand-2 ${k === 0 ? 'lg:row-span-2' : 'hidden lg:block'}`} aria-label={`Ver foto ${k + 1} de ${p.images.length}`}>
            <Img src={k === 0 ? im.full : im.large} alt={k === 0 ? p.title : ''} eager={k === 0} className="h-full w-full object-cover transition-[scale] duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]" />
          </button>
        ))}
      </div>
      <div className="absolute right-3 bottom-3 flex gap-2">
        {onTour && (
          <button onClick={onTour} className="btn btn-sm bg-white text-brand shadow hover:bg-sand">
            <Rotate3d className="size-4" aria-hidden /> Visita virtual 3D
          </button>
        )}
        <button onClick={() => show(0)} className="btn btn-light btn-sm shadow">
          <Grid2x2 className="size-4" aria-hidden /> {p.images.length} fotos
        </button>
      </div>
      <Lightbox p={p} start={start} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
