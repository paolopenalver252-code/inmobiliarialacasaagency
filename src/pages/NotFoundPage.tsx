import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo';

export default function NotFoundPage({ what = 'página' }: { what?: string }) {
  useSeo({ title: 'No encontrado' });
  return (
    <section className="container-x grid min-h-[60svh] place-items-center py-16 text-center">
      <div>
        <p className="kicker">Error 404</p>
        <h1 className="mt-3 text-[1.8rem] font-semibold text-ink">No encontramos esta {what}</h1>
        <p className="mt-2 text-[0.92rem] text-muted">{what === 'inmueble' ? 'Puede que ya se haya vendido o retirado.' : 'Revisa la dirección o vuelve al inicio.'}</p>
        <div className="mt-7 flex justify-center gap-2">
          <Link to="/comprar" className="btn btn-primary">
            Ver inmuebles
          </Link>
          <Link to="/" className="btn btn-outline">
            Inicio
          </Link>
        </div>
      </div>
    </section>
  );
}
