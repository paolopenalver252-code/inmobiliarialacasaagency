// Potenaris: servicios editoriales · índice con foto que cambia al pasar (candidato «servicios lista + foto», Javier Martín,
// adaptado sin dependencias) · composiciones distintas por servicio. Ámbito verificado en SERVICES (oficina / grupo);
// Personal Shopper es una propuesta pendiente de validación. Sin tarifas ni condiciones inventadas.
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Banknote, Building2, Home, Phone } from 'lucide-react';
import { SERVICES, DIRECT_PURCHASE } from '../data/content';
import { BY_REF, PROPERTIES } from '../data/catalog';
import type { Property } from '../data/types';
import { SITE, PHOTO_CREDITS } from '../config/site';
import { sortProperties } from '../lib/search';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { Img } from '../components/ui';
import { MobileContactBar } from '../components/layout';
import { MortgageSimulator } from '../features/mortgage/MortgageSimulator';

const ReformStudio = lazy(() => import('../three/ReformStudio').then((m) => ({ default: m.ReformStudio })));

type Scope = 'oficina' | 'grupo' | 'propuesta';
const SCOPE: Record<Scope, [string, string]> = {
  oficina: ['Oficina Punto Mantería', 'bg-brand'],
  grupo: ['Grupo La Casa Agency', 'bg-lavender'],
  propuesta: ['Propuesta · a validar', 'bg-accent'],
};

const sale = PROPERTIES.filter((p) => p.operation === 'venta');
const rent = PROPERTIES.filter((p) => p.operation === 'alquiler');
const pic = (p: Property | undefined, i = 0) => p?.images[Math.min(i, p.images.length - 1)]?.large;
const by = (id: string) => SERVICES.find((s) => s.id === id)!;

