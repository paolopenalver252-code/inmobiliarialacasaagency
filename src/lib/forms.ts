/**
 * Formularios: validación en cliente, protección básica anti-spam (campo trampa + tiempo mínimo +
 * límite de envíos) y envío preparado para CRM. EN LA DEMO NO SE ENVÍA NADA: submitLead() solo
 * simula la respuesta. Para producción, sustituir por POST a /api/leads → CRM del cliente
 * (con validación de nuevo en servidor y consentimiento RGPD registrado).
 */
import { track, type EventName } from './analytics';

export type LeadKind = 'visita' | 'contacto' | 'valoracion' | 'compra-directa' | 'personal-shopper';

export interface LeadPayload {
  kind: LeadKind;
  name: string;
  phone: string;
  email: string;
  message?: string;
  ref?: string;
  extra?: Record<string, string>;
  privacy: boolean;
  /** Campo trampa: debe llegar vacío */
  website?: string;
  startedAt: number;
}

export type Errors = Partial<Record<'name' | 'phone' | 'email' | 'privacy' | 'message' | 'contact' | string, string>>;

const PHONE = /^(\+34|0034)?[\s-]?[6789]\d{2}[\s-]?\d{3}[\s-]?\d{3}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLead(p: LeadPayload, opts: { requirePhoneOrEmail?: boolean } = {}): Errors {
  const e: Errors = {};
  if (p.name.trim().length < 2) e.name = 'Indica tu nombre.';
  if (p.name.length > 80) e.name = 'Nombre demasiado largo.';
  const phone = p.phone.trim();
  const email = p.email.trim();
  if (phone && !PHONE.test(phone)) e.phone = 'Teléfono no válido (España).';
  if (email && !EMAIL.test(email)) e.email = 'Correo no válido.';
  if (opts.requirePhoneOrEmail !== false && !phone && !email) e.contact = 'Déjanos un teléfono o un correo para responderte.';
  if ((p.message ?? '').length > 1500) e.message = 'Máximo 1.500 caracteres.';
  if (!p.privacy) e.privacy = 'Necesitamos tu consentimiento para responderte.';
  return e;
}

const EVENT: Record<LeadKind, EventName> = { visita: 'lead_visit', contacto: 'lead_contact', valoracion: 'lead_valuation', 'compra-directa': 'lead_direct_purchase', 'personal-shopper': 'lead_personal_shopper' };
let sent: number[] = [];

export async function submitLead(p: LeadPayload): Promise<{ ok: true; demo: true } | { ok: false; reason: string }> {
  // Bots: campo trampa relleno o envío en menos de 3 s → se descarta en silencio
  if (p.website || Date.now() - p.startedAt < 3000) return { ok: true, demo: true };
  const now = Date.now();
  sent = sent.filter((t) => now - t < 10 * 60_000);
  if (sent.length >= 5) return { ok: false, reason: 'Has enviado varias solicitudes seguidas. Inténtalo en unos minutos o llámanos.' };
  sent.push(now);
  await new Promise((r) => setTimeout(r, 650));
  track(EVENT[p.kind], { ref: p.ref });
  return { ok: true, demo: true };
}
