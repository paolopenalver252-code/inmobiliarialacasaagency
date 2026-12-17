// Personal Shopper inmobiliario: PROPUESTA DE SERVICIO pendiente de validación por la oficina.
// Sin tarifas, plazos ni compromisos comerciales inventados. Formulario en modo demostración.
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Check, Clock, Compass, Handshake, Landmark, MapPin, MessageCircle, MessagesSquare, Phone, Plus, Search } from 'lucide-react';
import { PROPERTIES } from '../data/catalog';
import { SITE, waLink, PHOTO_CREDITS } from '../config/site';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { MobileContactBar } from '../components/layout';
import { ShopperForm } from '../features/leads/ShopperForm';

const sale = PROPERTIES.filter((p) => p.operation === 'venta').length;
const rent = PROPERTIES.filter((p) => p.operation === 'alquiler').length;
const WA = waLink('Hola, me gustaría que me ayudarais a buscar vivienda en Valladolid (Personal Shopper).');

const ADVANTAGES = [
  { icon: Clock, title: 'Ahorras tiempo', text: 'Solo visitas inmuebles que encajan con lo que nos has contado.' },
  { icon: MapPin, title: 'Conocimiento de la zona', text: 'Una oficina en el centro de Valladolid que trabaja la ciudad y la provincia.' },
  { icon: Landmark, title: 'Financiación estudiada', text: 'Departamento financiero con convenio con más de 16 entidades bancarias.' },
  { icon: Handshake, title: 'Alguien de tu lado', text: 'Te acompañamos en la negociación, las arras y la firma.' },
];

const PHASES = [
  { icon: MessagesSquare, title: 'Conocer tus necesidades', text: 'Hablamos de zona, presupuesto, plazos y lo que no puede faltar.' },
  { icon: Search, title: 'Buscar inmuebles', text: 'Filtramos el mercado y te enviamos solo las opciones que encajan.' },
  { icon: CalendarCheck, title: 'Coordinar las visitas', text: 'Organizamos horarios y te acompañamos a ver cada vivienda.' },
  { icon: Handshake, title: 'Acompañarte en la operación', text: 'Oferta, financiación, arras y notaría, paso a paso.' },
];

const FAQ = [
  ['¿Qué es un Personal Shopper inmobiliario?', 'Es un asesor que busca vivienda por ti: entiende lo que necesitas, filtra las opciones, organiza las visitas y te acompaña hasta la firma.'],
  ['¿Cuánto cuesta?', 'Las condiciones y honorarios del servicio los confirma la oficina antes de empezar. Esta página es una propuesta y no publica tarifas.'],
  ['¿Buscáis solo entre vuestros inmuebles?', 'El alcance de la búsqueda lo concretará la oficina al validar el servicio. Hoy publica ' + `${sale} inmuebles en venta y ${rent} en alquiler en Valladolid y provincia.`],
  ['¿Sirve también para alquilar?', 'Sí. En el formulario puedes indicar si quieres comprar o alquilar.'],
  ['¿Me ayudáis con la hipoteca?', 'La oficina tiene un departamento financiero con convenio con más de 16 entidades bancarias, en colaboración con Finanzate.'],
  ['¿Me comprometo a algo al enviar el formulario?', 'No. Solo nos cuentas qué buscas para que la oficina pueda llamarte. En esta demo el formulario valida los datos pero no los envía.'],
];

