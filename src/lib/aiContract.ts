/**
 * Contrato común del buscador inteligente (servidor y navegador).
 * La IA solo devuelve CRITERIOS dentro del vocabulario real del catálogo (municipios, barrios, tipos,
 * extras): nunca inmuebles. Los resultados siempre salen de matches() sobre el inventario real.
 * Lo que el catálogo no permite filtrar («cerca del metro», «luminoso») vuelve en `unsupported`
 * para decírselo al usuario con honestidad en lugar de inventarlo.
 */
import type { Feature, Operation, Property, PropertyType } from '../data/types';
import { EMPTY_FILTERS, FEATURE_LABEL, TYPE_LABEL, type Filters } from './search.js';

export interface Vocabulary {
  municipalities: string[];
  zones: string[];
  types: PropertyType[];
  features: Feature[];
}

export function vocabulary(catalog: Property[]): Vocabulary {
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'es'));
  return {
    municipalities: uniq(catalog.map((p) => p.location.municipality)),
    zones: uniq(catalog.map((p) => p.location.zone)),
    types: Object.keys(TYPE_LABEL) as PropertyType[],
    features: Object.keys(FEATURE_LABEL) as Feature[],
  };
}

/** Salida estructurada del modelo. 0 / '' / [] = sin especificar (evita nulls en el esquema). */
export interface AiRaw {
  operation: Operation | '';
  types: PropertyType[];
  municipality: string;
  zone: string;
  price_min: number;
  price_max: number;
  beds_min: number;
  baths_min: number;
  area_min: number;
  features: Feature[];
  new_build: boolean;
  with_tour: boolean;
  only_available: boolean;
  reference: string;
  understood: string[];
  unsupported: string[];
}

export function aiSchema(v: Vocabulary) {
  const str = (values: string[]) => ({ type: 'string', enum: [...values, ''] });
  const int = { type: 'integer' };
  const list = (values: string[]) => ({ type: 'array', items: { type: 'string', enum: values } });
  const text = { type: 'array', items: { type: 'string' } };
  const properties = {
    operation: str(['venta', 'alquiler']),
    types: list(v.types),
    municipality: str(v.municipalities),
    zone: str(v.zones),
    price_min: int,
    price_max: int,
    beds_min: int,
    baths_min: int,
    area_min: int,
    features: list(v.features),
    new_build: { type: 'boolean' },
    with_tour: { type: 'boolean' },
    only_available: { type: 'boolean' },
    reference: { type: 'string' },
    understood: text,
    unsupported: text,
  };
  return { type: 'object', additionalProperties: false, required: Object.keys(properties), properties };
}

export interface AiResult {
  filters: Filters;
  understood: string[];
  unsupported: string[];
}

const pos = (n: unknown, max: number) => (typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= max ? Math.round(n) : undefined);
const short = (xs: unknown, n = 8) => (Array.isArray(xs) ? xs.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 60)).slice(0, n) : []);

/** Valida y recorta la salida contra el vocabulario real (segunda barrera además del esquema) */
export function toFilters(raw: Partial<AiRaw>, v: Vocabulary): AiResult {
  const f: Filters = { ...EMPTY_FILTERS, types: [], features: [] };
  if (raw.operation === 'venta' || raw.operation === 'alquiler') f.op = raw.operation;
  f.types = (raw.types ?? []).filter((t) => v.types.includes(t));
  if (raw.municipality && v.municipalities.includes(raw.municipality)) f.municipality = raw.municipality;
  if (raw.zone && v.zones.includes(raw.zone)) {
    f.zone = raw.zone;
    f.municipality ??= 'Valladolid';
  }
  f.priceMin = pos(raw.price_min, 50_000_000);
  f.priceMax = pos(raw.price_max, 50_000_000);
  if (f.priceMin && f.priceMax && f.priceMin > f.priceMax) [f.priceMin, f.priceMax] = [f.priceMax, f.priceMin];
  f.beds = pos(raw.beds_min, 10);
  f.baths = pos(raw.baths_min, 6);
  f.areaMin = pos(raw.area_min, 100_000);
  f.features = (raw.features ?? []).filter((x) => v.features.includes(x));
  if (raw.new_build) f.newBuild = true;
  if (raw.with_tour) f.withTour = true;
  if (raw.only_available) f.onlyAvailable = true;
  const ref = (raw.reference ?? '').toUpperCase().match(/LCVA\s?\d{4,6}/)?.[0]?.replace(/\s/, '');
  if (ref) f.ref = ref;
  return { filters: f, understood: short(raw.understood), unsupported: short(raw.unsupported, 4) };
}
