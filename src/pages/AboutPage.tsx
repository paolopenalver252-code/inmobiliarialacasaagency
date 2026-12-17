// Nosotros: oficina de Valladolid, red, método de trabajo, equipo, reseñas verificables y ubicación.
// Sin empleados, valoraciones ni cifras inventadas: las cifras salen de NETWORK/SERVICES (lacasa.net).
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarCheck, Handshake, HeartHandshake, Home, Landmark, ListFilter, MapPin, MessagesSquare, Phone, Quote, UserRound } from 'lucide-react';
import { NETWORK, REVIEWS, REVIEWS_RATING, REVIEWS_SOURCE, TEAM, type Agent } from '../data/content';
import { BY_REF } from '../data/catalog';
import { SITE, PHOTO_CREDITS } from '../config/site';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { Img, Stars } from '../components/ui';
import { MobileContactBar } from '../components/layout';
import { OfficeCard, OfficeMap } from '../features/office/Office';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/* ───────── Cabecera: texto jerarquizado + composición fotográfica ───────── */
function Intro() {
  return (
    <section className="container-x grid items-center gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:py-20">
      <div className="seq-in">
        <p className="eyebrow" style={{ ['--d' as string]: '0.05s' }}>
          Nosotros · Valladolid
        </p>
        <h1 className="mt-5 max-w-[14ch] text-[clamp(2.3rem,4.6vw,3.9rem)] leading-[1] font-extrabold tracking-[-0.04em] text-ink" style={{ ['--d' as string]: '0.1s' }}>
          Tu inmobiliaria en el centro de Valladolid
        </h1>
        <p className="mt-6 max-w-[46ch] text-[1.05rem] leading-relaxed text-muted" style={{ ['--d' as string]: '0.18s' }}>
          {SITE.legalName} es la oficina de La Casa Agency en Calle Mantería: compraventa, alquiler, valoración y financiación con el respaldo de una red fundada en {NETWORK.since}.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3" style={{ ['--d' as string]: '0.26s' }}>
          <Link to="/contacto" className="btn btn-accent h-12 px-6">
            Hablar con la oficina
          </Link>
          <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'about-hero' })} className="btn btn-outline h-12 px-5">
            <Phone className="size-4" aria-hidden /> {SITE.phone}
          </a>
        </div>
      </div>
      {/* Composición: Plaza Mayor protagonista, vista aérea superpuesta y la oficina como sello */}
      <div className="relative pb-10 pl-0 sm:pl-14 lg:pb-14" data-reveal="up">
        <div className="rounded-box relative aspect-[4/3] overflow-hidden bg-sand-2 sm:aspect-[5/4]">
          <img src="/img/hero-plaza-mayor-1280.webp" srcSet="/img/hero-plaza-mayor-640.webp 640w, /img/hero-plaza-mayor-1280.webp 1280w" sizes="(min-width: 1024px) 45vw, 100vw" alt="Plaza Mayor de Valladolid" className="hero-settle h-full w-full object-cover" />
        </div>
        <div className="rounded-box absolute bottom-0 left-0 hidden w-[42%] border-[6px] border-white shadow-[0_24px_50px_-28px_rgb(22_28_40/0.6)] sm:block">
          <img src="/img/valladolid-aerea-800.webp" alt="Vista aérea de Valladolid" loading="lazy" className="rounded-box aspect-[4/3] w-full object-cover" />
        </div>
        <div className="rounded-box absolute right-4 bottom-4 flex items-center gap-3 bg-white px-4 py-3 shadow-[0_18px_40px_-22px_rgb(22_28_40/0.55)] sm:right-6 sm:bottom-6 lg:bottom-10">
          <span className="rounded-ui grid size-10 place-items-center bg-brand text-white">
            <MapPin className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted">Oficina</span>
            <span className="block font-display text-[0.98rem] font-bold text-ink">{SITE.address.street}</span>
          </span>
        </div>
        <p className="absolute top-2 right-2 bg-ink/55 px-1.5 py-0.5 text-[0.62rem] text-white/85">Fotos: {PHOTO_CREDITS[0].author} / Unsplash</p>
      </div>
    </section>
  );
}

