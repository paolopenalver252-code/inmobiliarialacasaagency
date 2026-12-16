/**
 * Buscador en lenguaje natural · reglas locales (sin IA, sin coste, sin enviar datos fuera).
 * Procedencia: MyM src/lib/nlSearch.ts (arquitectura Potenaris): mismo contrato de salida que el
 * endpoint de IA (server/ai-search.ts) → Filters. La IA solo mejora la interpretación; los
 * resultados siempre salen del catálogo real con matches().
 *
 * «Busco un piso en Valladolid de tres habitaciones, con terraza y por menos de 250.000 €»
 *   → { op: venta, types: [piso…], municipality: Valladolid, beds: 3, features: [terraza], priceMax: 250000 }
 */
import type { Feature, Property, PropertyType } from '../data/types';
import { EMPTY_FILTERS, norm, type Filters } from './search';

const WORD_NUM: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };

const TYPE_WORDS: [RegExp, PropertyType[]][] = [
  [/\b(chalets?|adosados?|pareados?|unifamiliar(es)?|villas?)\b/, ['chalet', 'casa']],
  [/\b(casas?)\b/, ['chalet', 'casa']],
  [/\b(duplex|atico duplex)\b/, ['duplex']],
  [/\b(apartamentos?|estudios?|lofts?)\b/, ['apartamento', 'piso']],
  [/\b(bajos?|planta baja)\b/, ['planta-baja']],
  [/\b(pisos?|viviendas?|atico|aticos)\b/, ['piso', 'apartamento', 'planta-baja', 'duplex']],
  [/\b(locale?s?( comercial(es)?)?|oficinas?|negocio)\b/, ['local']],
  [/\b(terrenos?|parcelas?|solar(es)?)\b/, ['terreno']],
];

const FEATURE_WORDS: [RegExp, Feature][] = [
  [/\bterrazas?\b/, 'terraza'],
  [/\bbalcon(es)?\b/, 'balcon'],
  [/\b(garaje|parking|aparcamiento|plaza de garaje)\b/, 'garaje'],
  [/\bascensor\b/, 'ascensor'],
  [/\bjardin(es)?\b/, 'jardin'],
  [/\bpiscinas?\b/, 'piscina'],
  [/\b(mascotas?|perros?|gatos?|animales)\b/, 'mascotas'],
];

const MAX_WORDS = /(hasta|maximo|max|menos de|por debajo de|no mas de|presupuesto|que no pase de|tope)\s*(de\s*)?$/;
const MIN_WORDS = /(desde|minimo|mas de|a partir de|por encima de|superior a)\s*(de\s*)?$/;

