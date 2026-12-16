import { useSearchParams } from 'react-router-dom';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { LeadForm } from '../features/leads/LeadForm';
import { OfficeBlock } from './HomePage';
import { BY_REF } from '../data/catalog';

const SUBJECTS: Record<string, string> = {
  busqueda: 'Quiero que me busquéis un inmueble',
  financiacion: 'Financiación hipotecaria',
  venta: 'Quiero vender mi vivienda',
  alquiler: 'Alquiler',
  patrimonio: 'Gestión patrimonial',
  favoritos: 'Visitar mis inmuebles favoritos',
  otro: 'Otra consulta',
};

export default function ContactPage() {
  const [sp] = useSearchParams();
  const subject = SUBJECTS[sp.get('asunto') ?? ''] ? sp.get('asunto')! : 'otro';
  const refs = (sp.get('ref') ?? '')
    .split(',')
    .map((r) => r.trim().toUpperCase())
    .filter((r) => BY_REF.has(r))
    .slice(0, 10);
  const message =
    subject === 'busqueda'
      ? 'Busco: (zona, tipo, habitaciones, presupuesto)…'
      : refs.length
        ? `Me interesan las referencias: ${refs.join(', ')}.`
        : '';
  useSeo({ title: 'Contacto · Oficina de Valladolid', description: 'Contacta con La Casa Agency Punto Mantería: Calle Mantería 1, Valladolid. Teléfono 622 43 36 04.', jsonLd: AGENCY_LD });
  return (
    <section className="container-x grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:py-16">
      <div>
        <p className="kicker">Contacto</p>
        <h1 className="mt-2 text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-ink">Hablemos de tu próxima casa</h1>
        <p className="lead mt-4">Llámanos, escríbenos por WhatsApp o déjanos tu consulta y te respondemos.</p>
        <div className="mt-8">
          <OfficeBlock />
        </div>
      </div>
      <div className="border border-line p-5 sm:p-7">
        <h2 className="h-sub">Envíanos tu consulta</h2>
        <div className="mt-5">
          <LeadForm key={subject + refs.join()} kind="contacto" refCode={refs.join(',') || undefined} defaultMessage={message} extra={[{ name: 'asunto', label: 'Asunto', type: 'select', options: Object.values(SUBJECTS) }]} />
        </div>
        <p className="mt-3 text-[0.74rem] text-muted">Asunto sugerido: {SUBJECTS[subject]}</p>
      </div>
    </section>
  );
}
