// Captación de propietarios: valoración gratuita (oficina) y compra directa (grupo), diferenciadas
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Banknote, Check, Handshake, Home, KeyRound, Megaphone } from 'lucide-react';
import { DIRECT_PURCHASE } from '../data/content';
import { SITE } from '../config/site';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { LeadForm } from '../features/leads/LeadForm';
import { MobileContactBar } from '../components/layout';
import { useDepth } from '../components/ui';

// Los seis pasos del proceso agrupados en tres fases (mismo contenido, más compacto)
const PHASES = [
  {
    icon: Home,
    title: 'Valoración y plan de venta',
    text: 'Visitamos tu vivienda y te damos un precio razonado con ventas y ofertas de la zona, sin compromiso. Acordamos precio de salida, documentación, fotos y descripción.',
    steps: ['Valoración gratuita', 'Plan de venta'],
  },
  {
    icon: Megaphone,
    title: 'Difusión y visitas',
    text: 'Publicamos en lacasa.net, la red de La Casa Agency y los portales. Filtramos compradores, enseñamos la vivienda y negociamos contigo cada oferta.',
    steps: ['Difusión', 'Visitas y negociación'],
  },
  {
    icon: Handshake,
    title: 'Financiación y firma',
    text: 'El departamento financiero ayuda al comprador con su hipoteca, lo que da seguridad a la operación. Arras, documentación y firma en notaría.',
    steps: ['Financiación del comprador', 'Hasta la notaría'],
  },
];

// Modalidades de venta: intermediación de la oficina frente a las opciones A y B del grupo
const [optA, optB] = DIRECT_PURCHASE.options;
const MODES = [
  {
    icon: KeyRound,
    tag: 'Oficina · intermediación',
    office: true,
    title: 'Venta con la oficina',
    text: 'Buscamos comprador y comercializamos tu vivienda, también en la red de agencias La Casa Agency.',
    facts: [
      ['Quién compra', 'Un comprador particular que encontramos'],
      ['Quién lo gestiona', 'Oficina Punto Mantería'],
      ['Condiciones', 'Precio de mercado acordado contigo'],
    ],
  },
  {
    icon: Home,
    tag: `Grupo · opción ${optA.key}`,
    office: false,
    title: optA.title,
    text: optA.text,
    facts: [
      ['Quién compra', 'La Casa Agency'],
      ['Quién lo gestiona', 'El grupo, con la oficina como contacto'],
      ['Condiciones', 'Se fijan tras estudiar la vivienda'],
    ],
  },
  {
    icon: Banknote,
    tag: `Grupo · opción ${optB.key}`,
    office: false,
    title: optB.title,
    text: optB.text,
    facts: [
      ['Quién compra', 'Un comprador particular; el grupo adelanta el dinero'],
      ['Quién lo gestiona', 'El grupo, con la oficina como contacto'],
      ['Condiciones', 'Se fijan tras estudiar la vivienda'],
    ],
  },
];

