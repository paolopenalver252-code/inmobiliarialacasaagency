/**
 * Recorrido 3D ILUSTRATIVO en primera persona para fichas concretas del catálogo.
 * Cartel con el plano (sin descargar three.js) → al iniciar, carga diferida del motor. Alternativa con
 * el plano si no hay WebGL o se pierde el contexto. Pantalla completa nativa o, en iOS, por CSS.
 */
import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { Expand, Footprints, Map as MapIcon, Minimize, Move3d } from 'lucide-react';
import { WALK_TOURS } from './tours';
import type { Plan } from '../floorplan';
import { detectTier, prefersReducedMotion } from '../tier';
import type { Pose, WalkEngine } from './walkScene';
import { track } from '../../lib/analytics';

const FILL: Record<string, string> = { estar: '#efe3d2', dormitorio: '#f1e7d8', paso: '#ece4d8', cocina: '#e4e7ea', bano: '#dfe6eb', exterior: '#e2d9cc' };

/** Plano esquemático del cartel: solo nombres (sin superficies, porque la distribución es ilustrativa) */
function PosterPlan({ plan, onPick }: { plan: Plan; onPick: (id: string) => void }) {
  const minX = Math.min(...plan.rooms.map((r) => r.x)) - 0.4;
  const minZ = Math.min(...plan.rooms.map((r) => r.z)) - 0.4;
  const W = Math.max(...plan.rooms.map((r) => r.x + r.w)) - minX + 0.4;
  const D = Math.max(...plan.rooms.map((r) => r.z + r.d)) - minZ + 0.4;
  return (
    <svg viewBox={`${minX} ${minZ} ${W} ${D}`} className="h-full w-full" role="group" aria-label={`Distribución ilustrativa: ${plan.name}`}>
      {plan.rooms.map((r) => (
        <g key={r.id} role="button" tabIndex={0} aria-label={`Empezar el recorrido en ${r.name}`} onClick={() => onPick(r.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(r.id))} className="cursor-pointer outline-none [&:focus-visible_rect]:stroke-[var(--color-web)] [&:hover_rect]:fill-[#dbe4f2]">
          <rect x={r.x} y={r.z} width={r.w} height={r.d} fill={FILL[r.kind]} stroke="#3a4150" strokeWidth={r.kind === 'exterior' ? 0.04 : 0.12} strokeDasharray={r.kind === 'exterior' ? '0.15 0.1' : undefined} />
          <text x={r.x + r.w / 2} y={r.z + r.d / 2 + 0.1} textAnchor="middle" fontSize={Math.min(0.3, r.w / 7)} fontWeight={600} fill="#161c28" style={{ fontFamily: 'var(--font-sans)' }}>
            {r.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function MiniMap({ plan, pose, onGo }: { plan: Plan; pose: Pose | null; onGo: (id: string) => void }) {
  const minX = Math.min(...plan.rooms.map((r) => r.x)) - 0.3;
  const minZ = Math.min(...plan.rooms.map((r) => r.z)) - 0.3;
  const W = Math.max(...plan.rooms.map((r) => r.x + r.w)) - minX + 0.3;
  const D = Math.max(...plan.rooms.map((r) => r.z + r.d)) - minZ + 0.3;
  return (
    <svg viewBox={`${minX} ${minZ} ${W} ${D}`} className="block h-auto w-full" aria-hidden>
      {plan.rooms.map((r) => (
        <rect
          key={r.id}
          x={r.x}
          y={r.z}
          width={r.w}
          height={r.d}
          fill={pose?.room === r.id ? '#c9d6ec' : FILL[r.kind]}
          stroke="#2b3240"
          strokeWidth={r.kind === 'exterior' ? 0.05 : 0.12}
          strokeDasharray={r.kind === 'exterior' ? '0.15 0.1' : undefined}
          className="cursor-pointer"
          onClick={() => onGo(r.id)}
        />
      ))}
      {pose && (
        <g transform={`translate(${pose.x} ${pose.z}) rotate(${(-pose.yaw * 180) / Math.PI})`} pointerEvents="none">
          <path d="M0 0 L-1.1 -2.2 A2.4 2.4 0 0 1 1.1 -2.2 Z" fill="#1d4ed8" opacity={0.22} />
          <circle r={0.32} fill="#1d4ed8" stroke="#fff" strokeWidth={0.1} />
        </g>
      )}
    </svg>
  );
}

function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const set = (e: RPE) => {
    const r = base.current!.getBoundingClientRect();
    const R = r.width / 2;
    let dx = e.clientX - (r.left + R);
    let dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy);
    if (d > R) (dx *= R / d), (dy *= R / d);
    knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    const k = (v: number) => (Math.abs(v) < 0.15 ? 0 : v);
    onMove(k(dx / R), k(-dy / R));
  };
  const end = () => {
    id.current = null;
    knob.current!.style.transform = '';
    onMove(0, 0);
  };
  return (
    <div
      ref={base}
      className="grid size-24 touch-none place-items-center rounded-full border border-white/40 bg-black/25 backdrop-blur-sm"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        set(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && set(e)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-hidden
    >
      <div ref={knob} className="size-10 rounded-full bg-white/90 shadow-md" />
    </div>
  );
}

export default function WalkTour({ propRef, className = '' }: { propRef: string; className?: string }) {
  const tour = WALK_TOURS[propRef];
  const frame = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<WalkEngine | null>(null);
  const [tier] = useState(() => detectTier());
  const [coarse] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [mode, setMode] = useState<'poster' | 'loading' | 'ready' | 'fallback'>(() => (tier === 'basic' ? 'fallback' : 'poster'));
  const [first, setFirst] = useState<string | null>(null);
  const [pose, setPose] = useState<Pose | null>(null);
  const [fs, setFs] = useState<'off' | 'native' | 'css'>('off');
  const [hint, setHint] = useState(true);
  const [showMap, setShowMap] = useState(true);

  useEffect(() => {
    if (mode !== 'ready' || !hint) return;
    const t = window.setTimeout(() => setHint(false), 6000);
    return () => window.clearTimeout(t);
  }, [mode, hint]);

  const start = (room: string | null) => {
    if (tier === 'basic') return;
    setFirst(room);
    setMode('loading');
    track('tour_open', { provider: 'recorrido-3d-ilustrativo', ref: propRef });
  };

  useEffect(() => {
    if (mode !== 'loading' || !host.current || tier === 'basic') return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      import('./walkScene')
        .then(({ createWalk }) => {
          if (cancelled || !host.current) return;
          const eng = createWalk(host.current, tour, {
            tier,
            reducedMotion: prefersReducedMotion(),
            onPose: setPose,
            onReady: () => setMode('ready'),
            onInteract: () => setHint(false),
            onContextLost: () => {
              engine.current?.dispose();
              engine.current = null;
              setMode('fallback');
            },
          });
          engine.current = eng;
          eng.setTouchCapture(!coarse);
          if (first) eng.goTo(first);
        })
        .catch(() => setMode('fallback'));
    }, 40);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [mode === 'loading']); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => engine.current?.dispose(), []);

  useEffect(() => {
    const on = () => setFs((f) => (document.fullscreenElement === frame.current ? 'native' : f === 'native' ? 'off' : f));
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  useEffect(() => {
    engine.current?.setTouchCapture(fs !== 'off' || !coarse);
    if (fs !== 'css') return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFs('off');
    window.addEventListener('keydown', esc);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener('keydown', esc);
    };
  }, [fs, coarse]);

  if (!tour) return null;

  const toggleFs = async () => {
    if (fs === 'native') return void document.exitFullscreen().catch(() => undefined);
    if (fs === 'css') return setFs('off');
    const el = frame.current;
    if (el?.requestFullscreen) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        /* iOS Safari: alternativa por CSS */
      }
    }
    setFs('css');
  };

  const roomName = tour.plan.rooms.find((r) => r.id === pose?.room)?.name;
  const live = mode === 'ready';

  return (
    <div className={className}>
      <p className="demo-flag mb-2">
        <Move3d className="size-3.5" aria-hidden /> Recreación ilustrativa inspirada en las fotos del anuncio · no es el plano real
      </p>
      <div
        ref={frame}
        className={`overflow-hidden bg-[#e9e4dc] ${fs === 'css' ? 'fixed inset-0 z-[100]' : fs === 'native' ? 'relative' : 'relative aspect-[4/5] rounded-box sm:aspect-[16/10]'}`}
      >
        {mode === 'poster' || mode === 'fallback' ? (
          <div className="absolute inset-0 grid grid-rows-[1fr_auto] bg-[#f4f0ea]">
            <div className="min-h-0 p-4 sm:p-6">
              <PosterPlan plan={tour.plan} onPick={(id) => (mode === 'poster' ? start(id) : undefined)} />
            </div>
            <div className="flex flex-col gap-3 border-t border-line bg-white/95 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[0.92rem] font-semibold text-ink">
                  {tour.title} · {tour.plan.name}
                </p>
                <p className="mt-0.5 text-[0.78rem] text-muted">
                  {mode === 'fallback'
                    ? 'Tu navegador no puede mostrar el recorrido 3D: te enseñamos la distribución ilustrativa.'
                    : 'Camina por una recreación de la distribución anunciada. Pulsa una estancia del plano para empezar allí.'}
                </p>
              </div>
              {mode === 'poster' && (
                <button className="btn btn-primary shrink-0" onClick={() => start(null)}>
                  <Footprints className="size-4" aria-hidden /> Iniciar recorrido 3D
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div
              ref={host}
              tabIndex={0}
              role="application"
              aria-roledescription="recorrido 3D"
              aria-label={`Recorrido 3D ilustrativo: ${tour.title}. Flechas o WASD para moverte; usa los botones de estancias para ir a cada habitación.`}
              className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-web)]"
            />
            {!live && (
              <div className="absolute inset-0 grid place-items-center bg-[#ebe6df]/90" role="status">
                <div className="flex items-center gap-3 text-[0.86rem] font-medium text-ink-2">
                  <span className="size-5 animate-spin rounded-full border-2 border-ink/20 border-t-ink" aria-hidden />
                  Preparando el recorrido…
                </div>
              </div>
            )}
            {live && (
              <>
                <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[60%] flex-col items-start gap-1.5">
                  {roomName && <span className="rounded-full bg-black/55 px-3 py-1 text-[0.78rem] font-semibold text-white backdrop-blur-sm">{roomName}</span>}
                  <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[0.66rem] font-semibold tracking-wide text-[#8a4100]">Recreación inspirada en el anuncio · no es el plano real</span>
                </div>
                <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                  <button
                    onClick={() => setShowMap((v) => !v)}
                    className="grid size-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
                    aria-pressed={showMap}
                    aria-label={showMap ? 'Ocultar plano' : 'Mostrar plano'}
                  >
                    <MapIcon className="size-4" />
                  </button>
                  <button onClick={toggleFs} className="grid size-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white" aria-label={fs !== 'off' ? 'Salir de pantalla completa' : 'Pantalla completa'}>
                    {fs !== 'off' ? <Minimize className="size-4" /> : <Expand className="size-4" />}
                  </button>
                </div>
                {showMap && (
                  <div className={`absolute right-2.5 rounded-[4px] bg-white/85 p-1.5 shadow-sm backdrop-blur-sm ${coarse ? 'top-14 w-[34%] max-w-[150px]' : 'bottom-16 w-[24%] max-w-[210px] min-w-[96px]'}`}>
                    <MiniMap plan={tour.plan} pose={pose} onGo={(id) => engine.current?.goTo(id)} />
                  </div>
                )}
                {coarse && (
                  <div className="absolute bottom-16 left-3">
                    <Joystick onMove={(x, y) => (engine.current?.setMove(x, y), x || y ? setHint(false) : undefined)} />
                  </div>
                )}
                {hint && (
                  <p className={`pointer-events-none absolute inset-x-0 ${coarse ? 'top-[42%]' : 'bottom-16'} mx-auto w-fit max-w-[80%] rounded-full bg-black/55 px-4 py-1.5 text-center text-[0.76rem] text-white backdrop-blur-sm`}>
                    {coarse ? 'Desliza para mirar · toca el suelo para caminar' : 'Arrastra para mirar · clic en el suelo para caminar · WASD o flechas'}
                  </p>
                )}
                <nav aria-label="Estancias del recorrido" className="absolute inset-x-0 bottom-0 flex gap-1.5 overflow-x-auto bg-gradient-to-t from-black/50 to-transparent p-2.5 pt-6">
                  {tour.plan.rooms.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => engine.current?.goTo(r.id)}
                      aria-pressed={pose?.room === r.id}
                      className={`h-8 shrink-0 rounded-full px-3 text-[0.75rem] font-medium shadow-sm transition-colors ${pose?.room === r.id ? 'bg-brand text-white' : 'bg-white/90 text-ink hover:bg-white'}`}
                    >
                      {r.name}
                    </button>
                  ))}
                </nav>
                <p className="sr-only" aria-live="polite">
                  {roomName ?? ''}
                </p>
              </>
            )}
          </>
        )}
      </div>
      <p className="mt-2.5 text-[0.76rem] leading-relaxed text-muted">
        <strong className="font-semibold text-ink-2">Demostración ilustrativa.</strong> Recreación inspirada en el inmueble real: las estancias salen de la descripción del anuncio ({tour.summary.charAt(0).toLowerCase() + tour.summary.slice(1, -1)}) y los colores y acabados (suelo, paredes, puertas, cocina y baño) se basan en sus fotografías. La distribución exacta, el mobiliario y la decoración son de demostración: no es el plano real del inmueble ni una visita grabada. Solicita a la agencia el plano y la visita presencial.
      </p>
    </div>
  );
}
