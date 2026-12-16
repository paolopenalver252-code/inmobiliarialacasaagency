// Potenaris: HERO-INM-003 (foto a pantalla completa con buscador protagonista) · BUS-INM-003 · TAR-INM-002 (variante feature)
// SER-INM-002 (bento de servicios con fotografía) · HIP-INM-001/002 · NAV-INM-001 (cabecera transparente sobre el hero)
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Box, Footprints, Landmark, Mail, MapPin, Paintbrush, Phone, Quote } from 'lucide-react';
import { BY_REF, CATALOG_DATE, PROPERTIES, propertyPath } from '../data/catalog';
import { REVIEWS, REVIEWS_SOURCE, NETWORK, SERVICES, type Service } from '../data/content';
import type { Operation, Property } from '../data/types';
import { SITE, waLink, PHOTO_CREDITS } from '../config/site';
import { sortProperties } from '../lib/search';
import { dateLabel, n0 } from '../lib/format';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { HeroSearch } from '../features/search/HeroSearch';
import { PropertyCard } from '../components/PropertyCard';
import { MortgageSimulator } from '../features/mortgage/MortgageSimulator';
import { MobileContactBar } from '../components/layout';
import { Img, useDepth } from '../components/ui';
import { WALK_TOUR_REFS } from '../three/walk/available';

const sale = PROPERTIES.filter((p) => p.operation === 'venta');
const rent = PROPERTIES.filter((p) => p.operation === 'alquiler');
/** Foto real de un anuncio de la oficina (con su marca de agua original) */
const photo = (p: Property | undefined, i = 0) => p?.images[Math.min(i, p.images.length - 1)]?.large;