export default function PersonalShopperPage() {
  useSeo({ title: 'Personal Shopper inmobiliario en Valladolid', description: 'Te ayudamos a encontrar vivienda en Valladolid según tu presupuesto y zona: búsqueda, visitas y acompañamiento hasta la firma. La Casa Agency Punto Mantería.', jsonLd: AGENCY_LD });
  return (
    <>
      {/* ───────── Hero a sangre: foto libre de Unsplash (Jakub Żerdzicki), reflejada para dejar el texto sobre la pared blanca ───────── */}
      <section className="relative isolate flex flex-col overflow-hidden border-b border-line bg-white lg:min-h-[min(82svh,740px)] lg:justify-center" aria-labelledby="ps-title">
        <div className="relative order-2 aspect-[4/3] overflow-hidden sm:aspect-[16/9] lg:absolute lg:inset-0 lg:-z-10 lg:aspect-auto">
          <div className="absolute inset-0 -scale-x-100">
            <img
              src="/img/personal-shopper-1920.webp"
              srcSet="/img/personal-shopper-640.webp 640w, /img/personal-shopper-1280.webp 1280w, /img/personal-shopper-1920.webp 1920w"
              sizes="100vw"
              alt="Mano entregando las llaves de una vivienda en un recibidor luminoso"
              fetchPriority="high"
              className="hero-settle h-full w-full object-cover object-[40%_45%]"
            />
          </div>
          <div className="absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-r from-white/90 via-white/55 to-white/0 lg:block" aria-hidden />
          <p className="absolute right-2 bottom-2 rounded-ui bg-ink/55 px-1.5 py-0.5 text-[0.62rem] text-white/85">
            Foto:{' '}
            <a href={PHOTO_CREDITS[2].url} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {PHOTO_CREDITS[2].author}
            </a>{' '}
            / Unsplash
          </p>
        </div>
        <div className="container-x order-1 w-full py-12 sm:py-16 lg:py-24">
          <div className="seq-in max-w-[560px]">
            <p className="eyebrow" style={{ ['--d' as string]: '0.05s' }}>
              Personal Shopper inmobiliario
            </p>
            <h1 id="ps-title" className="mt-5 max-w-[14ch] text-[clamp(2.4rem,5vw,4.3rem)] leading-[0.98] font-extrabold tracking-[-0.04em] text-ink" style={{ ['--d' as string]: '0.1s' }}>
              Nosotros buscamos. Tú eliges tu casa.
            </h1>
            <p className="mt-6 max-w-[44ch] text-[1.05rem] leading-relaxed text-ink-2" style={{ ['--d' as string]: '0.18s' }}>
              Si todavía no has encontrado la vivienda adecuada, cuéntanos qué necesitas. Buscamos, filtramos y organizamos las visitas por ti en Valladolid y provincia.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3" style={{ ['--d' as string]: '0.26s' }}>
              <a href="#formulario" className="btn btn-accent h-12 px-6">
                Empezar mi búsqueda <ArrowRight className="size-4" aria-hidden />
              </a>
              <a href={WA} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click', { from: 'personal-shopper-hero' })} className="btn btn-outline h-12 bg-white px-5">
                <MessageCircle className="size-4" aria-hidden /> WhatsApp
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ ['--d' as string]: '0.32s' }}>
              <span className="inline-flex items-center gap-2 text-[0.82rem] font-semibold text-ink">
                <Compass className="size-4 text-brand" aria-hidden /> Búsqueda a medida · compra o alquiler
              </span>
              <span className="demo-flag">Propuesta de servicio · pendiente de validación por la oficina</span>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Qué es + ventajas ───────── */}
      <section className="border-t border-line" aria-labelledby="ps-why">
        <div className="container-x section-y grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
          <div data-reveal="up">
            <p className="eyebrow">El servicio</p>
            <h2 id="ps-why" className="h-section mt-4">
              Un asesor que busca vivienda contigo, no un listado más
            </h2>
            <p className="mt-5 max-w-[48ch] text-[1rem] leading-relaxed text-muted">Nos cuentas cómo vives y qué necesitas. Nosotros revisamos el mercado, descartamos lo que no encaja, organizamos las visitas y te acompañamos hasta la firma.</p>
          </div>
          <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2" data-stagger>
            {ADVANTAGES.map((a) => (
              <li key={a.title} className="border-t border-line pt-5">
                <a.icon className="size-6 text-brand" strokeWidth={1.6} aria-hidden />
                <p className="mt-4 font-display text-[1.06rem] font-bold text-ink">{a.title}</p>
                <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">{a.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────── Proceso en cuatro fases ───────── */}
      <section className="bg-sand" aria-labelledby="ps-proc">
        <div className="container-x section-y">
          <div data-reveal="up">
            <p className="eyebrow">Cómo trabajamos</p>
            <h2 id="ps-proc" className="h-section mt-4">
              Cuatro fases, de la primera llamada a la firma
            </h2>
          </div>
          <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:flex lg:items-start lg:gap-0" data-stagger>
            {PHASES.map((p, i) => (
              <Fragment key={p.title}>
                {i > 0 && <li aria-hidden className="mx-5 mt-7 hidden h-px w-8 shrink-0 bg-ink/15 lg:block" />}
                <li className="lg:flex-1">
                  <span className="grid size-14 place-items-center rounded-ui bg-white text-brand">
                    <p.icon className="size-6" strokeWidth={1.6} aria-hidden />
                  </span>
                  <p className="num mt-5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Fase {String(i + 1).padStart(2, '0')}</p>
                  <p className="mt-1 font-display text-[1.08rem] leading-snug font-bold text-ink">{p.title}</p>
                  <p className="mt-2 max-w-[30ch] text-[0.86rem] leading-relaxed text-muted">{p.text}</p>
                </li>
              </Fragment>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Formulario ───────── */}
      <section id="formulario" className="scroll-mt-[calc(var(--header-h)+1rem)]" aria-labelledby="ps-form">
        <div className="container-x section-y grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
          <div data-reveal="up">
            <p className="eyebrow">Búsqueda personalizada</p>
            <h2 id="ps-form" className="h-section mt-4">
              Cuéntanos qué casa buscas
            </h2>
            <p className="mt-5 max-w-[42ch] text-[1rem] leading-relaxed text-muted">Tres pasos rápidos. Con lo que nos digas, la oficina te llama para afinar la búsqueda antes de empezar.</p>
            <ul className="mt-8 grid gap-4 text-[0.88rem] text-ink-2">
              {['Sin compromiso al enviar el formulario', 'Te contactamos por teléfono o correo', 'Condiciones del servicio a confirmar por la oficina'].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded-ui bg-brand-50 text-brand">
                    <Check className="size-3.5" aria-hidden />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'personal-shopper' })} className="mt-8 inline-flex items-center gap-2 text-[0.9rem] font-semibold text-ink hover:text-brand">
              <Phone className="size-4 text-brand" aria-hidden /> ¿Prefieres llamar? {SITE.phone}
            </a>
          </div>
          <div className="rounded-box border border-line bg-white p-5 sm:p-8" data-reveal="up">
            <ShopperForm />
          </div>
        </div>
      </section>

      {/* ───────── Preguntas frecuentes ───────── */}
      <section className="border-t border-line bg-sand" aria-labelledby="ps-faq">
        <div className="container-x section-y grid gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
          <div data-reveal="up">
            <p className="eyebrow">Preguntas frecuentes</p>
            <h2 id="ps-faq" className="h-section mt-4">
              Lo que suele preguntarse
            </h2>
          </div>
          <div className="divide-y divide-ink/10 border-y border-ink/10">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-[1.02rem] font-bold text-ink marker:hidden hover:text-brand">
                  {q}
                  <Plus className="size-5 shrink-0 text-brand transition-transform duration-300 group-open:rotate-45" aria-hidden />
                </summary>
                <p className="max-w-[62ch] pb-5 text-[0.92rem] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── CTA final ───────── */}
      <section className="bg-brand-700 text-white">
        <div className="container-x flex flex-col items-start justify-between gap-8 py-14 lg:flex-row lg:items-center lg:py-16">
          <div>
            <h2 className="font-display text-[clamp(1.6rem,3vw,2.3rem)] leading-tight font-extrabold tracking-[-0.03em]">¿Empezamos a buscar tu casa?</h2>
            <p className="mt-2 text-white/70">Cuéntanos qué necesitas y la oficina te llama.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#formulario" className="btn btn-accent h-12 px-6">
              Empezar mi búsqueda
            </a>
            <Link to="/comprar" className="btn h-12 border border-white/30 px-5 text-white hover:bg-white/10">
              Ver inmuebles publicados
            </Link>
          </div>
        </div>
      </section>
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
