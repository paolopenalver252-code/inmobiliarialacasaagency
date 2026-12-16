// Confianza: oficina, red, reseñas verificables y recursos del grupo. Sin empleados ni cifras inventadas.
import { lazy, Suspense } from 'react';
import { ArrowUpRight, Users } from 'lucide-react';
import { NETWORK } from '../data/content';
import { SITE } from '../config/site';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { OfficeBlock, Reviews } from './HomePage';
import { HAS_GOOGLE } from '../features/map/MapPanel';
import { MobileContactBar } from '../components/layout';

const LeafletMap = lazy(() => import('../features/map/LeafletMap'));
const GoogleMap = lazy(() => import('../features/map/GoogleMap'));
const OFFICE_CIRCLE = { lat: SITE.geo.lat, lng: SITE.geo.lng, radius: 35 };

export default function AboutPage() {
  useSeo({ title: 'Nosotros · Oficina Punto Mantería', description: 'La Casa Agency Punto Mantería, Calle Mantería 1, Valladolid. Parte de la red La Casa Agency, fundada en 2009.', jsonLd: AGENCY_LD });
  const MapView = HAS_GOOGLE ? GoogleMap : LeafletMap;
  return (
    <>
      <section className="border-b border-line">
        <div className="container-x grid gap-10 py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-16">
          <div>
            <p className="kicker">Nosotros</p>
            <h1 className="mt-2 text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-ink">La Casa Agency en Valladolid, en Calle Mantería</h1>
            <p className="lead mt-4">
              {SITE.legalName} es la oficina de La Casa Agency en Valladolid. Formamos parte de una red inmobiliaria fundada en {NETWORK.since}, con oficinas en {NETWORK.offices.join(', ')}, delegaciones en {NETWORK.abroad.join(' y ')} y {NETWORK.agencies}.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.86rem]">
              {[
                [SITE.links.company, 'La empresa'],
                [SITE.links.blog, 'Blog'],
                [SITE.links.magazine, 'Revista La Casa Valladolid'],
                [SITE.links.users, 'Área de usuarios'],
                [SITE.links.instagram, 'Instagram'],
                [SITE.links.linkedin, 'LinkedIn'],
              ].map(([href, label]) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ink hover:text-brand">
                  {label} <ArrowUpRight className="size-3.5 text-muted" aria-hidden />
                </a>
              ))}
            </div>
          </div>
          <div className="relative h-[300px] overflow-hidden border border-line bg-sand-2 lg:h-auto lg:min-h-[320px]">
            <Suspense fallback={null}>
              <MapView items={[]} highlight={null} selected={[]} onPick={() => {}} fit={{ key: 'office' }} circle={OFFICE_CIRCLE} scrollZoom={false} />
            </Suspense>
            <p className="pointer-events-none absolute bottom-2 left-2 z-[400] bg-white/95 px-2 py-1 text-[0.7rem] font-medium text-ink shadow-sm">{SITE.address.street} · {SITE.address.postalCode} {SITE.address.city}</p>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div>
          <h2 className="h-sub">Equipo de la oficina</h2>
          <div className="mt-4 flex gap-3 border border-dashed border-line p-5 text-[0.86rem] text-muted">
            <Users className="size-5 shrink-0 text-agency" aria-hidden />
            <p>Pendiente: nombres, fotos y especialidad del equipo. No publicamos datos de personas sin la confirmación de la oficina.</p>
          </div>
          <div className="mt-8">
            <h2 className="h-sub">Contacto directo</h2>
            <div className="mt-4">
              <OfficeBlock />
            </div>
          </div>
        </div>
        <Reviews />
      </section>
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
