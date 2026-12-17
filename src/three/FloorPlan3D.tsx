/**
 * Plano 3D interactivo de una vivienda DE DEMOSTRACIÓN: rotar, acercar y seleccionar estancias.
 * Carga diferida (three.js solo cuando el bloque se acerca a la pantalla) y alternativa SVG
 * accesible si no hay WebGL, si se pierde el contexto o mientras carga.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Box, Layers, Minus, Plus, RotateCcw, RotateCw, Undo2 } from 'lucide-react';
import { area, builtArea, DEMO_PLAN, type Plan } from './floorplan';
import { detectTier, prefersReducedMotion, type Tier } from './tier';
import type { FloorplanEngine } from './floorplanScene';
import { track } from '../lib/analytics';

const FILL: Record<string, string> = { estar: '#ead9c3', dormitorio: '#efe2cf', paso: '#ead9c3', cocina: '#e3e6ea', bano: '#dde4ea', exterior: '#ddd2c2' };

export function FloorPlanSVG({ plan, selected, onSelect }: { plan: Plan; selected: string | null; onSelect: (id: string) => void }) {
  const minX = Math.min(...plan.rooms.map((r) => r.x));
  const minZ = Math.min(...plan.rooms.map((r) => r.z));
  const W = Math.max(...plan.rooms.map((r) => r.x + r.w)) - minX;
  const D = Math.max(...plan.rooms.map((r) => r.z + r.d)) - minZ;
  const pad = 0.4;
  return (
    <svg viewBox={`${minX - pad} ${minZ - pad} ${W + pad * 2} ${D + pad * 2}`} className="h-full w-full" role="group" aria-label={`Plano de ${plan.name}`}>
      {plan.rooms.map((r) => {
        const on = r.id === selected;
        const key = (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(r.id));
        return (
          <g key={r.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${r.name}, ${area(r)} metros cuadrados`} onClick={() => onSelect(r.id)} onKeyDown={key} className="cursor-pointer outline-none [&:focus-visible_rect]:stroke-[var(--color-web)]">
            <rect x={r.x} y={r.z} width={r.w} height={r.d} fill={on ? '#c4d4ee' : FILL[r.kind]} stroke="#3a4150" strokeWidth={r.kind === 'exterior' ? 0.04 : 0.12} strokeDasharray={r.kind === 'exterior' ? '0.15 0.1' : undefined} />
            <text x={r.x + r.w / 2} y={r.z + r.d / 2 - 0.08} textAnchor="middle" fontSize={0.3} fontWeight={600} fill="#161c28" style={{ fontFamily: 'var(--font-sans)' }}>
              {r.name}
            </text>
            <text x={r.x + r.w / 2} y={r.z + r.d / 2 + 0.32} textAnchor="middle" fontSize={0.26} fill="#5f6675" style={{ fontFamily: 'var(--font-sans)' }}>
              {area(r).toLocaleString('es-ES')} m²
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function FloorPlan3D({ plan = DEMO_PLAN }: { plan?: Plan }) {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const engine = useRef<FloorplanEngine | null>(null);
  const [tier, setTier] = useState<Tier | null>(null);
  const [mode, setMode] = useState<'poster' | 'loading' | '3d' | 'svg'>('poster');
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<'3d' | 'top'>('3d');
  const room = plan.rooms.find((r) => r.id === selected) ?? null;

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
    import('./floorplanScene')
      .then(({ createFloorplan }) => {
        if (cancelled || !host.current) return;
        engine.current = createFloorplan(host.current, plan, {
          tier,
          reducedMotion: prefersReducedMotion(),
          onSelect: (id) => setSelected(id),
          label: (id) => labels.current.get(id) ?? null,
          onContextLost: () => (engine.current?.dispose(), (engine.current = null), setMode('svg')),
        });
        setMode('3d');
      })
      .catch(() => setMode('svg'));
    return () => {
      cancelled = true;
    };
  }, [mode, tier, plan]);

  useEffect(() => () => engine.current?.dispose(), []);
  useEffect(() => {
    engine.current?.select(selected);
    if (selected) track('floorplan_room', { room: selected });
  }, [selected]);

  const ctl = 'grid size-9 place-items-center rounded-ui bg-white text-ink shadow-sm hover:bg-sand disabled:opacity-40';
  const is3d = mode === '3d';

  return (
    <div ref={wrap} className="rounded-box grid gap-px overflow-hidden border border-line bg-line lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative aspect-[4/5] bg-[#eef0f4] sm:aspect-[16/10]">
        {/* Alternativa / póster SVG */}
        {!is3d && (
          <div className="absolute inset-0 p-4 sm:p-8">
            <FloorPlanSVG plan={plan} selected={selected} onSelect={setSelected} />
          </div>
        )}
        <div ref={host} className={`absolute inset-0 ${is3d ? '' : 'pointer-events-none opacity-0'}`} />
        {is3d && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {plan.rooms.map((r) => (
              <span
                key={r.id}
                ref={(el) => void (el ? labels.current.set(r.id, el) : labels.current.delete(r.id))}
                className={`absolute top-0 left-0 rounded-[2px] px-1.5 py-0.5 text-[0.66rem] font-semibold whitespace-nowrap shadow-sm transition-[opacity,background-color] duration-200 ${r.id === selected ? 'bg-brand text-white' : 'bg-white/90 text-ink'} ${selected && r.id !== selected ? 'max-sm:hidden' : ''}`}
              >
                {r.name}
              </span>
            ))}
          </div>
        )}
        <span className="demo-flag absolute top-3 left-3">Vivienda de demostración · plano ilustrativo</span>
        {mode === 'loading' && <span className="absolute top-3 right-3 rounded-[2px] bg-white px-2 py-1 text-[0.7rem] text-muted shadow-sm">Cargando 3D…</span>}
        {mode === 'svg' && tier === 'basic' && <span className="absolute right-3 bottom-3 rounded-[2px] bg-white px-2 py-1 text-[0.7rem] text-muted shadow-sm">Vista 2D: tu navegador no admite 3D</span>}
        {is3d && (
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5" role="toolbar" aria-label="Controles del plano 3D">
            <button className={ctl} onClick={() => engine.current?.zoom(0.8)} aria-label="Acercar">
              <Plus className="size-4" />
            </button>
            <button className={ctl} onClick={() => engine.current?.zoom(1.25)} aria-label="Alejar">
              <Minus className="size-4" />
            </button>
            <button className={ctl} onClick={() => engine.current?.rotate(-Math.PI / 4)} aria-label="Girar a la izquierda">
              <RotateCcw className="size-4" />
            </button>
            <button className={ctl} onClick={() => engine.current?.rotate(Math.PI / 4)} aria-label="Girar a la derecha">
              <RotateCw className="size-4" />
            </button>
            <button className={`${ctl} w-auto gap-1.5 px-3 text-[0.78rem] font-semibold`} onClick={() => (setView(view === '3d' ? 'top' : '3d'), engine.current?.setView(view === '3d' ? 'top' : '3d'))} aria-pressed={view === 'top'}>
              {view === '3d' ? <Layers className="size-4" aria-hidden /> : <Box className="size-4" aria-hidden />}
              {view === '3d' ? 'Planta' : '3D'}
            </button>
            <button className={ctl} onClick={() => (setSelected(null), setView('3d'), engine.current?.reset())} aria-label="Restablecer vista">
              <Undo2 className="size-4" />
            </button>
          </div>
        )}
        {is3d && <p className="pointer-events-none absolute right-3 bottom-3 hidden text-[0.7rem] text-muted sm:block">Arrastra para girar · rueda para acercar</p>}
      </div>

      <div className="flex flex-col bg-white p-5">
        <p className="text-[0.74rem] font-semibold tracking-[0.12em] text-muted uppercase">{plan.name}</p>
        <p className="num mt-1 text-[0.86rem] text-ink-2">≈ {builtArea(plan)} m² útiles + terraza</p>
        <ul className="mt-4 grid grid-cols-2 gap-1 lg:grid-cols-1" aria-label="Estancias">
          {plan.rooms.map((r) => (
            <li key={r.id}>
              <button onClick={() => setSelected(r.id === selected ? null : r.id)} aria-pressed={r.id === selected} className={`flex w-full items-center justify-between gap-2 rounded-ui px-2.5 py-1.5 text-left text-[0.82rem] transition-colors ${r.id === selected ? 'bg-brand text-white' : 'text-ink-2 hover:bg-sand'}`}>
                <span className="truncate">{r.name}</span>
                <span className={`num shrink-0 text-[0.74rem] ${r.id === selected ? 'text-white/80' : 'text-muted'}`}>{area(r).toLocaleString('es-ES')} m²</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 min-h-[88px] border-t border-line pt-4" aria-live="polite">
          {room ? (
            <>
              <p className="font-semibold text-ink">{room.name}</p>
              <p className="num mt-0.5 text-[0.8rem] text-muted">
                {room.w.toLocaleString('es-ES')} × {room.d.toLocaleString('es-ES')} m · {area(room).toLocaleString('es-ES')} m²
              </p>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-ink-2">{room.note}</p>
            </>
          ) : (
            <p className="text-[0.82rem] text-muted">Selecciona una estancia en el plano o en la lista para ver sus medidas.</p>
          )}
        </div>
      </div>
    </div>
  );
}
