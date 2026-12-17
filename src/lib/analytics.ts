/**
 * Eventos de conversión conforme al consentimiento (RGPD/LSSI).
 * - Sin consentimiento de analítica: no se registra NADA ni se carga ningún script de terceros.
 * - Con consentimiento: los eventos se envían a window.dataLayer (listo para GTM/GA4 del cliente,
 *   que NO se carga en esta demo). Nunca se incluyen datos personales en los eventos.
 */
import { useSyncExternalStore } from 'react';

export type Consent = { analytics: boolean; decidedAt: string } | null;
const KEY = 'lca:consent';
const listeners = new Set<() => void>();
let cache: Consent | undefined;

export function getConsent(): Consent {
  if (cache !== undefined) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    cache = null;
  }
  return cache ?? null;
}
export function setConsent(analytics: boolean) {
  cache = { analytics, decidedAt: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l());
}
export function reopenConsent() {
  cache = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l());
}
export const useConsent = () =>
  useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    getConsent,
    () => null,
  );

export type EventName =
  | 'search' | 'ai_search' | 'map_open' | 'map_area_search' | 'property_view' | 'gallery_open' | 'tour_open'
  | 'favorite_add' | 'favorite_remove' | 'call_click' | 'whatsapp_click' | 'email_click'
  | 'lead_visit' | 'lead_contact' | 'lead_valuation' | 'lead_direct_purchase' | 'mortgage_change' | 'floorplan_room' | 'reform_finish'
  | 'directions_click' | 'contact_intent' | 'lead_personal_shopper';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: EventName, params: Record<string, string | number | boolean | undefined> = {}) {
  if (!getConsent()?.analytics) return;
  (window.dataLayer ??= []).push({ event, ...params });
  if (import.meta.env.DEV) console.debug('[analytics]', event, params);
}
