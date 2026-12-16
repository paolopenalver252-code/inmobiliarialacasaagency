/**
 * Mejora progresiva 3D (Potenaris EXP · Rendimiento y accesibilidad):
 *  - high: WebGL2, escritorio → antialias, sombras suaves, pixelRatio ≤ 2
 *  - medium: móvil o equipo modesto → sin sombras, pixelRatio ≤ 1.5
 *  - basic: sin WebGL (o datos reducidos) → alternativa SVG/estática, sin descargar three.js
 */
export type Tier = 'high' | 'medium' | 'basic';

let cached: Tier | null = null;
export function detectTier(): Tier {
  if (cached) return cached;
  try {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    // ?3d=off fuerza la alternativa estática (QA y demostración)
    if (nav.connection?.saveData || new URLSearchParams(location.search).get('3d') === 'off') return (cached = 'basic');
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    if (!gl) return (cached = 'basic');
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = window.innerWidth < 900;
    const lowMem = (nav.deviceMemory ?? 8) <= 4;
    return (cached = coarse || small || lowMem ? 'medium' : 'high');
  } catch {
    return (cached = 'basic');
  }
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
