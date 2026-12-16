// Potenaris: HERO-INM-003 (hero a pantalla completa con buscador protagonista) · TAR-INM-002 · SER-INM · HIP-INM-001
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Box, Mail, MapPin, Phone, Quote } from 'lucide-react';
import { CATALOG_DATE, PROPERTIES } from '../data/catalog';
import { REVIEWS, REVIEWS_SOURCE, NETWORK, SERVICES, type Service } from '../data/content';
import { SITE, waLink, PHOTO_CREDITS } from '../config/site';
import { placesFrom, sortProperties } from '../lib/search';
import { dateLabel } from '../lib/format';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { HeroSearch } from '../features/search/HeroSearch';
import { PropertyCard } from '../components/PropertyCard';
import { MapPanel } from '../features/map/MapPanel';
import { MortgageSimulator } from '../features/mortgage/MortgageSimulator';
import { MobileContactBar } from '../components/layout';
import { useDepth } from '../components/ui';

const sale = PROPERTIES.filter((p) => p.operation === 'venta');
const rent = PROPERTIES.filter((p) => p.operation === 'alquiler');

function Hero() {
  return (
    <section className="relative -mt-[var(--header-h)] flex min-h-[calc(100svh-32px)] flex-col overflow-hidden bg-ink" aria-labelledby="hero-title">
      <img
        src="/img/hero-plaza-mayor-1920.webp"
        srcSet="/img/hero-plaza-mayor-640.webp 640w, /img/hero-plaza-mayor-1280.webp 1280w, /img/hero-plaza-mayor-1920.webp 1920w"
        sizes="100vw"
        alt="Plaza Mayor de Valladolid"
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-[50%_60%]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b1424]/60 via-[#0b1424]/15 to-[#0b1424]/75" aria-hidden />
      <div className="container-x relative flex flex-1 flex-col justify-end pt-[calc(var(--header-h)+4rem)] pb-6 sm:pb-10">
        <div className="seq-in max-w-[780px] text-white">
          <p className="text-[0.74rem] font-semibold tracking-[0.18em] uppercase text-white/85" style={{ ['--d' as string]: '0.05s' }}>
            La Casa Agency · Punto Mantería
          </p>
          <h1 id="hero-title" className="mt-3 text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[1.04] font-semibold tracking-[-0.025em] [text-shadow:0_1px_24px_rgb(0_0_0/0.25)]" style={{ ['--d' as string]: '0.12s' }}>
            Encuentra tu próximo hogar en Valladolid
          </h1>
          <p className="mt-4 max-w-[560px] text-[1rem] leading-relaxed text-white/90" style={{ ['--d' as string]: '0.2s' }}>
            Pisos, casas y locales en la ciudad y su entorno, con visitas, valoración y financiación desde nuestra oficina de Calle Mantería.
          </p>
        </div>
        <div className="seq-in mt-8 max-w-[1180px] sm:mt-10" style={{ ['--d' as string]: '0.3s' }}>
          <HeroSearch />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] text-white/70">
          <p className="num">
            {sale.length} inmuebles en venta y {rent.length} en alquiler publicados por la oficina · actualizado el {dateLabel(CATALOG_DATE.slice(0, 10))}
          </p>
          <p>
            Foto:{' '}
            <a href={PHOTO_CREDITS[0].url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
              {PHOTO_CREDITS[0].author}
            </a>{' '}
            / Unsplash
          </p>
        </div>
      </div>
    </section>
  );
}

