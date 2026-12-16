/** Potenaris: CAT-INM-001 (useFitSticky) · procedencia: Potenaris-Code/ui/globales/hooks.ts
 * Potenaris · hooks de interfaz.
 * Procedencia: MyM Inmobiliarias, src/lib/hooks.ts (sin cambios de lógica).
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * Columna «sticky» que puede ser más alta que la pantalla (filtros del catálogo, resumen de la ficha):
 * si cabe, se pega a `top`; si no, se pega por abajo (top negativo) para que siempre se vea entera.
 * Uso: const ref = useFitSticky<HTMLDivElement>(96); <aside ref={ref} className="sticky">…
 */
export function useFitSticky<T extends HTMLElement>(top: number, gap = 24) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      el.style.top = `${Math.min(top, window.innerHeight - el.offsetHeight - gap)}px`;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [top, gap]);
  return ref;
}