function ScopeTag({ s, light }: { s: Scope; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] ${light ? 'text-white/80' : 'text-muted'}`}>
      <span className={`size-2 rounded-full ${SCOPE[s][1]}`} aria-hidden /> {SCOPE[s][0]}
    </span>
  );
}

function Cta({ to, children, light, primary }: { to: string; children: ReactNode; light?: boolean; primary?: boolean }) {
  const cls = primary ? 'btn btn-accent' : light ? 'btn border border-white/30 text-white hover:bg-white/10' : 'btn btn-outline';
  return to.startsWith('/') ? (
    <Link to={to} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={to} className={cls}>
      {children}
    </a>
  );
}

/* ───────── Índice: lista con foto (Javier Martín) ───────── */
const INDEX: { id: string; title: string; lead: string; scope: Scope; photo?: string }[] = [
  { id: 'compra', title: 'Compra', lead: 'Pisos, casas, locales y terrenos en Valladolid y provincia.', scope: 'oficina', photo: pic(BY_REF.get('LCVA43943'), 1) },
  { id: 'venta', title: 'Venta', lead: 'Publicación, visitas, negociación y firma de tu vivienda.', scope: 'oficina', photo: pic(sortProperties(sale, 'recent')[1]) },
  { id: 'alquiler', title: 'Alquiler', lead: 'Viviendas en alquiler e inquilinos para propietarios.', scope: 'oficina', photo: pic(sortProperties(rent, 'recent')[0]) },
  { id: 'valoracion', title: 'Valoración', lead: 'Precio razonado con datos de la zona, sin compromiso.', scope: 'oficina', photo: '/img/valladolid-aerea-800.webp' },
  { id: 'financiacion', title: 'Financiación', lead: 'Convenio con más de 16 entidades bancarias.', scope: 'oficina', photo: '/img/hero-plaza-mayor-1280.webp' },
  { id: 'reformas', title: 'Reformas', lead: 'Para vender mejor o para entrar a vivir.', scope: 'grupo', photo: pic(PROPERTIES.find((p) => p.tags.includes('reformado'))) },
  { id: 'compra-directa', title: 'Compra directa', lead: 'Venta al contado o adelanto del dinero.', scope: 'grupo', photo: pic(BY_REF.get('LCVA44363'), 3) },
  { id: 'patrimonio', title: 'Gestión patrimonial', lead: 'Para propietarios e inversores.', scope: 'grupo', photo: pic(sortProperties(sale, 'recent')[4]) },
  { id: 'personal-shopper', title: 'Personal Shopper', lead: 'Buscamos la vivienda por ti.', scope: 'propuesta', photo: pic(BY_REF.get('LCVA44363'), 1) },
];

function ServicesIndex() {
  const [active, setActive] = useState(0);
  return (
    <section className="section-y container-x" aria-labelledby="idx-t">
      <div className="flex flex-wrap items-end justify-between gap-6" data-reveal="up">
        <div>
          <p className="eyebrow">Nueve servicios</p>
          <h2 id="idx-t" className="h-section mt-4 max-w-[18ch]">
            Elige por dónde empezar
          </h2>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {(Object.keys(SCOPE) as Scope[]).map((s) => (
            <ScopeTag key={s} s={s} />
          ))}
        </div>
      </div>
      {/* Móvil y tableta: tarjetas con foto */}
      <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:hidden" data-stagger>
        {INDEX.map((s, i) => (
          <li key={s.id} className={i === 0 ? 'col-span-2 sm:col-span-1' : ''}>
            <a href={`#${s.id}`} className="group flex h-full flex-col overflow-hidden rounded-box border border-line bg-white">
              <span className={`relative block overflow-hidden bg-sand-2 ${i === 0 ? 'h-40' : 'h-28'}`}>{s.photo && <Img src={s.photo} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />}</span>
              <span className="p-3.5">
                <span className="block font-display text-[0.98rem] font-bold text-ink group-hover:text-brand">{s.title}</span>
                <span className={`mt-1.5 inline-block size-2 rounded-full ${SCOPE[s.scope][1]}`} aria-label={SCOPE[s.scope][0]} />
              </span>
            </a>
          </li>
        ))}
      </ul>
      {/* Escritorio: foto fija que funde al pasar por cada servicio */}
      <div className="mt-12 hidden gap-16 lg:grid lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="sticky top-[calc(var(--header-h)+2rem)] aspect-[4/5] overflow-hidden rounded-box bg-sand-2">
            {INDEX.map((s, i) => s.photo && <img key={s.id} src={s.photo} alt="" loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-700 ease-[var(--ease-out-expo)] ${i === active ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0'}`} />)}
            <span className="absolute bottom-4 left-4 rounded-box bg-white px-3 py-2 font-display text-[0.86rem] font-bold text-ink">{INDEX[active].title}</span>
          </div>
        </div>
        <ul className="border-t border-line lg:col-span-7">
          {INDEX.map((s, i) => (
            <li key={s.id} className="border-b border-line">
              <a href={`#${s.id}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} className="group grid grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-4 py-6">
                <span className="num pt-1.5 text-[0.8rem] font-semibold text-muted">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className={`block font-display text-[1.6rem] leading-[1.1] font-bold tracking-[-0.02em] transition-colors ${i === active ? 'text-brand' : 'text-ink'}`}>{s.title}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="text-[0.92rem] text-muted">{s.lead}</span>
                    <ScopeTag s={s.scope} />
                  </span>
                </span>
                <ArrowRight className="mt-2 size-5 text-ink/30 transition-[color,transform] duration-300 group-hover:translate-x-1 group-hover:text-brand" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Source({ id, light }: { id: string; light?: boolean }) {
  return <p className={`mt-4 text-[0.7rem] ${light ? 'text-white/45' : 'text-muted'}`}>Fuente: {by(id).source}</p>;
}

export default function ServicesPage() {
  useSeo({ title: 'Servicios inmobiliarios en Valladolid', description: 'Compra, venta, alquiler, valoración gratuita y financiación hipotecaria en la oficina de Valladolid; reformas, gestión patrimonial y compra directa con el grupo La Casa Agency.', jsonLd: AGENCY_LD });
  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="relative isolate flex min-h-[min(78svh,720px)] items-end overflow-hidden bg-ink text-white" aria-labelledby="srv-t">
        <img src="/img/valladolid-aerea-1600.webp" srcSet="/img/valladolid-aerea-800.webp 800w, /img/valladolid-aerea-1600.webp 1600w" sizes="100vw" alt="Vista aérea de Valladolid" className="hero-settle absolute inset-0 -z-10 h-full w-full object-cover object-[50%_60%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b1424]/90 via-[#0b1424]/35 to-[#0b1424]/10" aria-hidden />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1424]/65 via-[#0b1424]/25 to-transparent" aria-hidden />
        <div className="container-x w-full pt-28 pb-14 lg:pb-20">
          <div className="seq-in max-w-[820px]">
            <p className="eyebrow text-white/85" style={{ ['--d' as string]: '0.05s' }}>
              Servicios · La Casa Agency Valladolid
            </p>
            <h1 id="srv-t" className="mt-5 text-[clamp(2.4rem,5.2vw,4.4rem)] leading-[0.98] font-extrabold tracking-[-0.04em]" style={{ ['--d' as string]: '0.12s' }}>
              Comprar, vender o alquilar, con una oficina que se ocupa de todo
            </h1>
            <p className="mt-6 max-w-[52ch] text-[1.05rem] leading-relaxed text-white/80" style={{ ['--d' as string]: '0.2s' }}>
              De la valoración a la hipoteca, desde Calle Mantería y con la red de La Casa Agency detrás. Te decimos quién se ocupa de cada cosa.
            </p>
            <div className="mt-8 flex flex-wrap gap-3" style={{ ['--d' as string]: '0.28s' }}>
              <Cta to="#idx" primary>
                Ver los servicios
              </Cta>
              <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'services-hero' })} className="btn border border-white/30 text-white hover:bg-white/10">
                <Phone className="size-4" aria-hidden /> {SITE.phone}
              </a>
            </div>
          </div>
        </div>
        <p className="absolute right-2 bottom-2 rounded-ui bg-ink/55 px-1.5 py-0.5 text-[0.62rem] text-white/80">Foto: {PHOTO_CREDITS[1].author} / Unsplash</p>
      </section>

      <div id="idx" className="scroll-mt-[var(--header-h)]">
        <ServicesIndex />
      </div>

      {/* ───────── Compra y venta: foto vertical + dos bloques ───────── */}
      <section className="border-t border-line" aria-labelledby="cv-t">
        <div className="container-x section-y grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <figure className="relative lg:col-span-6" data-reveal="image">
            <div className="aspect-[4/5] overflow-hidden rounded-box bg-sand-2 lg:aspect-[5/6]">{INDEX[0].photo && <Img src={INDEX[0].photo} alt="Salón de una vivienda en venta publicada por la oficina" className="h-full w-full object-cover" />}</div>
            <figcaption className="absolute -bottom-6 left-6 rounded-box bg-brand px-5 py-4 text-white lg:left-auto lg:-right-6">
              <span className="num block font-display text-[2.2rem] leading-none font-extrabold">{sale.length}</span>
              <span className="text-[0.78rem] text-white/80">inmuebles en venta hoy</span>
            </figcaption>
          </figure>
          <div className="lg:col-span-6" data-reveal="up">
            <ScopeTag s="oficina" />
            <h2 id="cv-t" className="h-section mt-4">
              Compra y venta, de la primera visita a la notaría
            </h2>
            <div className="mt-10 grid gap-10">
              <div id="compra" className="scroll-mt-28 border-l-2 border-brand pl-6">
                <h3 className="font-display text-[1.25rem] font-bold text-ink">Si compras</h3>
                <p className="mt-2 max-w-[46ch] text-[0.94rem] leading-relaxed text-muted">Pisos, casas, locales y terrenos en Valladolid y provincia. Te enseñamos cada inmueble y te acompañamos en la oferta, la financiación y la firma.</p>
                <div className="mt-5">
                  <Cta to="/comprar">
                    Ver inmuebles en venta <ArrowRight className="size-4" aria-hidden />
                  </Cta>
                </div>
              </div>
              <div id="venta" className="scroll-mt-28 border-l-2 border-line pl-6">
                <h3 className="font-display text-[1.25rem] font-bold text-ink">Si vendes</h3>
                <p className="mt-2 max-w-[46ch] text-[0.94rem] leading-relaxed text-muted">Valoración, fotos, difusión en la red de La Casa Agency, visitas filtradas y negociación de cada oferta contigo.</p>
                <div className="mt-5">
                  <Cta to="/vender">
                    Cómo vendemos tu vivienda <ArrowRight className="size-4" aria-hidden />
                  </Cta>
                </div>
              </div>
            </div>
            <Source id="compraventa" />
          </div>
        </div>
      </section>

      {/* ───────── Alquiler: texto + foto panorámica ───────── */}
      <section id="alquiler" className="scroll-mt-20 bg-sand" aria-labelledby="al-t">
        <div className="container-x section-y grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div data-reveal="up">
            <ScopeTag s="oficina" />
            <h2 id="al-t" className="h-section mt-4">
              Alquiler, para inquilinos y propietarios
            </h2>
            <p className="mt-4 max-w-[46ch] text-[0.98rem] leading-relaxed text-muted">{by('alquiler').text}</p>
            <dl className="mt-8 grid max-w-md grid-cols-2 gap-6 border-t border-ink/10 pt-6">
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Busco piso</dt>
                <dd className="num mt-1 font-display text-[1.9rem] leading-none font-extrabold text-ink">{rent.length}</dd>
                <dd className="mt-1 text-[0.78rem] text-muted">en alquiler ahora</dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Tengo un piso</dt>
                <dd className="mt-1 text-[0.86rem] leading-relaxed text-ink-2">Buscamos y filtramos inquilinos por ti.</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <Cta to="/alquilar" primary>
                Ver alquileres
              </Cta>
              <Cta to="/contacto?asunto=alquiler">Alquilar mi vivienda</Cta>
            </div>
            <Source id="alquiler" />
          </div>
          <div className="aspect-[16/11] overflow-hidden rounded-box bg-sand-2" data-reveal="image">
            {INDEX[2].photo && <Img src={INDEX[2].photo} alt="Vivienda en alquiler publicada por la oficina" className="h-full w-full object-cover transition-transform duration-[1.2s] hover:scale-[1.03]" />}
          </div>
        </div>
      </section>

      {/* ───────── Valoración: banda de marca con pasos ───────── */}
      <section id="valoracion" className="scroll-mt-20 bg-brand-700 text-white" aria-labelledby="va-t">
        <div className="container-x section-y grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end lg:gap-16">
          <div data-reveal="up">
            <ScopeTag s="oficina" light />
            <h2 id="va-t" className="h-section mt-4 text-white">
              ¿Cuánto vale tu casa? Te lo decimos gratis
            </h2>
            <p className="mt-4 max-w-[44ch] text-[0.98rem] leading-relaxed text-white/75">{by('valoracion').text}</p>
            <div className="mt-8">
              <Cta to="/vender#valoracion" primary>
                Pedir valoración gratuita
              </Cta>
            </div>
            <Source id="valoracion" light />
          </div>
          <ol className="grid gap-8 sm:grid-cols-3" data-stagger>
            {[
              ['Visitamos tu vivienda', 'Estado, distribución y extras.'],
              ['Analizamos la zona', 'Ventas y ofertas reales cercanas.'],
              ['Precio razonado', 'Te lo explicamos sin compromiso.'],
            ].map(([t, d], i) => (
              <li key={t} className="border-t border-white/20 pt-5">
                <span className="num font-display text-[2.4rem] leading-none font-extrabold text-lavender">0{i + 1}</span>
                <p className="mt-4 font-display text-[1.02rem] font-bold">{t}</p>
                <p className="mt-1 text-[0.84rem] text-white/65">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Financiación: cifras + calculadora ───────── */}
      <section id="financiacion" className="scroll-mt-20" aria-labelledby="fi-t">
        <div className="container-x section-y grid gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
          <div data-reveal="up">
            <ScopeTag s="oficina" />
            <h2 id="fi-t" className="h-section mt-4">
              Tu hipoteca, estudiada antes de visitar
            </h2>
            <p className="mt-4 max-w-[44ch] text-[0.98rem] leading-relaxed text-muted">{by('financiacion').text}</p>
            <div className="mt-8 flex gap-10 border-t border-line pt-6">
              <div>
                <p className="num font-display text-[2.6rem] leading-none font-extrabold text-brand">+16</p>
                <p className="mt-1.5 text-[0.78rem] text-muted">entidades con convenio</p>
              </div>
              <div>
                <p className="font-display text-[1.6rem] leading-none font-extrabold text-ink">Finanzate</p>
                <p className="mt-2.5 text-[0.78rem] text-muted">socio financiero del grupo</p>
              </div>
            </div>
            <Source id="financiacion" />
          </div>
          <div data-reveal="up">
            <MortgageSimulator compact context="servicios" />
          </div>
        </div>
      </section>

      {/* ───────── Reformas: simulador integrado ───────── */}
      <section id="reformas" className="scroll-mt-20 bg-sand" aria-labelledby="re-t">
        <div className="container-x section-y">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end" data-reveal="up">
            <div>
              <ScopeTag s="grupo" />
              <h2 id="re-t" className="h-section mt-4 max-w-[20ch]">
                Reformas: imagina el después antes de empezar
              </h2>
              <p className="mt-4 max-w-[56ch] text-[0.98rem] leading-relaxed text-muted">{by('reformas').text} Prueba suelos, paredes y cocina en el simulador.</p>
            </div>
            <Cta to="/contacto?asunto=otro">Consultar una reforma</Cta>
          </div>
          <div className="mt-10" data-reveal="up">
            <Suspense fallback={<div className="aspect-[16/9] animate-pulse rounded-box bg-sand-2" />}>
              <ReformStudio />
            </Suspense>
          </div>
          <p className="mt-3 text-[0.72rem] text-muted">Simulación ilustrativa: no es un presupuesto. Fuente del servicio: {by('reformas').source}.</p>
        </div>
      </section>

      {/* ───────── Compra directa y gestión patrimonial (grupo) ───────── */}
      <section className="border-t border-line" aria-label="Servicios del grupo">
        <div className="container-x section-y grid gap-14 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-line">
          <div id="compra-directa" className="scroll-mt-28 lg:pr-14" data-reveal="up">
            <ScopeTag s="grupo" />
            <h2 className="h-section mt-4">¿Necesitas vender ya?</h2>
            <p className="mt-4 max-w-[46ch] text-[0.96rem] leading-relaxed text-muted">{by('compra-directa').text}</p>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2">
              {DIRECT_PURCHASE.options.slice(0, 2).map((o, i) => (
                <li key={o.key} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-ui bg-brand-50 text-brand">{i === 0 ? <Home className="size-5" aria-hidden /> : <Banknote className="size-5" aria-hidden />}</span>
                  <span>
                    <span className="block font-display text-[1rem] font-bold text-ink">{o.title}</span>
                    <span className="mt-0.5 block text-[0.84rem] leading-relaxed text-muted">{o.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.8rem] text-ink-2">Las condiciones se fijan tras estudiar la vivienda.</p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <Cta to="/vender#compra-directa">Solicitar estudio de compra</Cta>
              <a href={DIRECT_PURCHASE.source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[0.84rem] font-semibold text-web hover:underline">
                Condiciones en lacasa.net <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            </div>
          </div>
          <div id="patrimonio" className="scroll-mt-28 lg:pl-14" data-reveal="up">
            <ScopeTag s="grupo" />
            <h2 className="h-section mt-4">Gestión patrimonial</h2>
            <div className="mt-6 aspect-[16/9] overflow-hidden rounded-box bg-sand-2">{INDEX[7].photo && <Img src={INDEX[7].photo} alt="Inmueble publicado por la oficina" className="h-full w-full object-cover" />}</div>
            <p className="mt-6 max-w-[46ch] text-[0.96rem] leading-relaxed text-muted">{by('patrimonio').text} La oficina confirmará el alcance en Valladolid.</p>
            <div className="mt-6 flex items-center gap-3">
              <Building2 className="size-5 text-brand" aria-hidden />
              <Link to="/contacto?asunto=patrimonio" className="group inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-ink hover:text-brand">
                Consultar gestión patrimonial <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Personal Shopper (propuesta) ───────── */}
      <section id="personal-shopper" className="scroll-mt-20 bg-ink text-white" aria-labelledby="ps-t">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[300px] overflow-hidden lg:min-h-[480px]" data-reveal="image">
            {INDEX[8].photo && <Img src={INDEX[8].photo} alt="Salón de una vivienda publicada por la oficina" className="absolute inset-0 h-full w-full object-cover" />}
          </div>
          <div className="flex flex-col justify-center px-5 py-14 sm:px-10 lg:px-16" data-reveal="up">
            <ScopeTag s="propuesta" light />
            <h2 id="ps-t" className="h-section mt-4 max-w-[16ch] text-white">
              ¿Aún no has encontrado tu casa?
            </h2>
            <p className="mt-4 max-w-[44ch] text-[0.98rem] leading-relaxed text-white/70">Con el Personal Shopper inmobiliario nos cuentas qué buscas y nosotros filtramos, organizamos las visitas y te acompañamos hasta la firma.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Cta to="/personal-shopper" primary>
                Conocer el servicio
              </Cta>
              <Cta to="/personal-shopper#formulario" light>
                Empezar mi búsqueda
              </Cta>
            </div>
            <p className="mt-5 text-[0.72rem] text-white/45">Propuesta de servicio pendiente de validación por la oficina.</p>
          </div>
        </div>
      </section>

      {/* ───────── Cierre ───────── */}
      <section className="container-x flex flex-col items-start justify-between gap-6 py-14 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-[clamp(1.4rem,2.4vw,1.9rem)] leading-tight font-extrabold tracking-[-0.03em] text-ink">¿No sabes por dónde empezar?</p>
          <p className="mt-1.5 text-[0.95rem] text-muted">Llama a la oficina o pásate por {SITE.address.street}.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'services' })} className="btn btn-primary">
            <Phone className="size-4" aria-hidden /> {SITE.phone}
          </a>
          <Cta to="/contacto">Escribir a la oficina</Cta>
        </div>
      </section>
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
