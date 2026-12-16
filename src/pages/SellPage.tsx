// Captación de propietarios: valoración gratuita (oficina) y compra directa (grupo), diferenciadas
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { DIRECT_PURCHASE } from '../data/content';
import { SITE } from '../config/site';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { LeadForm } from '../features/leads/LeadForm';
import { MobileContactBar } from '../components/layout';
import { useDepth } from '../components/ui';

const STEPS = [
  ['Valoración gratuita', 'Visitamos tu vivienda, revisamos ventas y ofertas de la zona y te damos un precio razonado, sin compromiso.'],
  ['Plan de venta', 'Acordamos precio de salida y documentación. Preparamos fotos y descripción del anuncio.'],
  ['Difusión', 'Publicación en lacasa.net, en la red de La Casa Agency y en los portales inmobiliarios.'],
  ['Visitas y negociación', 'Filtramos compradores, enseñamos la vivienda y negociamos contigo cada oferta.'],
  ['Financiación del comprador', 'El departamento financiero ayuda al comprador con su hipoteca, lo que da más seguridad a la operación.'],
  ['Hasta la notaría', 'Arras, documentación y acompañamiento hasta la firma de la escritura.'],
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
          <div id="valoracion" className="scroll-mt-24 bg-white p-5 text-ink sm:p-7">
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

      <section className="container-x py-16 lg:py-20" aria-labelledby="proc-t">
        <p className="kicker">Cómo trabajamos</p>
        <h2 id="proc-t" className="h-section mt-2">
          El proceso de venta, paso a paso
        </h2>
        <ol className="mt-9 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3" data-reveal="up">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="bg-white p-6">
              <span className="num text-[0.8rem] font-semibold text-brand">{String(i + 1).padStart(2, '0')}</span>
              <p className="mt-2 text-[1rem] font-semibold text-ink">{t}</p>
              <p className="mt-1.5 text-[0.86rem] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="compra-directa" className="scroll-mt-20 border-t border-line bg-sand" aria-labelledby="cd-t">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-20">
          <div>
            <p className="kicker text-ink-2">Servicio del grupo La Casa Agency</p>
            <h2 id="cd-t" className="h-section mt-2">
              ¿Necesitas vender ya? Compra directa
            </h2>
            <p className="lead mt-4 max-w-2xl">
              Además de la venta con la oficina (intermediación), el grupo La Casa Agency ofrece «{DIRECT_PURCHASE.claim.toLowerCase()}»: una operación distinta, pensada para quien necesita liquidez o plazos cortos.
            </p>

            <div className="mt-8 overflow-hidden border border-line bg-white">
              <table className="w-full text-left text-[0.86rem]">
                <caption className="sr-only">Diferencias entre intermediación y compra directa</caption>
                <thead>
                  <tr className="border-b border-line bg-white">
                    <th scope="col" className="w-[26%] p-4 font-medium text-muted"></th>
                    <th scope="col" className="p-4 font-semibold text-ink">
                      Venta con la oficina
                    </th>
                    <th scope="col" className="p-4 font-semibold text-ink">
                      Compra directa del grupo
                    </th>
                  </tr>
                </thead>
                <tbody className="align-top text-ink-2">
                  <tr className="border-b border-line">
                    <th scope="row" className="p-4 font-medium text-muted">
                      Quién compra
                    </th>
                    <td className="p-4">Un comprador particular que encontramos</td>
                    <td className="p-4">La Casa Agency, o te adelanta dinero mientras se vende</td>
                  </tr>
                  <tr className="border-b border-line">
                    <th scope="row" className="p-4 font-medium text-muted">
                      Quién lo gestiona
                    </th>
                    <td className="p-4">Oficina Punto Mantería</td>
                    <td className="p-4">El grupo, con la oficina como contacto</td>
                  </tr>
                  <tr>
                    <th scope="row" className="p-4 font-medium text-muted">
                      Condiciones
                    </th>
                    <td className="p-4">Precio de mercado acordado contigo</td>
                    <td className="p-4">Se fijan tras estudiar la vivienda</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <ul className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-3">
              {DIRECT_PURCHASE.options.map((o) => (
                <li key={o.key} className="bg-white p-5">
                  <span className="text-[0.74rem] font-semibold text-muted">Opción {o.key}</span>
                  <p className="mt-1 font-semibold text-ink">{o.title}</p>
                  <p className="mt-1 text-[0.82rem] leading-relaxed text-muted">{o.text}</p>
                </li>
              ))}
            </ul>
            <a href={DIRECT_PURCHASE.source} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1 text-[0.84rem] font-semibold text-web hover:underline">
              Condiciones en lacasa.net <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </div>
          <div className="self-start border border-line bg-white p-5 sm:p-7">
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