export default function SellPage() {
  useSeo({ title: 'Vender mi piso en Valladolid · Valoración gratuita', description: 'Valoración gratuita de tu vivienda en Valladolid y venta con La Casa Agency Punto Mantería. También compra directa al contado a través del grupo.', jsonLd: AGENCY_LD });
  const depth = useDepth<HTMLDivElement>(0.06);
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div ref={depth} className="absolute inset-0 opacity-35" aria-hidden>
          <img src="/img/valladolid-aerea-1600.webp" alt="" className="depth-layer h-full w-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-ink/55" aria-hidden />
        <div className="container-x relative grid gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_460px] lg:py-20">
          <div className="seq-in self-center">
            <p className="text-[0.74rem] font-semibold tracking-[0.18em] text-white/80 uppercase">Propietarios · Valladolid</p>
            <h1 className="mt-3 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] font-semibold tracking-[-0.02em]">Vende tu vivienda con una oficina que conoce Valladolid</h1>
            <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-white/85">Empieza por saber cuánto vale. Te damos una valoración gratuita y razonada, y te explicamos cómo la venderíamos.</p>
            <ul className="mt-6 space-y-2 text-[0.9rem] text-white/90">
              {['Valoración gratuita y sin compromiso', 'Difusión en la red de La Casa Agency', 'Compradores con financiación estudiada'].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <Check className="size-4 text-lavender" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div id="valoracion" className="rounded-box scroll-mt-24 bg-white p-5 text-ink sm:p-7">
            <h2 className="h-sub">Valoración gratuita</h2>
            <p className="mt-1 text-[0.82rem] text-muted">Te llamamos para concertar la visita de valoración.</p>
            <div className="mt-5">
              <LeadForm
                kind="valoracion"
                showMessage={false}
                extra={[
                  { name: 'direccion', label: 'Dirección o zona de la vivienda', required: true, placeholder: 'Calle, barrio o municipio' },
                  { name: 'tipo', label: 'Tipo', type: 'select', options: ['Piso', 'Ático o dúplex', 'Casa o chalet', 'Local', 'Terreno'], half: true },
                  { name: 'm2', label: 'Superficie (m²)', type: 'number', half: true },
                  { name: 'estado', label: 'Estado', type: 'select', options: ['Para entrar a vivir', 'Necesita reforma', 'Reformado recientemente'], half: true },
                  { name: 'plazo', label: '¿Cuándo quieres vender?', type: 'select', options: ['Cuanto antes', 'En 3–6 meses', 'Solo quiero saber el precio'], half: true },
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-16 lg:py-24" aria-labelledby="proc-t">
        <div data-reveal="up">
          <p className="eyebrow">Cómo trabajamos</p>
          <h2 id="proc-t" className="h-section mt-4">
            Un proceso de venta claro, de la valoración a la notaría
          </h2>
        </div>
        <ol className="mt-12 flex flex-col gap-10 lg:mt-14 lg:flex-row lg:items-start lg:gap-0" data-stagger>
          {PHASES.map((p, i) => (
            <Fragment key={p.title}>
              {i > 0 && <li aria-hidden className="mx-6 mt-7 hidden h-px w-10 shrink-0 bg-line xl:mx-8 xl:w-14 lg:block" />}
              <li className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] gap-5">
                <span className="rounded-ui grid size-14 place-items-center bg-brand-50 text-brand">
                  <p.icon className="size-6" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <p className="num text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Fase {String(i + 1).padStart(2, '0')}</p>
                  <h3 className="mt-1 font-display text-[1.12rem] leading-snug font-bold text-ink">{p.title}</h3>
                  <p className="mt-2 max-w-[44ch] text-[0.86rem] leading-relaxed text-muted">{p.text}</p>
                  <ul className="mt-4 grid gap-1.5">
                    {p.steps.map((s) => (
                      <li key={s} className="flex items-center gap-2 text-[0.8rem] font-medium text-ink-2">
                        <Check className="size-3.5 shrink-0 text-brand" aria-hidden /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            </Fragment>
          ))}
        </ol>
      </section>

      <section id="compra-directa" className="scroll-mt-20 border-t border-line bg-sand" aria-labelledby="cd-t">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-20">
          <div className="flex flex-col">
            <div data-reveal="up">
              <p className="eyebrow">Servicios del grupo La Casa Agency</p>
              <h2 id="cd-t" className="h-section mt-4 max-w-[20ch]">
                ¿Necesitas vender ya? Elige cómo hacerlo
              </h2>
              <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
                La oficina vende tu vivienda a un comprador particular. Si necesitas liquidez o plazos cortos, el grupo ofrece «{DIRECT_PURCHASE.claim.toLowerCase()}», una operación distinta.
              </p>
            </div>

            <ul className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8" data-stagger>
              {MODES.map((m) => (
                <li key={m.title} className="flex flex-col">
                  <span className="rounded-ui grid size-12 place-items-center bg-white text-brand">
                    <m.icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
                  </span>
                  <p className={`mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] ${m.office ? 'text-brand' : 'text-muted'}`}>{m.tag}</p>
                  <h3 className="mt-1 font-display text-[1.08rem] font-bold text-ink">{m.title}</h3>
                  <p className="mt-1.5 text-[0.84rem] leading-relaxed text-muted">{m.text}</p>
                  <dl className="mt-5 grid gap-3 border-t border-ink/10 pt-4 text-[0.8rem]">
                    {m.facts.map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[0.66rem] font-bold uppercase tracking-[0.12em] text-ink">{k}</dt>
                        <dd className="mt-0.5 text-ink-2">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
            <a href={DIRECT_PURCHASE.source} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-1 self-start text-[0.84rem] font-semibold text-web hover:underline">
              Condiciones en lacasa.net <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </div>
          <div className="rounded-box self-start border border-line bg-white p-5 sm:p-7">
            <h3 className="h-sub">Solicitar estudio de compra</h3>
            <p className="mt-1 text-[0.82rem] text-muted">{DIRECT_PURCHASE.response}, según el grupo.</p>
            <div className="mt-5">
              <LeadForm kind="compra-directa" showMessage={false} extra={[{ name: 'direccion', label: 'Dirección o zona', required: true }, { name: 'opcion', label: 'Me interesa', type: 'select', options: DIRECT_PURCHASE.options.map((o) => `Opción ${o.key}: ${o.title}`) }]} />
            </div>
          </div>
        </div>
      </section>

      <section className="container-x flex flex-col items-start justify-between gap-4 py-12 sm:flex-row sm:items-center">
        <p className="max-w-xl text-[0.95rem] text-ink-2">¿Prefieres hablarlo? Llama a la oficina o pásate por {SITE.address.street}.</p>
        <div className="flex gap-2">
          <a href={SITE.phoneHref} className="btn btn-primary">
            {SITE.phone}
          </a>
          <Link to="/contacto?asunto=venta" className="btn btn-outline">
            Escribirnos
          </Link>
        </div>
      </section>
      <div className="h-16 md:hidden" />
      <MobileContactBar text="Hola, quiero vender mi vivienda y me gustaría una valoración." />
    </>
  );
}
