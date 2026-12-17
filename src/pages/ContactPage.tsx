// Contacto: motivos rápidos, formulario en dos modos (reservar visita / pedir información),
// Personal Shopper y tarjeta de la oficina con mapa. EN LA DEMO LOS FORMULARIOS NO ENVÍAN DATOS.
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Banknote, CalendarCheck, Clock, Home, KeyRound, MapPin, MessageCircle, MessageSquareText, Phone, Search, Tag } from 'lucide-react';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { track } from '../lib/analytics';
import { LeadForm, todayIso, type ExtraField } from '../features/leads/LeadForm';
import { OfficeCard, OfficeMap } from '../features/office/Office';
import { BY_REF, PROPERTIES } from '../data/catalog';
import { SITE, waLink } from '../config/site';
import { Img } from '../components/ui';
import { MobileContactBar } from '../components/layout';

const SUBJECTS: Record<string, string> = {
  compra: 'Quiero comprar una vivienda',
  busqueda: 'Quiero que me busquéis un inmueble',
  financiacion: 'Financiación hipotecaria',
  venta: 'Quiero vender mi vivienda',
  alquiler: 'Alquiler',
  patrimonio: 'Gestión patrimonial',
  favoritos: 'Visitar mis inmuebles favoritos',
  otro: 'Otra consulta',
};

type Mode = 'visita' | 'info';
const MOTIVES: { id: string; label: string; text: string; icon: typeof Home; mode: Mode; asunto?: string }[] = [
  { id: 'compra', label: 'Comprar', text: 'Encuentra tu vivienda', icon: Home, mode: 'info', asunto: 'compra' },
  { id: 'alquiler', label: 'Alquilar', text: 'Pisos y casas en alquiler', icon: KeyRound, mode: 'info', asunto: 'alquiler' },
  { id: 'venta', label: 'Vender', text: 'Valoración sin compromiso', icon: Tag, mode: 'info', asunto: 'venta' },
  { id: 'visita', label: 'Reservar visita', text: 'Elige día y franja', icon: CalendarCheck, mode: 'visita' },
  { id: 'financiacion', label: 'Financiación', text: 'Estudio de tu hipoteca', icon: Banknote, mode: 'info', asunto: 'financiacion' },
  { id: 'busqueda', label: 'Personal shopper', text: 'Te lo buscamos', icon: Search, mode: 'info', asunto: 'busqueda' },
];

const UNSURE = 'Aún no lo sé: recomendadme opciones';
const propOption = (ref: string) => {
  const p = BY_REF.get(ref);
  return p ? `${p.ref} · ${p.title}` : '';
};