function Latest() {
  const latest = useMemo(() => sortProperties(sale.filter((p) => p.status === 'disponible'), 'recent').slice(0, 4), []);
  const zones = useMemo(() => placesFrom(sale).filter((p) => p.zone), []);
  return (
    <section className="container-x py-16 lg:py-20" aria-labelledby="latest-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Recién publicados</p>
          <h2 id="latest-title" className="h-section mt-2">
            Disponibles ahora en Valladolid
          </h2>
        </div>
        <Link to="/comprar" className="btn btn-outline">
          Ver los {sale.length} inmuebles en venta <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="mt-8 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
        {latest.map((p) => (
          <PropertyCard key={p.id} p={p} />
        ))}
      </div>
      <div className="mt-12 border-t border-line pt-6">
        <p className="text-[0.8rem] font-semibold text-ink">Buscar por barrio</p>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[0.88rem]">
          {zones.map((z) => (
            <li key={z.label}>
              <Link to={`/comprar?municipio=${encodeURIComponent(z.municipality)}&barrio=${encodeURIComponent(z.zone!)}`} className="text-ink-2 hover:text-brand">
                {z.zone} <span className="num text-muted">{z.count}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link to="/comprar" className="font-medium text-brand hover:underline">
              Provincia y alrededores
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

function MapTeaser() {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <section className="border-y border-line bg-sand" aria-labelledby="map-title">
      <div className="container-x grid gap-8 py-16 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)] lg:items-center lg:py-20">
        <div data-reveal="up">
          <p className="kicker">Mapa</p>
          <h2 id="map-title" className="h-section mt-2">
            Elige primero la zona
          </h2>
          <p className="lead mt-4">Mueve el mapa, pulsa un precio para ver el inmueble y busca solo en la zona que te interesa. La lista y los filtros se actualizan con el mapa.</p>
          <p className="mt-3 text-[0.82rem] text-muted">Por privacidad de los propietarios, cada inmueble aparece en su zona aproximada, no en su portal exacto.</p>
          <Link to="/comprar?vista=mapa" className="btn btn-primary mt-7" onClick={() => track('map_open', { from: 'home' })}>
            Abrir el mapa completo <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <MapPanel items={sale} selected={picked} onPick={(ids) => setPicked(ids ?? [])} fit={{ key: 'home' }} scrollZoom={false} className="h-[420px] border border-line sm:h-[480px]" />
      </div>
    </section>
  );
}

function Owners() {
  const depth = useDepth<HTMLDivElement>(0.08);
  return (
    <section className="container-x grid gap-10 py-16 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-24" aria-labelledby="owners-title">
      <div ref={depth} className="relative aspect-[4/3] overflow-hidden bg-sand-2 lg:aspect-[5/4]" data-reveal="image">
        <img src="/img/valladolid-aerea-1600.webp" srcSet="/img/valladolid-aerea-800.webp 800w, /img/valladolid-aerea-1600.webp 1600w" sizes="(min-width: 1024px) 50vw, 100vw" alt="Vista aérea de Valladolid con la torre de La Antigua" loading="lazy" className="depth-layer h-full w-full object-cover" />
        <p className="absolute right-2 bottom-2 bg-ink/60 px-1.5 py-0.5 text-[0.64rem] text-white/80">Foto: {PHOTO_CREDITS[1].author} / Unsplash</p>
      </div>
      <div>
        <p className="kicker">Propietarios</p>
        <h2 id="owners-title" className="h-section mt-2">
          ¿Vendes tu vivienda en Valladolid?
        </h2>
        <p className="lead mt-4">Te decimos cuánto vale con datos reales de tu zona y nos encargamos de la venta: fotos, publicación en la red de La Casa Agency, visitas filtradas, negociación y firma.</p>
        <ol className="mt-7 grid gap-px border border-line bg-line sm:grid-cols-3" data-reveal="up">
          {[
            ['Valoración gratuita', 'Visitamos la vivienda y te damos un precio razonado.'],
            ['Plan de venta', 'Precio de salida, reportaje y difusión.'],
            ['Visitas y firma', 'Compradores filtrados y acompañamiento hasta notaría.'],
          ].map(([t, d], i) => (
            <li key={t} className="bg-white p-4">
              <span className="num text-[0.78rem] font-semibold text-brand">0{i + 1}</span>
              <p className="mt-1 text-[0.92rem] font-semibold text-ink">{t}</p>
              <p className="mt-1 text-[0.8rem] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to="/vender#valoracion" className="btn btn-accent">
            Pedir valoración gratuita
          </Link>
          <Link to="/vender#compra-directa" className="group inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-ink hover:text-brand">
            ¿Necesitas vender ya? Compra directa del grupo <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ServiceRow({ s }: { s: Service }) {
  const inner = (
    <>
      <div className="min-w-0">
        <p className="text-[0.98rem] font-semibold text-ink group-hover:text-brand">{s.title}</p>
        <p className="mt-1 text-[0.84rem] leading-relaxed text-muted">{s.text}</p>
      </div>
      <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" aria-hidden />
    </>
  );
  const cls = 'group flex items-start justify-between gap-4 border-t border-line py-4';
  return s.href?.startsWith('#') ? (
    <a href={s.href} className={cls}>
      {inner}
    </a>
  ) : (
    <Link to={s.href ?? '/servicios'} className={cls}>
      {inner}
    </Link>
  );
}

export function ServicesSplit() {
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <p className="flex items-center gap-2 text-[0.8rem] font-semibold text-ink">
          <span className="size-2 bg-brand" aria-hidden /> En la oficina de Valladolid
        </p>
        <p className="mt-1 text-[0.76rem] text-muted">Confirmados en la ficha y los anuncios de Punto Mantería.</p>
        <div className="mt-4">{SERVICES.filter((s) => s.scope === 'oficina').map((s) => <ServiceRow key={s.id} s={s} />)}</div>
      </div>
      <div>
        <p className="flex items-center gap-2 text-[0.8rem] font-semibold text-ink">
          <span className="size-2 bg-lavender" aria-hidden /> Con el grupo La Casa Agency
        </p>
        <p className="mt-1 text-[0.76rem] text-muted">Servicios de la red; la oficina confirma cómo se prestan en Valladolid.</p>
        <div className="mt-4">{SERVICES.filter((s) => s.scope === 'grupo').map((s) => <ServiceRow key={s.id} s={s} />)}</div>
      </div>
    </div>
  );
}

function Services() {
  return (
    <section className="border-t border-line bg-white" aria-labelledby="services-title">
      <div className="container-x py-16 lg:py-20">
        <div className="max-w-2xl">
          <p className="kicker">Servicios</p>
          <h2 id="services-title" className="h-section mt-2">
            Comprar, vender o alquilar con una sola oficina
          </h2>
        </div>
        <div className="mt-9">
          <ServicesSplit />
        </div>
      </div>
    </section>
  );
}

function Simulator() {
  return (
    <section id="simulador" className="bg-sand" aria-labelledby="sim-title">
      <div className="container-x py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="kicker">Financiación</p>
            <h2 id="sim-title" className="h-section mt-2">
              Calcula tu cuota antes de visitar
            </h2>
            <p className="lead mt-3">El departamento financiero de la oficina trabaja con más de 16 entidades bancarias y con Finanzate, el socio financiero de La Casa Agency.</p>
          </div>
        </div>
        <div className="mt-8" data-reveal="up">
          <MortgageSimulator />
        </div>
      </div>
    </section>
  );
}

export function Reviews() {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="h-sub">Lo que dicen de la oficina</h3>
        <a href={REVIEWS_SOURCE} target="_blank" rel="noopener noreferrer" className="text-[0.8rem] font-medium text-web hover:underline">
          Reseñas publicadas en lacasa.net <ArrowUpRight className="inline size-3.5" aria-hidden />
        </a>
      </div>
      <ul className="scrollbar-none -mx-5 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0" data-stagger>
        {REVIEWS.map((r) => (
          <li key={r.author} className="flex w-[82%] shrink-0 snap-start flex-col border border-line bg-white p-5 sm:w-[46%] lg:w-[31%]">
            <Quote className="size-5 text-lavender" aria-hidden />
            <blockquote className="mt-3 flex-1 text-[0.88rem] leading-relaxed text-ink-2">{r.text}</blockquote>
            <p className="mt-4 text-[0.8rem] font-semibold text-ink">{r.author}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OfficeBlock() {
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SITE.address.street}, ${SITE.address.postalCode} ${SITE.address.city}`)}`;
  return (
    <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
      <div className="bg-white p-5">
        <p className="flex items-center gap-2 text-[0.8rem] font-semibold text-ink">
          <MapPin className="size-4 text-brand" aria-hidden /> Oficina Punto Mantería
        </p>
        <p className="mt-2 text-[0.9rem] text-ink-2">
          {SITE.address.street}
          <br />
          {SITE.address.postalCode} {SITE.address.city}
        </p>
        <p className="mt-2 text-[0.76rem] text-muted">Horario: pendiente de confirmar por la oficina. Llámanos para concertar cita.</p>
        <a href={directions} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[0.82rem] font-semibold text-web hover:underline">
          Cómo llegar <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </div>
      <div className="grid content-start gap-2 bg-white p-5">
        <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'office' })} className="btn btn-primary justify-start">
          <Phone className="size-4" aria-hidden /> {SITE.phone}
        </a>
        <a href={waLink('Hola, quería información de La Casa Agency Valladolid.')} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click', { from: 'office' })} className="btn btn-wa justify-start">
          WhatsApp
        </a>
        <a href={`mailto:${SITE.email}`} onClick={() => track('email_click', { from: 'office' })} className="btn btn-outline justify-start">
          <Mail className="size-4" aria-hidden /> {SITE.email}
        </a>
        <p className="text-[0.74rem] text-muted">Fijo de la oficina: {SITE.landline}</p>
      </div>
    </div>
  );
}

function Trust() {
  return (
    <section className="container-x py-16 lg:py-20" aria-labelledby="trust-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:gap-16">
        <div>
          <p className="kicker">La Casa Agency</p>
          <h2 id="trust-title" className="h-section mt-2">
            Una oficina en el centro, una red detrás
          </h2>
          <p className="lead mt-4">
            Punto Mantería forma parte de La Casa Agency, red inmobiliaria fundada en {NETWORK.since} con oficinas en {NETWORK.offices.slice(0, -1).join(', ')} y {NETWORK.offices.at(-1)}, delegaciones en {NETWORK.abroad.join(' y ')} y {NETWORK.agencies}.
          </p>
          <ul className="mt-6 space-y-2 text-[0.86rem]">
            {[
              [SITE.links.blog, 'Blog de La Casa Agency'],
              [SITE.links.magazine, 'Revista La Casa Valladolid'],
              [SITE.links.users, 'Área de usuarios'],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ink hover:text-brand">
                  {label} <ArrowUpRight className="size-3.5 text-muted" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid min-w-0 gap-10">
          <Reviews />
          <OfficeBlock />
        </div>
      </div>
    </section>
  );
}

function LabBand() {
  return (
    <section className="bg-brand-700 text-white" aria-labelledby="lab-title">
      <div className="container-x flex flex-col items-start justify-between gap-5 py-10 md:flex-row md:items-center">
        <div className="flex items-start gap-4">
          <Box className="mt-1 size-6 shrink-0 text-lavender" aria-hidden />
          <div>
            <h2 id="lab-title" className="text-[1.1rem] font-semibold">
              Plano 3D, visitas virtuales y simulador de reformas
            </h2>
            <p className="mt-1 max-w-2xl text-[0.86rem] text-white/70">Herramientas para decidir antes de visitar. Los modelos y acabados son demostraciones ilustrativas, no planos de inmuebles reales.</p>
          </div>
        </div>
        <Link to="/experiencias" className="btn btn-outline-light shrink-0">
          Probar las experiencias 3D <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  useSeo({
    title: 'Inmobiliaria en Valladolid · La Casa Agency Punto Mantería',
    description: 'Pisos, casas y chalets en venta y alquiler en Valladolid. La Casa Agency Punto Mantería, Calle Mantería 1: valoración gratuita, financiación hipotecaria y compraventa.',
    jsonLd: AGENCY_LD,
  });
  return (
    <>
      <Hero />
      <Latest />
      <MapTeaser />
      <Owners />
      <Services />
      <Simulator />
      <Trust />
      <LabBand />
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
