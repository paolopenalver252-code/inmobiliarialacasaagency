/**
 * /api/ai-search · buscador inmobiliario en lenguaje natural (arquitectura Potenaris, de MyM).
 * - Convierte la frase del visitante en criterios del catálogo real (src/lib/aiContract.ts).
 * - Solo actúa con AI_SEARCH_PROVIDER=claude y ANTHROPIC_API_KEY: sin ellos responde 503 y la web
 *   sigue con las reglas locales (sin coste posible).
 * - Mismo origen, tamaño máximo, límites por visitante y diarios. No guarda ni registra las consultas.
 */
import Anthropic from '@anthropic-ai/sdk';
import raw from '../src/data/catalog.json' with { type: 'json' };
import type { Property } from '../src/data/types';
import { aiSchema, toFilters, vocabulary, type AiRaw, type AiResult, type Vocabulary } from '../src/lib/aiContract.js';
import { createLimiter } from './limits.js';

export type Env = Record<string, string | undefined>;
type Provider = (query: string, op: string | undefined, signal: AbortSignal) => Promise<AiResult>;

const TIMEOUT_MS = 20_000;
const MAX_BODY = 2_000;
const MAX_QUERY = 300;
/** Modelo por defecto; configurable con AI_SEARCH_MODEL (p. ej. claude-haiku-5-5 para abaratar) */
export const DEFAULT_MODEL = 'claude-opus-5-5';

const VOCAB = vocabulary(raw.properties as unknown as Property[]);

function system(v: Vocabulary, today: string) {
  return `Eres el intérprete del buscador de La Casa Agency Punto Mantería (Valladolid, España). Conviertes la petición de un visitante en criterios de búsqueda para el catálogo de la oficina. No respondes preguntas ni recomiendas inmuebles: solo extraes criterios.

Reglas:
- Usa EXCLUSIVAMENTE los valores permitidos por el esquema. Municipios con inmuebles: ${v.municipalities.join(', ')}. Barrios de Valladolid con inmuebles: ${v.zones.join(', ')}.
- Si el visitante nombra un barrio o municipio que no está en la lista, no lo sustituyas por otro parecido: déjalo vacío y añádelo a "unsupported" (p. ej. "barrio Pajarillos: sin inmuebles ahora").
- Tipos: "piso" (también ático y estudio), "apartamento", "duplex", "planta-baja", "chalet" (adosado, pareado, unifamiliar), "casa", "local", "terreno". "Vivienda" sin más = piso, apartamento, duplex y planta-baja.
- Precios en euros. Venta: precio total. Alquiler: renta mensual. "250 mil" = 250000. Un importe máximo inferior a 5000 € implica alquiler.
- "operation": "alquiler" solo si lo pide (alquilar, renta, al mes); "venta" si dice comprar; si no lo dice, vacío.
- Extras: terraza, balcon, garaje, ascensor, jardin, piscina, mascotas. No deduzcas extras que no se mencionan.
- Lo que el catálogo no permite filtrar (luminoso, cerca del colegio, exterior, reformado, orientación…) va en "unsupported", en pocas palabras. No lo conviertas en otro filtro.
- "understood": fragmentos breves en español de lo que sí has convertido (p. ej. "3+ habitaciones", "hasta 250.000 €").
- Números sin especificar = 0; textos sin especificar = "". Fecha de hoy: ${today}.`;
}

export function claudeProvider(apiKey: string, model: string, http?: typeof fetch): Provider {
  const client = new Anthropic({ apiKey, maxRetries: 1, fetch: http });
  const schema = aiSchema(VOCAB);
  return async (query, op, signal) => {
    const response = await client.beta.messages.create(
      {
        model,
        max_tokens: 2000,
        // Opus 5.5: el razonamiento es adaptativo y siempre activo; «low» basta para extraer criterios
        output_config: { effort: 'low', format: { type: 'json_schema', schema } },
        // Si un clasificador de seguridad rechaza la petición, la API la repite en un modelo alternativo
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: system(VOCAB, new Date().toISOString().slice(0, 10)),
        messages: [{ role: 'user', content: `${op ? `(El visitante está en la sección de ${op}.) ` : ''}${query}` }],
      },
      { signal },
    );
    if (response.stop_reason !== 'end_turn') throw Object.assign(new Error(`stop:${response.stop_reason}`), { status: 502 });
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    const result = toFilters(JSON.parse(text) as Partial<AiRaw>, VOCAB);
    // La sección (comprar/alquilar) manda si el visitante no especifica otra cosa
    if (!result.filters.op && (op === 'venta' || op === 'alquiler')) result.filters.op = op;
    return result;
  };
}

export function providerFrom(env: Env, http?: typeof fetch): Provider | null {
  const get = (k: string) => env[k]?.trim() || undefined;
  if (get('AI_SEARCH_PROVIDER') !== 'claude') return null;
  const key = get('ANTHROPIC_API_KEY');
  return key ? claudeProvider(key, get('AI_SEARCH_MODEL') ?? DEFAULT_MODEL, http) : null;
}

const positive = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

/** Solo se atiende a la propia web */
function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host);
  } catch {
    return false;
  }
}

export function createHandler(env: Env, http?: typeof fetch) {
  const provider = providerFrom(env, http);
  const limit = createLimiter({
    perWindow: 10,
    windowMs: 10 * 60_000,
    perDay: positive(env.AI_SEARCH_DAILY_PER_VISITOR, 30),
    totalPerDay: positive(env.AI_SEARCH_DAILY_TOTAL, 200),
  });

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') return json(405, { error: 'method' }, { allow: 'POST' });
    if (!provider) return json(503, { error: 'disabled' });
    if (!sameOrigin(req)) return json(403, { error: 'origin' });

    const body = await req.text();
    if (body.length > MAX_BODY) return json(413, { error: 'too_large' });
    let data: { query?: unknown; op?: unknown };
    try {
      data = JSON.parse(body);
    } catch {
      return json(400, { error: 'invalid' });
    }
    const query = typeof data.query === 'string' ? data.query.trim().slice(0, MAX_QUERY) : '';
    if (query.length < 3) return json(400, { error: 'invalid' });
    const op = data.op === 'venta' || data.op === 'alquiler' ? data.op : undefined;

    const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
    const wait = limit(ip);
    if (wait !== null) return json(429, { error: 'limit' }, { 'retry-after': String(wait) });

    try {
      return json(200, { ...(await provider(query, op, AbortSignal.timeout(TIMEOUT_MS))), source: 'ia' });
    } catch (e) {
      // Solo el tipo de fallo: nunca la consulta
      const status = (e as { status?: number } | null)?.status;
      console.error(`[ai-search] fallo del proveedor${status ? ` (${status})` : ''}`);
      return json(502, { error: 'provider' });
    }
  };
}
