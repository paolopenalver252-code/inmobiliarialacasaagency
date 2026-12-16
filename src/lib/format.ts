import type { Property } from '../data/types';

const EUR = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const EUR2 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const NUM = new Intl.NumberFormat('es-ES');

export const eur = (n: number) => EUR.format(n);
export const eur2 = (n: number) => EUR2.format(n);
export const n0 = (n: number) => NUM.format(n);

export function priceLabel(p: Pick<Property, 'price' | 'operation'>): string {
  if (p.price === null) return 'Consultar precio';
  return p.operation === 'alquiler' ? `${eur(p.price)}/mes` : eur(p.price);
}
/** Etiqueta corta para los marcadores del mapa: «265 mil €», «950 €/mes» */
export function shortPrice(p: Pick<Property, 'price' | 'operation'>): string {
  if (p.price === null) return '—';
  if (p.operation === 'alquiler') return `${n0(p.price)} €/mes`;
  if (p.price >= 1_000_000) return `${(p.price / 1_000_000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} M€`;
  return `${Math.round(p.price / 1000)} mil €`;
}
export const placeLabel = (p: Property) => [p.location.zone, p.location.municipality].filter(Boolean).join(' · ');
export const pricePerM2 = (p: Property) => (p.price && p.area && p.operation === 'venta' ? Math.round(p.price / p.area) : null);
export function dateLabel(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}