export default function ContactPage() {
  const [sp, setSp] = useSearchParams();
  const formRef = useRef<HTMLDivElement>(null);
  const asunto = SUBJECTS[sp.get('asunto') ?? ''] ? sp.get('asunto')! : '';
  const refs = (sp.get('ref') ?? '')
    .split(',')
    .map((r) => r.trim().toUpperCase())
    .filter((r) => BY_REF.has(r))
    .slice(0, 10);
  // Sin asunto, la pestaña por defecto es reservar visita (la conversión principal)
  const mode: Mode = sp.get('modo') === 'info' || (asunto && sp.get('modo') !== 'visita') ? 'info' : 'visita';
  const active = mode === 'visita' ? 'visita' : asunto;

  useSeo({ title: 'Contacto · Oficina de Valladolid', description: 'Contacta con La Casa Agency Punto Mantería: Calle Mantería 1, Valladolid. Reserva una visita o pide información. Teléfono 622 43 36 04.', jsonLd: AGENCY_LD });

  const go = (next: { mode: Mode; asunto?: string }, from: string) => {
    const p = new URLSearchParams();
    if (next.asunto) p.set('asunto', next.asunto);
    p.set('modo', next.mode);
    if (refs.length) p.set('ref', refs.join(','));
    setSp(p, { replace: true, preventScrollReset: true });
    track('contact_intent', { motivo: next.asunto ?? next.mode, from });
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const message = asunto === 'busqueda' ? 'Busco: (zona, tipo, habitaciones, presupuesto)…' : refs.length && mode === 'info' ? `Me interesan las referencias: ${refs.join(', ')}.` : '';
  const options = [UNSURE, ...PROPERTIES.map((p) => propOption(p.ref))];
  const visitExtra: ExtraField[] = [
    { name: 'inmueble', label: 'Inmueble de interés', type: 'select', options, defaultValue: refs.length === 1 ? propOption(refs[0]) : undefined, after: true },
    { name: 'dia', label: 'Día preferido', type: 'date', min: todayIso(), required: true, half: true, after: true },
    { name: 'franja', label: 'Franja horaria', type: 'select', options: ['Mañana', 'Mediodía', 'Tarde', 'Indiferente'], required: true, half: true, after: true },
  ];
  const infoExtra: ExtraField[] = [{ name: 'asunto', label: 'Asunto', type: 'select', options: Object.values(SUBJECTS), defaultValue: asunto ? SUBJECTS[asunto] : undefined }];
  const shopperImg = BY_REF.get('LCVA44363')?.images[1]?.large;

  return (
    <>
      {/* ───────── Cabecera + señas de confianza ───────── */}
      <section className="container-x grid gap-10 pt-12 pb-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-16 lg:pt-16">
        <div className="seq-in">
          <p className="eyebrow" style={{ ['--d' as string]: '0.05s' }}>
            Contacto · Punto Mantería
          </p>
          <h1 className="mt-5 max-w-[16ch] text-[clamp(2.3rem,4.6vw,3.9rem)] leading-[1] font-extrabold tracking-[-0.04em] text-ink" style={{ ['--d' as string]: '0.1s' }}>
            Hablemos de tu próxima casa
          </h1>
          <p className="mt-5 max-w-[44ch] text-[1.05rem] leading-relaxed text-muted" style={{ ['--d' as string]: '0.18s' }}>
            Reserva una visita, pide información o cuéntanos qué buscas. Te responde la oficina de Valladolid.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10" data-stagger>
          {[
            { icon: Phone, title: 'Atención directa', text: 'Hablas con la oficina de Valladolid', href: SITE.phoneHref },
            { icon: MapPin, title: 'Oficina física', text: `${SITE.address.street}, ${SITE.address.city}` },
            { icon: MessageCircle, title: 'WhatsApp', text: 'Escríbenos cuando te venga bien', href: waLink('Hola, quería información de La Casa Agency Valladolid.') },
            { icon: Clock, title: 'Horario laboral', text: 'Respondemos por teléfono o correo' },
          ].map((t) => {
            const body = (
              <>
                <t.icon className="size-5 text-brand" strokeWidth={1.7} aria-hidden />
                <span className="mt-2.5 block font-display text-[0.95rem] font-bold text-ink">{t.title}</span>
                <span className="mt-0.5 block text-[0.8rem] leading-snug text-muted">{t.text}</span>
              </>
            );
            return (
              <li key={t.title}>
                {t.href ? (
                  <a href={t.href} target={t.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" onClick={() => track(t.href!.startsWith('tel') ? 'call_click' : 'whatsapp_click', { from: 'contact-trust' })} className="block transition-opacity hover:opacity-80">
                    {body}
                  </a>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ───────── Motivos de contacto ───────── */}
      <section className="container-x pb-12" aria-label="¿En qué te ayudamos?">
        <ul className="rounded-box overflow-hidden grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-6" data-stagger>
          {MOTIVES.map((m) => {
            const on = active === m.id;
            return (
              <li key={m.id} className="bg-white">
                <button type="button" onClick={() => go(m, 'motivos')} aria-pressed={on} className={`group relative flex h-full w-full items-center gap-3 px-4 py-3.5 text-left transition-colors sm:flex-col sm:items-start sm:p-5 ${on ? 'bg-brand-50' : 'hover:bg-sand'}`}>
                  <span aria-hidden className={`absolute inset-x-0 top-0 h-0.5 origin-left bg-brand transition-transform duration-300 ${on ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`} />
                  <m.icon className={`size-5 shrink-0 transition-colors sm:size-6 ${on ? 'text-brand' : 'text-ink-2 group-hover:text-brand'}`} strokeWidth={1.6} aria-hidden />
                  <span>
                    <span className="block font-display text-[0.98rem] font-bold text-ink">{m.label}</span>
                    <span className="hidden text-[0.76rem] text-muted sm:block">{m.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ───────── Formulario + oficina ───────── */}
      <section className="bg-sand py-14 lg:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
          <div ref={formRef} id="formulario" className="rounded-box scroll-mt-[calc(var(--header-h)+1rem)] bg-white shadow-[0_30px_60px_-40px_rgb(22_28_40/0.4)]" data-reveal="up">
            <div role="tablist" aria-label="Tipo de solicitud" className="grid grid-cols-2 border-b border-line">
              {(
                [
                  ['visita', CalendarCheck, 'Reservar una visita', 'Elige día y franja'],
                  ['info', MessageSquareText, 'Pedir información', 'Consultas y dudas'],
                ] as const
              ).map(([id, Icon, title, sub]) => {
                const on = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`tab-${id}`}
                    aria-selected={on}
                    aria-controls="contact-panel"
                    onClick={() => go({ mode: id, asunto: id === 'info' ? asunto || undefined : undefined }, 'tabs')}
                    className={`relative flex items-center gap-3 px-5 py-5 text-left transition-colors sm:px-7 ${on ? 'text-ink' : 'bg-sand/60 text-muted hover:text-ink'}`}
                  >
                    <Icon className={`size-5 shrink-0 ${on ? 'text-brand' : ''}`} aria-hidden />
                    <span>
                      <span className="block font-display text-[0.98rem] font-bold">{title}</span>
                      <span className="hidden text-[0.76rem] text-muted sm:block">{sub}</span>
                    </span>
                    <span aria-hidden className={`absolute inset-x-0 bottom-[-1px] h-0.5 bg-brand transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
                  </button>
                );
              })}
            </div>
            <div id="contact-panel" role="tabpanel" aria-labelledby={`tab-${mode}`} className="p-5 sm:p-8">
              {mode === 'visita' ? (
                <>
                  <p className="mb-5 text-[0.88rem] text-muted">Te llamamos para confirmar la visita. Si eliges «{UNSURE.split(':')[0]}», te proponemos opciones según lo que busques.</p>
                  <LeadForm key={`v-${refs.join()}`} kind="visita" refCode={refs.join(',') || undefined} extra={visitExtra} messageLabel="Mensaje" />
                </>
              ) : (
                <LeadForm key={`i-${asunto}-${refs.join()}`} kind="contacto" refCode={refs.join(',') || undefined} defaultMessage={message} extra={infoExtra} />
              )}
            </div>
          </div>
          <div className="grid content-start gap-3 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
            <OfficeCard from="contact" />
            <OfficeMap className="h-[220px] border border-line" />
          </div>
        </div>
      </section>

      {/* ───────── Personal Shopper inmobiliario ───────── */}
      <section className="bg-brand-700 text-white" aria-labelledby="ps-title">
        <div className="container-x grid items-stretch gap-10 py-14 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16 lg:py-20">
          <div className="rounded-box relative min-h-[260px] overflow-hidden bg-white/5" data-reveal="image">
            {shopperImg && <Img src={shopperImg} alt="Salón de una vivienda publicada por la oficina" className="absolute inset-0 h-full w-full object-cover" />}
            <span className="absolute top-4 left-4 bg-white px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink">Personal Shopper</span>
          </div>
          <div className="flex flex-col justify-center" data-reveal="up">
            <p className="eyebrow text-lavender">Personal Shopper inmobiliario</p>
            <h2 id="ps-title" className="h-section mt-4 text-white">
              Dinos qué buscas. Nosotros filtramos, tú eliges.
            </h2>
            <p className="mt-4 max-w-[48ch] text-[0.98rem] leading-relaxed text-white/70">Te ayudamos a encontrar vivienda en Valladolid según tu presupuesto y la zona que prefieras.</p>
            <ol className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2" data-stagger>
              {['Definimos presupuesto y zona contigo', 'Filtramos las opciones que encajan', 'Coordinamos y te acompañamos en las visitas', 'Te asesoramos hasta la firma'].map((t, i) => (
                <li key={t} className="flex gap-3 border-t border-white/15 pt-4">
                  <span className="num font-display text-[0.8rem] font-bold text-lavender">0{i + 1}</span>
                  <span className="text-[0.92rem] font-medium leading-snug text-white/90">{t}</span>
                </li>
              ))}
            </ol>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => go({ mode: 'info', asunto: 'busqueda' }, 'personal-shopper')} className="btn btn-accent h-12 px-6">
                Pedir ayuda para buscar <ArrowRight className="size-4" aria-hidden />
              </button>
              <a href={waLink('Hola, me gustaría que me ayudarais a buscar vivienda en Valladolid.')} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click', { from: 'personal-shopper' })} className="btn h-12 border border-white/25 px-5 text-white hover:bg-white/10">
                <MessageCircle className="size-4" aria-hidden /> Por WhatsApp
              </a>
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.72rem] text-white/45">
              Demo: condiciones del servicio a confirmar por la oficina.
              <Link to="/personal-shopper" className="font-semibold text-white/85 underline-offset-2 hover:underline">
                Conocer el servicio
              </Link>
            </p>
          </div>
        </div>
      </section>
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
