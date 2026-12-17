/**
 * Visor de visitas virtuales 3D EXISTENTES (Floorfy, Matterport o Kuula). No reconstruye nada:
 * incrusta el recorrido original del proveedor.
 * - Carga diferida: el iframe (pesado) solo se crea cuando el usuario pulsa «Iniciar».
 * - Lista blanca de proveedores y solo https (src/lib/tours.ts); iframe aislado con sandbox.
 * - Pantalla completa con la Fullscreen API; en iPhone (sin ella) se abre a pantalla completa en un modal.
 */
import { useEffect, useRef, useState } from 'react';
import { Expand, ExternalLink, Minimize, Rotate3d } from 'lucide-react';
import type { VirtualTour } from '../../data/types';
import { resolveTour } from '../../lib/tours';
import { track } from '../../lib/analytics';
import { Img, Modal } from '../../components/ui';

function Frame({ src, title }: { src: string; title: string }) {
  return (
    <iframe
      src={src}
      title={title}
      className="absolute inset-0 h-full w-full border-0"
      allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer"
      allowFullScreen
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
      referrerPolicy="strict-origin-when-cross-origin"
      loading="lazy"
    />
  );
}

export function TourViewer({ tour, title, poster, sample, autoOpen, className = '' }: { tour: VirtualTour; title: string; poster?: string; sample?: boolean; autoOpen?: boolean; className?: string }) {
  const resolved = resolveTour(tour.url);
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [fs, setFs] = useState(false);
  const [modal, setModal] = useState(Boolean(autoOpen));

  useEffect(() => {
    const on = () => setFs(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  useEffect(() => {
    if (autoOpen) track('tour_open', { from: 'link', provider: tour.provider });
  }, [autoOpen, tour.provider]);

  if (!resolved)
    return <p className="rounded-box border border-line bg-sand p-4 text-[0.86rem] text-muted">La visita virtual de este inmueble no se puede mostrar aquí. Pídela a la oficina.</p>;

  const start = () => (setActive(true), track('tour_open', { from: 'inline', provider: tour.provider }));
  const fullscreen = async () => {
    if (!active) start();
    if (box.current?.requestFullscreen && document.fullscreenEnabled) {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await box.current.requestFullscreen();
        return;
      } catch {
        /* sin permiso: modal */
      }
    }
    setModal(true);
  };

  const label = `Visita virtual 3D · ${title}`;
  return (
    <div className={className}>
      {sample && <p className="demo-flag mb-2">Muestra pública de {resolved.provider}: no corresponde a este inmueble</p>}
      <div ref={box} className={`rounded-box relative overflow-hidden bg-ink ${fs ? '' : 'aspect-[16/10] sm:aspect-[16/9]'}`}>
        {active && !modal ? (
          <Frame src={resolved.embed} title={label} />
        ) : (
          <button onClick={start} className="group absolute inset-0 block h-full w-full text-left" aria-label={`Iniciar ${label}`}>
            {poster ? <Img src={poster} alt="" className="h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-60" /> : <span className="absolute inset-0 bg-brand-700" />}
            <span className="absolute inset-0 grid place-items-center">
              <span className="flex flex-col items-center gap-3 text-white">
                <span className="grid size-16 place-items-center rounded-full bg-white/95 text-brand shadow-lg transition-transform duration-300 group-hover:scale-105">
                  <Rotate3d className="size-7" aria-hidden />
                </span>
                <span className="text-[0.95rem] font-semibold [text-shadow:0_1px_12px_rgb(0_0_0/0.5)]">Iniciar visita virtual 3D</span>
                <span className="text-[0.72rem] text-white/80">Recorrido en primera persona · {resolved.provider}</span>
              </span>
            </span>
          </button>
        )}
        <div className="absolute top-2.5 right-2.5 flex gap-1.5">
          <button onClick={fullscreen} className="grid size-9 place-items-center rounded-ui bg-white/95 text-ink shadow hover:bg-white" aria-label={fs ? 'Salir de pantalla completa' : 'Ver a pantalla completa'}>
            {fs ? <Minimize className="size-4" /> : <Expand className="size-4" />}
          </button>
        </div>
        {sample && fs && <span className="demo-flag absolute top-3 left-1/2 -translate-x-1/2">Muestra pública de {resolved.provider}: no corresponde a este inmueble</span>}
      </div>
      <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.74rem] text-muted">
        <span>Visor original de {resolved.provider}. Usa el ratón o el dedo para mirar alrededor y los puntos del suelo para avanzar.</span>
        <a href={tour.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-web hover:underline">
          Abrir en {resolved.provider} <ExternalLink className="size-3" aria-hidden />
        </a>
      </p>
      <Modal open={modal} onClose={() => setModal(false)} title={label} side="full" dark>
        <div className="relative h-[calc(100svh-61px)] w-full">
          <Frame src={resolved.embed} title={label} />
        </div>
      </Modal>
    </div>
  );
}
