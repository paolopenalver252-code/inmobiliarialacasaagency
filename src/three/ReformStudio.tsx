/**
 * Simulador de reformas: comparativa antes/después con divisor arrastrable y cambio de acabados.
 * Estancia y acabados ILUSTRATIVOS: no es una vivienda del catálogo ni un presupuesto.
 * Sin WebGL: alzado SVG con los mismos acabados y el mismo divisor.
 */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { MoveHorizontal, Undo2 } from 'lucide-react';
import { detectTier, prefersReducedMotion, type Tier } from './tier';
import type { Finishes, ReformEngine } from './reformScene';
import { track } from '../lib/analytics';

const OPTIONS = {
  floor: { label: 'Suelo', items: [['roble', 'Roble natural', '#c39a6b'], ['gres', 'Gres gris 60×60', '#bfbfba'], ['micro', 'Microcemento', '#cbc5bb']] },
  wall: { label: 'Paredes', items: [['blanco', 'Blanco roto', '#f3f1ec'], ['piedra', 'Gris piedra', '#cfc9bf'], ['salvia', 'Verde salvia', '#b8c3ad']] },
  front: { label: 'Muebles de cocina', items: [['blanco', 'Blanco mate', '#f1f1ee'], ['roble', 'Roble', '#c8a27a'], ['grafito', 'Grafito', '#3b3e44']] },
} as const;
const BEFORE = { floor: '#d8c7a3', wall: '#e6d6a2', front: '#8a4f33', counter: '#5e4f42' };
const COUNTER: Record<Finishes['front'], string> = { blanco: '#2e2f33', roble: '#ecebe7', grafito: '#e7e5df' };
const DEFAULT: Finishes = { floor: 'roble', wall: 'blanco', front: 'blanco' };
const color = (k: keyof Finishes, v: string) => OPTIONS[k].items.find((i) => i[0] === v)![2];

function Elevation({ c }: { c: { floor: string; wall: string; front: string; counter: string } }) {
  return (
    <svg viewBox="0 0 520 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="520" height="240" fill={c.wall} />
      <rect y="240" width="520" height="60" fill={c.floor} />
      <rect x="22" y="70" width="90" height="100" fill="#f4f8ff" stroke="#e1e1dd" strokeWidth="5" />
      <rect x="150" y="132" width="270" height="44" fill="#fafafa" opacity="0.6" />
      <rect x="150" y="176" width="270" height="6" fill={c.counter} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={151 + i * 54} y="183" width="52" height="54" fill={c.front} stroke="#0002" />
      ))}
      <rect x="150" y="237" width="270" height="4" fill="#222" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={230 + i * 47.5} y="48" width="46" height="64" fill={c.front} stroke="#0002" />
      ))}
      <rect x="424" y="40" width="62" height="200" fill={c.front} stroke="#0002" />
    </svg>
  );
}

