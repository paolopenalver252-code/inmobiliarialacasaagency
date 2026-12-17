/**
 * Panel comercial de la ficha (FIC-INM-002, sistema MyM): precio, pestañas «Reservar una visita» y
 * «Pedir información», llamada y WhatsApp con el inmueble precargado. Las solicitudes llevan el inmueble,
 * su referencia y la operación. EN LA DEMO NO SE ENVÍA NADA y la visita nunca se da por confirmada.
 */
import { useState } from 'react';
import { CalendarCheck, MessageSquareText, Phone } from 'lucide-react';
import type { Property } from '../../data/types';
import { SITE, waLink } from '../../config/site';
import { n0, priceLabel, pricePerM2 } from '../../lib/format';
import { track } from '../../lib/analytics';
import { LeadForm, todayIso } from './LeadForm';

type Tab = 'visita' | 'info';

export function VisitPanel({ p }: { p: Property }) {
  const reserved = p.status === 'reservado';
  const [tab, setTab] = useState<Tab>(reserved ? 'info' : 'visita');
  const op = p.operation === 'alquiler' ? 'Alquiler' : 'Venta';
  const meta = { inmueble: p.title, referencia: p.ref, operacion: op, url: typeof window !== 'undefined' ? window.location.href.split('?')[0] : '' };
  const wa = waLink(`Hola, me interesa el inmueble ${p.ref} (${p.title}, ${op.toLowerCase()} · ${priceLabel(p)}). ¿Podemos concertar una visita?`);
  const tabs: [Tab, typeof CalendarCheck, string][] = reserved
    ? [['info', MessageSquareText, 'Pedir información']]
    : [
        ['visita', CalendarCheck, 'Reservar una visita'],
        ['info', MessageSquareText, 'Pedir información'],
      ];
  return (
    <div className="rounded-box border border-line bg-white">
      <div className="border-b border-line p-5">
        <p className="num text-[1.7rem] leading-none font-bold tracking-tight text-ink">{priceLabel(p)}</p>
        {pricePerM2(p) && <p className="num mt-1.5 text-[0.78rem] text-muted">{n0(pricePerM2(p)!)} €/m² construido</p>}
        <p className="mt-3 text-[0.74rem] text-muted">
          <span className="font-semibold text-ink-2">{op}</span> · Ref. {p.ref}
        </p>
        {reserved && <p className="mt-3 border-l-2 border-accent bg-[#fff4ea] px-3 py-2 text-[0.8rem] text-[#8a4100]">Reservado. Déjanos tus datos y te avisamos si vuelve a estar disponible o te enseñamos inmuebles similares.</p>}
      </div>
      <div role="tablist" aria-label="Tipo de solicitud" className={`grid border-b border-line ${tabs.length > 1 ? 'grid-cols-2' : ''}`}>
        {tabs.map(([id, Icon, label]) => {
          const on = tab === id;
          return (
            <button key={id} type="button" role="tab" id={`vp-${id}`} aria-selected={on} aria-controls="vp-panel" onClick={() => setTab(id)} className={`relative flex items-center justify-center gap-2 px-3 py-3.5 text-[0.84rem] font-semibold transition-colors ${on ? 'text-ink' : 'bg-sand/60 text-muted hover:text-ink'}`}>
              <Icon className={`size-4 ${on ? 'text-brand' : ''}`} aria-hidden /> {label}
              <span aria-hidden className={`absolute inset-x-0 bottom-[-1px] h-0.5 bg-brand transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
            </button>
          );
        })}
      </div>
      <div id="vp-panel" role="tabpanel" aria-labelledby={`vp-${tab}`} className="p-5">
        {tab === 'visita' ? (
          <>
            <LeadForm
              key="visita"
              kind="visita"
              refCode={p.ref}
              meta={meta}
              nameLabel="Nombre y apellidos"
              extra={[
                { name: 'dia', label: 'Fecha preferida', type: 'date', min: todayIso(), required: true, half: true, after: true },
                { name: 'franja', label: 'Franja horaria', type: 'select', options: ['Mañana', 'Mediodía', 'Tarde', 'Indiferente'], required: true, half: true, after: true },
              ]}
              messageLabel="Mensaje"
              submitLabel="Solicitar visita"
            />
            <p className="mt-3 text-[0.74rem] leading-relaxed text-muted">La visita queda pendiente hasta que la oficina te confirme día y hora.</p>
          </>
        ) : (
          <LeadForm key="info" kind="contacto" refCode={p.ref} meta={meta} nameLabel="Nombre y apellidos" defaultMessage={`Hola, me gustaría recibir más información sobre ${p.title} (Ref. ${p.ref}).`} messageLabel="Mensaje" messageOptional={false} submitLabel="Solicitar información" />
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
          <a href={SITE.phoneHref} className="btn btn-outline btn-sm" onClick={() => track('call_click', { from: 'property', ref: p.ref })}>
            <Phone className="size-4" aria-hidden /> Llamar
          </a>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm" onClick={() => track('whatsapp_click', { from: 'property', ref: p.ref })}>
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
