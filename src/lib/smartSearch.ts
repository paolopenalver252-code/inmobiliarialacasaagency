/**
 * Buscador inteligente en el navegador: intenta /api/ai-search (IA en servidor) y, si no está
 * configurada (503) o falla, usa las reglas locales de nlSearch.ts. El resultado indica SIEMPRE
 * qué sistema lo ha interpretado, para diferenciarlo en la interfaz.
 */
import { PROPERTIES } from '../data/catalog';
import type { Operation } from '../data/types';
import { parseNaturalQuery } from './nlSearch';
import type { Filters } from './search';
import { track } from './analytics';

export type Engine = 'ia' | 'local';
export interface SmartResult {
  filters: Filters;
  understood: string[];
  unsupported: string[];
  source: Engine;
}

const KEY = 'lca:ai';
/** null = aún no se sabe; se recuerda durante la sesión para no repetir llamadas inútiles */
let available: boolean | null = (() => {
  try {
    const v = sessionStorage.getItem(KEY);
    return v === null ? null : v === '1';
  } catch {
    return null;
  }
})();
const remember = (v: boolean) => {
  available = v;
  try {
    sessionStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* sin almacenamiento */
  }
};
export const aiAvailable = () => available;

function local(query: string, op?: Operation): SmartResult {
  const r = parseNaturalQuery(query, PROPERTIES);
  if (!r.filters.op && op) r.filters.op = op;
  return { filters: r.filters, understood: r.understood, unsupported: [], source: 'local' };
}

export async function smartSearch(query: string, op?: Operation): Promise<SmartResult> {
  const q = query.trim().slice(0, 300);
  let result: SmartResult | null = null;
  if (available !== false) {
    try {
      const res = await fetch('/api/ai-search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: q, op }),
        signal: AbortSignal.timeout(22_000),
      });
      if (res.status === 503 || res.status === 404 || res.status === 405) remember(false);
      else if (res.ok) {
        const data = (await res.json()) as SmartResult;
        if (data?.filters) {
          remember(true);
          result = { filters: { ...data.filters, types: data.filters.types ?? [], features: data.filters.features ?? [] }, understood: data.understood ?? [], unsupported: data.unsupported ?? [], source: 'ia' };
        }
      }
    } catch {
      /* red o tiempo agotado: reglas locales */
    }
  }
  result ??= local(q, op);
  track('ai_search', { engine: result.source, criteria: result.understood.length });
  return result;
}