export function ReformStudio() {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReformEngine | null>(null);
  const [tier, setTier] = useState<Tier | null>(null);
  const [mode, setMode] = useState<'poster' | 'loading' | '3d' | 'svg'>('poster');
  const [f, setF] = useState<Finishes>(DEFAULT);
  const [split, setSplit] = useState(0.5);
  const dragging = useRef(false);

  useEffect(() => {
    const t = detectTier();
    setTier(t);
    if (t === 'basic') return setMode('svg');
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setMode('loading');
      },
      { rootMargin: '300px' },
    );
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (mode !== 'loading' || !host.current || !tier) return;
    let cancelled = false;
    import('./reformScene')
      .then(({ createReform }) => {
        if (cancelled || !host.current) return;
        engine.current = createReform(host.current, { tier, reducedMotion: prefersReducedMotion(), initial: f, split, onContextLost: () => (engine.current?.dispose(), (engine.current = null), setMode('svg')) });
        setMode('3d');
      })
      .catch(() => setMode('svg'));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tier]);
  useEffect(() => () => engine.current?.dispose(), []);
  useEffect(() => engine.current?.setFinishes(f), [f]);
  useEffect(() => engine.current?.setSplit(split), [split]);

  const fromPointer = (e: RPointerEvent) => {
    const r = wrap.current!.querySelector('[data-stage]')!.getBoundingClientRect();
    setSplit(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };
  const choose = (k: keyof Finishes, v: string) => {
    setF((x) => ({ ...x, [k]: v }) as Finishes);
    track('reform_finish', { part: k, finish: v });
    if (split > 0.92) setSplit(0.5);
  };

  const after = { floor: color('floor', f.floor), wall: color('wall', f.wall), front: color('front', f.front), counter: COUNTER[f.front] };
  const is3d = mode === '3d';

  return (
    <div ref={wrap} className="rounded-box grid gap-px overflow-hidden border border-line bg-line lg:grid-cols-[minmax(0,1fr)_320px]">
      <div data-stage className="relative aspect-[4/5] overflow-hidden bg-[#dfe3ea] select-none sm:aspect-[16/10]">
        {!is3d && (
          <>
            <div className="absolute inset-0">
              <Elevation c={BEFORE} />
            </div>
            <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split * 100}%)` }}>
              <Elevation c={after} />
            </div>
          </>
        )}
        <div ref={host} className={`absolute inset-0 ${is3d ? '' : 'pointer-events-none opacity-0'}`} />
        {/* Divisor */}
        <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.15)]" style={{ left: `${split * 100}%` }} aria-hidden>
          <span
            className="pointer-events-auto absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full bg-white text-ink shadow-lg touch-none"
            onPointerDown={(e) => ((dragging.current = true), (e.target as HTMLElement).setPointerCapture(e.pointerId))}
            onPointerMove={(e) => dragging.current && fromPointer(e)}
            onPointerUp={() => (dragging.current = false)}
          >
            <MoveHorizontal className="size-5" />
          </span>
        </div>
        <span className="pointer-events-none absolute top-3 left-3 rounded-[2px] bg-ink/75 px-2 py-1 text-[0.7rem] font-semibold text-white" style={{ opacity: split > 0.12 ? 1 : 0 }}>
          Antes
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-[2px] bg-white/95 px-2 py-1 text-[0.7rem] font-semibold text-ink shadow-sm" style={{ opacity: split < 0.88 ? 1 : 0 }}>
          Después
        </span>
        <span className="demo-flag pointer-events-none absolute bottom-3 left-3">Estancia ilustrativa · no es un presupuesto</span>
        {mode === 'loading' && <span className="absolute right-3 bottom-3 rounded-[2px] bg-white px-2 py-1 text-[0.7rem] text-muted shadow-sm">Cargando 3D…</span>}
        {is3d && (
          <button onClick={() => engine.current?.reset()} className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-ui bg-white text-ink shadow-sm hover:bg-sand" aria-label="Restablecer cámara">
            <Undo2 className="size-4" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-5 bg-white p-5">
        {(Object.keys(OPTIONS) as (keyof Finishes)[]).map((k) => (
          <fieldset key={k}>
            <legend className="label">{OPTIONS[k].label}</legend>
            <div className="grid grid-cols-3 gap-1.5">
              {OPTIONS[k].items.map(([v, label, sw]) => (
                <button key={v} onClick={() => choose(k, v)} aria-pressed={f[k] === v} className={`group flex flex-col items-start gap-1.5 rounded-ui border p-1.5 text-left text-[0.72rem] leading-tight transition-colors ${f[k] === v ? 'border-brand text-ink' : 'border-line text-ink-2 hover:border-ink/40'}`}>
                  <span className="block h-8 w-full rounded-[2px] border border-black/10" style={{ background: sw }} />
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <div>
          <label htmlFor="reform-split" className="label">
            Comparar antes y después
          </label>
          <input id="reform-split" type="range" min={0} max={100} value={Math.round(split * 100)} onChange={(e) => setSplit(Number(e.target.value) / 100)} className="w-full accent-[var(--color-brand)]" aria-valuetext={`${Math.round(split * 100)} % antes`} />
        </div>
        <p className="mt-auto text-[0.74rem] leading-relaxed text-muted">Acabados orientativos para imaginar el potencial de una vivienda a reformar. El grupo La Casa Agency ofrece reformas; alcance y presupuesto, siempre con la oficina.</p>
      </div>
    </div>
  );
}
