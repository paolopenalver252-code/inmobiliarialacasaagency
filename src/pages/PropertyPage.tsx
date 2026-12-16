// Potenaris: FIC-INM-002 (ficha de inmueble) · datos solo del anuncio publicado; nada inventado
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, CalendarCheck, Check, ChevronRight, Phone, Share2 } from 'lucide-react';
import { BY_SLUG, PROPERTIES } from '../data/catalog';
import { FLOORFY_SAMPLE } from '../data/tours';
import type { Property } from '../data/types';
import { SITE, waLink } from '../config/site';
import { FEATURE_LABEL, similarTo } from '../lib/search';
import { dateLabel, n0, placeLabel, priceLabel, pricePerM2 } from '../lib/format';
import { useSeo } from '../lib/seo';
import { track } from '../lib/analytics';
import { useFitSticky } from '../lib/hooks';
import { Gallery } from '../features/property/Gallery';
import { TourViewer } from '../features/tours/TourViewer';
import { hasWalkTour } from '../three/walk/available';
import { LeadForm } from '../features/leads/LeadForm';
import { MortgageSimulator } from '../features/mortgage/MortgageSimulator';
import { FavButton, PropertyCard, Specs } from '../components/PropertyCard';
import { HAS_GOOGLE, MapNotice } from '../features/map/MapPanel';
import NotFoundPage from './NotFoundPage';

const WalkTour = lazy(() => import('../three/walk/WalkTour'));

const LeafletMap = lazy(() => import('../features/map/LeafletMap'));
const GoogleMap = lazy(() => import('../features/map/GoogleMap'));

const ENERGY_COLORS: Record<string, string> = { A: '#00a651', B: '#4cb848', C: '#bfd730', D: '#fff200', E: '#fcb814', F: '#f37021', G: '#ed1c24' };

