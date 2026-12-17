/**
 * Oficina Punto Mantería: tarjeta de contacto y mapa con su ubicación (Nosotros y Contacto).
 * Solo datos publicados; el horario sigue pendiente de la oficina.
 */
import { lazy, Suspense } from 'react';
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SITE, waLink } from '../../config/site';
import { track, type EventName } from '../../lib/analytics';
import { HAS_GOOGLE } from '../map/MapPanel';

const LeafletMap = lazy(() => import('../map/LeafletMap'));
const GoogleMap = lazy(() => import('../map/GoogleMap'));
const OFFICE_CIRCLE = { lat: SITE.geo.lat, lng: SITE.geo.lng, radius: 35 };

export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SITE.address.street}, ${SITE.address.postalCode} ${SITE.address.city}`)}`;

export function OfficeMap({ className = '' }: { className?: string }) {
  const MapView = HAS_GOOGLE ? GoogleMap : LeafletMap;
  return (
    <div className={`rounded-box relative overflow-hidden bg-sand-2 ${className}`}>
      <Suspense fallback={null}>
        <MapView items={[]} highlight={null} selected={[]} onPick={() => {}} fit={{ key: 'office' }} circle={OFFICE_CIRCLE} scrollZoom={false} />
      </Suspense>
    </div>
  );
}

export function OfficeCard({ from, className = '' }: { from: string; className?: string }) {
  const rows: { icon: typeof Phone; label: string; value: string; href: string; ev: EventName; note?: string; ext?: boolean }[] = [
    { icon: Phone, label: 'Teléfono', value: SITE.phone, href: SITE.phoneHref, ev: 'call_click', note: `Fijo ${SITE.landline}` },
    { icon: Mail, label: 'Correo', value: SITE.email, href: `mailto:${SITE.email}`, ev: 'email_click' },
    { icon: MessageCircle, label: 'WhatsApp', value: 'Escríbenos', href: waLink('Hola, quería información de La Casa Agency Valladolid.'), ev: 'whatsapp_click', ext: true },
  ];
  return (
    <div className={`rounded-box bg-white p-6 shadow-[0_30px_60px_-36px_rgb(22_28_40/0.45)] sm:p-8 ${className}`}>
      <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-brand">
        <MapPin className="size-4" aria-hidden /> Oficina Punto Mantería
      </p>
      <p className="mt-3 font-display text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em] text-ink">
        {SITE.address.street}
        <br />
        {SITE.address.postalCode} {SITE.address.city}
      </p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <li key={r.label}>
            <a href={r.href} target={r.ext ? '_blank' : undefined} rel={r.ext ? 'noopener noreferrer' : undefined} onClick={() => track(r.ev, { from })} className="group flex items-center gap-3 py-3">
              <span className="rounded-ui grid size-9 shrink-0 place-items-center bg-brand-50 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                <r.icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.7rem] text-muted">{r.label}</span>
                <span className="block truncate text-[0.92rem] font-semibold text-ink group-hover:text-brand">{r.value}</span>
              </span>
              {r.note && <span className="hidden text-[0.72rem] text-muted sm:block">{r.note}</span>}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-2 text-[0.76rem] text-muted">
        <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Horario pendiente de confirmar por la oficina; llámanos para concertar cita.
      </p>
      <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6 w-full" onClick={() => track('directions_click', { from })}>
        Cómo llegar <ArrowUpRight className="size-4" aria-hidden />
      </a>
    </div>
  );
}
