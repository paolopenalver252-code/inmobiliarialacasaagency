/**
 * Kit del recorrido 3D: materiales PBR compartidos y mobiliario detallado construido por código
 * (cantos redondeados, tejidos, veta, cerámica, metal). Cada mueble mira hacia +z local y su origen
 * es el centro de su huella en el suelo; el motor lo coloca, lo gira y lo arrima a la pared.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Finish, Item } from './tours';
import * as T from './textures';

type Std = THREE.MeshStandardMaterial;
export interface Kit {
  f: Finish;
  mats: Set<THREE.Material>;
  m: Record<string, Std>;
  fab: (color: string, kind?: 'tela' | 'lino') => Std;
  /** Tapicería con cuerpo (jaspe, terciopelo con brillo de pelo, bouclé o punto) */
  cloth: (color: string, kind: 'jaspe' | 'terciopelo' | 'boucle' | 'punto') => Std;
  /** Tela estampada de colcha */
  pattern: (ink: string, ground: string) => Std;
  /** Pintura de pared en otro color (pared de acento) */
  paint: (color: string) => Std;
  solid: (color: string, roughness: number, metalness?: number) => Std;
  wood: (color?: string, roughness?: number) => Std;
  tile: (base: string, w: number, h: number, roughness: number, bond?: boolean) => Std;
  books: Std[];
  leaves: Std[];
}

