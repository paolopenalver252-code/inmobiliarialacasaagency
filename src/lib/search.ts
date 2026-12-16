/**
 * Potenaris: BUS-INM-003 / CAT-INM-001 (lógica) · procedencia: MyM src/lib/search.ts, adaptado al modelo
 * de La Casa (municipio → barrio, estado reservado, tour virtual, zona visible del mapa).
 * Lógica pura: sin React. La URL es la fuente de verdad de los filtros (compartibles y con «atrás»).
 */
import type { Feature, Operation, Property, PropertyType } from '../data/types';

export interface Bounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface Filters {
  op?: Operation;
  types: PropertyType[];
  municipality?: string;
  zone?: string;
  priceMin?: number;
  priceMax?: number;
  beds?: number;
  baths?: number;
  areaMin?: number;
  features: Feature[];
  ref?: string;
  onlyAvailable?: boolean;
  newBuild?: boolean;
  withTour?: boolean;
  /** Estado de conservación publicado en el anuncio */
  condition?: 'reformado' | 'a-reformar';
  /** Zona visible del mapa («buscar en esta zona») */
  bounds?: Bounds;
}

export type SortKey = 'relevance' | 'recent' | 'price-asc' | 'price-desc' | 'area-desc';
export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'relevance', label: 'Destacados' },
  { key: 'recent', label: 'Más recientes' },
  { key: 'price-asc', label: 'Precio: de menor a mayor' },
  { key: 'price-desc', label: 'Precio: de mayor a menor' },
  { key: 'area-desc', label: 'Más superficie' },
];

export const EMPTY_FILTERS: Filters = { types: [], features: [] };

export const TYPE_LABEL: Record<PropertyType, string> = {
  piso: 'Piso', apartamento: 'Apartamento', duplex: 'Dúplex', 'planta-baja': 'Planta baja', chalet: 'Chalet', casa: 'Casa', local: 'Local comercial', terreno: 'Terreno',
};
/** Grupos que se ofrecen en el buscador principal */
export const TYPE_GROUPS: { key: string; label: string; types: PropertyType[] }[] = [
  { key: 'pisos', label: 'Pisos y apartamentos', types: ['piso', 'apartamento', 'planta-baja', 'duplex'] },
  { key: 'casas', label: 'Casas y chalets', types: ['chalet', 'casa'] },
  { key: 'locales', label: 'Locales', types: ['local'] },
  { key: 'terrenos', label: 'Terrenos', types: ['terreno'] },
];
export const FEATURE_LABEL: Record<Feature, string> = {
  terraza: 'Terraza', balcon: 'Balcón', garaje: 'Garaje', ascensor: 'Ascensor', jardin: 'Jardín', piscina: 'Piscina', mascotas: 'Admite mascotas',
};

