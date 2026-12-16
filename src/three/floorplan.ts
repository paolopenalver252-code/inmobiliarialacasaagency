/**
 * Distribución de una VIVIENDA DE DEMOSTRACIÓN (no corresponde a ningún inmueble del catálogo).
 * Formato reutilizable: estancias rectangulares en metros + puertas y ventanas sobre las líneas de
 * muro. El mismo JSON genera el plano 3D (three.js) y la alternativa SVG accesible sin WebGL.
 */
export type RoomKind = 'estar' | 'cocina' | 'dormitorio' | 'bano' | 'paso' | 'exterior';

export interface Room {
  id: string;
  name: string;
  kind: RoomKind;
  /** Rectángulo en metros: x hacia la derecha, z hacia abajo en el plano */
  x: number;
  z: number;
  w: number;
  d: number;
  note: string;
}

/** Hueco sobre una línea de muro: eje 'x' = muro horizontal (z fija), eje 'z' = muro vertical (x fija) */
export interface Opening {
  axis: 'x' | 'z';
  at: number;
  from: number;
  to: number;
  type: 'door' | 'window' | 'balcony';
}

export interface Plan {
  name: string;
  rooms: Room[];
  openings: Opening[];
  wallHeight: number;
}

export const DEMO_PLAN: Plan = {
  name: 'Piso de demostración · 3 dormitorios',
  wallHeight: 2.6,
  rooms: [
    { id: 'salon', name: 'Salón-comedor', kind: 'estar', x: 0, z: 0, w: 5.5, d: 4.5, note: 'Estancia principal con salida a la terraza.' },
    { id: 'cocina', name: 'Cocina', kind: 'cocina', x: 5.5, z: 0, w: 3.7, d: 3.2, note: 'Cocina independiente con ventana exterior.' },
    { id: 'paso', name: 'Distribuidor', kind: 'paso', x: 5.5, z: 3.2, w: 3.7, d: 1.3, note: 'Reparte a dormitorios y baños.' },
    { id: 'principal', name: 'Dormitorio principal', kind: 'dormitorio', x: 9.2, z: 0, w: 2.8, d: 4.5, note: 'Con baño en suite.' },
    { id: 'suite', name: 'Baño en suite', kind: 'bano', x: 9.2, z: 4.5, w: 2.8, d: 3.5, note: 'Ducha y lavabo doble.' },
    { id: 'dorm2', name: 'Dormitorio 2', kind: 'dormitorio', x: 0, z: 4.5, w: 3.6, d: 3.5, note: 'Dormitorio doble exterior.' },
    { id: 'dorm3', name: 'Dormitorio 3', kind: 'dormitorio', x: 3.6, z: 4.5, w: 3.0, d: 3.5, note: 'Dormitorio o despacho.' },
    { id: 'bano', name: 'Baño', kind: 'bano', x: 6.6, z: 4.5, w: 2.6, d: 3.5, note: 'Baño completo con bañera.' },
    { id: 'terraza', name: 'Terraza', kind: 'exterior', x: 0, z: -1.8, w: 5.5, d: 1.8, note: 'Terraza cubierta orientada al salón.' },
  ],
  openings: [
    // Salón ↔ terraza (ventanal) y salón ↔ distribuidor
    { axis: 'x', at: 0, from: 0.7, to: 4.6, type: 'balcony' },
    { axis: 'z', at: 5.5, from: 3.4, to: 4.3, type: 'door' },
    // Cocina
    { axis: 'x', at: 3.2, from: 6.0, to: 6.9, type: 'door' },
    { axis: 'x', at: 0, from: 6.4, to: 8.4, type: 'window' },
    // Dormitorio principal y suite
    { axis: 'z', at: 9.2, from: 3.4, to: 4.3, type: 'door' },
    { axis: 'x', at: 0, from: 9.8, to: 11.4, type: 'window' },
    { axis: 'x', at: 4.5, from: 10.0, to: 10.8, type: 'door' },
    { axis: 'x', at: 8, from: 10.1, to: 11.1, type: 'window' },
    // Dormitorios 2 y 3, baño
    { axis: 'x', at: 4.5, from: 2.5, to: 3.3, type: 'door' },
    { axis: 'x', at: 4.5, from: 5.65, to: 6.45, type: 'door' },
    { axis: 'x', at: 4.5, from: 7.2, to: 8.0, type: 'door' },
    { axis: 'x', at: 8, from: 0.9, to: 2.7, type: 'window' },
    { axis: 'x', at: 8, from: 4.2, to: 5.9, type: 'window' },
    { axis: 'z', at: 0, from: 1.0, to: 3.4, type: 'window' },
  ],
};

