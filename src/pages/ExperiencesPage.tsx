// Experiencias interactivas (Potenaris EXP): plano 3D, reformas, visitas virtuales existentes y mapa
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { FloorPlan3D } from '../three/FloorPlan3D';
import { ReformStudio } from '../three/ReformStudio';
import { TourViewer } from '../features/tours/TourViewer';
import { FLOORFY_SAMPLE, TOURS } from '../data/tours';
import { PROPERTIES, propertyPath } from '../data/catalog';
import { HAS_GOOGLE } from '../features/map/MapPanel';
import { useSeo } from '../lib/seo';

const FLOORFY_PARTNERSHIP = 'https://blog.floorfy.com/en/partnership-la-casa-agency-eng';

function Head({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="kicker">{kicker}</p>
      <h2 id={id} className="h-section mt-2">
        {title}
      </h2>
      <div className="lead mt-3">{children}</div>
    </div>
  );
}

export default function ExperiencesPage() {
  useSeo({ title: 'Experiencias 3D · plano interactivo, reformas y visitas virtuales' });
  const withTour = PROPERTIES.filter((p) => p.tour).length;
  const previewTarget = PROPERTIES.find((p) => p.status === 'disponible' && p.operation === 'venta') ?? PROPERTIES[0];
  return (
    <>
      <section className="border-b border-line">
        <div className="container-x py-12 lg:py-14">
          <p className="kicker">Experiencias interactivas</p>
          <h1 className="mt-2 max-w-3xl text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-ink">Entender una vivienda antes de visitarla</h1>
          <p className="lead mt-4 max-w-2xl">Herramientas para que el comprador llegue a la visita con la distribución clara y una idea de lo que se puede reformar. Los modelos y acabados de esta página son demostraciones ilustrativas, no planos ni presupuestos de inmuebles reales.</p>
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Secciones">
            {[
              ['#plano', 'Plano 3D'],
              ['#reformas', 'Simulador de reformas'],
              ['#visitas', 'Visitas virtuales 3D'],
              ['#mapa', 'Exploración en mapa'],
            ].map(([h, l]) => (
              <a key={h} href={h} className="chip">
                {l}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section id="plano" className="container-x scroll-mt-24 py-14" aria-labelledby="plano-t">
        <Head id="plano-t" kicker="Plano 3D interactivo" title="Recorre la distribución estancia por estancia">
          Gira, acerca y selecciona cada estancia para ver sus medidas. Se genera a partir de un plano en formato de datos: cuando la oficina facilite planos reales, cada ficha podrá tener el suyo.
        </Head>
        <div className="mt-8">
          <FloorPlan3D />
        </div>
      </section>

      <section id="reformas" className="scroll-mt-24 bg-sand" aria-labelledby="reformas-t">
        <div className="container-x py-14">
          <Head id="reformas-t" kicker="Simulador de reformas" title="Imagina la vivienda reformada">
            Arrastra el divisor para comparar y cambia suelo, paredes y cocina. Útil en inmuebles «a reformar»: ayuda a ver el potencial en lugar del estado actual.
          </Head>
          <div className="mt-8">
            <ReformStudio />
          </div>
        </div>
      </section>

      <section id="visitas" className="container-x scroll-mt-24 py-14" aria-labelledby="visitas-t">
        <Head id="visitas-t" kicker="Visitas virtuales 3D" title="Los recorridos en primera persona, integrados en cada ficha">
          La Casa Agency trabaja con Floorfy para sus visitas virtuales (
          <a href={FLOORFY_PARTNERSHIP} target="_blank" rel="noopener noreferrer" className="link">
            anuncio de la colaboración
          </a>
          ). La web incrusta el visor original del proveedor, sin reconstruir nada.
        </Head>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <TourViewer tour={FLOORFY_SAMPLE} title="Recorrido de muestra de Floorfy" sample />
          <div className="text-[0.9rem] leading-relaxed text-ink-2">
            <h3 className="h-sub">Cómo funciona en la web</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <strong className="text-ink">Acceso destacado:</strong> botón «Visita 3D» en la tarjeta del catálogo, en la galería y en la ficha, y filtro «Con visita virtual».
              </li>
              <li>
                <strong className="text-ink">Rendimiento:</strong> el visor solo se carga cuando el usuario lo inicia; hasta entonces se muestra la foto del inmueble.
              </li>
              <li>
                <strong className="text-ink">Pantalla completa:</strong> en escritorio y Android con la API del navegador; en iPhone, en un visor a pantalla completa.
              </li>
              <li>
                <strong className="text-ink">Seguridad:</strong> solo URL https de Floorfy, Matterport o Kuula, en un marco aislado.
              </li>
            </ul>
            <div className="mt-6 border-l-2 border-accent bg-[#fff4ea] px-4 py-3 text-[0.82rem] text-[#6b3500]">
              <p className="font-semibold">Estado actual ({withTour} de {PROPERTIES.length} inmuebles con tour)</p>
              <p className="mt-1">Los anuncios de Punto Mantería en lacasa.net no incluyen hoy ningún recorrido y en idealista publican vídeo y plano. Cuando la oficina facilite y autorice las URL de sus tours, se añaden por referencia y aparecen automáticamente.</p>
            </div>
            <Link to={`${propertyPath(previewTarget)}?preview-tour=1`} className="mt-5 inline-flex items-center gap-1.5 text-[0.86rem] font-semibold text-brand hover:underline">
              Ver cómo queda en una ficha (con la muestra) <ArrowRight className="size-4" aria-hidden />
            </Link>
            {Object.keys(TOURS).length === 0 && <p className="mt-2 text-[0.74rem] text-muted">La muestra se rotula siempre como tal y no se asocia a ningún inmueble.</p>}
          </div>
        </div>
      </section>

      <section id="mapa" className="scroll-mt-24 border-t border-line bg-white" aria-labelledby="mapa-t">
        <div className="container-x grid gap-8 py-14 lg:grid-cols-2">
          <Head id="mapa-t" kicker="Exploración en mapa" title="Del barrio al inmueble">
            Mapa con precios, agrupación de marcadores, vista previa y búsqueda en la zona visible, sincronizado con la lista y los filtros.
          </Head>
          <div className="self-end text-[0.88rem] leading-relaxed text-ink-2">
            <ul className="space-y-2.5">
              <li>
                <strong className="text-ink">Ahora:</strong> {HAS_GOOGLE ? 'Google Maps.' : 'modo demostración con OpenStreetMap (sin claves ni coste).'}
              </li>
              <li>
                <strong className="text-ink">Vista 3D inclinada:</strong> disponible con Google Maps y un Map ID vectorial; no añade coste a la carga del mapa.
              </li>
              <li>
                <strong className="text-ink">Descartado sin autorización:</strong> mapas fotorrealistas 3D de Google (Photorealistic 3D Tiles), que se facturan aparte.
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/comprar?vista=mapa" className="btn btn-primary">
                Abrir el mapa <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a href="https://developers.google.com/maps/documentation/javascript/vector-map" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                Mapas vectoriales <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