/* ───────────────────────── Hero ───────────────────────── */
function Hero() {
  return (
    <section className="relative -mt-[var(--header-h)] flex min-h-[calc(100svh-32px)] flex-col overflow-hidden bg-ink" aria-labelledby="hero-title">
      <img
        src="/img/hero-plaza-mayor-1920.webp"
        srcSet="/img/hero-plaza-mayor-640.webp 640w, /img/hero-plaza-mayor-1280.webp 1280w, /img/hero-plaza-mayor-1920.webp 1920w"
        sizes="100vw"
        alt="Plaza Mayor de Valladolid"
        fetchPriority="high"
        className="hero-settle absolute inset-0 h-full w-full object-cover object-[50%_42%]"
      />
      {/* Velos solo donde hay texto: arriba para la cabecera y abajo-izquierda para el titular */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b1424]/55 via-[#0b1424]/5 to-[#0b1424]/80" aria-hidden />
      <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#0b1424]/45 to-transparent lg:w-2/3" aria-hidden />
      <div className="container-x relative flex flex-1 flex-col justify-end pt-[calc(var(--header-h)+5rem)] pb-6 sm:pb-10">
        <div className="seq-in max-w-[840px] text-white">
          <p className="eyebrow text-white/85" style={{ ['--d' as string]: '0.05s' }}>
            La Casa Agency · Punto Mantería
          </p>
          <h1 id="hero-title" className="mt-5 max-w-[15ch] text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[0.98] font-extrabold tracking-[-0.04em]" style={{ ['--d' as string]: '0.12s' }}>
            Encuentra tu próximo hogar en Valladolid
          </h1>
          <p className="mt-5 max-w-[540px] text-[1.02rem] leading-relaxed text-white/85" style={{ ['--d' as string]: '0.2s' }}>
            Pisos, casas y locales en la ciudad y su entorno, con visitas, valoración y financiación desde nuestra oficina de Calle Mantería.
          </p>
        </div>
        <div className="seq-in mt-9 max-w-[1180px] sm:mt-11" style={{ ['--d' as string]: '0.3s' }}>
          <HeroSearch />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[0.74rem] text-white/75">
          <p className="num flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong className="font-semibold text-white">{sale.length}</strong> en venta
            </span>
            <span aria-hidden className="h-3 w-px bg-white/30" />
            <span>
              <strong className="font-semibold text-white">{rent.length}</strong> en alquiler
            </span>
            <span aria-hidden className="h-3 w-px bg-white/30" />
            <span>Actualizado el {dateLabel(CATALOG_DATE.slice(0, 10))}</span>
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

/** Cabecera de sección común: antetítulo con línea, titular y acción opcional */
function SectionHead({ id, eyebrow, title, lead, action, light }: { id: string; eyebrow: string; title: string; lead?: string; action?: ReactNode; light?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6" data-reveal="up">
      <div className="max-w-2xl">
        <p className={`eyebrow ${light ? 'text-lavender' : ''}`}>{eyebrow}</p>
        <h2 id={id} className={`h-section mt-4 ${light ? 'text-white' : ''}`}>
          {title}
        </h2>
        {lead && <p className={`mt-4 text-[1rem] leading-relaxed ${light ? 'text-white/70' : 'text-muted'}`}>{lead}</p>}
      </div>
      {action}
    </div>
  );
}

/* ───────────────────────── Inmuebles ───────────────────────── */
function Latest() {
  const [op, setOp] = useState<Operation>('venta');
  const items = useMemo(() => sortProperties((op === 'venta' ? sale : rent).filter((p) => p.status === 'disponible'), 'recent').slice(0, 6), [op]);
  const total = op === 'venta' ? sale.length : rent.length;
  return (
    <section className="section-y container-x" aria-labelledby="latest-title">
      <SectionHead
        id="latest-title"
        eyebrow="Recién publicados"
        title="Disponibles ahora en Valladolid"
        action={
          <div className="flex flex-wrap items-center gap-5">
            <div role="tablist" aria-label="Operación" className="flex border border-line p-0.5">
              {(['venta', 'alquiler'] as const).map((k) => (
                <button key={k} role="tab" aria-selected={op === k} onClick={() => setOp(k)} className={`h-9 px-4 text-[0.82rem] font-semibold transition-colors ${op === k ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}>
                  {k === 'venta' ? 'En venta' : 'En alquiler'}
                </button>
              ))}
            </div>
            <Link to={op === 'venta' ? '/comprar' : '/alquilar'} className="group inline-flex items-center gap-2 text-[0.88rem] font-semibold text-ink hover:text-brand">
              Ver los {total} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        }
      />
      <div key={op} className="mt-12 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
        {items.map((p, i) => (
          <div key={p.id}>
            <PropertyCard p={p} variant="feature" eager={i < 3} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── Experiencias 3D ───────────────────────── */
function Experiences() {
  const walks = WALK_TOUR_REFS.map((r) => BY_REF.get(r)).filter((p): p is Property => !!p);
  const tools = [
    { to: '/experiencias#plano', icon: Box, title: 'Plano 3D interactivo', text: 'Gira, haz zoom y recorre la distribución estancia a estancia.' },
    { to: '/experiencias#reformas', icon: Paintbrush, title: 'Simulador de reformas', text: 'Cambia suelos, paredes y cocina y compara el antes y el después.' },
  ];
  return (
    <section className="bg-ink text-white" aria-labelledby="exp-title">
      <div className="container-x grid gap-12 py-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,2fr)] lg:gap-16 lg:py-24">
        <div className="flex flex-col" data-reveal="up">
          <p className="eyebrow text-lavender">Experiencias 3D</p>
          <h2 id="exp-title" className="h-section mt-4 text-white">
            Recorre la vivienda antes de visitarla
          </h2>
          <p className="mt-4 text-[0.98rem] leading-relaxed text-white/70">Paséate en primera persona, mira la distribución en 3D o prueba acabados de reforma desde el móvil.</p>
          <p className="mt-6 border-l-2 border-accent/70 pl-3 text-[0.76rem] leading-relaxed text-white/60">Demostraciones ilustrativas: recreaciones inspiradas en los anuncios, no planos ni presupuestos reales.</p>
          <Link to="/experiencias" className="btn btn-outline-light mt-8 self-start lg:mt-auto">
            Ver todas las experiencias <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2" data-stagger>
          {walks.map((p) => (
            <Link key={p.id} to={`${propertyPath(p)}#visita-virtual`} className="group relative min-h-[280px] overflow-hidden bg-ink-2 lg:row-span-2">
              <Img src={photo(p, 0) ?? ''} alt={`${p.title} · foto del anuncio`} className="absolute inset-0 h-full w-full object-cover transition-[scale] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1424]/90 via-[#0b1424]/20 to-transparent" aria-hidden />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-white px-2 py-1 text-[0.7rem] font-semibold text-brand">
                <Footprints className="size-3.5" aria-hidden /> Recorrido 3D
              </span>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="num text-[0.74rem] font-medium text-white/70">
                  {[`${p.beds} dorm.`, p.area ? `${n0(p.area)} m²` : null, p.location.zone ?? p.location.municipality].filter(Boolean).join(' · ')}
                </p>
                <p className="mt-1 line-clamp-2 font-display text-[1.08rem] leading-snug font-bold">{p.title}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-white">
                  Entrar en la vivienda <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
          {tools.map((t) => (
            <Link key={t.to} to={t.to} className="group flex flex-col justify-between gap-6 border border-white/12 bg-white/[0.04] p-5 transition-colors hover:border-white/30 hover:bg-white/[0.07]">
              <t.icon className="size-6 text-lavender" aria-hidden />
              <div>
                <p className="font-display text-[1.02rem] font-bold">{t.title}</p>
                <p className="mt-1.5 text-[0.82rem] leading-relaxed text-white/65">{t.text}</p>
                <ArrowUpRight className="mt-3 size-4 text-white/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Valoración (propietarios) ───────────────────────── */
function Owners() {
  const depth = useDepth<HTMLDivElement>(0.08);
  return (
    <section className="relative overflow-hidden bg-brand-700 text-white" aria-labelledby="owners-title">
      <div ref={depth} className="relative h-72 overflow-hidden sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[46%]" data-reveal="image">
        <img src="/img/valladolid-aerea-1600.webp" srcSet="/img/valladolid-aerea-800.webp 800w, /img/valladolid-aerea-1600.webp 1600w" sizes="(min-width: 1024px) 46vw, 100vw" alt="Vista aérea de Valladolid con la torre de La Antigua" loading="lazy" className="depth-layer h-full w-full object-cover" />
        <p className="absolute right-2 bottom-2 bg-ink/60 px-1.5 py-0.5 text-[0.64rem] text-white/80">Foto: {PHOTO_CREDITS[1].author} / Unsplash</p>
      </div>
      <div className="container-x relative">
        <div className="py-20 lg:w-[54%] lg:py-28 lg:pr-16">
          <div data-reveal="up">
            <p className="eyebrow text-lavender">Propietarios · valoración gratuita</p>
            <h2 id="owners-title" className="mt-4 max-w-[16ch] text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] font-extrabold tracking-[-0.035em]">
              ¿Cuánto vale tu vivienda en Valladolid?
            </h2>
            <p className="mt-5 max-w-xl text-[1rem] leading-relaxed text-white/75">Te damos un precio razonado con datos reales de tu zona, sin compromiso, y nos encargamos de la venta: fotos, difusión en la red de La Casa Agency, visitas filtradas, negociación y firma.</p>
          </div>
          <ol className="mt-10 grid gap-6 border-t border-white/15 pt-8 sm:grid-cols-3" data-stagger>
            {[
              ['Valoración', 'Visitamos la vivienda y te damos un precio razonado.'],
              ['Plan de venta', 'Precio de salida, reportaje y difusión.'],
              ['Visitas y firma', 'Compradores filtrados y acompañamiento hasta notaría.'],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className="num font-display text-[2rem] leading-none font-extrabold text-lavender/90">0{i + 1}</span>
                <p className="mt-3 text-[0.95rem] font-semibold">{t}</p>
                <p className="mt-1 text-[0.82rem] leading-relaxed text-white/65">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link to="/vender#valoracion" className="btn btn-accent h-12 px-7" onClick={() => track('lead_contact', { from: 'home-valuation' })}>
              Pedir valoración gratuita
            </Link>
            <Link to="/vender#compra-directa" className="group inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-white/90 hover:text-white">
              ¿Necesitas vender ya? Compra directa del grupo <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Servicios (bento con fotografía) ───────────────────────── */
function ServiceLink({ s, className, style, children }: { s: Service; className: string; style?: CSSProperties; children: ReactNode }) {
  return s.href?.startsWith('#') ? (
    <a href={s.href} className={className} style={style}>
      {children}
    </a>
  ) : (
    <Link to={s.href ?? '/servicios'} className={className} style={style}>
      {children}
    </Link>
  );
}

function Scope({ s, light }: { s: Service; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[0.66rem] font-semibold uppercase tracking-[0.14em] ${light ? 'text-white/85' : 'text-muted'}`}>
      <span className={`size-1.5 ${s.scope === 'oficina' ? 'bg-accent' : 'bg-lavender'}`} aria-hidden />
      {s.scope === 'oficina' ? 'Oficina' : 'Grupo La Casa'}
    </span>
  );
}

function Services() {
  const by = (id: string) => SERVICES.find((s) => s.id === id)!;
  // Celdas con foto real: el servicio principal grande y el resto alrededor (SER-INM-002)
  const photoCells: { s: Service; img?: string; cls: string; big?: boolean }[] = [
    { s: by('compraventa'), img: photo(BY_REF.get('LCVA43943'), 1), cls: 'sm:col-span-2 lg:row-span-2', big: true },
    { s: by('alquiler'), img: photo(sortProperties(rent, 'recent')[0]), cls: '' },
    { s: by('valoracion'), img: '/img/valladolid-aerea-800.webp', cls: '' },
    { s: by('reformas'), img: photo(PROPERTIES.find((p) => p.tags.includes('reformado'))), cls: '' },
  ];
  const fin = by('financiacion');
  return (
    <section className="section-y container-x" aria-labelledby="services-title">
      <SectionHead
        id="services-title"
        eyebrow="Servicios"
        title="Comprar, vender o alquilar con una sola oficina"
        action={
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[0.76rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 bg-accent" aria-hidden /> Confirmado por la oficina
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 bg-lavender" aria-hidden /> Del grupo; la oficina confirma cómo se presta
            </span>
          </p>
        }
      />
      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:auto-rows-[minmax(230px,auto)] lg:grid-cols-4" data-stagger>
        {photoCells.map(({ s, img, cls, big }) => (
          <ServiceLink key={s.id} s={s} className={`group relative flex min-h-[240px] flex-col justify-end overflow-hidden bg-ink text-white ${cls}`}>
            {img && <Img src={img} alt="" className="absolute inset-0 h-full w-full object-cover transition-[scale] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105" />}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b1424]/90 via-[#0b1424]/35 to-[#0b1424]/5" aria-hidden />
            <div className={`relative ${big ? 'p-6 sm:p-8' : 'p-5'}`}>
              <Scope s={s} light />
              <p className={`mt-2 font-display font-bold tracking-[-0.02em] ${big ? 'text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight' : 'text-[1.12rem]'}`}>{s.title}</p>
              <p className={`mt-2 max-w-md leading-relaxed text-white/75 ${big ? 'text-[0.92rem]' : 'line-clamp-2 text-[0.8rem]'}`}>{s.text}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold">
                {s.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </div>
          </ServiceLink>
        ))}
        {/* Financiación: el dato verificado hace de recurso gráfico */}
        <ServiceLink s={fin} className="group flex flex-col justify-between gap-6 bg-brand p-5 text-white transition-colors hover:bg-brand-600">
          <Scope s={fin} light />
          <div>
            <p className="num font-display text-[3.4rem] leading-none font-extrabold tracking-[-0.04em]">+16</p>
            <p className="mt-1 text-[0.8rem] text-white/75">entidades bancarias con convenio</p>
          </div>
          <div>
            <p className="font-display text-[1.12rem] font-bold">{fin.title}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold">
              {fin.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </div>
        </ServiceLink>
        {(['patrimonio', 'compra-directa'] as const).map((id) => {
          const s = by(id);
          return (
            <ServiceLink key={id} s={s} className={`group flex flex-col justify-between gap-6 border border-line p-5 transition-colors hover:border-ink/30 sm:col-span-2 ${id === 'compra-directa' ? 'bg-sand' : 'bg-white'}`}>
              <div className="flex items-start justify-between gap-4">
                <Scope s={s} />
                {id === 'patrimonio' ? <Landmark className="size-5 text-brand" aria-hidden /> : <span className="font-display text-[0.8rem] font-bold text-brand">Al contado</span>}
              </div>
              <div>
                <p className="font-display text-[1.12rem] font-bold text-ink group-hover:text-brand">{s.title}</p>
                <p className="mt-1.5 max-w-lg text-[0.82rem] leading-relaxed text-muted">{s.text}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-ink group-hover:text-brand">
                  {s.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </div>
            </ServiceLink>
          );
        })}
      </div>
    </section>
  );
}

/* ───────────────────────── Simulador ───────────────────────── */
function Simulator() {
  return (
    <section id="simulador" className="section-y bg-sand" aria-labelledby="sim-title">
      <div className="container-x">
        <SectionHead
          id="sim-title"
          eyebrow="Financiación"
          title="Calcula tu cuota antes de visitar"
          lead="El departamento financiero de la oficina estudia tu hipoteca con las entidades con las que tiene convenio y con Finanzate, el socio financiero de La Casa Agency."
          action={
            <dl className="grid grid-cols-2 gap-x-10 gap-y-2 border-l border-line pl-6">
              <div>
                <dt className="text-[0.74rem] text-muted">Entidades bancarias</dt>
                <dd className="num font-display text-[2rem] leading-tight font-extrabold text-brand">+16</dd>
              </div>
              <div>
                <dt className="text-[0.74rem] text-muted">Socio financiero</dt>
                <dd className="font-display text-[1.25rem] leading-[1.6] font-bold text-ink">Finanzate</dd>
              </div>
            </dl>
          }
        />
        <div className="mt-10 shadow-[0_30px_60px_-40px_rgb(22_28_40/0.45)]" data-reveal="up">
          <MortgageSimulator />
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Reseñas ───────────────────────── */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

function HomeReviews() {
  const [first, ...rest] = REVIEWS;
  return (
    <section className="section-y container-x" aria-labelledby="reviews-title">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <div data-reveal="up">
          <p className="eyebrow">Reseñas</p>
          <h2 id="reviews-title" className="h-section mt-4">
            Lo que dicen de Punto Mantería
          </h2>
          <figure className="mt-10">
            <Quote className="size-9 text-lavender" aria-hidden />
            <blockquote className="mt-4 font-display text-[clamp(1.25rem,2vw,1.6rem)] leading-[1.4] font-semibold tracking-[-0.015em] text-ink">«{first.text}»</blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              <span className="grid size-11 place-items-center bg-brand text-[0.8rem] font-bold text-white" aria-hidden>
                {initials(first.author)}
              </span>
              <span className="text-[0.88rem] font-semibold text-ink">{first.author}</span>
            </figcaption>
          </figure>
          <a href={REVIEWS_SOURCE} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-1 text-[0.8rem] font-medium text-web hover:underline">
            Reseñas publicadas en la ficha de la oficina en lacasa.net <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </div>
        <ul className="divide-y divide-line border-y border-line" data-stagger>
          {rest.map((r) => (
            <li key={r.author} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-6">
              <span className="grid size-9 place-items-center bg-brand-50 text-[0.72rem] font-bold text-brand" aria-hidden>
                {initials(r.author)}
              </span>
              <div>
                <blockquote className="text-[0.9rem] leading-relaxed text-ink-2">{r.text}</blockquote>
                <p className="mt-2 text-[0.8rem] font-semibold text-ink">{r.author}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── Oficina, red y equipo ───────────────────────── */
const directionsUrl = () => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SITE.address.street}, ${SITE.address.postalCode} ${SITE.address.city}`)}`;

function Office() {
  const stats = [
    [String(NETWORK.since), 'Fundación de la red La Casa Agency'],
    [String(NETWORK.offices.length), `Oficinas en España, con delegaciones en ${NETWORK.abroad.join(' y ')}`],
    ['+60', 'Agencias en la red'],
  ];
  return (
    <section className="border-t border-line bg-sand" aria-labelledby="office-title">
      <div className="container-x section-y grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-20">
        <div data-reveal="up">
          <p className="eyebrow">La oficina</p>
          <h2 id="office-title" className="h-section mt-4">
            Una oficina en el centro, una red detrás
          </h2>
          <p className="lead mt-4">
            Punto Mantería forma parte de La Casa Agency, con oficinas en {NETWORK.offices.slice(0, -1).join(', ')} y {NETWORK.offices.at(-1)} y {NETWORK.agencies}.
          </p>
          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6">
            {stats.map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse justify-end">
                <dt className="mt-2 text-[0.76rem] leading-snug text-muted">{l}</dt>
                <dd className="num font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-extrabold tracking-[-0.03em] text-ink">{n}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.84rem]">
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
        <div className="grid content-start gap-px border border-line bg-line" data-reveal="up">
          <div className="grid gap-6 bg-white p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8">
            <div>
              <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-brand">
                <MapPin className="size-4" aria-hidden /> Oficina Punto Mantería
              </p>
              <p className="mt-3 font-display text-[1.35rem] leading-snug font-bold text-ink">
                {SITE.address.street}
                <br />
                {SITE.address.postalCode} {SITE.address.city}
              </p>
              <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[0.82rem] font-semibold text-web hover:underline">
                Cómo llegar <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
              <p className="mt-3 text-[0.76rem] text-muted">Horario pendiente de confirmar por la oficina. Llámanos para concertar cita.</p>
            </div>
            <div className="grid content-start gap-2 sm:w-56">
              <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'home-office' })} className="btn btn-primary justify-start">
                <Phone className="size-4" aria-hidden /> {SITE.phone}
              </a>
              <a href={waLink('Hola, quería información de La Casa Agency Valladolid.')} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click', { from: 'home-office' })} className="btn btn-wa justify-start">
                WhatsApp
              </a>
              <a href={`mailto:${SITE.email}`} onClick={() => track('email_click', { from: 'home-office' })} className="btn btn-outline justify-start">
                <Mail className="size-4" aria-hidden /> Email
              </a>
              <p className="text-[0.72rem] text-muted">Fijo: {SITE.landline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 sm:px-8">
            <div>
              <p className="font-display text-[1rem] font-bold text-ink">El equipo de Punto Mantería</p>
              <p className="mt-1 max-w-md text-[0.8rem] leading-relaxed text-muted">Compraventa, alquiler, valoración y financiación con atención personal desde la oficina.</p>
            </div>
            <span className="demo-flag">Pendiente: fotos y perfiles del equipo, a confirmar por la oficina</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────── Bloques reutilizados por Nosotros y Contacto (sin cambios de contenido) ───────────── */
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
        <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[0.82rem] font-semibold text-web hover:underline">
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
      <Experiences />
      <Owners />
      <Services />
      <Simulator />
      <HomeReviews />
      <Office />
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