export const area = (r: Room) => Math.round(r.w * r.d * 10) / 10;
export const builtArea = (p: Plan) => Math.round(p.rooms.filter((r) => r.kind !== 'exterior').reduce((s, r) => s + r.w * r.d, 0));

export interface WallSeg {
  axis: 'x' | 'z';
  at: number;
  from: number;
  to: number;
  /** Altura inferior y superior (para antepechos y dinteles) */
  y0: number;
  y1: number;
  kind: 'wall' | 'rail' | 'glass';
}

/**
 * Muros a partir de las estancias: rasteriza los bordes en celdas de 10 cm (las aristas compartidas se
 * fusionan solas), resta puertas y ventanas y une las celdas contiguas en segmentos.
 */
export function buildWalls(plan: Plan): WallSeg[] {
  const H = plan.wallHeight;
  const dm = (v: number) => Math.round(v * 10);
  const lines = new Map<string, Map<number, 'wall' | 'rail'>>();
  const mark = (axis: 'x' | 'z', at: number, a: number, b: number, kind: 'wall' | 'rail') => {
    const key = `${axis}:${dm(at)}`;
    const cells = lines.get(key) ?? new Map();
    for (let c = dm(a); c < dm(b); c++) if (cells.get(c) !== 'wall') cells.set(c, kind);
    lines.set(key, cells);
  };
  for (const r of plan.rooms) {
    const k = r.kind === 'exterior' ? 'rail' : 'wall';
    mark('x', r.z, r.x, r.x + r.w, k);
    mark('x', r.z + r.d, r.x, r.x + r.w, k);
    mark('z', r.x, r.z, r.z + r.d, k);
    mark('z', r.x + r.w, r.z, r.z + r.d, k);
  }
  const out: WallSeg[] = [];
  const openCells = new Map<string, Map<number, Opening['type']>>();
  for (const o of plan.openings) {
    const key = `${o.axis}:${dm(o.at)}`;
    const m = openCells.get(key) ?? new Map();
    for (let c = dm(o.from); c < dm(o.to); c++) m.set(c, o.type);
    openCells.set(key, m);
  }
  for (const [key, cells] of lines) {
    const [axis, atS] = key.split(':') as ['x' | 'z', string];
    const at = Number(atS) / 10;
    const open = openCells.get(key) ?? new Map();
    const sorted = [...cells.keys()].sort((a, b) => a - b);
    // Agrupa por tramos homogéneos (tipo de muro + tipo de hueco)
    let start = sorted[0];
    let prev = sorted[0];
    const sig = (c: number) => `${cells.get(c)}|${open.get(c) ?? ''}`;
    const flush = (a: number, b: number) => {
      const kind = cells.get(a)!;
      const hole = open.get(a);
      const from = a / 10;
      const to = (b + 1) / 10;
      if (kind === 'rail') {
        if (!hole) out.push({ axis, at, from, to, y0: 0.98, y1: 1.05, kind: 'rail' }, { axis, at, from, to, y0: 0.04, y1: 0.98, kind: 'glass' });
        return;
      }
      if (!hole) return void out.push({ axis, at, from, to, y0: 0, y1: H, kind: 'wall' });
      if (hole === 'door') return void out.push({ axis, at, from, to, y0: 2.1, y1: H, kind: 'wall' });
      if (hole === 'window') out.push({ axis, at, from, to, y0: 0, y1: 0.95, kind: 'wall' }, { axis, at, from, to, y0: 0.95, y1: 2.15, kind: 'glass' });
      if (hole === 'balcony') out.push({ axis, at, from, to, y0: 0, y1: 2.15, kind: 'glass' });
      out.push({ axis, at, from, to, y0: 2.15, y1: H, kind: 'wall' });
    };
    for (let i = 1; i <= sorted.length; i++) {
      const c = sorted[i];
      if (c === prev + 1 && sig(c) === sig(start)) {
        prev = c;
        continue;
      }
      flush(start, prev);
      start = c;
      prev = c;
    }
  }
  return out;
}
