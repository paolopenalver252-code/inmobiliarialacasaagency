/**
 * Primitivas de interfaz.
 * Procedencia: Potenaris-Code/ui/globales/primitives.tsx (Modal accesible, Img) y motion/reveal (useRevealObserver).
 * Cambios: sin dependencia de Motion (transiciones CSS), logotipo de La Casa Agency.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ImageOff, X } from 'lucide-react';
import { Link } from 'react-router-dom';

/* ---------- Logotipo oficial (PNG del cliente; pendiente: versión vectorial) ---------- */
export function Logo({ className = 'h-9 w-auto' }: { className?: string }) {
  return (
    <Link to="/" aria-label="La Casa Agency · inicio" className="inline-flex shrink-0 items-center">
      <img src="/brand/lacasa-logo.png" alt="La Casa Agency" width={253} height={64} className={className} />
    </Link>
  );
}

/* ---------- Imagen con carga diferida, fundido y estado de error ---------- */
export function Img({ src, alt, className = '', eager, sizes, srcSet, onLoad }: { src: string; alt: string; className?: string; eager?: boolean; sizes?: string; srcSet?: string; onLoad?: () => void }) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  if (state === 'error')
    return (
      <div className={`rounded-box grid place-items-center bg-sand-2 text-muted ${className}`} role="img" aria-label={alt || 'Imagen no disponible'}>
        <ImageOff className="size-6" aria-hidden />
      </div>
    );
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      referrerPolicy="no-referrer"
      onLoad={() => (setState('ok'), onLoad?.())}
      onError={() => setState('error')}
      className={`${className} transition-opacity duration-500 ${state === 'ok' ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

/* ---------- Diálogo modal accesible: foco atrapado, Esc, bloqueo de scroll, apilable ---------- */
export function Modal({ open, onClose, title, children, side = 'center', panelClass, dark }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; side?: 'center' | 'right' | 'bottom' | 'full'; panelClass?: string; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (ref.current && dialogs[dialogs.length - 1] !== ref.current) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,iframe,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
        else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus],input,button')?.focus(), 40);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  const panel =
    panelClass ??
    (side === 'right'
      ? 'ml-auto h-full w-full max-w-[440px]'
      : side === 'bottom'
        ? 'mt-auto max-h-[90svh] w-full'
        : side === 'full'
          ? 'h-full w-full'
          : 'm-auto max-h-[92svh] w-[calc(100%-2rem)] max-w-lg rounded-ui');
  return createPortal(
    <div className="fixed inset-0 z-[80] flex">
      <div className="fade-in absolute inset-0 bg-ink/55" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} className={`seq-in relative flex flex-col overflow-hidden ${dark ? 'bg-ink text-white' : 'bg-white'} ${panel}`}>
        <div className="flex flex-col overflow-auto" style={{ ['--d' as string]: '0s' }}>
          {title && (
            <div className={`sticky top-0 z-10 flex items-center justify-between gap-4 border-b px-5 py-3.5 ${dark ? 'border-white/10 bg-ink' : 'border-line bg-white'}`}>
              <h2 id={titleId} className="text-[1rem] font-semibold">
                {title}
              </h2>
              <button onClick={onClose} className={`grid size-9 place-items-center rounded-ui ${dark ? 'hover:bg-white/10' : 'hover:bg-sand'}`} aria-label="Cerrar">
                <X className="size-5" />
              </button>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Entrada al hacer scroll: un único IntersectionObserver (Potenaris-Code/motion/reveal) ---------- */
export function useRevealObserver(key?: unknown) {
  useEffect(() => {
    const root = document.documentElement;
    if (!('IntersectionObserver' in window)) return void root.classList.remove('motion-ok');
    root.classList.add('motion-ok');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -6% 0px' },
    );
    let frame = 0;
    const scan = () => {
      frame = 0;
      for (const el of document.querySelectorAll('[data-reveal]:not(.is-in), [data-stagger]:not(.is-in)')) {
        if (el.hasAttribute('data-stagger')) [...el.children].forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i)));
        io.observe(el);
      }
    };
    scan();
    const mo = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [key]);
}

/** Profundidad fotográfica: escribe --depth (px) según el scroll del elemento. Solo transform; sin efecto con movimiento reducido. */
export function useDepth<T extends HTMLElement>(strength = 0.12) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      el.style.setProperty('--depth', String(Math.round((r.top + r.height / 2 - window.innerHeight / 2) * -strength)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => (window.removeEventListener('scroll', onScroll), cancelAnimationFrame(raf));
  }, [strength]);
  return ref;
}

export function DemoFlag({ children }: { children: ReactNode }) {
  return <span className="demo-flag">{children}</span>;
}

/** Estrellas de valoración (solo con notas verificadas: ver REVIEWS_RATING) */
export function Stars({ value, max = 5, className = 'size-4' }: { value: number; max?: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-accent" role="img" aria-label={`${String(value).replace('.', ',')} de ${max} estrellas`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={`${className} ${i < Math.round(value) ? 'fill-current' : 'fill-line'}`} aria-hidden>
          <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" />
        </svg>
      ))}
    </span>
  );
}
