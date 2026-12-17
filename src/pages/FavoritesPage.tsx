import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { PROPERTIES } from '../data/catalog';
import { useFavorites } from '../lib/favorites';
import { useSeo } from '../lib/seo';
import { PropertyCard } from '../components/PropertyCard';

export default function FavoritesPage() {
  const favs = useFavorites();
  const items = PROPERTIES.filter((p) => favs.includes(p.id));
  useSeo({ title: 'Mis favoritos' });
  return (
    <section className="container-x py-12 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Favoritos</p>
          <h1 className="mt-2 text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold tracking-[-0.02em] text-ink">Inmuebles guardados</h1>
          <p className="mt-2 text-[0.86rem] text-muted">Se guardan solo en este navegador.</p>
        </div>
        {items.length > 0 && (
          <Link to={`/contacto?asunto=favoritos&ref=${items.map((p) => p.ref).join(',')}`} className="btn btn-accent">
            Visitar mis favoritos
          </Link>
        )}
      </div>
      {items.length ? (
        <div className="mt-9 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-box mt-9 border border-line bg-sand px-6 py-14 text-center">
          <Heart className="mx-auto size-7 text-muted" aria-hidden />
          <p className="mt-3 font-semibold text-ink">Aún no has guardado ningún inmueble</p>
          <p className="mt-1 text-[0.88rem] text-muted">Pulsa el corazón de cualquier inmueble para tenerlo aquí.</p>
          <Link to="/comprar" className="btn btn-primary mt-6">
            Ver inmuebles
          </Link>
        </div>
      )}
    </section>
  );
}