/* ───────── Cifras y señas de confianza (solo datos publicados) ───────── */
function Trust() {
  const items: { big?: string; icon?: typeof Home; title: string; text: string }[] = [
    { big: '+60', title: 'Agencias en la red', text: `${NETWORK.offices.length} oficinas y delegaciones en ${NETWORK.abroad.join(' y ')}` },
    { big: String(NETWORK.since), title: 'Desde', text: 'Año de fundación de La Casa Agency' },
    { icon: Home, title: 'Compra, venta y alquiler', text: 'Pisos, casas, locales y terrenos' },
    { icon: MapPin, title: 'Calle Mantería, 1', text: 'Oficina física en el centro' },
    { icon: Landmark, title: 'Financiación y valoración', text: 'Más de 16 entidades · valoración gratuita' },
  ];
  return (
    <section className="border-y border-line bg-white" aria-label="La Casa Agency en cifras">
      <ul className="container-x grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-5 lg:divide-x" data-stagger>
        {items.map((it) => (
          <li key={it.title} className="flex flex-col gap-2 py-8 lg:px-7 lg:first:pl-0">
            {it.big ? (
              <span className="num font-display text-[2.6rem] leading-none font-extrabold tracking-[-0.04em] text-brand">{it.big}</span>
            ) : (
              it.icon && <it.icon className="size-7 text-brand" strokeWidth={1.6} aria-hidden />
            )}
            <span className="mt-1 font-display text-[0.98rem] font-bold text-ink">{it.title}</span>
            <span className="text-[0.8rem] leading-snug text-muted">{it.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────── Cómo trabajamos ───────── */
const STEPS = [
  { icon: MessagesSquare, title: 'Escuchamos lo que buscas', text: 'Zona, presupuesto, plazos y lo que no puede faltar.' },
  { icon: ListFilter, title: 'Seleccionamos opciones', text: 'Solo inmuebles que encajan, con la información clara.' },
  { icon: CalendarCheck, title: 'Coordinamos las visitas', text: 'Organizamos horarios y te acompañamos en cada una.' },
  { icon: Handshake, title: 'Te acompañamos hasta el cierre', text: 'Negociación, financiación y firma en notaría.' },
];

function Method() {
  return (
    <section className="section-y bg-sand" aria-labelledby="method-title">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-6" data-reveal="up">
          <div className="max-w-2xl">
            <p className="eyebrow">Cómo trabajamos</p>
            <h2 id="method-title" className="h-section mt-4">
              Un proceso claro, de la primera llamada a la firma
            </h2>
          </div>
          <Link to="/contacto" className="group inline-flex items-center gap-2 text-[0.88rem] font-semibold text-ink hover:text-brand">
            Empezar ahora <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
        <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8" data-stagger>
          {/* Línea de recorrido entre pasos (escritorio) */}
          <span aria-hidden className="absolute top-6 right-[12%] left-[3%] hidden h-px bg-gradient-to-r from-brand/50 via-brand/25 to-transparent lg:block" />
          {STEPS.map((s, i) => (
            <li key={s.title} className="group relative">
              <div className="flex items-center gap-4">
                <span className="rounded-ui relative grid size-12 place-items-center bg-white text-brand shadow-[0_10px_24px_-14px_rgb(29_78_155/0.6)] ring-1 ring-line transition-colors duration-300 group-hover:bg-brand group-hover:text-white">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <span className="num relative bg-sand px-2 font-display text-[0.8rem] font-bold tracking-[0.14em] text-muted">0{i + 1}</span>
              </div>
              <p className="mt-5 font-display text-[1.12rem] leading-snug font-bold text-ink">{s.title}</p>
              <p className="mt-2 max-w-[30ch] text-[0.86rem] leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────── Equipo: atención personal (tarjetas listas para cuando haya datos) ───────── */
function AgentCard({ a }: { a: Agent }) {
  return (
    <article className="group bg-white">
      <div className="rounded-box aspect-[4/5] overflow-hidden bg-sand-2">
        {a.photo ? <Img src={a.photo} alt={a.name} className="h-full w-full object-cover transition-[scale] duration-700 group-hover:scale-[1.03]" /> : <UserRound className="m-auto mt-[35%] size-14 text-agency" aria-hidden />}
      </div>
      <div className="p-4">
        <p className="font-display text-[1rem] font-bold text-ink">{a.name}</p>
        <p className="text-[0.8rem] text-muted">{a.role}</p>
        {a.specialty && <p className="mt-2 text-[0.78rem] text-ink-2">{a.specialty}</p>}
      </div>
    </article>
  );
}

function Team() {
  const quote = REVIEWS.find((r) => r.author === 'Brian Colina') ?? REVIEWS[0];
  const img = BY_REF.get('LCVA43943')?.images[2]?.large;
  const promises = [
    { icon: HeartHandshake, title: 'Trato cercano', text: 'Te atendemos en la oficina, por teléfono o por WhatsApp.' },
    { icon: CalendarCheck, title: 'Visitas acompañadas', text: 'Coordinamos horarios y resolvemos dudas sobre el terreno.' },
    { icon: Handshake, title: 'Hasta la firma', text: 'Negociación, financiación y notaría, paso a paso.' },
  ];
  return (
    <section className="section-y container-x" aria-labelledby="team-title">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
        <div data-reveal="up">
          <p className="eyebrow">El equipo</p>
          <h2 id="team-title" className="h-section mt-4">
            Atención personal, de principio a fin
          </h2>
          <ul className="mt-9 grid gap-6">
            {promises.map((p) => (
              <li key={p.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                <span className="rounded-ui grid size-11 place-items-center bg-brand-50 text-brand">
                  <p.icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-display text-[1rem] font-bold text-ink">{p.title}</span>
                  <span className="mt-0.5 block text-[0.86rem] leading-relaxed text-muted">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        {TEAM.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3" data-stagger>
            {TEAM.map((a) => (
              <AgentCard key={a.name} a={a} />
            ))}
          </div>
        ) : (
          // Sin datos confirmados del equipo: imagen de inmueble real + reseña literal que habla del acompañamiento
          <figure className="relative" data-reveal="image">
            <div className="rounded-box aspect-[4/3] overflow-hidden bg-sand-2 lg:aspect-[5/4]">{img && <Img src={img} alt="Salón de un inmueble publicado por la oficina" className="h-full w-full object-cover" />}</div>
            <blockquote className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-[#0b1424]/90 via-[#0b1424]/60 to-transparent p-6 pt-20 text-white sm:left-auto sm:max-w-[78%] sm:p-8 sm:pt-24">
              <Quote className="size-6 text-lavender" aria-hidden />
              <p className="mt-3 font-display text-[1.15rem] leading-snug font-semibold">«{quote.text.replace(/^\[…\]\s*/, '')}»</p>
              <footer className="mt-3 text-[0.8rem] text-white/75">{quote.author} · reseña publicada</footer>
            </blockquote>
          </figure>
        )}
      </div>
    </section>
  );
}

/* ───────── Reseñas con presencia (sin notas inventadas: solo las publicadas) ───────── */
function ReviewsWall() {
  const cols = [REVIEWS.filter((_, i) => i % 2 === 0), REVIEWS.filter((_, i) => i % 2 === 1)];
  return (
    <section className="bg-brand-700 text-white" aria-labelledby="rev-title">
      <div className="container-x section-y grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-16">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start" data-reveal="up">
          <p className="eyebrow text-lavender">Reseñas</p>
          <h2 id="rev-title" className="h-section mt-4 text-white">
            Lo que destacan quienes ya han pasado por la oficina
          </h2>
          <div className="mt-8 border-t border-white/15 pt-6">
            <div className="flex items-center gap-4">
              <p className="num font-display text-[3rem] leading-none font-extrabold">{REVIEWS_RATING.average.toFixed(1).replace('.', ',')}</p>
              <Stars value={REVIEWS_RATING.average} max={REVIEWS_RATING.max} className="size-5" />
            </div>
            <p className="mt-3 max-w-[30ch] text-[0.84rem] leading-relaxed text-white/70">{REVIEWS_RATING.count} reseñas publicadas en la ficha oficial de Punto Mantería, reproducidas literalmente.</p>
            <a href={REVIEWS_SOURCE} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1 text-[0.82rem] font-semibold text-white hover:underline">
              Verlas en lacasa.net <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {cols.map((col, c) => (
            <ul key={c} className={`grid content-start gap-5 ${c === 1 ? 'sm:mt-14' : ''}`} data-stagger>
              {col.map((r) => (
                <li key={r.author} className="rounded-box bg-white/[0.06] p-6 ring-1 ring-white/10 transition-colors hover:bg-white/[0.09]">
                  <Quote className="size-5 text-lavender" aria-hidden />
                  <blockquote className="mt-3 text-[0.94rem] leading-relaxed text-white/90">{r.text}</blockquote>
                  <p className="mt-5 flex items-center gap-3 text-[0.82rem] font-semibold">
                    <span className="rounded-ui grid size-8 place-items-center bg-white text-[0.7rem] font-bold text-brand" aria-hidden>
                      {initials(r.author)}
                    </span>
                    {r.author}
                  </p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────── Ubicación: mapa con la tarjeta de la oficina integrada ───────── */
function Location() {
  return (
    <section className="section-y container-x" aria-labelledby="loc-title">
      <div className="flex flex-wrap items-end justify-between gap-6" data-reveal="up">
        <div>
          <p className="eyebrow">Dónde estamos</p>
          <h2 id="loc-title" className="h-section mt-4">
            Ven a vernos a Calle Mantería
          </h2>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.82rem]">
          {[
            [SITE.links.company, 'La empresa'],
            [SITE.links.blog, 'Blog'],
            [SITE.links.magazine, 'Revista Valladolid'],
            [SITE.links.instagram, 'Instagram'],
            [SITE.links.linkedin, 'LinkedIn'],
          ].map(([href, label]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ink-2 hover:text-brand">
                {label} <ArrowUpRight className="size-3.5 text-muted" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-10 lg:min-h-[500px]">
        <OfficeMap className="h-[320px] border border-line sm:h-[400px] lg:absolute lg:inset-0 lg:h-auto" />
        <OfficeCard from="about" className="relative z-[500] -mt-10 mx-3 sm:mx-6 lg:absolute lg:top-8 lg:left-8 lg:m-0 lg:w-[380px]" />
      </div>
    </section>
  );
}

export default function AboutPage() {
  useSeo({ title: 'Nosotros · Oficina Punto Mantería', description: 'La Casa Agency Punto Mantería, Calle Mantería 1, Valladolid. Parte de la red La Casa Agency, fundada en 2009.', jsonLd: AGENCY_LD });
  return (
    <>
      <Intro />
      <Trust />
      <Method />
      <Team />
      <ReviewsWall />
      <Location />
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