function parseAmount(raw: string, unit?: string): number | null {
  let n = Number(raw.replace(/\.(?=\d{3}\b)/g, '').replace(/\s(?=\d{3}\b)/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  const u = (unit || '').trim();
  if (/^(k|mil)$/.test(u)) n *= 1_000;
  else if (/^(m|millon|millones)$/.test(u)) n *= 1_000_000;
  return n;
}

export interface NlResult {
  filters: Filters;
  /** Fragmentos reconocidos, para enseñar cómo se ha interpretado */
  understood: string[];
  source: 'local' | 'ia';
}

/** Lugares reales del catálogo (municipios y barrios), con alias habituales */
const ALIAS: Record<string, string> = {
  'paseo zorrilla': 'campo grande – paseo zorrilla', 'campo grande': 'campo grande – paseo zorrilla', zorrilla: 'campo grande – paseo zorrilla',
  hospital: 'hospital – universidad', clinico: 'hospital – universidad', universidad: 'hospital – universidad',
  circular: 'circular – vadillos', vadillos: 'circular – vadillos', rondilla: 'rondilla – santa clara', 'santa clara': 'rondilla – santa clara',
  '4 de marzo': 'cuatro de marzo', centro: 'centro', 'la cisterniga': 'la cisterniga', cisterniga: 'la cisterniga',
  pucela: 'valladolid', 'ribera de duero': 'urbanizacion ribera de duero',
};

export function parseNaturalQuery(query: string, catalog: Property[]): NlResult {
  let q = norm(query).replace(/[¿?¡!]/g, ' ');
  const f: Filters = { ...EMPTY_FILTERS, types: [], features: [] };
  const understood: string[] = [];

  // Operación
  if (/\b(alquiler|alquilar|alquilo|arrendar|en renta|al mes|mensuales?)\b/.test(q)) (f.op = 'alquiler'), understood.push('alquiler');
  else if (/\b(comprar|compra|venta|en propiedad)\b/.test(q)) (f.op = 'venta'), understood.push('compra');

  // Referencia
  const ref = q.match(/\b(lcva\s*\d{4,6})\b/);
  if (ref) (f.ref = ref[1].replace(/\s/g, '').toUpperCase()), understood.push(`ref. ${f.ref}`);

  // Lugar: barrio o municipio reales del inventario (el más largo primero)
  for (const [a, b] of Object.entries(ALIAS)) q = q.replace(new RegExp(`\\b${a}\\b`, 'g'), b);
  const places = new Map<string, { municipality: string; zone?: string }>();
  for (const p of catalog) {
    places.set(norm(p.location.municipality), { municipality: p.location.municipality });
    if (p.location.zone) places.set(norm(p.location.zone), { municipality: p.location.municipality, zone: p.location.zone });
  }
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const zoneHit = [...places.entries()].filter(([, v]) => v.zone).sort((a, b) => b[0].length - a[0].length).find(([k]) => new RegExp(`\\b${esc(k)}\\b`).test(q));
  const muniHit = [...places.entries()].filter(([, v]) => !v.zone).sort((a, b) => b[0].length - a[0].length).find(([k]) => new RegExp(`\\b${esc(k)}\\b`).test(q));
  if (zoneHit) {
    f.municipality = zoneHit[1].municipality;
    f.zone = zoneHit[1].zone;
    understood.push(zoneHit[1].zone!);
  } else if (muniHit) {
    f.municipality = muniHit[1].municipality;
    understood.push(muniHit[1].municipality);
  }

  // Tipo
  for (const [re, types] of TYPE_WORDS) {
    const m = q.match(re);
    if (m) {
      f.types = types;
      understood.push(m[0]);
      break;
    }
  }

  // Habitaciones y baños
  const numToken = `(\\d+|${Object.keys(WORD_NUM).join('|')})`;
  const toNum = (s: string) => (/^\d+$/.test(s) ? Number(s) : WORD_NUM[s]);
  const bm = q.match(new RegExp(`${numToken}\\s*(o mas\\s*)?(habitaciones|habitacion|dormitorios|dormitorio|hab\\.?|cuartos?)\\b`));
  if (bm) (f.beds = toNum(bm[1])), understood.push(`${f.beds}+ habitaciones`);
  const ba = q.match(new RegExp(`${numToken}\\s*(o mas\\s*)?(banos|bano|aseos)\\b`));
  if (ba) (f.baths = toNum(ba[1])), understood.push(`${f.baths}+ baños`);

  // Superficie
  const areaM = q.match(/(\d{2,4})\s*(m2|m²|metros)/);
  if (areaM) (f.areaMin = Number(areaM[1])), understood.push(`${areaM[1]} m² o más`);

  // Precio: «250.000 €», «250 000», «250k», «250 mil», «1,2 millones»; también «entre X y Y»
  const qNoArea = areaM ? q.replace(areaM[0], ' ') : q;
  const priceRe = /(\d{1,3}(?:[.\s]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|mil|millon|millones|m)?\b\s*(€|eur|euros)?/g;
  const between = qNoArea.match(/entre\s+([\d.,\s]+(?:k|mil)?)\s*(?:€|euros)?\s+y\s+([\d.,\s]+(?:k|mil)?)/);
  for (const m of qNoArea.matchAll(priceRe)) {
    const amount = parseAmount(m[1], m[2]);
    const isMoney = Boolean(m[2] || m[3]) || (amount !== null && amount >= 10_000);
    if (amount === null || !isMoney) continue;
    // En alquiler los importes son mensuales (300–5.000 €); en venta, mayores
    if (amount < 300) continue;
    const before = qNoArea.slice(Math.max(0, (m.index ?? 0) - 30), m.index);
    if (between && between[1].includes(m[1])) f.priceMin = amount;
    else if (MIN_WORDS.test(before) && !MAX_WORDS.test(before)) f.priceMin = amount;
    else f.priceMax = amount;
  }
  if (f.priceMin !== undefined) understood.push(`desde ${f.priceMin.toLocaleString('es-ES')} €`);
  if (f.priceMax !== undefined) understood.push(`hasta ${f.priceMax.toLocaleString('es-ES')} €`);
  if (!f.op && f.priceMax !== undefined && f.priceMax <= 5000) (f.op = 'alquiler'), understood.push('alquiler');

  // Extras
  for (const [re, feat] of FEATURE_WORDS) {
    const m = q.match(re);
    if (m && !f.features.includes(feat)) (f.features.push(feat), understood.push(m[0]));
  }
  if (/(obra nueva|a estrenar|nueva construccion)/.test(q)) (f.newBuild = true), understood.push('obra nueva');
  if (/(visita virtual|tour virtual|recorrido virtual|tour 3d|visita 3d)/.test(q)) (f.withTour = true), understood.push('visita virtual');
  if (/\b(disponibles?|no reservad[oa]s?)\b/.test(q)) (f.onlyAvailable = true), understood.push('solo disponibles');

  return { filters: f, understood, source: 'local' };
}