const num = (v: string | null) => {
  if (v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const list = <T extends string>(v: string | null, allowed: readonly string[]) => (v ? (v.split(',').filter((x) => allowed.includes(x)) as T[]) : []);
const TYPES = Object.keys(TYPE_LABEL);
const FEATURES = Object.keys(FEATURE_LABEL);

export function parseBounds(v: string | null): Bounds | undefined {
  if (!v) return undefined;
  const [south, west, north, east] = v.split(',').map(Number);
  if (![south, west, north, east].every(Number.isFinite) || south >= north || west >= east) return undefined;
  if (south < 35 || north > 44 || west < -10 || east > 4) return undefined;
  return { south, west, north, east };
}
export const boundsToParam = (b: Bounds) => [b.south, b.west, b.north, b.east].map((x) => x.toFixed(4)).join(',');

export function filtersFromParams(sp: URLSearchParams, op?: Operation): Filters {
  return {
    op: op ?? ((sp.get('operacion') as Operation) || undefined),
    types: list<PropertyType>(sp.get('tipo'), TYPES),
    municipality: sp.get('municipio') || undefined,
    zone: sp.get('barrio') || undefined,
    priceMin: num(sp.get('precio_min')),
    priceMax: num(sp.get('precio_max')),
    beds: num(sp.get('habitaciones')),
    baths: num(sp.get('banos')),
    areaMin: num(sp.get('m2_min')),
    features: list<Feature>(sp.get('extras'), FEATURES),
    ref: sp.get('ref')?.trim() || undefined,
    onlyAvailable: sp.get('disponibles') === '1' || undefined,
    newBuild: sp.get('obra_nueva') === '1' || undefined,
    withTour: sp.get('tour') === '1' || undefined,
    condition: (['reformado', 'a-reformar'] as const).find((c) => c === sp.get('estado')),
    bounds: parseBounds(sp.get('zona_mapa')),
  };
}

export function filtersToParams(f: Filters, extra: Record<string, string | undefined> = {}, includeOp = false): URLSearchParams {
  const sp = new URLSearchParams();
  const set = (k: string, v: string | number | boolean | undefined) => {
    if (v === undefined || v === '' || v === false) return;
    sp.set(k, v === true ? '1' : String(v));
  };
  if (includeOp) set('operacion', f.op);
  set('tipo', f.types.join(','));
  set('municipio', f.municipality);
  set('barrio', f.zone);
  set('precio_min', f.priceMin);
  set('precio_max', f.priceMax);
  set('habitaciones', f.beds);
  set('banos', f.baths);
  set('m2_min', f.areaMin);
  set('extras', f.features.join(','));
  set('ref', f.ref);
  set('disponibles', f.onlyAvailable);
  set('obra_nueva', f.newBuild);
  set('tour', f.withTour);
  set('estado', f.condition);
  set('zona_mapa', f.bounds && boundsToParam(f.bounds));
  for (const [k, v] of Object.entries(extra)) set(k, v);
  return sp;
}

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function inBounds(p: Property, b: Bounds): boolean {
  const { lat, lng } = p.location;
  return lat !== null && lng !== null && lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

export function matches(p: Property, f: Filters): boolean {
  if (f.op && p.operation !== f.op) return false;
  if (f.types.length && !f.types.includes(p.type)) return false;
  if (f.municipality && p.location.municipality !== f.municipality) return false;
  if (f.zone && p.location.zone !== f.zone) return false;
  if (f.priceMin !== undefined && (p.price === null || p.price < f.priceMin)) return false;
  if (f.priceMax !== undefined && (p.price === null || p.price > f.priceMax)) return false;
  if (f.beds !== undefined && p.beds < f.beds) return false;
  if (f.baths !== undefined && p.baths < f.baths) return false;
  if (f.areaMin !== undefined && (p.area === null || p.area < f.areaMin)) return false;
  if (f.features.length && !f.features.every((x) => p.features.includes(x))) return false;
  if (f.ref && !norm(p.ref).includes(norm(f.ref).replace(/^ref\.?\s*/, ''))) return false;
  if (f.onlyAvailable && p.status !== 'disponible') return false;
  if (f.newBuild && !p.tags.includes('obra-nueva')) return false;
  if (f.withTour && !p.tour) return false;
  if (f.condition && !p.tags.includes(f.condition)) return false;
  if (f.bounds && !inBounds(p, f.bounds)) return false;
  return true;
}

/** Disponibles primero; dentro, más fotos y más recientes */
const relevance = (p: Property) => (p.status === 'disponible' ? 100 : 0) + (p.tour ? 8 : 0) + Math.min(p.images.length, 30) / 3 + (p.publishedAt ? Date.parse(p.publishedAt) / 8.64e7 / 3650 : 0);

export function sortProperties(items: Property[], sort: SortKey): Property[] {
  const arr = items.slice();
  const price = (p: Property) => p.price ?? Number.POSITIVE_INFINITY;
  switch (sort) {
    case 'recent':
      return arr.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
    case 'price-asc':
      return arr.sort((a, b) => price(a) - price(b));
    case 'price-desc':
      return arr.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    case 'area-desc':
      return arr.sort((a, b) => (b.area ?? -1) - (a.area ?? -1));
    default:
      return arr.sort((a, b) => relevance(b) - relevance(a));
  }
}

export function countActive(f: Filters): number {
  let n = f.types.length ? 1 : 0;
  if (f.municipality || f.zone) n++;
  if (f.priceMin !== undefined || f.priceMax !== undefined) n++;
  if (f.beds) n++;
  if (f.baths) n++;
  if (f.areaMin) n++;
  n += f.features.length;
  if (f.ref) n++;
  if (f.onlyAvailable) n++;
  if (f.newBuild) n++;
  if (f.withTour) n++;
  if (f.condition) n++;
  if (f.bounds) n++;
  return n;
}

/** Municipios y barrios reales del inventario, con recuento */
export interface Place {
  municipality: string;
  zone?: string;
  label: string;
  count: number;
}
export function placesFrom(items: Property[]): Place[] {
  const m = new Map<string, Place>();
  for (const p of items) {
    const mk = p.location.municipality;
    const cur = m.get(mk) ?? { municipality: mk, label: mk, count: 0 };
    cur.count++;
    m.set(mk, cur);
    if (p.location.zone) {
      const zk = `${mk}|${p.location.zone}`;
      const z = m.get(zk) ?? { municipality: mk, zone: p.location.zone, label: `${p.location.zone} · ${mk}`, count: 0 };
      z.count++;
      m.set(zk, z);
    }
  }
  return [...m.values()].sort((a, b) => (a.municipality === 'Valladolid' ? -1 : 0) - (b.municipality === 'Valladolid' ? -1 : 0) || Number(!!a.zone) - Number(!!b.zone) || b.count - a.count);
}

/** Inmuebles similares: misma operación; tipo, zona, precio y tamaño cercanos */
export function similarTo(p: Property, all: Property[], n = 3): Property[] {
  const score = (o: Property) => {
    let s = 0;
    if (o.type === p.type) s += 3;
    if (o.location.zone && o.location.zone === p.location.zone) s += 3;
    else if (o.location.municipality === p.location.municipality) s += 1.5;
    if (p.price && o.price) s += Math.max(0, 3 - (Math.abs(o.price - p.price) / p.price) * 6);
    if (Math.abs(o.beds - p.beds) <= 1) s += 1;
    if (o.status === 'disponible') s += 1.5;
    return s;
  };
  return all
    .filter((o) => o.id !== p.id && o.operation === p.operation)
    .map((o) => [o, score(o)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([o]) => o);
}

/** Sin resultados: qué criterio quitar y cuántos inmuebles aparecerían (estado vacío útil) */
export interface Relaxation {
  label: string;
  filters: Filters;
  count: number;
}
export function relaxations(f: Filters, all: Property[]): Relaxation[] {
  const out: Relaxation[] = [];
  const tryDrop = (label: string, next: Filters) => {
    const count = all.filter((p) => matches(p, next)).length;
    if (count) out.push({ label, filters: next, count });
  };
  if (f.priceMax !== undefined) tryDrop(`Hasta ${Math.round(f.priceMax * 1.15).toLocaleString('es-ES')} €`, { ...f, priceMax: Math.round((f.priceMax * 1.15) / 1000) * 1000 });
  for (const feat of f.features) {
    tryDrop(`Sin «${FEATURE_LABEL[feat].toLowerCase()}»`, { ...f, features: f.features.filter((x) => x !== feat) });
    if (feat === 'terraza' && !f.features.includes('balcon')) tryDrop('Con balcón en vez de terraza', { ...f, features: [...f.features.filter((x) => x !== 'terraza'), 'balcon'] });
  }
  if (f.beds) tryDrop(`${f.beds - 1}+ habitaciones`, { ...f, beds: f.beds > 1 ? f.beds - 1 : undefined });
  if (f.zone) tryDrop(`Todo ${f.municipality ?? 'el municipio'}`, { ...f, zone: undefined });
  else if (f.municipality) tryDrop('Cualquier ubicación', { ...f, municipality: undefined });
  if (f.types.length) tryDrop('Cualquier tipo', { ...f, types: [] });
  if (f.bounds) tryDrop('Fuera de la zona del mapa', { ...f, bounds: undefined });
  if (f.onlyAvailable) tryDrop('Incluir reservados', { ...f, onlyAvailable: undefined });
  return out.sort((a, b) => b.count - a.count).slice(0, 4);
}