function EnergyLabel({ e }: { e: NonNullable<Property['energy']> }) {
  const letters = Object.keys(ENERGY_COLORS);
  return (
    <div>
      <div className="flex gap-0.5" role="img" aria-label={`Calificación energética ${e.rating}`}>
        {letters.map((l) => (
          <span key={l} className={`grid h-7 flex-1 place-items-center text-[0.72rem] font-bold ${l === e.rating ? 'h-9 -translate-y-1 text-ink shadow' : 'text-ink/50 opacity-40'}`} style={{ background: ENERGY_COLORS[l] }}>
            {l}
          </span>
        ))}
      </div>
      <dl className="num mt-3 grid grid-cols-2 gap-3 text-[0.82rem]">
        {e.consumption !== null && (
          <div>
            <dt className="text-muted">Consumo</dt>
            <dd className="font-semibold text-ink">
              {n0(e.consumption)} <span className="font-normal text-muted">kWh/m² año</span>
            </dd>
          </div>
        )}
        {e.emissions !== null && (
          <div>
            <dt className="text-muted">Emisiones</dt>
            <dd className="font-semibold text-ink">
              {n0(e.emissions)} <span className="font-normal text-muted">kg CO₂/m² año</span>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function Description({ paragraphs }: { paragraphs: string[] }) {
  const [open, setOpen] = useState(false);
  const long = paragraphs.join(' ').length > 650;
  return (
    <div>
      <div className={`relative space-y-3 text-[0.94rem] leading-[1.7] text-ink-2 ${long && !open ? 'max-h-[13.5rem] overflow-hidden' : ''}`}>
        {paragraphs.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
        {long && !open && <div className="absolute inset-x-0 bottom-0 h-16 bg-white/85" aria-hidden />}
      </div>
      {long && (
        <button onClick={() => setOpen(!open)} className="mt-2 text-[0.86rem] font-semibold text-web hover:underline" aria-expanded={open}>
          {open ? 'Leer menos' : 'Leer la descripción completa'}
        </button>
      )}
    </div>
  );
}

function ApproxMap({ p }: { p: Property }) {
  const { lat, lng, approxRadiusM } = p.location;
  const circle = useMemo(() => (lat !== null && lng !== null ? { lat, lng, radius: approxRadiusM } : undefined), [lat, lng, approxRadiusM]);
  if (!circle) return <p className="text-[0.86rem] text-muted">Ubicación no publicada.</p>;
  const Adapter = HAS_GOOGLE ? GoogleMap : LeafletMap;
  return (
    <div className="relative h-[320px] overflow-hidden border border-line bg-sand-2">
      <Suspense fallback={null}>
        <Adapter items={[]} highlight={null} selected={[]} onPick={() => {}} fit={{ key: p.id }} circle={circle} scrollZoom={false} />
      </Suspense>
      <MapNotice className="absolute bottom-2 left-2 z-[400]" />
    </div>
  );
}

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line py-9" aria-labelledby={id ? `${id}-t` : undefined}>
      <h2 id={id ? `${id}-t` : undefined} className="h-sub">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ContactCard({ p }: { p: Property }) {
  const reserved = p.status === 'reservado';
  const wa = waLink(`Hola, me interesa el inmueble ${p.ref} (${p.title}). ¿Podemos concertar una visita?`);
  return (
    <div className="border border-line bg-white">
      <div className="border-b border-line p-5">
        <p className="num text-[1.7rem] leading-none font-bold tracking-tight text-ink">{priceLabel(p)}</p>
        {pricePerM2(p) && <p className="num mt-1.5 text-[0.78rem] text-muted">{n0(pricePerM2(p)!)} €/m² construido</p>}
        {reserved && <p className="mt-3 border-l-2 border-accent bg-[#fff4ea] px-3 py-2 text-[0.8rem] text-[#8a4100]">Reservado. Déjanos tus datos y te avisamos si vuelve a estar disponible o te enseñamos inmuebles similares.</p>}
      </div>
      <div className="p-5">
        <p className="flex items-center gap-2 text-[0.9rem] font-semibold text-ink">
          <CalendarCheck className="size-4 text-brand" aria-hidden /> {reserved ? 'Avisarme' : 'Solicitar visita'}
        </p>
        <div className="mt-4">
          <LeadForm kind={reserved ? 'contacto' : 'visita'} refCode={p.ref} extra={reserved ? [] : [{ name: 'franja', label: 'Mejor momento para la visita', type: 'select', options: ['Mañanas', 'Tardes', 'Indiferente'] }]} defaultMessage="" messageLabel="Comentarios" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
          <a href={SITE.phoneHref} className="btn btn-outline btn-sm" onClick={() => track('call_click', { from: 'property', ref: p.ref })}>
            <Phone className="size-4" aria-hidden /> Llamar
          </a>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm" onClick={() => track('whatsapp_click', { from: 'property', ref: p.ref })}>
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

export default function PropertyPage() {
  const { slug = '' } = useParams();
  const [sp] = useSearchParams();
  const p = BY_SLUG.get(slug);
  const sticky = useFitSticky<HTMLDivElement>(96);
  const tourRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Vista previa de maquetación del visor (?preview-tour=1): muestra pública de Floorfy, rotulada como tal
  const previewTour = sp.get('preview-tour') === '1';
  const tour = p?.tour ?? (previewTour ? FLOORFY_SAMPLE : undefined);
  const sampleTour = !p?.tour && previewTour;
  const autoTour = sp.get('tour') === '1' && Boolean(tour);

  const similar = useMemo(() => (p ? similarTo(p, PROPERTIES, 3) : []), [p]);
  const jsonLd = useMemo(
    () =>
      p && {
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: p.title,
        url: typeof window !== 'undefined' ? window.location.href.split('?')[0] : undefined,
        image: p.images.slice(0, 3).map((i) => i.large),
        datePosted: p.publishedAt ?? undefined,
        offers: p.price ? { '@type': 'Offer', price: p.price, priceCurrency: 'EUR', availability: p.status === 'disponible' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability' } : undefined,
        address: { '@type': 'PostalAddress', addressLocality: p.location.municipality, addressRegion: p.location.province, addressCountry: 'ES' },
      },
    [p],
  );
  useSeo({
    title: p ? `${p.title} · ${priceLabel(p)}` : 'Inmueble no encontrado',
    description: p ? `${p.typeLabel} en ${placeLabel(p)}: ${p.area ? `${p.area} m², ` : ''}${p.beds ? `${p.beds} habitaciones, ` : ''}${priceLabel(p)}. Ref. ${p.ref}. La Casa Agency Punto Mantería.` : undefined,
    jsonLd: jsonLd || undefined,
  });
  useEffect(() => {
    if (p) track('property_view', { ref: p.ref, op: p.operation });
  }, [p]);

  if (!p) return <NotFoundPage what="inmueble" />;

  const share = async () => {
    const url = window.location.href.split('?')[0];
    if (navigator.share) {
      try {
        await navigator.share({ title: p.title, url });
      } catch {
        /* cancelado */
      }
    } else {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  const back = p.operation === 'alquiler' ? '/alquilar' : '/comprar';
  const details: [string, string][] = [
    ['Tipo', p.typeLabel],
    ...(p.area ? ([['Superficie construida', `${n0(p.area)} m²`]] as [string, string][]) : []),
    ...(p.beds ? ([['Habitaciones', String(p.beds)]] as [string, string][]) : []),
    ...(p.baths ? ([['Baños', String(p.baths)]] as [string, string][]) : []),
    ...(p.year ? ([['Año de construcción', String(p.year)]] as [string, string][]) : []),
    ...(p.details.floor ? ([['Suelo', p.details.floor]] as [string, string][]) : []),
    ...(p.details.windows ? ([['Carpintería exterior', p.details.windows]] as [string, string][]) : []),
    ...(p.details.balconies ? ([['Balcones', String(p.details.balconies)]] as [string, string][]) : []),
    ...(p.details.parking ? ([['Plazas de garaje', String(p.details.parking)]] as [string, string][]) : []),
  ];

  return (
    <article>
      <div className="container-x pt-5">
        <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-1 text-[0.76rem] text-muted">
          <Link to="/" className="hover:text-ink">
            Inicio
          </Link>
          <ChevronRight className="size-3" aria-hidden />
          <Link to={back} className="hover:text-ink">
            {p.operation === 'alquiler' ? 'Alquilar' : 'Comprar'}
          </Link>
          <ChevronRight className="size-3" aria-hidden />
          <Link to={`${back}?municipio=${encodeURIComponent(p.location.municipality)}`} className="hover:text-ink">
            {p.location.municipality}
          </Link>
          <ChevronRight className="size-3" aria-hidden />
          <span className="num text-ink-2">{p.ref}</span>
        </nav>
      </div>
      <div className="container-x mt-4">
        <Gallery p={p} onTour={tour ? () => tourRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) : undefined} />
      </div>

      <div className="container-x grid gap-10 pt-8 pb-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div className="min-w-0">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              {p.status === 'reservado' && <span className="tag bg-ink text-white">Reservado</span>}
              {p.tags.includes('obra-nueva') && <span className="tag bg-brand text-white">Obra nueva</span>}
              {p.tags.includes('exclusiva') && <span className="tag border border-line text-ink">Exclusiva</span>}
              <span className="num text-[0.76rem] text-muted">Ref. {p.ref}</span>
            </div>
            <div className="mt-3 flex items-start justify-between gap-4">
              <h1 className="text-[clamp(1.35rem,2.3vw,1.85rem)] leading-tight font-semibold tracking-[-0.02em] text-ink">{p.title}</h1>
              <div className="flex shrink-0 gap-1.5">
                <button onClick={share} className="grid size-9 place-items-center rounded-full border border-line hover:bg-sand" aria-label="Compartir">
                  <Share2 className="size-4" />
                </button>
                <FavButton id={p.id} className="border border-line shadow-none" />
              </div>
            </div>
            {copied && (
              <p className="mt-1 text-[0.76rem] text-ok" role="status">
                Enlace copiado
              </p>
            )}
            <p className="mt-1.5 text-[0.9rem] text-muted">{placeLabel(p)} · {p.location.province}</p>
            <p className="num mt-4 text-[1.6rem] font-bold tracking-tight text-ink lg:hidden">{priceLabel(p)}</p>
            <Specs p={p} className="mt-4 text-[0.92rem]" />
          </header>

          <Section title="Descripción">
            <Description paragraphs={p.description} />
          </Section>

          {(tour || hasWalkTour(p.ref)) && (
            <section ref={tourRef} id="visita-virtual" className="scroll-mt-24 border-t border-line py-9" aria-labelledby="tour-t">
              <h2 id="tour-t" className="h-sub">
                {tour ? 'Visita virtual 3D' : 'Recorrido 3D ilustrativo'}
              </h2>
              {tour && <TourViewer tour={tour} title={p.title} poster={p.images[0]?.large} sample={sampleTour} autoOpen={autoTour} className="mt-5" />}
              {hasWalkTour(p.ref) && (
                <Suspense fallback={<div className="mt-5 aspect-[4/5] animate-pulse rounded-ui bg-sand sm:aspect-[16/10]" />}>
                  <WalkTour propRef={p.ref} className={tour ? 'mt-8' : 'mt-5'} />
                </Suspense>
              )}
            </section>
          )}

          <Section title="Características">
            <dl className="grid gap-x-8 sm:grid-cols-2">
              {details.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5 text-[0.88rem]">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {p.features.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[0.88rem] text-ink-2">
                    <Check className="size-4 text-brand" aria-hidden /> {FEATURE_LABEL[f]}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Certificado energético">
            {p.energy ? (
              <>
                <EnergyLabel e={p.energy} />
                <p className="mt-3 text-[0.74rem] text-muted">Calificación de consumo publicada en el anuncio. Solicita el certificado completo a la oficina.</p>
              </>
            ) : (
              <p className="text-[0.88rem] text-muted">No publicado en el anuncio. Consúltalo con la oficina.</p>
            )}
          </Section>

          <Section id="ubicacion" title="Ubicación aproximada">
            <p className="mb-4 text-[0.88rem] text-ink-2">
              {placeLabel(p)}. Por privacidad, mostramos una zona de unos {p.location.approxRadiusM} m; la dirección exacta se facilita al concertar la visita.
            </p>
            <ApproxMap p={p} />
          </Section>

          {p.operation === 'venta' && p.price && (
            <Section id="hipoteca" title="Calcula tu hipoteca">
              <MortgageSimulator initialPrice={p.price} compact context={p.ref} />
            </Section>
          )}

          <p className="border-t border-line pt-6 text-[0.74rem] text-muted">
            Anuncio publicado por {SITE.brand} {SITE.office}
            {p.publishedAt && ` el ${dateLabel(p.publishedAt)}`} · Datos del anuncio en {p.source.portal} a {dateLabel(p.source.capturedAt)}.{' '}
            <a href={p.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-web hover:underline">
              Ver anuncio original <ArrowUpRight className="size-3" aria-hidden />
            </a>
          </p>
        </div>

        <aside className="hidden lg:block">
          <div ref={sticky} className="sticky">
            <ContactCard p={p} />
          </div>
        </aside>
        <div className="lg:hidden" id="contacto-inmueble">
          <ContactCard p={p} />
        </div>
      </div>

      {similar.length > 0 && (
        <section className="border-t border-line bg-sand" aria-labelledby="similar-t">
          <div className="container-x py-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="similar-t" className="h-sub">
                Inmuebles similares
              </h2>
              <Link to={`${back}?tipo=${p.type}`} className="text-[0.86rem] font-semibold text-web hover:underline">
                Ver más {p.operation === 'alquiler' ? 'en alquiler' : 'en venta'}
              </Link>
            </div>
            <div className="mt-7 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((s) => (
                <PropertyCard key={s.id} p={s} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Barra fija en móvil */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_1fr_1.3fr] gap-2 border-t border-line bg-white/97 p-2.5 backdrop-blur md:hidden" style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}>
        <a href={SITE.phoneHref} className="btn btn-outline btn-sm" onClick={() => track('call_click', { from: 'property-bar', ref: p.ref })}>
          <Phone className="size-4" aria-hidden /> Llamar
        </a>
        <a href={waLink(`Hola, me interesa el inmueble ${p.ref}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm">
          WhatsApp
        </a>
        <a href="#contacto-inmueble" className="btn btn-accent btn-sm">
          {p.status === 'reservado' ? 'Avisarme' : 'Pedir visita'}
        </a>
      </div>
      <div className="h-16 md:hidden" />
    </article>
  );
}

