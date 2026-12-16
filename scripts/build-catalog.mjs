/**
 * Normaliza el inventario público de la oficina (data-src/*.json, extraído de lacasa.net el 16/12/2026)
 * al modelo tipado de la web (src/data/catalog.json).
 *
 * Este script es el ADAPTADOR: en producción se sustituye por la lectura del CRM/feed del cliente
 * y debe devolver exactamente el mismo modelo (ver src/data/types.ts).
 *
 * Reglas:
 *  - No se inventan datos. Lo que no consta queda en null.
 *  - El barrio solo se asigna cuando el propio anuncio lo nombra (título, subtítulo o texto).
 *  - Ubicación APROXIMADA: las coordenadas publicadas se redondean a una celda de ~500 m y se
 *    publica el centro de la celda con un radio de 450 m. Nunca se guarda la posición exacta.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(root, 'data-src/lacasa-public-2026-12-16.json');
const OUT = path.join(root, 'src/data/catalog.json');
const raw = JSON.parse(fs.readFileSync(SRC, 'utf8'));

/** Barrio según el propio anuncio (ref → barrio). Sin entrada = «Otras zonas» del municipio. */
const ZONE = {
  LCVA46245: 'Centro', LCVA44363: 'Centro', LCVA44301: 'Centro', LCVA43984: 'Centro', LCVA43943: 'Centro',
  LCVA40960: 'Centro', LCVA40772: 'Centro', LCVA43572: 'Centro', LCVA43410: 'Centro',
  LCVA45829: 'Hospital – Universidad', LCVA45498: 'Hospital – Universidad',
  LCVA46253: 'Cuatro de Marzo', LCVA42691: 'Cuatro de Marzo',
  LCVA45716: 'Circular – Vadillos', LCVA42201: 'Circular – Vadillos',
  LCVA45561: 'Parquesol', LCVA42229: 'Parquesol', LCVA42136: 'Parquesol', LCVA40592: 'Parquesol',
  LCVA45277: 'La Victoria',
  LCVA44595: 'Delicias', LCVA41257: 'Delicias',
  LCVA42742: 'Covaresa',
  LCVA44939: 'Rondilla – Santa Clara', // barrio según su anuncio en idealista
  LCVA43599: 'Campo Grande – Paseo Zorrilla',
  LCVA44757: 'Urbanización Ribera de Duero',
};

const MUNI = {
  valladolid: 'Valladolid', cigales: 'Cigales', 'san miguel del pino': 'San Miguel del Pino', fuensaldaña: 'Fuensaldaña',
  cistérniga: 'La Cistérniga', 'la parrilla': 'La Parrilla', palencia: 'Palencia', león: 'León', 'medina del campo': 'Medina del Campo',
  'urbanización ribera de duero': 'Simancas', simancas: 'Simancas',
};
const PROVINCE = { Palencia: 'Palencia', León: 'León' };

/** Tipos del portal → tipos de la web */
const TYPE = {
  piso: ['piso', 'Piso'], loft: ['apartamento', 'Apartamento'], 'dúplex': ['duplex', 'Dúplex'], 'planta baja': ['planta-baja', 'Planta baja'],
  semidetached_villa: ['chalet', 'Chalet pareado'], terraced_villa: ['chalet', 'Chalet adosado'], villa: ['chalet', 'Chalet'],
  house: ['casa', 'Casa'], commercial_premise: ['local', 'Local comercial'], building_land: ['terreno', 'Terreno'],
};

const FEATURE = [
  [/terraza/i, 'terraza'], [/balc[oó]n/i, 'balcon'], [/aparcamiento|garaje|parking/i, 'garaje'], [/ascensor/i, 'ascensor'],
  [/jard[ií]n/i, 'jardin'], [/piscina/i, 'piscina'], [/admite animales/i, 'mascotas'],
];

const num = (s) => {
  if (s == null) return null;
  const n = Number(String(s).replace(/[^\d,]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(–-])([a-záéíóúñ])/g, (_, a, b) => a + b.toUpperCase());

/** Texto del anuncio: separa frases pegadas («necesitas.Te») en párrafos legibles, sin cambiar palabras */
function paragraphs(desc) {
  return desc
    .split('\n')
    .flatMap((p) => p.replace(/([a-záéíóúñ0-9)!?»])([.!?])(?=[A-ZÁÉÍÓÚ¿¡])/g, '$1$2\n').split('\n'))
    .map((p) => p.trim())
    .filter(Boolean)
    // Agrupa frases cortas consecutivas para no tener un párrafo por línea
    .reduce((acc, p) => {
      const last = acc[acc.length - 1];
      if (last && last.length < 260 && !/[:]$/.test(last) && !/^[-•·]/.test(p)) acc[acc.length - 1] = `${last} ${p}`;
      else acc.push(p);
      return acc;
    }, []);
}