export const darken = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join('')}`;
};

export function makeKit(f: Finish): Kit {
  const mats = new Set<THREE.Material>();
  const memo = new Map<string, Std>();
  const std = (key: string, p: THREE.MeshStandardMaterialParameters) => {
    let m = memo.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial(p);
      memo.set(key, m);
      mats.add(m);
    }
    return m;
  };
  const fabT = T.fabric('tela');
  const linT = T.fabric('lino');
  const woodT = T.furnitureWood();
  const plast = T.plaster(2);
  const fab = (color: string, kind: 'tela' | 'lino' = 'tela') => {
    const t = kind === 'lino' ? linT : fabT;
    return std(`fab${kind}${color}`, { color, map: t.map, bumpMap: t.bump, bumpScale: 1.1, roughness: 1 });
  };
  const solid = (color: string, roughness: number, metalness = 0) => std(`s${color}${roughness}${metalness}`, { color, roughness, metalness });
  const wood = (color = '#ffffff', roughness = 0.55) => std(`w${color}${roughness}`, { color, map: woodT.map, bumpMap: woodT.bump, bumpScale: 0.5, roughness });
  const cloth = (color: string, kind: 'jaspe' | 'terciopelo' | 'boucle' | 'punto') => {
    const key = `cl${kind}${color}`;
    const hit = memo.get(key);
    if (hit) return hit;
    const t = T.cloth(kind);
    const m =
      kind === 'terciopelo'
        ? new THREE.MeshPhysicalMaterial({ color, map: t.map, bumpMap: t.bump, bumpScale: 0.4, roughness: 0.78, sheen: 1, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff4e0'), 0.45), sheenRoughness: 0.32 })
        : new THREE.MeshStandardMaterial({ color, map: t.map, bumpMap: t.bump, bumpScale: kind === 'boucle' ? 2 : 1.2, roughness: 1 });
    memo.set(key, m);
    mats.add(m);
    return m;
  };
  const pattern = (ink: string, ground: string) => {
    const t = T.damask(ink, ground);
    return std(`pat${ink}${ground}`, { map: t.map, bumpMap: t.bump, bumpScale: 0.8, roughness: 0.95 });
  };
  const tile = (base: string, w: number, h: number, roughness: number, bond = false) => {
    const t = T.tiles(base, w, h, { bond });
    return std(`t${base}${w}${h}${bond}${roughness}`, { color: '#ffffff', map: t.map, bumpMap: t.bump, bumpScale: 1, roughness });
  };
  const floor = T.woodFloor(f.floor.base, f.floor.dark, f.floor.plank);
  const counter = T.stone(f.counter === 'madera' ? 'piedra' : f.counter);
  const floorWood = std('floorWood', { map: floor.map, bumpMap: floor.bump, bumpScale: 0.7, roughness: 0.3, envMapIntensity: 1.3 });
  const marble = T.stone('marmol');
  const big = T.plaster(4);
  const wall = (s: { base: string; w: number; h: number }) => [Math.max(s.w, s.h), Math.min(s.w, s.h)] as const;
  const [bw, bh] = wall(f.bathWall);
  const [sw, sh] = wall(f.splash);
  const ceramic = new THREE.MeshPhysicalMaterial({ color: '#f7f7f5', roughness: 0.14, clearcoat: 0.7, clearcoatRoughness: 0.08 });
  const paint = (color: string) => std(`paint${color}`, { color, map: plast.map, bumpMap: plast.bump, bumpScale: 0.3, roughness: 0.93 });
  const glass = new THREE.MeshStandardMaterial({ color: '#dce7ec', transparent: true, opacity: 0.13, roughness: 0.03, metalness: 0.15, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide });
  const curtain = new THREE.MeshStandardMaterial({ color: '#f7f4ee', map: linT.map, transparent: true, opacity: 0.8, roughness: 1, side: THREE.DoubleSide, emissive: '#57544e', emissiveMap: linT.map });
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#f3ead9', map: linT.map, emissive: '#ffcf8f', emissiveIntensity: 0.85, roughness: 1, side: THREE.DoubleSide });
  const contact = new THREE.MeshBasicMaterial({ map: T.contactShadow(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  for (const m of [ceramic, glass, curtain, shadeMat, contact]) mats.add(m);
  const m: Record<string, Std> = {
    paint: paint(f.wall),
    ceiling: std('ceiling', { color: f.ceiling, map: plast.map, roughness: 0.97 }),
    facade: std('facade', { color: f.facade, map: big.map, bumpMap: big.bump, bumpScale: 0.6, roughness: 0.95 }),
    floorWood,
    bathFloor: tile(f.bathFloor.base, f.bathFloor.w, f.bathFloor.h, 0.45),
    kitchenFloor: f.kitchenWood ? floorWood : tile(f.kitchenFloor.base, f.kitchenFloor.w, f.kitchenFloor.h, 0.2),
    bathWall: tile(f.bathWall.base, bw, bh, 0.16, bw / bh >= 2),
    splash: tile(f.splash.base, sw, sh, 0.14, sw / sh >= 2),
    outdoor: tile('#b9ad9d', 0.33, 0.33, 0.85),
    trim: solid(f.frame, 0.4),
    door: f.doorWood ? wood(f.doorWood, 0.42) : solid(f.door, 0.3),
    doorFrame: f.doorWood ? wood(f.doorWood, 0.45) : solid(f.frame, 0.4),
    skirting: f.skirting?.wood ? wood(f.skirting.color, 0.45) : solid(f.skirting?.color ?? f.frame, 0.4),
    radiator: std('radiator', { color: '#f3f1eb', roughness: 0.3, metalness: 0.15 }),
    opal: std('opal', { color: '#fbf8f2', emissive: '#ffe2bd', emissiveIntensity: 0.8, roughness: 0.3 }),
    wicker: std('wicker', { color: '#b98f5c', map: T.cloth('punto').map, bumpMap: T.cloth('punto').bump, bumpScale: 2, roughness: 0.9 }),
    vanity: wood(f.vanityWood, 0.4),
    entry: wood('#7d5a42', 0.5),
    chrome: solid('#f0f0f0', 0.1, 1),
    steel: solid('#d2d5d8', 0.3, 1),
    black: solid('#242528', 0.45, 0.6),
    brass: solid('#c9a35e', 0.28, 1),
    winFrame: solid(f.windowFrame, 0.42, 0.35),
    mirror: solid('#e3e8ea', 0.02, 1),
    oak: wood(f.woods.light, 0.52),
    walnut: wood(f.woods.dark, 0.42),
    lacquer: solid('#f3f2ee', 0.3),
    front: solid(f.kitchenFront, 0.22),
    counter: f.counter === 'madera' ? wood('#eab27a', 0.38) : std('counter', { map: counter.map, bumpMap: counter.bump, bumpScale: 0.3, roughness: f.counter === 'granito' ? 0.18 : 0.22 }),
    marble: std('marble', { map: marble.map, bumpMap: marble.bump, bumpScale: 0.2, roughness: 0.16 }),
    blackGlass: solid('#0b0c0e', 0.07, 0.3),
    appliance: solid('#f0f0ee', 0.3),
    dark: solid('#2b2c2f', 0.6),
    bulb: std('bulb', { color: '#fff7ea', emissive: '#fff0d4', emissiveIntensity: 2.4 }),
    led: std('led', { color: '#fff7ea', emissive: '#ffe6bf', emissiveIntensity: 1.6 }),
    soil: solid('#3a2c22', 1),
    terracotta: solid('#b4684a', 0.8),
    potWhite: solid('#e9e5de', 0.45),
    potBlack: solid('#2d2d2e', 0.55),
    trunk: solid('#5d4634', 0.9),
    linen: fab('#f3efe8', 'lino'),
    duvet: fab('#ece6dc', 'lino'),
    towel: fab('#e7e0d3', 'lino'),
    shutter: std('shutter', { color: '#b7b3ab', map: T.slats(), roughness: 0.6, metalness: 0.2 }),
    paper: solid('#f7f5f0', 0.9),
    ground: solid('#8f8a83', 1),
    road: solid('#5f5f61', 0.95),
    ceramic: ceramic as unknown as Std,
    glass,
    curtain,
    shade: shadeMat,
    contact: contact as unknown as Std,
  };
  const books = ['#8c3b2e', '#2f4a5c', '#c9b28a', '#4d5b3c', '#e3dccf', '#1f2329', '#a36d3f', '#6b6f7a'].map((c) => solid(c, 0.75));
  const leaves = ['#4c6a37', '#5b7a40', '#3d5732', '#7d8c69'].map((c) =>
    std(`leaf${c}`, { color: c, roughness: 0.55, side: THREE.DoubleSide }),
  );
  return { f, mats, m, fab, cloth, pattern, paint, solid, wood, tile, books, leaves };
}

/* ───────────────────────── Geometría ───────────────────────── */

/** UV en metros según la cara dominante (proyección de caja): las texturas no se estiran */
export function boxUV(g: THREE.BufferGeometry, ox = 0, oy = 0, oz = 0) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    const x = p.getX(i) + ox;
    const y = p.getY(i) + oy;
    const z = p.getZ(i) + oz;
    if (ay >= ax && ay >= az) (uv[i * 2] = x), (uv[i * 2 + 1] = z);
    else if (ax >= az) (uv[i * 2] = z), (uv[i * 2 + 1] = y);
    else (uv[i * 2] = x), (uv[i * 2 + 1] = y);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

interface PutOpts {
  rx?: number;
  ry?: number;
  rz?: number;
  cast?: boolean;
  uv?: boolean;
  seg?: number;
}
export function put(g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, o: PutOpts = {}) {
  if (o.uv !== false) boxUV(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  mesh.castShadow = o.cast ?? !(mat as THREE.MeshStandardMaterial).transparent;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
/** Caja apoyada por su base (y = cara inferior); r > 0 → cantos redondeados */
export const bx = (g: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0, o: PutOpts = {}) =>
  put(g, r > 0 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 1, r) : new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, o);
export const cy = (g: THREE.Object3D, mat: THREE.Material, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 24, o: PutOpts & { open?: boolean } = {}) =>
  put(g, new THREE.CylinderGeometry(rt, rb, h, seg, 1, o.open ?? false), mat, x, y + h / 2, z, o);
/**
 * Cojín o tapizado mullido: caja subdividida con cantos redondeados y abombada en su eje más fino.
 * A diferencia de una caja redondeada, las caras se curvan y la luz las modela como un textil.
 */
export function pillowGeo(w: number, h: number, d: number, puff = 0, r = 0.04, seg = 8) {
  const dims = [w / 2, h / 2, d / 2];
  const rr = Math.max(0.002, Math.min(r, ...dims.map((x) => x - 0.002)));
  const thin = dims.indexOf(Math.min(...dims));
  const big = Math.max(...dims);
  const segs = dims.map((x) => Math.max(2, Math.round((seg * x) / big)));
  let g: THREE.BufferGeometry = new THREE.BoxGeometry(w, h, d, segs[0], segs[1], segs[2]);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const v = [0, 0, 0];
  const a = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i);
    v[1] = p.getY(i);
    v[2] = p.getZ(i);
    const c = v.map((x, k) => Math.max(-dims[k] + rr, Math.min(dims[k] - rr, x)));
    const o = v.map((x, k) => x - c[k]);
    const L = Math.hypot(o[0], o[1], o[2]);
    for (let k = 0; k < 3; k++) a[k] = c[k] + (L > 1e-7 ? (o[k] / L) * rr : 0);
    let f = 1;
    for (let k = 0; k < 3; k++) if (k !== thin) f *= 1 - (a[k] / dims[k]) ** 2;
    a[thin] += Math.sign(a[thin]) * puff * Math.max(0, f);
    p.setXYZ(i, a[0], a[1], a[2]);
  }
  g.computeVertexNormals();
  return g;
}
/** Cojín apoyado por su base */
export const pl = (g: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, puff = 0.02, r = 0.05, o: PutOpts = {}) =>
  put(g, pillowGeo(w, h, d, puff, r), mat, x, y + h / 2, z, o);

/** Caída de tela: plano con pliegues que se abren hacia el borde inferior (colchas, mantas) */
function drape(len: number, drop: number, folds: number, amp: number, seed: number) {
  const g = new THREE.PlaneGeometry(len, drop, Math.max(8, Math.round(len * 40)), 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const t = 0.5 - p.getY(i) / drop; // 0 arriba, 1 abajo
    const w = Math.sin((x / len) * Math.PI * folds + seed) * 0.6 + Math.sin((x / len) * Math.PI * folds * 2.3 + seed * 2) * 0.4;
    p.setZ(i, w * amp * t * t);
  }
  g.computeVertexNormals();
  return g;
}

/** Varilla entre dos puntos */
function rod(g: THREE.Object3D, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) {
  const len = a.distanceTo(b);
  const mesh = put(g, new THREE.CylinderGeometry(r * 0.8, r, len, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}

/* ───────────────────────── Plantas ───────────────────────── */
const leafCache = new Map<string, THREE.BufferGeometry>();
function leafGeo(L: number, W: number, curve: number) {
  const key = `${L}${W}${curve}`;
  let g = leafCache.get(key);
  if (g) return g;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(W, L * 0.42, 0, L);
  s.quadraticCurveTo(-W, L * 0.42, 0, 0);
  g = new THREE.ShapeGeometry(s, 5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i) / L;
    p.setZ(i, -y * y * L * curve + Math.abs(x) * 0.45);
  }
  g.computeVertexNormals();
  g.rotateX(Math.PI / 2);
  leafCache.set(key, g);
  return g;
}
export const disposeLeafCache = () => (leafCache.forEach((g) => g.dispose()), leafCache.clear());

/** Hojas fusionadas en una malla por material: posición, dirección hacia la que crece y giro */
function foliage(g: THREE.Object3D, mats: Std[], leaves: { p: THREE.Vector3; dir: THREE.Vector3; L: number; W: number; curve: number }[], r: () => number) {
  const groups = new Map<Std, THREE.BufferGeometry[]>();
  const o = new THREE.Object3D();
  for (const lf of leaves) {
    o.position.copy(lf.p);
    o.lookAt(lf.p.clone().add(lf.dir));
    o.rotateZ((r() - 0.5) * 1.2);
    o.updateMatrix();
    const geo = leafGeo(lf.L, lf.W, lf.curve).clone().applyMatrix4(o.matrix);
    const mat = mats[Math.floor(r() * mats.length)];
    const list = groups.get(mat) ?? [];
    list.push(geo);
    groups.set(mat, list);
  }
  for (const [mat, list] of groups) {
    const merged = mergeGeometries(list);
    list.forEach((x) => x.dispose());
    if (merged) put(g, merged, mat, 0, 0, 0, { uv: false, cast: true });
  }
}

function plant(k: Kit, v: string, h: number, r: () => number): THREE.Group {
  const g = new THREE.Group();
  const small = v === 'hierbas';
  const potH = small ? 0.11 : Math.min(0.42, Math.max(0.16, h * 0.27));
  const potR = small ? 0.075 : potH * 0.62;
  const potMat = small ? k.m.terracotta : [k.m.potWhite, k.m.terracotta, k.m.potBlack][Math.floor(r() * 3)];
  cy(g, potMat, potR, potR * 0.8, potH, 0, 0, 0, 28);
  cy(g, k.m.soil, potR * 0.92, potR * 0.92, 0.01, 0, potH - 0.025, 0, 20);
  const top = potH - 0.02;
  const greens = v === 'olivo' ? [k.leaves[3]] : k.leaves.slice(0, 3);
  const leaves: { p: THREE.Vector3; dir: THREE.Vector3; L: number; W: number; curve: number }[] = [];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  if (v === 'monstera') {
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.5;
      const len = 0.3 + r() * (h - potH) * 0.75;
      const out = 0.15 + r() * 0.3;
      const tip = V(Math.cos(a) * out, top + len, Math.sin(a) * out);
      rod(g, k.leaves[0], V(0, top, 0), tip, 0.008);
      const dir = V(Math.cos(a), 0.35 + r() * 0.5, Math.sin(a)).normalize();
      leaves.push({ p: tip, dir, L: 0.3 + r() * 0.1, W: 0.32, curve: 0.25 });
    }
  } else if (v === 'hierbas') {
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2;
      const rr = r() * 0.06;
      const p = V(Math.cos(a) * rr, top + 0.02 + r() * 0.12, Math.sin(a) * rr);
      leaves.push({ p, dir: V(Math.cos(a) * 0.6, 0.6 + r(), Math.sin(a) * 0.6).normalize(), L: 0.045, W: 0.03, curve: 0.2 });
    }
  } else {
    const olive = v === 'olivo';
    const stems = olive ? 1 : 3;
    const crownY = top + (h - top) * (olive ? 0.66 : 0.6);
    for (let s = 0; s < stems; s++) {
      const lean = V((r() - 0.5) * 0.18, 0, (r() - 0.5) * 0.18);
      rod(g, k.m.trunk, V(lean.x * 0.2, top, lean.z * 0.2), V(lean.x, crownY + (h - crownY) * 0.4, lean.z), olive ? 0.022 : 0.012, 7);
    }
    const n = olive ? 260 : Math.round(110 * h);
    const rx = olive ? 0.32 : 0.24 + h * 0.08;
    const ry = (h - top) * (olive ? 0.32 : 0.4);
    for (let i = 0; i < n; i++) {
      const u = r() * Math.PI * 2;
      const w = Math.acos(2 * r() - 1);
      const s = 0.55 + 0.45 * Math.sqrt(r());
      const d = V(Math.sin(w) * Math.cos(u), Math.cos(w), Math.sin(w) * Math.sin(u));
      const p = V(d.x * rx * s, crownY + d.y * ry * s, d.z * rx * s);
      const dir = d.clone().add(V((r() - 0.5) * 0.8, -0.35, (r() - 0.5) * 0.8)).normalize();
      leaves.push(olive ? { p, dir, L: 0.065, W: 0.014, curve: 0.1 } : { p, dir, L: 0.085 + r() * 0.035, W: 0.05, curve: 0.3 });
    }
  }
  foliage(g, greens, leaves, r);
  return g;
}

/* ───────────────────────── Piezas reutilizables ───────────────────────── */
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Vela en vaso */
function candle(g: THREE.Object3D, k: Kit, x: number, y: number, z: number) {
  cy(g, k.m.glass, 0.04, 0.036, 0.09, x, y, z, 20, { cast: false, uv: false });
  cy(g, k.m.paper, 0.034, 0.034, 0.05, x, y + 0.005, z, 20);
}

/** Bandeja con vela y cuenco */
function tray(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, r: () => number) {
  cy(g, k.m.brass, 0.17, 0.16, 0.018, x, y, z, 40);
  candle(g, k, x - 0.06, y + 0.018, z + 0.02);
  const pts = [0, 0.3, 0.7, 1].map((t, i) => new THREE.Vector2([0.03, 0.06, 0.075, 0.08][i], t * 0.06));
  put(g, new THREE.LatheGeometry(pts, 24), r() < 0.5 ? k.m.ceramic : k.m.terracotta, x + 0.07, y + 0.018, z - 0.02);
}

/** Marco de fotografía apoyado (de pie, ligeramente inclinado) */
function frame(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, w: number, h: number, seed: string) {
  const f = new THREE.Group();
  bx(f, seed.length % 2 ? k.m.black : k.m.oak, w, h, 0.016, 0, 0, 0, 0.002, { cast: false });
  bx(f, k.m.paper, w - 0.03, h - 0.03, 0.002, 0, 0.015, 0.008, 0, { cast: false });
  const mat = new THREE.MeshStandardMaterial({ map: T.art(seed, k.f.accents), roughness: 0.6 });
  k.mats.add(mat);
  put(f, new THREE.BoxGeometry((w - 0.03) * 0.78, (h - 0.03) * 0.78, 0.002), mat, 0, h / 2, 0.01, { uv: false, cast: false });
  f.position.set(x, y, z);
  f.rotation.x = -0.12;
  g.add(f);
}

/** Ramo de flores en jarrón de vidrio: tallos, hojas y corolas */
function bouquet(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, color: string, r: () => number) {
  const vh = 0.2;
  cy(g, k.m.glass, 0.05, 0.04, vh, x, y, z, 24, { cast: false, uv: false });
  cy(g, k.solid('#9fb48a', 0.2), 0.045, 0.036, vh * 0.55, x, y + 0.004, z, 20, { cast: false });
  const stems: THREE.BufferGeometry[] = [];
  const heads: THREE.BufferGeometry[] = [];
  const leaves: { p: THREE.Vector3; dir: THREE.Vector3; L: number; W: number; curve: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    const rr = 0.04 + r() * 0.13;
    const tip = V3(x + Math.cos(a) * rr, y + vh + 0.12 + r() * 0.2, z + Math.sin(a) * rr);
    const base = V3(x + Math.cos(a) * 0.015, y + vh * 0.5, z + Math.sin(a) * 0.015);
    const len = base.distanceTo(tip);
    const s = new THREE.CylinderGeometry(0.003, 0.004, len, 5);
    s.translate(0, len / 2, 0);
    s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), tip.clone().sub(base).normalize()));
    s.translate(base.x, base.y, base.z);
    stems.push(s);
    const hd = new THREE.SphereGeometry(0.03 + r() * 0.015, 10, 8);
    hd.scale(1, 0.75, 1);
    hd.translate(tip.x, tip.y, tip.z);
    heads.push(hd);
    if (i % 2 === 0) leaves.push({ p: base.clone().lerp(tip, 0.55), dir: V3(Math.cos(a), 0.4, Math.sin(a)).normalize(), L: 0.07, W: 0.025, curve: 0.2 });
  }
  const ms = mergeGeometries(stems);
  const mh = mergeGeometries(heads);
  stems.concat(heads).forEach((q) => q.dispose());
  if (ms) put(g, ms, k.leaves[1], 0, 0, 0, { uv: false, cast: false });
  if (mh) put(g, mh, k.solid(color, 0.55), 0, 0, 0, { uv: false, cast: false });
  foliage(g, [k.leaves[0]], leaves, r);
}
function tableLamp(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, s = 1) {
  cy(g, k.m.ceramic, 0.055 * s, 0.075 * s, 0.26 * s, x, y, z, 24);
  cy(g, k.m.brass, 0.008, 0.008, 0.08 * s, x, y + 0.26 * s, z, 8);
  cy(g, k.m.shade, 0.1 * s, 0.15 * s, 0.2 * s, x, y + 0.3 * s, z, 28, { open: true, cast: false });
  put(g, new THREE.SphereGeometry(0.028 * s, 12, 8), k.m.bulb, x, y + 0.36 * s, z, { cast: false });
}

function books(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, n: number, r: () => number, ry = 0) {
  let yy = y;
  for (let i = 0; i < n; i++) {
    const t = 0.025 + r() * 0.02;
    bx(g, k.books[Math.floor(r() * k.books.length)], 0.17 + r() * 0.06, t, 0.23 + r() * 0.04, x + (r() - 0.5) * 0.02, yy, z, 0.002, { ry: ry + (r() - 0.5) * 0.15 });
    yy += t;
  }
}

function vase(g: THREE.Object3D, k: Kit, x: number, y: number, z: number, r: () => number, branches = true) {
  const h = 0.22 + r() * 0.12;
  const mat = [k.m.ceramic, k.m.terracotta, k.m.potBlack][Math.floor(r() * 3)];
  const pts = [0, 0.4, 0.75, 0.9, 1].map((t, i) => new THREE.Vector2([0.05, 0.075, 0.06, 0.035, 0.04][i], t * h));
  put(g, new THREE.LatheGeometry(pts, 24), mat, x, y, z);
  if (!branches) return;
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2;
    const tip = new THREE.Vector3(x + Math.cos(a) * 0.16, y + h + 0.2 + r() * 0.25, z + Math.sin(a) * 0.16);
    rod(g, k.m.trunk, new THREE.Vector3(x, y + h * 0.6, z), tip, 0.004, 5);
  }
}

function chair(k: Kit, seatMat: Std, frameMat: Std = k.m.oak) {
  const g = new THREE.Group();
  const thin = frameMat === k.m.chrome ? 0.6 : 1;
  for (const [x, z] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.18], [0.19, -0.18]]) cy(g, frameMat, 0.014 * thin, 0.017 * thin, 0.43, x, 0, z, 10);
  bx(g, frameMat, 0.44, 0.03, 0.42, 0, 0.42, 0, 0.006);
  pl(g, seatMat, 0.42, 0.05, 0.4, 0, 0.445, 0.005, 0.012, 0.02);
  for (const x of [-0.19, 0.19]) cy(g, frameMat, 0.014 * thin, 0.014 * thin, 0.42, x, 0.45, -0.19, 10, { rx: -0.06 });
  if (frameMat === k.m.chrome) pl(g, seatMat, 0.42, 0.24, 0.04, 0, 0.62, -0.205, 0.01, 0.02, { rx: -0.06 });
  else bx(g, frameMat, 0.42, 0.16, 0.025, 0, 0.66, -0.21, 0.008, { rx: -0.06 });
  return g;
}

/* ───────────────────────── Mobiliario ───────────────────────── */
export interface Built {
  g: THREE.Group;
  /** Distancia del origen a la trasera (para arrimarlo a la pared) */
  back?: number;
  /** Altura a la que se busca la pared (cuadros y apliques) */
  probe?: number;
  /** Huellas locales [x0, z0, x1, z1] que bloquean el paso */
  foot?: [number, number, number, number][];
  /** Sombra de contacto bajo la huella */
  shadow?: boolean;
}
type Builder = (it: Item, k: Kit, ctx: { H: number; r: () => number }) => Built;
const rect = (w: number, d: number, dz = 0): [number, number, number, number] => [-w / 2, -d / 2 + dz, w / 2, d / 2 + dz];

export const FURNITURE: Record<string, Builder> = {
  sofa(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 2.2;
    const d = 0.95;
    const arm = 0.2;
    const fab = k.cloth(k.f.sofa, k.f.sofaCloth);
    const inner = w - arm * 2;
    const n = inner > 1.6 ? 3 : 2;
    const cw = inner / n;
    const legs = (x0: number, x1: number, z0: number, z1: number) => {
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) cy(g, k.m.walnut, 0.02, 0.016, 0.1, x, 0, z, 10);
    };
    legs(-w / 2 + 0.08, w / 2 - 0.08, -d / 2 + 0.08, d / 2 - 0.08);
    pl(g, fab, w, 0.2, d, 0, 0.1, 0, 0.006, 0.03);
    for (const s of [-1, 1]) pl(g, fab, arm, 0.38, d, s * (w / 2 - arm / 2), 0.28, 0, 0.012, 0.07);
    pl(g, fab, w - 0.02, 0.5, 0.2, 0, 0.3, -d / 2 + 0.1, 0.012, 0.05);
    for (let i = 0; i < n; i++) {
      const x = -inner / 2 + cw * (i + 0.5);
      pl(g, fab, cw - 0.01, 0.15, d - 0.25, x, 0.29, 0.11, 0.024, 0.05);
      pl(g, fab, cw - 0.02, 0.44, 0.18, x, 0.42, -d / 2 + 0.29, 0.036, 0.06, { rx: -0.13 });
    }
    // Cojines decorativos y manta de punto sobre el brazo
    const acc = k.f.accents;
    const knit = k.cloth(acc[2], 'punto');
    pl(g, k.fab(acc[0], 'lino'), 0.45, 0.45, 0.13, -inner / 2 + 0.3, 0.44, -d / 2 + 0.45, 0.06, 0.04, { rx: -0.32, rz: 0.08 });
    pl(g, knit, 0.4, 0.4, 0.12, -inner / 2 + 0.66, 0.44, -d / 2 + 0.44, 0.05, 0.04, { rx: -0.3, rz: -0.05 });
    pl(g, k.fab(acc[3], 'lino'), 0.42, 0.42, 0.13, inner / 2 - 0.32, 0.44, -d / 2 + 0.45, 0.06, 0.04, { rx: -0.32, rz: -0.1 });
    pl(g, knit, arm + 0.05, 0.022, 0.44, w / 2 - arm / 2, 0.665, 0.06, 0.004, 0.008);
    put(g, drape(0.44, 0.32, 3, 0.03, 1.3), knit, w / 2 + 0.028, 0.51, 0.06, { ry: Math.PI / 2, cast: false });
    const foot = [rect(w, d)];
    if (it.v === 'chaise') {
      const L = 0.75;
      const cx = inner / 2 - cw / 2;
      pl(g, fab, cw + arm, 0.2, L, w / 2 - (cw + arm) / 2, 0.1, d / 2 + L / 2 - 0.01, 0.006, 0.03);
      pl(g, fab, cw - 0.01, 0.15, L, cx, 0.29, d / 2 + L / 2 - 0.12, 0.022, 0.05);
      pl(g, fab, arm, 0.38, L, w / 2 - arm / 2, 0.28, d / 2 + L / 2 - 0.01, 0.012, 0.07);
      legs(w / 2 - cw - arm + 0.08, w / 2 - 0.08, d / 2 + 0.1, d / 2 + L - 0.1);
      foot.push([w / 2 - cw - arm, d / 2, w / 2, d / 2 + L]);
    }
    return { g, back: d / 2, foot, shadow: true };
  },

  armchair(it, k) {
    const g = new THREE.Group();
    const fab = it.v ? k.cloth(it.v, 'jaspe') : k.cloth(k.f.sofa, k.f.sofaCloth);
    for (const [x, z] of [[-0.31, 0.3], [0.31, 0.3], [-0.31, -0.3], [0.31, -0.3]]) cy(g, k.m.walnut, 0.018, 0.013, 0.16, x, 0, z, 10, { rz: x > 0 ? -0.08 : 0.08 });
    pl(g, fab, 0.78, 0.2, 0.78, 0, 0.16, 0, 0.006, 0.04);
    for (const s of [-1, 1]) pl(g, fab, 0.13, 0.32, 0.74, s * 0.325, 0.33, 0.01, 0.01, 0.06);
    pl(g, fab, 0.76, 0.5, 0.16, 0, 0.31, -0.31, 0.016, 0.06, { rx: -0.1 });
    pl(g, fab, 0.52, 0.13, 0.6, 0, 0.35, 0.06, 0.026, 0.05);
    pl(g, k.fab(k.f.accents[3], 'lino'), 0.4, 0.32, 0.11, 0, 0.47, -0.17, 0.05, 0.04, { rx: -0.3 });
    return { g, foot: [rect(0.8, 0.8)], shadow: true };
  },

  coffeeTable(it, k, { r }) {
    const g = new THREE.Group();
    if (it.v === 'marmol') {
      cy(g, k.m.marble, 0.46, 0.46, 0.035, 0, 0.36, 0, 48);
      cy(g, k.m.black, 0.17, 0.21, 0.36, 0, 0, 0, 32);
      books(g, k, -0.1, 0.395, 0.05, 2, r, 0.4);
      vase(g, k, 0.18, 0.395, -0.1, r, false);
      return { g, foot: [rect(0.92, 0.92)], shadow: true };
    }
    const w = it.w ?? 0.65;
    const d = it.d ?? 1.15;
    const white = it.s === 'blanca';
    const top = white ? k.m.lacquer : it.s === 'wenge' ? k.m.walnut : k.m.oak;
    const legM = white || it.s === 'wenge' ? top : k.m.black;
    const lg = white ? 0.05 : it.s === 'wenge' ? 0.06 : 0.028;
    bx(g, top, w, white ? 0.05 : 0.045, d, 0, white ? 0.4 : 0.38, 0, 0.005);
    bx(g, top, w - 0.08, 0.022, d - 0.08, 0, 0.11, 0, 0.004);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, legM, lg, white ? 0.4 : 0.38, lg, x * (w / 2 - lg / 2 - 0.005), 0, z * (d / 2 - lg / 2 - 0.005), 0.003);
    const ty = (white ? 0.45 : 0.425) + 0.002;
    tray(g, k, 0.02, ty, 0.18, r);
    books(g, k, 0.04, ty, -0.24, 3, r, 0.2);
    books(g, k, 0.02, 0.132, 0.12, 2, r);
    return { g, foot: [rect(w, d)], shadow: true };
  },

  tvUnit(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.8;
    const d = 0.42;
    const white = it.s === 'blanco';
    const body = white ? k.m.lacquer : k.m.walnut;
    bx(g, k.m.dark, w - 0.1, 0.08, d - 0.08, 0, 0, -0.02);
    bx(g, body, w, 0.38, d, 0, 0.08, 0, 0.008);
    const n = white ? Math.max(2, Math.round(w / 0.4)) : 3;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5);
      if (white && i % 2 === 0) {
        // Hueco abierto con cesta de fibra
        bx(g, k.m.dark, w / n - 0.05, 0.3, 0.01, x, 0.12, d / 2 - 0.32, 0.002);
        bx(g, k.m.wicker, w / n - 0.09, 0.24, 0.3, x, 0.125, d / 2 - 0.17, 0.02);
        continue;
      }
      bx(g, body, w / n - 0.008, 0.34, 0.014, x, 0.1, d / 2 + 0.004, 0.003);
      bx(g, k.m.brass, 0.012, 0.09, 0.016, x + (w / n) * 0.36, 0.22, d / 2 + 0.015, 0.004);
    }
    const tw = Math.min(1.25, w * 0.7);
    const th = tw * 0.5625;
    bx(g, k.m.black, 0.32, 0.015, 0.2, 0, 0.46, -0.04, 0.004);
    bx(g, k.m.black, 0.05, 0.1, 0.03, 0, 0.47, -0.06);
    bx(g, k.solid('#1b1c1e', 0.4, 0.4), tw, th, 0.035, 0, 0.55, -0.05, 0.005);
    bx(g, k.m.blackGlass, tw - 0.02, th - 0.02, 0.002, 0, 0.56, -0.031);
    const pl2 = plant(k, 'hierbas', 0.3, r);
    pl2.position.set(-w / 2 + 0.16, 0.46, 0);
    g.add(pl2);
    books(g, k, w / 2 - 0.24, 0.46, 0.02, 3, r, 0.1);
    candle(g, k, w / 2 - 0.1, 0.46, 0.1);
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  shelf(it, k, { r }) {
    const g = new THREE.Group();
    if (it.s === 'cubos') {
      // Estantería de cubos lacada con cestas, libros y objetos
      const w = it.w ?? 1.47;
      const h = it.h ?? 1.47;
      const d = 0.39;
      const t = 0.035;
      const nx = Math.max(1, Math.round((w - t) / 0.37));
      const ny = Math.max(1, Math.round((h - t) / 0.37));
      const cw = (w - t) / nx;
      const ch = (h - t) / ny;
      for (let i = 0; i <= nx; i++) bx(g, k.m.lacquer, t, h, d, -w / 2 + t / 2 + i * cw, 0, 0, 0.002);
      for (let j = 0; j <= ny; j++) bx(g, k.m.lacquer, w - 0.002, t, d, 0, j * ch, 0, 0.002);
      bx(g, k.m.lacquer, w, h, 0.006, 0, 0, -d / 2 + 0.003);
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const x = -w / 2 + t + i * cw + (cw - t) / 2;
          const y = t + j * ch;
          const q = r();
          if (q < 0.28) bx(g, k.m.wicker, cw - t - 0.03, ch - t - 0.04, d - 0.06, x, y, 0.01, 0.015);
          else if (q < 0.62) {
            let bxp = x - (cw - t) / 2 + 0.03;
            const end = x + (cw - t) / 2 - 0.08;
            while (bxp < end) {
              const tt = 0.02 + r() * 0.03;
              const bh = Math.min(ch - t - 0.04, 0.2 + r() * 0.1);
              bx(g, k.books[Math.floor(r() * k.books.length)], tt, bh, 0.2 + r() * 0.06, bxp + tt / 2, y, -0.02, 0.002, { rz: bxp > end - 0.05 ? 0.25 : 0 });
              bxp += tt + 0.003;
            }
          } else if (q < 0.8) vase(g, k, x, y, 0, r, false);
          else if (q < 0.9) frame(g, k, x, y, 0.02, 0.18, 0.24, `sh${i}${j}`);
        }
      return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
    }
    const w = it.w ?? 1.2;
    const d = 0.34;
    const h = it.h ?? 1.95;
    for (const s of [-1, 1]) bx(g, k.m.oak, 0.025, h, d, s * (w / 2 - 0.0125), 0, 0, 0.003);
    bx(g, k.m.oak, w - 0.05, h - 0.05, 0.012, 0, 0.025, -d / 2 + 0.006);
    const n = Math.max(3, Math.round(h / 0.38));
    const step = (h - 0.025) / n;
    for (let j = 0; j <= n; j++) bx(g, k.m.oak, w - 0.05, 0.025, d - 0.012, 0, j * step, 0.006, 0.002);
    for (let j = 0; j < n; j++) {
      const y = j * step + 0.025;
      let x = -w / 2 + 0.04;
      while (x < w / 2 - 0.08) {
        const q = r();
        if (q < 0.1) {
          x += 0.06 + r() * 0.1;
          continue;
        }
        if (q < 0.2 && x < w / 2 - 0.2) {
          vase(g, k, x + 0.07, y, 0.02, r, false);
          x += 0.16;
          continue;
        }
        if (q < 0.3) {
          books(g, k, x + 0.12, y, 0.01, 2 + Math.floor(r() * 3), r);
          x += 0.26;
          continue;
        }
        if (q < 0.36 && x < w / 2 - 0.25) {
          frame(g, k, x + 0.1, y, 0.03, 0.16, 0.21, `s${j}${Math.round(x * 100)}`);
          x += 0.22;
          continue;
        }
        const t = 0.018 + r() * 0.03;
        const bh = Math.min(step - 0.05, 0.19 + r() * 0.1);
        const bd = 0.16 + r() * 0.07;
        bx(g, k.books[Math.floor(r() * k.books.length)], t, bh, bd, x + t / 2, y, -d / 2 + 0.02 + bd / 2, 0.002);
        x += t + 0.002;
      }
    }
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  sideboard(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.8;
    const d = 0.45;
    const body = it.s === 'blanco' ? k.m.lacquer : k.m.walnut;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, k.m.black, 0.03, 0.16, 0.03, x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06));
    bx(g, body, w, 0.62, d, 0, 0.16, 0, 0.008);
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + (w / 4) * (i + 0.5);
      bx(g, body, w / 4 - 0.008, 0.58, 0.014, x, 0.18, d / 2 + 0.004, 0.003);
      bx(g, k.m.brass, 0.012, 0.1, 0.016, x + (i % 2 ? -1 : 1) * (w / 8 - 0.05), 0.42, d / 2 + 0.015, 0.004);
    }
    tableLamp(g, k, -w / 2 + 0.28, 0.78, -0.04, 1.15);
    bouquet(g, k, w / 2 - 0.3, 0.78, -0.05, k.f.accents[0], r);
    books(g, k, 0.1, 0.78, 0.02, 3, r, 0.25);
    frame(g, k, -0.25, 0.78, -0.12, 0.2, 0.26, 'sb');
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  diningRound(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.1;
    const glassy = it.s === 'cristal';
    if (glassy) {
      cy(g, k.m.glass, w / 2, w / 2, 0.012, 0, 0.74, 0, 56, { cast: false, uv: false });
      cy(g, k.m.chrome, w / 2 + 0.002, w / 2 + 0.002, 0.002, 0, 0.738, 0, 56, { open: true, cast: false });
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        rod(g, k.m.chrome, V3(Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33), V3(Math.cos(a) * 0.2, 0.74, Math.sin(a) * 0.2), 0.016, 10);
      }
      put(g, new THREE.TorusGeometry(0.2, 0.012, 8, 40), k.m.chrome, 0, 0.73, 0, { rx: Math.PI / 2 });
    } else {
      cy(g, it.s === 'wenge' ? k.m.walnut : k.m.oak, w / 2, w / 2, 0.035, 0, 0.725, 0, 56);
      cy(g, k.m.black, 0.06, 0.06, 0.69, 0, 0.035, 0, 16);
      cy(g, k.m.black, 0.28, 0.3, 0.035, 0, 0, 0, 40);
    }
    const seat = glassy ? k.cloth('#8f8c88', 'jaspe') : k.fab('#d7ccbc');
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const c = chair(k, seat, glassy ? k.m.chrome : k.m.oak);
      const R = w / 2 + 0.06;
      c.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
      c.rotation.y = Math.atan2(-c.position.x, -c.position.z);
      g.add(c);
    }
    bouquet(g, k, 0, 0.75, 0, k.f.accents[0], r);
    const s = w / 2 + 0.3;
    return { g, foot: [[-s, -s, s, s]], shadow: true };
  },

  diningRect(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.4;
    const d = it.d ?? 0.85;
    const white = it.s === 'blanca';
    const top = white ? k.m.lacquer : k.m.oak;
    bx(g, top, w, 0.04, d, 0, 0.71, 0, 0.006);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, top, 0.05, 0.71, 0.05, x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07), 0.004);
    const seat = white ? k.m.lacquer : k.fab('#d7ccbc');
    for (const s of [-1, 1])
      for (const x of [-w / 4, w / 4]) {
        const c = chair(k, seat, white ? k.m.lacquer : k.m.oak);
        c.position.set(x, 0, s * (d / 2 + 0.1));
        c.rotation.y = s > 0 ? Math.PI : 0;
        g.add(c);
      }
    bouquet(g, k, 0.12, 0.75, 0, k.f.accents[0], r);
    cy(g, k.m.ceramic, 0.13, 0.08, 0.06, -0.32, 0.75, 0.05, 28);
    for (const x of [-w / 4, w / 4]) bx(g, k.fab(k.f.accents[2], 'lino'), 0.42, 0.004, 0.3, x, 0.75, d / 2 - 0.2, 0.001);
    return { g, foot: [rect(w, d + 0.6)], shadow: true };
  },

  pendant(it, k, { H }) {
    const g = new THREE.Group();
    const lino = it.v === 'lino';
    const globe = it.v === 'globo';
    const metal = it.v === 'laton' ? k.m.brass : k.m.black;
    const bottom = lino ? 2.0 : globe ? 1.95 : 1.6;
    const top = lino ? bottom + 0.26 : globe ? bottom + 0.3 : bottom + 0.2;
    cy(g, lino || globe ? k.m.lacquer : metal, 0.05, 0.05, 0.02, 0, H - 0.02, 0, 20);
    cy(g, k.m.black, 0.003, 0.003, H - top - 0.02, 0, top, 0, 6, { cast: false });
    if (globe) {
      cy(g, k.m.lacquer, 0.03, 0.035, 0.05, 0, top - 0.05, 0, 16);
      put(g, new THREE.SphereGeometry(0.15, 32, 20), k.m.opal, 0, bottom + 0.15, 0, { cast: false });
    } else if (lino) {
      cy(g, k.m.shade, 0.28, 0.28, 0.26, 0, bottom, 0, 40, { open: true });
      cy(g, k.m.shade, 0.275, 0.275, 0.004, 0, bottom + 0.01, 0, 40, { cast: false });
    } else {
      const prof = [0.215, 0.19, 0.13, 0.06, 0.03].map((rr, i) => new THREE.Vector2(rr, [0, 0.07, 0.14, 0.19, 0.2][i]));
      put(g, new THREE.LatheGeometry(prof, 40), metal, 0, bottom, 0);
      const inner = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x * 0.96, p.y * 0.96)), 40);
      put(g, inner, k.m.shade, 0, bottom + 0.004, 0, { cast: false });
      put(g, new THREE.SphereGeometry(0.045, 16, 10), k.m.bulb, 0, bottom + 0.06, 0, { cast: false });
    }
    return { g };
  },

  floorLamp(it, k) {
    const g = new THREE.Group();
    cy(g, k.m.black, 0.14, 0.15, 0.025, 0, 0, 0, 32);
    cy(g, it.s === 'oscura' ? k.m.black : k.m.brass, 0.011, 0.011, 1.3, 0, 0.025, 0, 10);
    if (it.s === 'oscura') {
      cy(g, k.fab('#34302c', 'lino'), 0.17, 0.22, 0.3, 0, 1.28, 0, 32, { open: true });
      cy(g, k.m.shade, 0.165, 0.215, 0.29, 0, 1.285, 0, 32, { open: true, cast: false });
    } else cy(g, k.m.shade, 0.17, 0.21, 0.3, 0, 1.28, 0, 32, { open: true, cast: false });
    put(g, new THREE.SphereGeometry(0.035, 12, 8), k.m.bulb, 0, 1.42, 0, { cast: false });
    return { g, foot: [rect(0.32, 0.32)], shadow: true };
  },

  plant(it, k, { r }) {
    const h = it.h ?? 1;
    const g = plant(k, it.v ?? 'ficus', h, r);
    const s = it.v === 'hierbas' ? 0.16 : Math.max(0.36, Math.min(0.6, h * 0.36));
    return { g, foot: [rect(s, s)], shadow: !it.y };
  },

  planter(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 0.8;
    bx(g, k.solid('#3e3f41', 0.7), w, 0.3, 0.25, 0, 0, 0, 0.012);
    bx(g, k.m.soil, w - 0.04, 0.01, 0.21, 0, 0.275, 0);
    const leaves = [];
    for (let i = 0; i < 90; i++) {
      const p = new THREE.Vector3((r() - 0.5) * (w - 0.1), 0.3 + r() * 0.2, (r() - 0.5) * 0.18);
      leaves.push({ p, dir: new THREE.Vector3(r() - 0.5, 0.6 + r(), r() - 0.5).normalize(), L: 0.07, W: 0.05, curve: 0.25 });
    }
    foliage(g, k.leaves.slice(0, 3), leaves, r);
    const flowers: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 26; i++) {
      const s = new THREE.SphereGeometry(0.016 + r() * 0.01, 7, 5);
      s.translate((r() - 0.5) * (w - 0.12), 0.46 + r() * 0.12, (r() - 0.5) * 0.16);
      flowers.push(s);
    }
    const merged = mergeGeometries(flowers);
    flowers.forEach((x) => x.dispose());
    if (merged) put(g, merged, k.solid('#c2384a', 0.6), 0, 0, 0, { uv: false });
    return { g, back: 0.125, foot: [rect(w, 0.25)], shadow: true };
  },

  bistro(_it, k) {
    const g = new THREE.Group();
    cy(g, k.m.black, 0.26, 0.26, 0.015, 0, 0.71, 0, 36);
    cy(g, k.m.black, 0.018, 0.018, 0.7, 0, 0.012, 0, 10);
    cy(g, k.m.black, 0.2, 0.22, 0.014, 0, 0, 0, 28);
    cy(g, k.m.ceramic, 0.04, 0.032, 0.08, 0.08, 0.725, 0.05, 20);
    cy(g, k.m.ceramic, 0.04, 0.032, 0.08, -0.1, 0.725, -0.06, 20);
    const slat = k.wood('#b08a62', 0.6);
    for (const s of [-1, 1]) {
      const c = new THREE.Group();
      for (const [x, z] of [[-0.17, 0.16], [0.17, 0.16], [-0.17, -0.16], [0.17, -0.16]]) cy(c, k.m.black, 0.01, 0.01, 0.45, x, 0, z, 6);
      for (let i = 0; i < 4; i++) bx(c, slat, 0.4, 0.018, 0.08, 0, 0.45, -0.15 + i * 0.1, 0.004);
      for (const x of [-0.17, 0.17]) cy(c, k.m.black, 0.01, 0.01, 0.42, x, 0.45, -0.18, 6, { rx: -0.1 });
      for (const y of [0.62, 0.76]) bx(c, slat, 0.38, 0.08, 0.016, 0, y, -0.2, 0.004, { rx: -0.1 });
      c.position.set(s * 0.4, 0, 0);
      c.rotation.y = -s * Math.PI / 2;
      g.add(c);
    }
    return { g, foot: [rect(1.22, 0.56)], shadow: true };
  },

  bed(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.5;
    const d = it.d ?? 2;
    const style = it.s ?? 'tapizada';
    const linen = '#f1ece3';
    const acc = k.f.accents;
    if (style === 'forja') {
      // Cama de forja negra: largueros, patas y cabecero de barrotes con rombo central
      const M = k.m.black;
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, M, 0.035, 0.3, 0.035, x * (w / 2 + 0.01), 0, z * (d / 2 - 0.02), 0.004);
      for (const s of [-1, 1]) bx(g, M, 0.03, 0.06, d, s * (w / 2 + 0.01), 0.22, 0, 0.004);
      bx(g, M, w + 0.05, 0.06, 0.03, 0, 0.22, d / 2 - 0.02, 0.004);
      bx(g, k.solid('#5b5c5e', 0.6), w - 0.02, 0.1, d - 0.04, 0, 0.17, 0, 0.01);
      const hz = -d / 2 - 0.02;
      for (const s of [-1, 1]) cy(g, M, 0.018, 0.018, 1.18, s * (w / 2 + 0.015), 0, hz, 12);
      for (const s of [-1, 1]) put(g, new THREE.SphereGeometry(0.03, 14, 10), M, s * (w / 2 + 0.015), 1.2, hz);
      for (const y of [0.55, 1.02]) bx(g, M, w + 0.03, 0.024, 0.024, 0, y, hz, 0.004);
      const bars = Math.round(w / 0.13);
      for (let i = 1; i < bars; i++) {
        const x = -w / 2 + (w / bars) * i;
        if (Math.abs(x) < 0.2) continue;
        bx(g, M, 0.014, 0.47, 0.014, x, 0.555, hz, 0.003);
      }
      const dia = (a: THREE.Vector3, b: THREE.Vector3) => rod(g, M, a, b, 0.008, 6);
      const cyy = 0.785;
      const dd = 0.2;
      dia(V3(0, cyy + dd, hz), V3(dd, cyy, hz));
      dia(V3(dd, cyy, hz), V3(0, cyy - dd, hz));
      dia(V3(0, cyy - dd, hz), V3(-dd, cyy, hz));
      dia(V3(-dd, cyy, hz), V3(0, cyy + dd, hz));
      bx(g, M, 0.014, 0.47, 0.014, 0, 0.555, hz, 0.003);
      put(g, new THREE.TorusGeometry(0.07, 0.008, 8, 32), M, 0, cyy, hz);
    } else {
      const up = k.cloth(it.v ?? '#c7b9a6', 'jaspe');
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(g, k.m.walnut, 0.025, 0.02, 0.08, x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06), 10);
      pl(g, up, w + 0.06, 0.26, d + 0.04, 0, 0.08, 0.02, 0.006, 0.03);
      pl(g, up, w + 0.16, 1.07, 0.09, 0, 0.08, -d / 2 - 0.045, 0.02, 0.04);
    }
    const base = style === 'forja' ? 0.24 : 0.33;
    // Colchón, ropa de cama y caídas laterales con pliegues
    pl(g, k.m.linen, w - 0.02, 0.22, d - 0.02, 0, base, 0.01, 0.008, 0.05);
    const top = base + 0.22;
    const cover = style === 'colcha' ? k.pattern(acc[0], '#efe6d6') : k.fab(linen, 'lino');
    const zc = d * 0.12;
    const cl = d * 0.78;
    pl(g, cover, w + 0.06, 0.05, cl, 0, top - 0.005, zc, 0.012, 0.025);
    const drop = top - 0.06;
    for (const s of [-1, 1]) put(g, drape(cl, drop, Math.round(cl * 2.2), 0.035, s + r()), cover, s * (w / 2 + 0.035), 0.06 + drop / 2, zc, { ry: (s * Math.PI) / 2, cast: false });
    put(g, drape(w + 0.06, drop, Math.round(w * 2), 0.03, r() * 3), cover, 0, 0.06 + drop / 2, zc + cl / 2 + 0.005, { cast: false });
    // Embozo vuelto y almohadas
    pl(g, k.fab(linen, 'lino'), w + 0.05, 0.06, 0.2, 0, top, zc - cl / 2 + 0.08, 0.02, 0.03);
    const two = w >= 1.2;
    const pw = two ? w / 2 - 0.06 : w - 0.18;
    for (const x of two ? [-w / 4, w / 4] : [0]) pl(g, k.m.linen, pw, 0.17, 0.42, x, top - 0.02, -d / 2 + 0.27, 0.06, 0.05, { rx: -0.32 });
    if (two) {
      pl(g, k.fab(acc[style === 'forja' ? 2 : 1], 'lino'), 0.44, 0.44, 0.13, -0.24, top + 0.03, -d / 2 + 0.46, 0.06, 0.04, { rx: -0.25, rz: 0.06 });
      pl(g, k.cloth(acc[3], 'terciopelo'), 0.42, 0.42, 0.13, 0.24, top + 0.03, -d / 2 + 0.46, 0.06, 0.04, { rx: -0.25, rz: -0.06 });
      pl(g, k.fab(acc[0], 'lino'), 0.5, 0.26, 0.11, 0, top + 0.01, -d / 2 + 0.6, 0.05, 0.035, { rx: -0.2 });
    } else pl(g, k.fab(acc[0], 'lino'), 0.4, 0.4, 0.12, 0, top + 0.02, -d / 2 + 0.45, 0.06, 0.04, { rx: -0.25 });
    // Manta de punto doblada a los pies
    if (style !== 'colcha') {
      const knit = k.cloth(acc[2], 'punto');
      pl(g, knit, w + 0.1, 0.03, 0.46, 0, top + 0.035, d / 2 - 0.32, 0.006, 0.012);
      for (const s of [-1, 1]) put(g, drape(0.46, 0.22, 2, 0.02, s * 2), knit, s * (w / 2 + 0.058), top - 0.07, d / 2 - 0.32, { ry: (s * Math.PI) / 2, cast: false });
    }
    return { g, back: d / 2 + 0.08, foot: [[-w / 2 - 0.08, -d / 2 - 0.08, w / 2 + 0.08, d / 2 + 0.05]], shadow: true };
  },

  nightstand(it, k, { r }) {
    const g = new THREE.Group();
    const body = it.s === 'blanca' ? k.m.lacquer : k.m.oak;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(g, k.m.black, 0.012, 0.012, 0.12, x * 0.19, 0, z * 0.15, 8);
    bx(g, body, 0.45, 0.38, 0.38, 0, 0.12, 0, 0.008);
    bx(g, body, 0.41, 0.15, 0.012, 0, 0.32, 0.19, 0.003);
    bx(g, body, 0.41, 0.15, 0.012, 0, 0.15, 0.19, 0.003);
    for (const y of [0.395, 0.225]) bx(g, k.m.brass, 0.1, 0.012, 0.018, 0, y, 0.2, 0.004);
    tableLamp(g, k, 0.07, 0.5, -0.04, 0.9);
    books(g, k, -0.1, 0.5, 0.06, 2, r, 0.3);
    if (r() < 0.6) cy(g, k.m.glass, 0.03, 0.026, 0.1, -0.13, 0.5 + 0.06, -0.08, 16, { cast: false, uv: false });
    return { g, back: 0.19, foot: [rect(0.45, 0.38)], shadow: true };
  },

  wardrobe(it, k, { H }) {
    const g = new THREE.Group();
    const w = it.w ?? 2;
    const d = 0.6;
    const h = H - 0.005;
    if (it.s === 'madera') {
      // Armario empotrado de puertas correderas en madera clara con perfiles de aluminio
      bx(g, k.m.oak, w, h, d - 0.02, 0, 0, -0.01);
      const n = w > 1.6 ? 2 : 1;
      const dw = w / n + 0.03;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w / n) * (i + 0.5);
        const z = d / 2 - 0.012 - (i % 2) * 0.03;
        bx(g, k.m.oak, dw - 0.01, h - 0.08, 0.018, x, 0.04, z, 0.002);
        for (const s of [-1, 1]) bx(g, k.m.steel, 0.02, h - 0.08, 0.024, x + s * (dw / 2 - 0.015), 0.04, z, 0.002);
      }
      bx(g, k.m.steel, w, 0.04, 0.06, 0, h - 0.04, d / 2 - 0.03);
      return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
    }
    bx(g, k.m.trim, w, h, d - 0.02, 0, 0, -0.01);
    const n = Math.max(2, Math.round(w / 0.55));
    const dw = w / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + dw * (i + 0.5);
      bx(g, k.m.lacquer, dw - 0.006, 1.97, 0.02, x, 0.08, d / 2 - 0.01, 0.003);
      bx(g, k.m.lacquer, dw - 0.006, h - 2.07, 0.02, x, 2.06, d / 2 - 0.01, 0.003);
      bx(g, k.m.chrome, 0.012, 0.34, 0.022, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.06), 0.9, d / 2 + 0.01, 0.005);
    }
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  console(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, k.m.black, 0.022, 0.76, 0.022, x * (w / 2 - 0.03), 0, z * 0.12);
    bx(g, k.m.oak, w, 0.035, 0.32, 0, 0.76, 0, 0.005);
    bx(g, k.m.oak, w - 0.06, 0.02, 0.28, 0, 0.18, 0);
    const mir = put(g, new THREE.CylinderGeometry(0.32, 0.32, 0.012, 48), k.m.mirror, 0, 1.52, -0.14, { rx: Math.PI / 2, cast: false });
    mir.castShadow = false;
    put(g, new THREE.TorusGeometry(0.325, 0.014, 8, 56), k.m.brass, 0, 1.52, -0.135);
    vase(g, k, -w / 2 + 0.17, 0.795, -0.02, r);
    cy(g, k.m.ceramic, 0.12, 0.07, 0.05, 0.18, 0.795, 0.02, 28);
    books(g, k, 0.0, 0.2, 0.0, 3, r);
    return { g, back: 0.16, foot: [rect(w, 0.32)], shadow: true };
  },

  desk(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.1;
    const d = 0.55;
    bx(g, k.m.oak, w, 0.03, d, 0, 0.72, 0, 0.004);
    for (const x of [-1, 1]) {
      bx(g, k.m.black, 0.025, 0.72, 0.025, x * (w / 2 - 0.04), 0, d / 2 - 0.05);
      bx(g, k.m.black, 0.025, 0.72, 0.025, x * (w / 2 - 0.04), 0, -d / 2 + 0.05);
    }
    const c = chair(k, k.fab(k.f.accents[1]));
    c.position.set(0, 0, d / 2 + 0.12);
    c.rotation.y = Math.PI;
    g.add(c);
    bx(g, k.solid('#c2c5c8', 0.35, 0.8), 0.32, 0.012, 0.22, 0.05, 0.75, 0.05, 0.004);
    const scr = new THREE.Group();
    bx(scr, k.solid('#c2c5c8', 0.35, 0.8), 0.32, 0.21, 0.008, 0, 0, 0, 0.003);
    bx(scr, k.m.blackGlass, 0.3, 0.19, 0.002, 0, 0.01, 0.005);
    scr.position.set(0.05, 0.762, -0.06);
    scr.rotation.x = -0.22;
    g.add(scr);
    cy(g, k.m.black, 0.06, 0.07, 0.015, -w / 2 + 0.15, 0.75, -0.12, 20);
    rod(g, k.m.black, new THREE.Vector3(-w / 2 + 0.15, 0.76, -0.12), new THREE.Vector3(-w / 2 + 0.2, 1.12, -0.06), 0.008);
    cy(g, k.m.black, 0.03, 0.08, 0.1, -w / 2 + 0.24, 1.04, 0.0, 20, { open: true });
    put(g, new THREE.SphereGeometry(0.02, 10, 6), k.m.bulb, -w / 2 + 0.24, 1.05, 0, { cast: false });
    books(g, k, w / 2 - 0.2, 0.75, -0.08, 3, r, 0.2);
    return { g, back: d / 2, foot: [[-w / 2, -d / 2, w / 2, d / 2 + 0.42]], shadow: true };
  },

  bench(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 1.2;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(g, k.m.oak, 0.02, 0.016, 0.33, x * (w / 2 - 0.06), 0, z * 0.13, 10);
    pl(g, k.cloth(k.f.accents[3], 'jaspe'), w, 0.12, 0.4, 0, 0.33, 0, 0.015, 0.04);
    return { g, foot: [rect(w, 0.4)], shadow: true };
  },

  /** Cómoda de cajones con lámpara, marco y bandeja */
  dresser(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 0.9;
    const d = 0.45;
    const h = 0.82;
    const body = it.s === 'madera' ? k.m.oak : k.m.lacquer;
    bx(g, k.m.dark, w - 0.06, 0.06, d - 0.06, 0, 0, -0.01);
    bx(g, body, w, h - 0.06, d, 0, 0.06, 0, 0.006);
    const n = 4;
    const dh = (h - 0.1) / n;
    for (let i = 0; i < n; i++) {
      const y = 0.075 + i * dh;
      bx(g, body, w - 0.03, dh - 0.012, 0.016, 0, y, d / 2 + 0.002, 0.003);
      for (const s of [-1, 1]) put(g, new THREE.SphereGeometry(0.016, 12, 8), k.m.brass, s * w * 0.25, y + dh / 2, d / 2 + 0.022);
    }
    tableLamp(g, k, -w / 2 + 0.17, h, -0.06, 0.95);
    frame(g, k, 0.05, h, -0.12, 0.18, 0.24, 'dr');
    tray(g, k, w / 2 - 0.2, h, 0.04, r);
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  /** Mesa auxiliar redonda con lámpara */
  sideTable(it, k, { r }) {
    const g = new THREE.Group();
    const top = it.s === 'wenge' ? k.m.walnut : it.s === 'blanca' ? k.m.lacquer : k.m.oak;
    cy(g, top, 0.24, 0.24, 0.025, 0, 0.53, 0, 40);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      rod(g, k.m.black, V3(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19), V3(Math.cos(a) * 0.12, 0.53, Math.sin(a) * 0.12), 0.011, 8);
    }
    tableLamp(g, k, 0.06, 0.555, -0.05, 0.95);
    books(g, k, -0.08, 0.555, 0.08, 2, r, 0.5);
    return { g, foot: [rect(0.5, 0.5)], shadow: true };
  },

  /** Puf redondo tapizado */
  pouf(it, k) {
    const g = new THREE.Group();
    const pts = [[0, 0], [0.2, 0], [0.235, 0.02], [0.25, 0.1], [0.25, 0.3], [0.235, 0.39], [0.2, 0.415], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y));
    put(g, new THREE.LatheGeometry(pts, 40), k.cloth(it.v ?? '#efe9de', 'punto'), 0, 0, 0);
    return { g, foot: [rect(0.5, 0.5)], shadow: true };
  },

  /** Balda flotante con marcos, jarrón y libros (y = altura de la balda) */
  wallShelf(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 1.1;
    const d = 0.2;
    bx(g, k.m.lacquer, w, 0.03, d, 0, 0, 0, 0.003);
    frame(g, k, -w / 2 + 0.16, 0.03, -0.02, 0.2, 0.26, `ws${it.x}`);
    frame(g, k, -w / 2 + 0.38, 0.03, -0.04, 0.16, 0.2, `wt${it.z}`);
    vase(g, k, w / 2 - 0.16, 0.03, 0, r, true);
    books(g, k, 0.05, 0.03, 0.0, 3, r, 0.1);
    return { g, back: d / 2, probe: (it.y ?? 1.6) + 0.1 };
  },

  /** Pared pintada en otro color (acento), de rodapié a techo */
  accentWall(it, k, { H }) {
    const g = new THREE.Group();
    const w = it.w ?? 3;
    const y0 = (k.f.skirting?.h ?? 0.075) + 0.001;
    bx(g, k.paint(it.v ?? '#d9a945'), w, H - y0 - 0.002, 0.004, 0, y0, 0, 0, { cast: false });
    return { g, back: 0.002, probe: 1.4 };
  },

  /** Radiador de columnas bajo ventana, con llave y tubo */
  radiator(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 0.8;
    const n = Math.max(4, Math.round(w / 0.06));
    const step = w / n;
    for (let i = 0; i < n; i++) bx(g, k.m.radiator, step - 0.012, 0.6, 0.075, -w / 2 + step * (i + 0.5), 0.14, 0, 0.018);
    for (const y of [0.19, 0.69]) put(g, new THREE.CylinderGeometry(0.016, 0.016, w, 10), k.m.radiator, 0, y, 0, { rz: Math.PI / 2 });
    cy(g, k.m.chrome, 0.012, 0.012, 0.14, w / 2 + 0.04, 0, -0.01, 10);
    put(g, new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10), k.m.chrome, w / 2 + 0.02, 0.19, -0.01, { rz: Math.PI / 2 });
    put(g, new THREE.CylinderGeometry(0.022, 0.022, 0.05, 14), k.m.radiator, w / 2 + 0.04, 0.26, -0.01);
    return { g, back: 0.0775, probe: 0.4, foot: [rect(w + 0.1, 0.1)] };
  },

  /** Ramo de flores en jarrón (sobre una superficie: y = altura) */
  flowers(it, k, { r }) {
    const g = new THREE.Group();
    bouquet(g, k, 0, 0, 0, it.v ?? k.f.accents[0], r);
    return { g };
  },

  vanity(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 0.9;
    bx(g, k.m.vanity, w, 0.45, 0.46, 0, 0.42, -0.01, 0.006);
    bx(g, k.m.dark, w - 0.03, 0.004, 0.004, 0, 0.64, 0.224);
    bx(g, k.m.marble, w, 0.035, 0.48, 0, 0.87, 0, 0.006);
    cy(g, k.m.ceramic, 0.19, 0.15, 0.13, 0, 0.905, 0.02, 40);
    cy(g, k.solid('#e6e6e3', 0.2), 0.165, 0.13, 0.004, 0, 1.03, 0.02, 40, { cast: false });
    cy(g, k.m.chrome, 0.015, 0.018, 0.28, 0, 0.905, -0.18, 16);
    bx(g, k.m.chrome, 0.022, 0.022, 0.14, 0, 1.16, -0.12, 0.006);
    bx(g, k.m.mirror, Math.min(w, 0.9) - 0.04, 0.78, 0.012, 0, 1.18, -0.232, 0, { cast: false });
    bx(g, k.m.led, Math.min(w, 0.9) * 0.8, 0.012, 0.012, 0, 1.98, -0.222, 0, { cast: false });
    bx(g, k.m.towel, 0.3, 0.02, 0.2, w / 2 - 0.2, 0.905, 0.05, 0.008);
    return { g, back: 0.24, probe: 0.6, foot: [rect(w, 0.48)], shadow: false };
  },

  toilet(_it, k) {
    const g = new THREE.Group();
    const bowl = cy(g, k.m.ceramic, 0.19, 0.15, 0.38, 0, 0, 0.08, 36);
    bowl.scale.z = 1.32;
    bx(g, k.m.ceramic, 0.37, 0.035, 0.5, 0, 0.38, 0.09, 0.03, { seg: 2 });
    bx(g, k.m.ceramic, 0.38, 0.38, 0.17, 0, 0.38, -0.2, 0.03, { seg: 2 });
    cy(g, k.m.chrome, 0.025, 0.025, 0.008, 0, 0.76, -0.2, 20);
    return { g, back: 0.29, foot: [[-0.2, -0.29, 0.2, 0.36]], shadow: true };
  },

  shower(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 1.4;
    const d = it.d ?? 0.8;
    bx(g, k.solid('#efeeea', 0.45), w, 0.04, d, 0, 0, 0, 0.01);
    cy(g, k.m.chrome, 0.05, 0.05, 0.004, 0, 0.04, 0, 20);
    const gw = w * 0.55;
    bx(g, k.m.glass, gw, 1.96, 0.008, w / 2 - gw / 2, 0.04, d / 2 - 0.03, 0, { uv: false, cast: false });
    bx(g, k.m.chrome, 0.02, 1.96, 0.02, w / 2 - gw, 0.04, d / 2 - 0.03);
    bx(g, k.m.chrome, 0.012, 0.012, d - 0.04, w / 2 - gw, 1.98, 0);
    cy(g, k.m.chrome, 0.012, 0.012, 1.2, -w / 2 + 0.45, 0.9, -d / 2 + 0.05, 12);
    cy(g, k.m.chrome, 0.12, 0.12, 0.012, -w / 2 + 0.45, 2.1, -d / 2 + 0.2, 32);
    bx(g, k.m.chrome, 0.02, 0.02, 0.16, -w / 2 + 0.45, 2.1, -d / 2 + 0.12);
    bx(g, k.m.chrome, 0.16, 0.06, 0.05, -w / 2 + 0.45, 1.05, -d / 2 + 0.03, 0.01);
    return { g, back: d / 2, foot: [rect(w, d)], shadow: false };
  },

  bathtub(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 1.7;
    const d = 0.75;
    bx(g, k.m.ceramic, w - 0.1, 0.08, d - 0.1, 0, 0, 0);
    for (const s of [-1, 1]) {
      bx(g, k.m.ceramic, w, 0.56, 0.06, 0, 0, s * (d / 2 - 0.03), 0.02);
      bx(g, k.m.ceramic, 0.06, 0.56, d - 0.1, s * (w / 2 - 0.03), 0, 0, 0.02);
    }
    bx(g, k.m.glass, 0.8, 1.45, 0.008, w / 2 - 0.4, 0.56, d / 2 - 0.03, 0, { uv: false, cast: false });
    bx(g, k.m.chrome, 0.8, 0.015, 0.015, w / 2 - 0.4, 2.0, d / 2 - 0.03);
    bx(g, k.m.chrome, 0.14, 0.05, 0.05, 0, 0.7, -d / 2 + 0.03, 0.01);
    bx(g, k.m.chrome, 0.025, 0.025, 0.14, 0.12, 0.66, -d / 2 + 0.09, 0.008);
    bx(g, k.m.towel, 0.35, 0.03, 0.22, -w / 2 + 0.3, 0.56, -d / 2 + 0.03, 0.01);
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  towelRail(_it, k) {
    const g = new THREE.Group();
    for (const x of [-0.24, 0.24]) cy(g, k.m.chrome, 0.012, 0.012, 0.8, x, 0.85, 0.03, 10);
    for (let i = 0; i < 5; i++) put(g, new THREE.CylinderGeometry(0.009, 0.009, 0.48, 8), k.m.chrome, 0, 0.9 + i * 0.17, 0.03, { rz: Math.PI / 2 });
    bx(g, k.m.towel, 0.42, 0.55, 0.035, 0, 1.0, 0.055, 0.012, { seg: 2 });
    return { g, back: 0.05, probe: 1.2 };
  },

  fridge(_it, k) {
    const g = new THREE.Group();
    const w = 0.7;
    const d = 0.68;
    bx(g, k.m.steel, w, 1.95, d, 0, 0, 0, 0.015);
    bx(g, k.m.dark, w - 0.01, 0.006, 0.004, 0, 1.17, d / 2);
    bx(g, k.solid('#bfc3c6', 0.25, 1), 0.02, 0.5, 0.035, w / 2 - 0.07, 1.3, d / 2 + 0.02, 0.008);
    bx(g, k.solid('#bfc3c6', 0.25, 1), 0.02, 0.6, 0.035, w / 2 - 0.07, 0.45, d / 2 + 0.02, 0.008);
    return { g, back: d / 2, foot: [rect(w, d)], shadow: true };
  },

  washer(_it, k) {
    const g = new THREE.Group();
    bx(g, k.m.appliance, 0.6, 0.85, 0.58, 0, 0, 0, 0.02);
    put(g, new THREE.TorusGeometry(0.16, 0.022, 10, 40), k.m.chrome, 0, 0.42, 0.29);
    put(g, new THREE.CylinderGeometry(0.15, 0.15, 0.01, 40), k.m.blackGlass, 0, 0.42, 0.287, { rx: Math.PI / 2 });
    bx(g, k.solid('#d9d9d6', 0.35), 0.56, 0.09, 0.01, 0, 0.73, 0.29);
    return { g, back: 0.29, foot: [rect(0.6, 0.58)], shadow: true };
  },

  kitchen(it, k, { H, r }) {
    const g = new THREE.Group();
    const w = it.w ?? 2;
    const d = 0.6;
    const hob = it.v === 'hob';
    bx(g, k.m.dark, w, 0.1, d - 0.07, 0, 0, -0.035);
    bx(g, k.m.front, w, 0.76, d - 0.03, 0, 0.1, -0.015);
    const n = Math.max(1, Math.round(w / 0.6));
    const uw = w / n;
    const oven = hob ? Math.floor(n / 2) : -1;
    const sinkX = 0;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + uw * (i + 0.5);
      if (i === oven) {
        bx(g, k.m.blackGlass, uw - 0.02, 0.46, 0.02, x, 0.24, d / 2 - 0.02, 0.004);
        bx(g, k.m.steel, uw - 0.02, 0.1, 0.02, x, 0.72, d / 2 - 0.02, 0.003);
        bx(g, k.m.steel, uw * 0.6, 0.015, 0.025, x, 0.66, d / 2 + 0.01, 0.006);
        bx(g, k.m.front, uw - 0.006, 0.12, 0.018, x, 0.11, d / 2 - 0.021, 0.002);
        continue;
      }
      if (i % 3 === 1 && !hob) {
        for (let j = 0; j < 3; j++) {
          bx(g, k.m.front, uw - 0.006, 0.236, 0.018, x, 0.11 + j * 0.24, d / 2 - 0.021, 0.002);
          bx(g, k.m.steel, uw * 0.45, 0.012, 0.02, x, 0.31 + j * 0.24, d / 2 + 0.006, 0.005);
        }
        continue;
      }
      bx(g, k.m.front, uw - 0.006, 0.72, 0.018, x, 0.11, d / 2 - 0.021, 0.002);
      bx(g, k.m.steel, uw * 0.45, 0.012, 0.02, x, 0.78, d / 2 + 0.006, 0.005);
    }
    const ct = 0.03;
    const top = 0.86;
    if (hob) {
      bx(g, k.m.counter, w, ct, d + 0.02, 0, top, 0.01, 0.003);
      const hx = -w / 2 + uw * (oven + 0.5);
      bx(g, k.m.blackGlass, 0.58, 0.006, 0.5, hx, top + ct, 0.02);
      for (const [ox, oz, rr] of [[-0.14, -0.11, 0.1], [0.14, -0.11, 0.08], [-0.14, 0.12, 0.08], [0.14, 0.12, 0.1]])
        put(g, new THREE.TorusGeometry(rr, 0.003, 4, 40), k.solid('#46484c', 0.4), hx + ox, top + ct + 0.007, 0.02 + oz, { rx: Math.PI / 2, cast: false });
      cy(g, k.m.steel, 0.12, 0.12, 0.08, hx + 0.14, top + ct + 0.006, 0.13, 28);
      bx(g, k.m.steel, 0.62, 0.08, 0.5, hx, 1.6, -d / 2 + 0.25, 0.01);
      bx(g, k.m.steel, 0.26, H - 1.68, 0.22, hx, 1.68, -d / 2 + 0.11);
      bx(g, k.m.splash, w, 0.56, 0.012, 0, top + ct, -d / 2 + 0.006);
      for (let i = 0; i < n; i++) {
        if (i === oven) continue;
        const x = -w / 2 + uw * (i + 0.5);
        bx(g, k.m.front, uw - 0.004, 0.7, 0.33, x, 1.45, -d / 2 + 0.165, 0.002);
        bx(g, k.m.steel, uw * 0.45, 0.012, 0.02, x, 1.49, -d / 2 + 0.34, 0.005);
        bx(g, k.m.led, uw - 0.06, 0.006, 0.02, x, 1.444, -d / 2 + 0.27, 0, { cast: false });
      }
      // Pequeño electrodoméstico y tabla
      const ex = -w / 2 + 0.25;
      bx(g, k.m.black, 0.2, 0.32, 0.28, ex, top + ct, -0.12, 0.02);
      bx(g, k.m.oak, 0.38, 0.02, 0.26, w / 2 - 0.3, top + ct, -0.15, 0.008, { ry: 0.15 });
    } else {
      const sw = 0.72;
      const sd = 0.42;
      const sz = 0.03;
      const L = sinkX - sw / 2 + w / 2;
      const R = w / 2 - (sinkX + sw / 2);
      bx(g, k.m.counter, L, ct, d + 0.02, -w / 2 + L / 2, top, 0.01, 0.003);
      bx(g, k.m.counter, R, ct, d + 0.02, w / 2 - R / 2, top, 0.01, 0.003);
      bx(g, k.m.counter, sw, ct, d / 2 + 0.01 - (sz + sd / 2) + 0.01, sinkX, top, (sz + sd / 2 + d / 2 + 0.02) / 2);
      bx(g, k.m.counter, sw, ct, sz - sd / 2 + d / 2, sinkX, top, (-d / 2 + sz - sd / 2) / 2);
      const basin = k.solid('#c9ccce', 0.32, 1);
      bx(g, basin, sw, 0.006, sd, sinkX, top - 0.2, sz);
      for (const s of [-1, 1]) {
        bx(g, basin, sw, 0.2, 0.006, sinkX, top - 0.2, sz + s * (sd / 2 - 0.003));
        bx(g, basin, 0.006, 0.2, sd, sinkX + s * (sw / 2 - 0.003), top - 0.2, sz);
      }
      const fz = sz - sd / 2 - 0.05;
      cy(g, k.m.chrome, 0.018, 0.024, 0.3, sinkX, top + ct, fz, 16);
      put(g, new THREE.TorusGeometry(0.1, 0.012, 8, 24, Math.PI), k.m.chrome, sinkX, top + ct + 0.3, fz + 0.1, { ry: Math.PI / 2 });
      cy(g, k.m.chrome, 0.014, 0.014, 0.06, sinkX, top + ct + 0.24, fz + 0.2, 12);
      bx(g, k.m.counter, w, 0.07, 0.02, 0, top + ct, -d / 2 + 0.01);
      const bowl = cy(g, k.m.ceramic, 0.13, 0.08, 0.07, w / 2 - 0.35, top + ct, -0.1, 28);
      bowl.castShadow = true;
      for (let i = 0; i < 5; i++)
        put(g, new THREE.SphereGeometry(0.038, 14, 10), k.solid(i % 2 ? '#e8902c' : '#d6b13a', 0.55), w / 2 - 0.35 + (r() - 0.5) * 0.12, top + ct + 0.08 + (i > 2 ? 0.04 : 0), -0.1 + (r() - 0.5) * 0.12);
    }
    return { g, back: d / 2, foot: [rect(w, d)], shadow: false };
  },

  rug(it, k, { r }) {
    const g = new THREE.Group();
    const w = it.w ?? 2;
    const d = it.d ?? 1.4;
    const t = T.rug(it.v ?? 'liso', k.f.accents, `${it.x}${it.z}`);
    const mat = new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.4, roughness: 1 });
    k.mats.add(mat);
    put(g, new THREE.BoxGeometry(w, 0.012, d), mat, 0, 0.006, 0, { uv: false, cast: false });
    void r;
    return { g };
  },

  art(it, k) {
    const g = new THREE.Group();
    const w = it.w ?? 0.8;
    const h = it.h ?? 1;
    const y = (it.y === undefined ? 1.55 : 0) - h / 2;
    const oak = (it.v ?? '').endsWith('2') || (it.v ?? '').endsWith('4');
    bx(g, oak ? k.m.oak : k.solid('#1c1c1e', 0.5), w, h, 0.03, 0, y, 0.015, 0.003, { cast: false });
    bx(g, k.m.paper, w - 0.045, h - 0.045, 0.004, 0, y + 0.0225, 0.032, 0, { cast: false });
    const mat = new THREE.MeshStandardMaterial({ map: T.art(it.v ?? 'a1', k.f.accents), roughness: 0.85 });
    k.mats.add(mat);
    const iw = (w - 0.045) * 0.78;
    const ih = (h - 0.045) * 0.78;
    put(g, new THREE.BoxGeometry(iw, ih, 0.002), mat, 0, y + h / 2, 0.035, { uv: false, cast: false });
    return { g, back: 0, probe: it.y ?? 1.55 };
  },
};
