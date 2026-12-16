// Potenaris: SER-INM · servicios de la oficina y del grupo, diferenciados y con su fuente
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SERVICES, type Service } from '../data/content';
import { useSeo, AGENCY_LD } from '../lib/seo';
import { MobileContactBar } from '../components/layout';

function Row({ s, i }: { s: Service; i: number }) {
  const href = s.href === '#simulador' ? '/#simulador' : s.href ?? '/contacto';
  return (
    <li className="grid gap-3 border-t border-line py-7 md:grid-cols-[64px_minmax(0,1fr)_220px] md:gap-6">
      <span className="num text-[0.86rem] font-semibold text-muted">{String(i + 1).padStart(2, '0')}</span>
      <div>
        <h3 className="text-[1.15rem] font-semibold text-ink">{s.title}</h3>
        <p className="mt-2 max-w-2xl text-[0.92rem] leading-relaxed text-ink-2">{s.text}</p>
        <p className="mt-2 text-[0.72rem] text-muted">Fuente: {s.source}</p>
      </div>
      <div className="md:text-right">
        <Link to={href} className="group inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-brand">
          {s.cta ?? 'Consultar'} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </li>
  );
}

export default function ServicesPage() {
  useSeo({ title: 'Servicios inmobiliarios en Valladolid', description: 'Compraventa, alquiler, valoración gratuita y financiación hipotecaria en la oficina de Valladolid; reformas, gestión patrimonial y compra directa con el grupo La Casa Agency.', jsonLd: AGENCY_LD });
  const office = SERVICES.filter((s) => s.scope === 'oficina');
  const group = SERVICES.filter((s) => s.scope === 'grupo');
  return (
    <>
      <section className="border-b border-line">
        <div className="container-x py-12 lg:py-16">
          <p className="kicker">Servicios</p>
          <h1 className="mt-2 max-w-3xl text-[clamp(1.8rem,3.2vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-ink">Todo lo que necesitas para comprar, vender o alquilar en Valladolid</h1>
          <p className="lead mt-4 max-w-2xl">Distinguimos lo que presta directamente la oficina de Calle Mantería de lo que ofrece la red de La Casa Agency, para que sepas quién se ocupa de cada cosa.</p>
        </div>
      </section>
      <section className="container-x py-12" aria-labelledby="s-of">
        <div className="flex items-center gap-2.5">
          <span className="size-2.5 bg-brand" aria-hidden />
          <h2 id="s-of" className="text-[0.82rem] font-semibold tracking-[0.12em] text-ink uppercase">
            En la oficina de Valladolid
          </h2>
        </div>
        <ol className="mt-4">{office.map((s, i) => <Row key={s.id} s={s} i={i} />)}</ol>
      </section>
      <section className="bg-sand" aria-labelledby="s-gr">
        <div className="container-x py-12">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 bg-lavender" aria-hidden />
            <h2 id="s-gr" className="text-[0.82rem] font-semibold tracking-[0.12em] text-ink uppercase">
              Con el grupo La Casa Agency
            </h2>
          </div>
          <p className="mt-2 text-[0.82rem] text-muted">Servicios publicados por el grupo. La oficina confirmará el alcance y las condiciones en Valladolid.</p>
          <ol className="mt-4">{group.map((s, i) => <Row key={s.id} s={s} i={office.length + i} />)}</ol>
        </div>
      </section>
      <div className="h-16 md:hidden" />
      <MobileContactBar />
    </>
  );
}