/** Celda de ~550 m × 420 m: centro de la celda como ubicación aproximada */
const CELL = 0.005;
const approx = (v) => Math.round((Math.floor(v / CELL) + 0.5) * CELL * 1e5) / 1e5;

const IMG = 'https://cdn2.bluplat.com/';
const LARGE = 'https://cdn.lacasa.net/cache/images/ad_image_large/';

const properties = raw.map((r) => {
  const [typeKey, typeLabel] = TYPE[r.type.toLowerCase()] ?? ['piso', r.type];
  const municipality = MUNI[r.town.toLowerCase()] ?? titleCase(r.town);
  const stats = r.stats;
  const reserved = /^RESERVADO\s*-\s*/i.test(r.title);
  const title = r.title.replace(/^RESERVADO\s*-\s*/i, '').trim();
  const text = `${r.title} ${r.subtitle}`.toLowerCase();
  const features = [...new Set(r.features.flatMap((f) => FEATURE.filter(([re]) => re.test(f)).map(([, k]) => k)))];
  const year = r.year && Number(r.year) > 1800 ? Number(r.year) : null;
  const tags = [];
  if (/obra nueva/.test(text)) tags.push('obra-nueva');
  if (/a reformar/.test(text)) tags.push('a-reformar');
  if (/reformad/.test(text)) tags.push('reformado');
  if (/exclusiva/.test(text)) tags.push('exclusiva');
  const detail = (re) => r.features.find((f) => re.test(f))?.split(':').slice(1).join(':').trim() || null;
  const [d, m, y] = (r.published ?? '').split('/');
  return {
    id: r.ref,
    ref: r.ref,
    slug: `${slugify(title)}-${r.ref.toLowerCase()}`,
    operation: r.operation,
    status: reserved ? 'reservado' : 'disponible',
    type: typeKey,
    typeLabel,
    title,
    subtitle: r.subtitle || null,
    price: num(r.price),
    area: num((stats.match(/([\d.,]+)\s*m/) || [])[1]),
    beds: num((stats.match(/(\d+)\s*dorm/) || [])[1]) ?? 0,
    baths: num((stats.match(/(\d+)\s*wc/) || [])[1]) ?? 0,
    year,
    publishedAt: y ? `${y}-${m}-${d}` : null,
    features,
    tags,
    details: {
      floor: detail(/^tipo de suelo/i),
      windows: detail(/^tipo de ventanas/i),
      balconies: num((r.features.find((f) => /balc/i.test(f)) || '').match(/^(\d+)/)?.[1]) ?? null,
      parking: num((r.features.find((f) => /aparcamiento/i.test(f)) || '').match(/^(\d+)/)?.[1]) ?? null,
    },
    energy: r.energy ? { rating: r.energy.cls, consumption: num(r.energy.consumo), emissions: num(r.energy.emisiones) } : null,
    description: paragraphs(r.desc),
    location: {
      municipality,
      province: PROVINCE[municipality] ?? 'Valladolid',
      zone: ZONE[r.ref] ?? null,
      lat: Number.isFinite(r.lat) ? approx(r.lat) : null,
      lng: Number.isFinite(r.lng) ? approx(r.lng) : null,
      approxRadiusM: 450,
    },
    images: r.imgs.map((p) => ({ full: IMG + p, large: LARGE + p })),
    source: { portal: 'lacasa.net', url: `https://www.lacasa.net/inmueble/${r.ref}`, capturedAt: '2026-12-16' },
  };
});

fs.writeFileSync(OUT, JSON.stringify({ generatedAt: '2026-12-16', office: 'Punto Mantería S.L.', properties }, null, 1));
const z = {};
for (const p of properties) z[p.location.zone ?? `(${p.location.municipality})`] = (z[p.location.zone ?? `(${p.location.municipality})`] ?? 0) + 1;
console.log(`${properties.length} inmuebles → src/data/catalog.json`, z);
