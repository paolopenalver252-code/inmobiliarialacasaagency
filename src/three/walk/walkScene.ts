/**
 * Motor del recorrido en primera persona (Potenaris EXP · visita 3D ilustrativa).
 * Construye la vivienda desde el formato Plan (buildWalls) con muros con espesor, fachada, puertas
 * abiertas, carpintería de aluminio, persianas, cortinas, rodapiés, alicatados, mobiliario del kit,
 * exterior urbano, sol con sombras horneadas, entorno PMREM y oclusión ambiental (nivel alto).
 * Controles: arrastrar para mirar (360°), clic/toque en el suelo para caminar, WASD/flechas, joystick
 * táctil y rutas entre estancias por las puertas, con colisiones contra muros y muebles.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeRoomLight } from './roomLight';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildWalls, type Opening, type Room, type WallSeg } from '../floorplan';
import type { Item, WalkTour } from './tours';
import { boxUV, bx, disposeLeafCache, FURNITURE, makeKit, put, type Kit } from './kit';
import { disposeTextures, facade, hash, rng, setAnisotropy } from './textures';

const T = 0.12; // tabique / cara interior de muro
const EXT = 0.2; // espesor adicional de fachada hacia fuera
const EYE = 1.6;
const R = 0.2; // radio del visitante
const SPEED = 1.45;

type Axis = 'x' | 'z';
type Rect = [number, number, number, number]; // x0, z0, x1, z1

export interface Pose {
  x: number;
  z: number;
  yaw: number;
  room: string | null;
}
export interface WalkOptions {
  tier: 'high' | 'medium';
  reducedMotion: boolean;
  onPose?: (p: Pose) => void;
  onReady?: () => void;
  onInteract?: () => void;
  onContextLost?: () => void;
}
export interface WalkEngine {
  goTo: (roomId: string) => void;
  setMove: (x: number, y: number) => void;
  setTouchCapture: (on: boolean) => void;
  dispose: () => void;
}

interface Wall {
  seg: WallSeg;
  out: -1 | 0 | 1;
  n0: number;
  n1: number;
  a0: number;
  a1: number;
}
interface Link {
  o: Opening;
  a: string;
  b: string;
  /** Lado (−1/+1) en el que queda cada estancia respecto a la línea del muro */
  sa: number;
  sb: number;
}

const at2 = (axis: Axis, a: number, n: number): [number, number] => (axis === 'x' ? [a, n] : [n, a]);
const lerpAngle = (a: number, b: number, t: number) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

export function createWalk(host: HTMLElement, tour: WalkTour, opts: WalkOptions): WalkEngine {
  const high = opts.tier === 'high';
  const plan = tour.plan;
  const H = plan.wallHeight;
  const rooms = plan.rooms;
  const isInt = (r: Room | null): r is Room => !!r && r.kind !== 'exterior';
  const roomAt = (x: number, z: number) => rooms.find((r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d) ?? null;
  const sideRooms = (axis: Axis, at: number, a: number, off = 0.3) => {
    const [x0, z0] = at2(axis, a, at - off);
    const [x1, z1] = at2(axis, a, at + off);
    return [roomAt(x0, z0), roomAt(x1, z1)] as const;
  };

  /* ───────── Renderer, escena y cámara ───────── */
  const renderer = new THREE.WebGLRenderer({ antialias: !high, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, high ? 1.75 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor('#dfe6ee');
  setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const canvas = renderer.domElement;
  canvas.className = 'walk-canvas';
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' });
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#dfe6ee', 32, 170);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
  camera.rotation.order = 'YXZ';
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.6;

  const kit: Kit = makeKit(tour.finish);
  const M = kit.m;
  const root = new THREE.Group();
  const extraMats: THREE.Material[] = [];

  /* ───────── Muros con espesor (fachada engrosada hacia fuera) ───────── */
  const segs = buildWalls(plan);
  const touches = (axis: Axis, at: number, v: number) =>
    plan.openings.some((o) => o.axis === axis && Math.abs(o.at - at) < 0.01 && (Math.abs(o.from - v) < 0.01 || Math.abs(o.to - v) < 0.01));
  const walls: Wall[] = [];
  for (const seg of segs) {
    if (seg.kind === 'rail' || (seg.kind === 'glass' && seg.y0 > 0 && seg.y0 < 0.5)) continue;
    const mid = (seg.from + seg.to) / 2;
    const [neg, pos] = sideRooms(seg.axis, seg.at, mid, 0.25);
    const out: -1 | 0 | 1 = isInt(neg) && isInt(pos) ? 0 : !isInt(neg) ? -1 : 1;
    const n0 = seg.at - T / 2 - (out === -1 ? EXT : 0);
    const n1 = seg.at + T / 2 + (out === 1 ? EXT : 0);
    const full = seg.y0 === 0 && seg.y1 === H && seg.kind === 'wall';
    const ext = out ? T / 2 + EXT : T / 2;
    const a0 = full && !touches(seg.axis, seg.at, seg.from) ? seg.from - ext : seg.from;
    const a1 = full && !touches(seg.axis, seg.at, seg.to) ? seg.to + ext : seg.to;
    walls.push({ seg, out, n0, n1, a0, a1 });
  }

  const wbox = (mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cast = true) => {
    const geo = new THREE.BoxGeometry(Math.max(0.001, x1 - x0), Math.max(0.001, y1 - y0), Math.max(0.001, z1 - z0));
    geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    boxUV(geo);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const boxAN = (mat: THREE.Material, axis: Axis, a0: number, a1: number, n0: number, n1: number, y0: number, y1: number, cast = true) => {
    const [x0, z0] = at2(axis, Math.min(a0, a1), Math.min(n0, n1));
    const [x1, z1] = at2(axis, Math.max(a0, a1), Math.max(n0, n1));
    return wbox(mat, x0, x1, y0, y1, z0, z1, cast);
  };

  for (const w of walls) {
    const { seg } = w;
    if (seg.kind !== 'wall') continue;
    boxAN(M.paint, seg.axis, w.a0, w.a1, w.n0, w.n1, seg.y0, seg.y1);
    if (w.out) {
      // Fachada: enfoscado exterior que continúa por las plantas de arriba y de abajo
      const face = w.out === -1 ? w.n0 : w.n1;
      const ya = seg.y0 === 0 ? -7 : seg.y0;
      const yb = seg.y1 === H ? H + 3.4 : seg.y1;
      boxAN(M.facade, seg.axis, w.a0, w.a1, face, face + w.out * 0.012, ya, yb, false);
    }
  }

  /* Forjado superior solo para sombras: evita fugas de sol en el encuentro de muro y techo */
  {
    const xs = rooms.flatMap((r) => [r.x, r.x + r.w]);
    const zs = rooms.flatMap((r) => [r.z, r.z + r.d]);
    const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    extraMats.push(shadowOnly);
    wbox(shadowOnly, Math.min(...xs) - 0.5, Math.max(...xs) + 0.5, H + 0.1, H + 0.5, Math.min(...zs) - 0.5, Math.max(...zs) + 0.5);
  }

  /* ───────── Suelos, techos y alicatados ───────── */
  const floorMat = (r: Room) => (r.kind === 'bano' ? M.bathFloor : r.kind === 'cocina' ? M.kitchenFloor : r.kind === 'exterior' ? M.outdoor : M.floorWood);
  const pick: THREE.Mesh[] = [];
  const pickMat = new THREE.MeshBasicMaterial();
  const addPick = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, floor = false) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, pickMat);
    m.userData.floor = floor;
    m.updateMatrixWorld();
    pick.push(m);
  };
  for (const r of rooms) {
    const e = T / 2;
    if (r.kind === 'exterior') {
      wbox(M.outdoor, r.x, r.x + r.w, -0.16, 0, r.z, r.z + r.d);
      wbox(M.ceiling, r.x - 0.02, r.x + r.w + 0.02, H, H + 0.18, r.z - 0.02, r.z + r.d + e);
    } else {
      wbox(floorMat(r), r.x - e, r.x + r.w + e, -0.03, 0, r.z - e, r.z + r.d + e);
      wbox(M.ceiling, r.x - e, r.x + r.w + e, H, H + 0.12, r.z - e, r.z + r.d + e);
    }
    addPick(r.x, r.x + r.w, -0.05, 0, r.z, r.z + r.d, true);
  }
  for (const w of walls) if (w.seg.kind === 'wall' && w.seg.y0 < 1) {
    const [x0, z0] = at2(w.seg.axis, w.a0, w.n0);
    const [x1, z1] = at2(w.seg.axis, w.a1, w.n1);
    addPick(Math.min(x0, x1), Math.max(x0, x1), 0, H, Math.min(z0, z1), Math.max(z0, z1));
  }

  /** Recorre las aristas de una estancia con los tramos de muro sólido que tiene cada una */
  const roomEdges = (r: Room, fn: (axis: Axis, at: number, a0: number, a1: number, inner: number, dir: number, s: WallSeg) => void) => {
    const edges: [Axis, number, number, number, number][] = [
      ['x', r.z, r.x, r.x + r.w, 1],
      ['x', r.z + r.d, r.x, r.x + r.w, -1],
      ['z', r.x, r.z, r.z + r.d, 1],
      ['z', r.x + r.w, r.z, r.z + r.d, -1],
    ];
    for (const [axis, at, e0, e1, dir] of edges)
      for (const s of segs) {
        if (s.kind !== 'wall' || s.axis !== axis || Math.abs(s.at - at) > 0.01) continue;
        const inset = axis === 'z' ? 0.01 : 0;
        const a0 = Math.max(s.from, e0 + T / 2 + inset);
        const a1 = Math.min(s.to, e1 - T / 2 - inset);
        if (a1 - a0 > 0.02) fn(axis, at, a0, a1, at + (dir * T) / 2, dir, s);
      }
  };
  for (const r of rooms) {
    if (r.kind === 'bano') roomEdges(r, (axis, _at, a0, a1, inner, dir, s) => boxAN(M.bathWall, axis, a0, a1, inner, inner + dir * 0.008, s.y0, s.y1));
    else if (r.kind !== 'exterior')
      roomEdges(r, (axis, _at, a0, a1, inner, dir, s) => {
        if (s.y0 === 0) boxAN(M.skirting, axis, a0, a1, inner, inner + dir * 0.013, 0, tour.finish.skirting?.h ?? 0.075);
        if (tour.finish.cornice && s.y1 >= H - 0.001) {
          boxAN(M.ceiling, axis, a0, a1, inner, inner + dir * 0.04, H - 0.045, H, false);
          boxAN(M.ceiling, axis, a0, a1, inner, inner + dir * 0.018, H - 0.1, H - 0.045, false);
          boxAN(M.ceiling, axis, a0, a1, inner, inner + dir * 0.008, H - 0.12, H - 0.1, false);
        }
      });
  }

  /* ───────── Puertas: tapajuntas, premarco, hojas abiertas y umbral ───────── */
  const leafObs: Rect[] = [];
  const grooveMat = kit.solid('#d8d6cf', 0.45);
  const hingeTo = new Set(tour.hingeTo ?? []);
  const lever = (g: THREE.Object3D, x: number, y: number, flip: number) => {
    for (const s of [-1, 1]) {
      put(g, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 20), M.chrome, x, y, s * 0.026, { rx: Math.PI / 2 });
      bx(g, M.chrome, 0.13, 0.016, 0.018, x - flip * 0.055, y - 0.008, s * 0.042, 0.006);
    }
  };
  const leaf = (g: THREE.Object3D, cw: number, mat: THREE.Material, glazed: boolean) => {
    if (!glazed) {
      bx(g, mat, cw, 2.06, 0.04, cw / 2, 0.01, 0, 0.004);
      if (tour.finish.doorGrooves && mat === M.door) for (const y of [0.42, 0.78, 1.14, 1.5, 1.86]) bx(g, grooveMat, cw - 0.16, 0.005, 0.042, cw / 2, y, 0);
      lever(g, cw - 0.07, 1.0, 1);
      return;
    }
    const st = 0.09;
    bx(g, mat, st, 2.06, 0.04, st / 2, 0.01, 0, 0.004);
    bx(g, mat, st, 2.06, 0.04, cw - st / 2, 0.01, 0, 0.004);
    bx(g, mat, cw - st * 2, 0.2, 0.04, cw / 2, 0.01, 0);
    bx(g, mat, cw - st * 2, 0.1, 0.04, cw / 2, 1.97, 0);
    const ph = (1.76 - 0.1) / 3;
    for (let i = 0; i < 3; i++) {
      const y = 0.21 + i * (ph + 0.05);
      bx(g, M.glass, cw - st * 2, ph, 0.006, cw / 2, y, 0, 0, { cast: false, uv: false });
      if (i < 2) bx(g, mat, cw - st * 2, 0.05, 0.04, cw / 2, y + ph, 0);
    }
    lever(g, cw - 0.05, 1.0, 1);
  };

  for (const o of plan.openings) {
    if (o.type !== 'door') continue;
    const mid = (o.from + o.to) / 2;
    const [neg, pos] = sideRooms(o.axis, o.at, mid);
    const entry = !isInt(neg) || !isInt(pos);
    const out: -1 | 0 | 1 = entry ? (!isInt(neg) ? -1 : 1) : 0;
    const n0 = o.at - T / 2 - (out === -1 ? EXT : 0);
    const n1 = o.at + T / 2 + (out === 1 ? EXT : 0);
    const { axis, from, to } = o;
    // Premarco y tapajuntas
    boxAN(M.doorFrame, axis, from, from + 0.02, n0 - 0.006, n1 + 0.006, 0, 2.1);
    boxAN(M.doorFrame, axis, to - 0.02, to, n0 - 0.006, n1 + 0.006, 0, 2.1);
    boxAN(M.doorFrame, axis, from, to, n0 - 0.006, n1 + 0.006, 2.08, 2.1);
    for (const [face, s] of [[n0, -1], [n1, 1]] as const) {
      if ((out === -1 && s === -1) || (out === 1 && s === 1)) continue;
      boxAN(M.doorFrame, axis, from - 0.065, from + 0.01, face, face + s * 0.014, 0, 2.165);
      boxAN(M.doorFrame, axis, to - 0.01, to + 0.065, face, face + s * 0.014, 0, 2.165);
      boxAN(M.doorFrame, axis, from - 0.065, to + 0.065, face, face + s * 0.014, 2.09, 2.165);
    }
    // Umbral
    const both = [neg, pos].every((r) => !r || floorMat(r) === M.floorWood);
    boxAN(both ? M.floorWood : M.marble, axis, from, to, n0 - 0.004, n1 + 0.004, 0, 0.008);
    // Hojas
    const width = to - from;
    const U: [number, number] = axis === 'x' ? [1, 0] : [0, 1];
    const N: [number, number] = axis === 'x' ? [0, 1] : [1, 0];
    let swing: number;
    if (entry) swing = out === -1 ? 1 : -1;
    else {
      const score = (r: Room) => (r.kind === 'paso' ? -10 : 0) + (r.kind === 'bano' ? 5 : 0) - r.w * r.d * 0.01;
      swing = score(pos!) >= score(neg!) ? 1 : -1;
    }
    const glazed = !entry && width > 1.05 && (neg?.kind === 'estar' || pos?.kind === 'estar');
    const hinges: { a: number; c: number; cw: number }[] =
      width > 1.05
        ? [{ a: from + 0.02, c: 1, cw: (width - 0.04) / 2 }, { a: to - 0.02, c: -1, cw: (width - 0.04) / 2 }]
        : [hingeTo.has(`${axis}:${o.at}:${from}`) ? { a: to - 0.02, c: -1, cw: width - 0.04 } : { a: from + 0.02, c: 1, cw: width - 0.04 }];
    for (const hg of hinges) {
      const theta = entry ? 0 : THREE.MathUtils.degToRad(width > 1.05 ? 84 : 92);
      const d: [number, number] = [U[0] * hg.c * Math.cos(theta) + N[0] * swing * Math.sin(theta), U[1] * hg.c * Math.cos(theta) + N[1] * swing * Math.sin(theta)];
      const nP = entry ? (swing > 0 ? n1 - 0.035 : n0 + 0.035) : swing > 0 ? n1 - 0.02 : n0 + 0.02;
      const [px, pz] = at2(axis, hg.a, nP);
      const pivot = new THREE.Group();
      pivot.position.set(px, 0, pz);
      pivot.rotation.y = Math.atan2(-d[1], d[0]);
      leaf(pivot, hg.cw, entry ? M.entry : M.door, glazed);
      if (entry) put(pivot, new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), M.chrome, hg.cw / 2, 1.55, 0, { rx: Math.PI / 2 });
      root.add(pivot);
      {
        const ex = px + d[0] * hg.cw;
        const ez = pz + d[1] * hg.cw;
        leafObs.push([Math.min(px, ex) - 0.03, Math.min(pz, ez) - 0.03, Math.max(px, ex) + 0.03, Math.max(pz, ez) + 0.03]);
      }
    }
  }

  /* ───────── Ventanas y balconeras: aluminio, vidrio, vierteaguas, persianas y cortinas ───────── */
  const rnd = rng(hash(tour.ref + 'win'));
  for (const w of walls) {
    const { seg } = w;
    if (seg.kind !== 'glass' || !w.out) continue;
    const { axis, from, to, y0, y1 } = seg;
    const door = y0 === 0;
    const sIn = -w.out;
    const outer = w.out === -1 ? w.n0 : w.n1;
    const inner = w.out === -1 ? w.n1 : w.n0;
    const fp = outer + sIn * 0.075;
    const F = M.winFrame;
    const bar = (a0: number, a1: number, b0: number, b1: number, depth: number) => boxAN(F, axis, a0, a1, fp - depth / 2, fp + depth / 2, b0, b1);
    bar(from, from + 0.05, y0, y1, 0.07);
    bar(to - 0.05, to, y0, y1, 0.07);
    bar(from, to, y1 - 0.05, y1, 0.07);
    bar(from, to, y0, y0 + (door ? 0.03 : 0.05), 0.07);
    const nL = to - from > 0.95 ? 2 : 1;
    const lw = (to - from - 0.1) / nL;
    for (let i = 0; i < nL; i++) {
      const la = from + 0.05 + i * lw;
      const b0 = y0 + (door ? 0.03 : 0.05);
      const b1 = y1 - 0.05;
      bar(la, la + 0.055, b0, b1, 0.055);
      bar(la + lw - 0.055, la + lw, b0, b1, 0.055);
      bar(la, la + lw, b1 - 0.055, b1, 0.055);
      bar(la, la + lw, b0, b0 + (door ? 0.12 : 0.055), 0.055);
      boxAN(M.glass, axis, la + 0.055, la + lw - 0.055, fp - 0.003, fp + 0.003, b0 + (door ? 0.12 : 0.055), b1 - 0.055, false);
      if (i === 0) boxAN(M.chrome, axis, la + lw - 0.04, la + lw - 0.025, fp + sIn * 0.03, fp + sIn * 0.045, door ? 1.0 : (b0 + b1) / 2 - 0.08, door ? 1.16 : (b0 + b1) / 2 + 0.08);
    }
    if (!door) {
      boxAN(M.marble, axis, from - 0.04, to + 0.04, fp + sIn * 0.035, inner + sIn * 0.03, 0.95, 0.975);
      boxAN(M.marble, axis, from - 0.03, to + 0.03, fp - sIn * 0.035, outer - sIn * 0.04, 0.92, 0.95);
    }
    // Persiana enrollable parcialmente bajada (exterior)
    const drop = (door ? 0.1 : rnd() < 0.5 ? 0.14 : 0.3) * (y1 - y0);
    const sp = fp - sIn * 0.07;
    boxAN(M.shutter, axis, from + 0.02, to - 0.02, sp - 0.006, sp + 0.006, y1 - drop, y1);
    boxAN(F, axis, from, from + 0.025, sp - 0.012, sp + 0.012, y0, y1);
    boxAN(F, axis, to - 0.025, to, sp - 0.012, sp + 0.012, y0, y1);
    // Cortinas visillo en salón y dormitorios
    const mid = (from + to) / 2;
    const [x, z] = at2(axis, mid, inner + sIn * 0.3);
    const room = roomAt(x, z);
    if (room && (room.kind === 'estar' || room.kind === 'dormitorio')) {
      const lo = axis === 'x' ? room.x + T / 2 + 0.03 : room.z + T / 2 + 0.03;
      const hi = axis === 'x' ? room.x + room.w - T / 2 - 0.03 : room.z + room.d - T / 2 - 0.03;
      const cn = inner + sIn * 0.1;
      const ra = Math.max(lo, from - 0.3);
      const rb = Math.min(hi, to + 0.3);
      const rod = new THREE.CylinderGeometry(0.011, 0.011, rb - ra, 10);
      if (axis === 'x') rod.rotateZ(Math.PI / 2);
      else rod.rotateX(Math.PI / 2);
      const [rx, rz] = at2(axis, (ra + rb) / 2, cn);
      rod.translate(rx, H - 0.09, rz);
      boxUV(rod);
      const rm = new THREE.Mesh(rod, M.black);
      root.add(rm);
      const ov = door ? 0.1 : 0.24;
      for (const [c0, c1] of [[ra, Math.min(rb, from + ov)], [Math.max(ra, to - ov), rb]]) {
        const cw = c1 - c0;
        if (cw < 0.15) continue;
        const ch = H - 0.14;
        const geo = new THREE.PlaneGeometry(cw, ch, Math.max(40, Math.round(cw * 70)), 6);
        const p = geo.attributes.position;
        const folds = Math.max(3, Math.round(cw / 0.1));
        const ph = rnd() * 6;
        for (let i = 0; i < p.count; i++) {
          const u = (p.getX(i) / cw + 0.5) * Math.PI * 2 * folds;
          const down = 0.5 - p.getY(i) / ch;
          p.setZ(i, (Math.sin(u + ph) * 0.03 + Math.sin(u * 2.6 + ph * 1.7) * 0.007) * (0.85 + down * 0.45));
        }
        geo.computeVertexNormals();
        boxUV(geo);
        if (axis === 'z') geo.rotateY(Math.PI / 2);
        const [cx, cz] = at2(axis, (c0 + c1) / 2, cn);
        geo.translate(cx, 0.03 + (H - 0.14) / 2, cz);
        const cm = new THREE.Mesh(geo, M.curtain);
        cm.castShadow = false;
        root.add(cm);
      }
    }
  }

  /* ───────── Barandillas de los balcones ───────── */
  const railObs: Rect[] = [];
  const inWall = (x: number, z: number) =>
    walls.some((w) => {
      if (w.seg.kind !== 'wall' || w.seg.y0 > 0.5) return false;
      const [x0, z0] = at2(w.seg.axis, w.a0, w.n0 - 0.02);
      const [x1, z1] = at2(w.seg.axis, w.a1, w.n1 + 0.02);
      return x >= Math.min(x0, x1) && x <= Math.max(x0, x1) && z >= Math.min(z0, z1) && z <= Math.max(z0, z1);
    });
  for (const s of segs) {
    if (s.kind !== 'rail') continue;
    boxAN(M.black, s.axis, s.from, s.to, s.at - 0.025, s.at + 0.025, 1.0, 1.045);
    boxAN(M.black, s.axis, s.from, s.to, s.at - 0.015, s.at + 0.015, 0.06, 0.09);
    for (let a = s.from + 0.03; a < s.to - 0.01; a += 0.11) {
      const [x, z] = at2(s.axis, a, s.at);
      if (inWall(x, z)) continue;
      boxAN(M.black, s.axis, a - 0.008, a + 0.008, s.at - 0.008, s.at + 0.008, 0.09, 1.0);
    }
    const [x0, z0] = at2(s.axis, s.from, s.at - 0.04);
    const [x1, z1] = at2(s.axis, s.to, s.at + 0.04);
    railObs.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  }

  /* ───────── Iluminación de techo (focos y plafones) ───────── */
  for (const r of rooms) {
    if (r.kind === 'exterior') continue;
    const cx = r.x + r.w / 2;
    const cz = r.z + r.d / 2;
    if (r.kind === 'dormitorio') {
      put(root, new THREE.CylinderGeometry(0.2, 0.21, 0.05, 40), M.led, cx, H - 0.025, cz, { cast: false });
      continue;
    }
    if (r.kind === 'estar') continue;
    const long = r.w >= r.d;
    const len = long ? r.w : r.d;
    const n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = long ? r.x + r.w * t : cx;
      const z = long ? cz : r.z + r.d * t;
      put(root, new THREE.CylinderGeometry(0.062, 0.062, 0.006, 28), M.trim, x, H - 0.003, z, { cast: false });
      put(root, new THREE.CylinderGeometry(0.045, 0.045, 0.008, 24), M.bulb, x, H - 0.007, z, { cast: false });
    }
  }

  /* ───────── Mobiliario: colocación, arrimado a pared, huellas y sombras de contacto ───────── */
  const furnObs: Rect[] = [];
  const contactGeos: THREE.BufferGeometry[] = [];
  const TALL = new Set(['wardrobe', 'shelf', 'fridge']);
  const radiators: Item[] = [];
  if (tour.finish.radiators)
    for (const o of plan.openings) {
      if (o.type !== 'window') continue;
      const mid = (o.from + o.to) / 2;
      const [neg, pos] = sideRooms(o.axis, o.at, mid);
      const room = isInt(pos) ? pos : isInt(neg) ? neg : null;
      if (!room || (room.kind !== 'estar' && room.kind !== 'dormitorio')) continue;
      const s = room === pos ? 1 : -1;
      const w = Math.min(1.0, o.to - o.from - 0.3);
      const [x, z] = at2(o.axis, mid, o.at + s * 0.12);
      radiators.push({ t: 'radiator', x, z, w, r: o.axis === 'x' ? (s > 0 ? 0 : 180) : s > 0 ? 90 : -90 });
    }
  for (const it of [...tour.items, ...radiators]) {
    const build = FURNITURE[it.t];
    if (!build) continue;
    const b = build(it, kit, { H, r: rng(hash(`${tour.ref}${it.t}${it.x}${it.z}`)) });
    const rot = THREE.MathUtils.degToRad(it.r ?? 0);
    let x = it.x;
    let z = it.z;
    if (b.back !== undefined) {
      const bxDir = Math.round(-Math.sin(rot) * 1000) / 1000;
      const bzDir = Math.round(-Math.cos(rot) * 1000) / 1000;
      const probe = b.probe ?? 0.5;
      const axisAligned = Math.abs(bxDir) > 0.99 || Math.abs(bzDir) > 0.99;
      if (axisAligned) {
        const alongX = Math.abs(bxDir) > 0.99;
        const dir = alongX ? Math.sign(bxDir) : Math.sign(bzDir);
        const c = alongX ? x : z;
        const lat = alongX ? z : x;
        let best: number | null = null;
        for (const w of walls) {
          const s = w.seg;
          if (s.kind !== 'wall' || s.axis !== (alongX ? 'z' : 'x') || probe < s.y0 || probe > s.y1) continue;
          if (lat < s.from - 0.01 || lat > s.to + 0.01) continue;
          const face = dir > 0 ? w.n0 : w.n1;
          const dist = (face - c) * dir;
          if (dist < -b.back - 0.06 || dist > b.back + 0.5) continue;
          if (best === null || dist < (best - c) * dir) best = face;
        }
        if (best !== null) {
          const nc = best - dir * (b.back + (it.t === 'art' || it.t === 'accentWall' ? 0.002 : 0.012));
          if (alongX) x = nc;
          else z = nc;
        }
      }
    }
    b.g.position.set(x, it.y ?? 0, z);
    b.g.rotation.y = rot;
    root.add(b.g);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    for (const [fx0, fz0, fx1, fz1] of b.foot ?? []) {
      const pts = [[fx0, fz0], [fx1, fz0], [fx0, fz1], [fx1, fz1]].map(([lx, lz]) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]);
      const r0: Rect = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
      if (!it.y) furnObs.push(r0);
      addPick(r0[0], r0[2], 0, TALL.has(it.t) ? H : 0.9, r0[1], r0[3]);
      if (b.shadow && !it.y) {
        const g = new THREE.PlaneGeometry(r0[2] - r0[0] + 0.3, r0[3] - r0[1] + 0.3);
        g.rotateX(-Math.PI / 2);
        g.translate((r0[0] + r0[2]) / 2, 0.014, (r0[1] + r0[3]) / 2);
        contactGeos.push(g);
      }
    }
  }
  if (contactGeos.length) {
    const g = mergeGeometries(contactGeos);
    contactGeos.forEach((x) => x.dispose());
    if (g) {
      const m = new THREE.Mesh(g, M.contact);
      m.renderOrder = 1;
      scene.add(m);
    }
  }

  /* ───────── Exterior: cielo, calle y edificios vecinos ───────── */
  const minX = Math.min(...rooms.map((r) => r.x));
  const maxX = Math.max(...rooms.map((r) => r.x + r.w));
  const minZ = Math.min(...rooms.map((r) => r.z));
  const maxZ = Math.max(...rooms.map((r) => r.z + r.d));
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  {
    const sky = new THREE.SphereGeometry(160, 32, 16);
    const p = sky.attributes.position;
    const col = new Float32Array(p.count * 3);
    const hor = new THREE.Color(1.5, 1.46, 1.38);
    const zen = new THREE.Color(0.62, 0.8, 1.2);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const t = Math.max(0, p.getY(i) / 160);
      tmp.copy(hor).lerp(zen, Math.pow(t, 0.55));
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    sky.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    extraMats.push(skyMat);
    const skyMesh = new THREE.Mesh(sky, skyMat);
    skyMesh.position.set(cx, 0, cz);
    skyMesh.renderOrder = -1;
    scene.add(skyMesh);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), M.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(cx, -7, cz);
    scene.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(500, 9), M.road);
    road.rotation.x = -Math.PI / 2;
    road.position.set(cx, -6.98, minZ - 9);
    scene.add(road);
    const cols = tour.finish.neighbours;
    const fmats = cols.map((c, i) => {
      const m = new THREE.MeshStandardMaterial({ map: facade(`f${i}`, c), roughness: 0.92 });
      extraMats.push(m);
      return m;
    });
    const br = rng(hash(tour.ref + 'city'));
    const street = (a0: number, a1: number, n0: number, n1: number, axis: Axis) => {
      let a = a0;
      let i = 0;
      while (a < a1) {
        const w = 8 + br() * 10;
        const h = 13 + br() * 12;
        const [x0, z0] = at2(axis, a, n0);
        const [x1, z1] = at2(axis, Math.min(a1, a + w), n1);
        const geo = new THREE.BoxGeometry(Math.abs(x1 - x0), h, Math.abs(z1 - z0));
        geo.translate((x0 + x1) / 2, -7 + h / 2, (z0 + z1) / 2);
        boxUV(geo, 0, 7, 0);
        const m = new THREE.Mesh(geo, fmats[(i + Math.floor(br() * 4)) % 4]);
        scene.add(m);
        a += w;
        i++;
      }
    };
    street(minX - 40, maxX + 40, minZ - 30, minZ - 15, 'x');
    street(minX - 40, maxX + 40, maxZ + 10, maxZ + 22, 'x');
    street(minZ - 14, maxZ + 9, maxX + 12, maxX + 24, 'z');
    street(minZ - 14, maxZ + 9, minX - 24, minX - 12, 'z');
  }

  /* ───────── Luz: sol con sombras horneadas, cielo, entorno y lámparas ───────── */
  const sun = new THREE.DirectionalLight('#ffe9cc', 2.7);
  const center = new THREE.Vector3(cx, 0, cz);
  sun.position.copy(center).add(new THREE.Vector3(-7, 8.5, -10).normalize().multiplyScalar(25));
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const span = Math.max(maxX - minX, maxZ - minZ) / 2 + 3;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  // Exterior: cielo uniforme. Interior: la luz ambiente la sustituye roomLight (ventanas, rincones y lámparas)
  scene.add(new THREE.HemisphereLight('#e8eef4', '#b59e82', 0.85));
  const roomLight = makeRoomLight(rooms, plan.openings, { T, H, ambient: 0.32, daylight: 2.6, lamps: 0.9, ao: 0.42, sky: '#f8f3ea', lampColor: '#ffd09a' });

  /* ───────── Fusión de geometría estática por material (pocas llamadas de dibujo) ───────── */
  root.updateMatrixWorld(true);
  const buckets = new Map<string, { mat: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[] }>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.Material;
    const key = mat.uuid + (mesh.castShadow ? 'c' : '');
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') geo.deleteAttribute(name);
    if (!geo.attributes.uv) boxUV(geo);
    geo.applyMatrix4(mesh.matrixWorld);
    mesh.geometry.dispose();
    const bkt = buckets.get(key) ?? { mat, cast: mesh.castShadow, geos: [] };
    bkt.geos.push(geo);
    buckets.set(key, bkt);
  });
  for (const { mat, cast, geos } of buckets.values()) {
    const g = mergeGeometries(geos);
    geos.forEach((x) => x.dispose());
    if (!g) continue;
    const mesh = new THREE.Mesh(g, mat);
    roomLight.patch(mat);
    const transparent = (mat as THREE.MeshStandardMaterial).transparent;
    mesh.castShadow = cast;
    mesh.receiveShadow = !transparent;
    scene.add(mesh);
  }

  /* ───────── Indicador de destino en el suelo ───────── */
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const discMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false });
  extraMats.push(ringMat, discMat, pickMat);
  const marker = new THREE.Group();
  marker.add(new THREE.Mesh(new THREE.RingGeometry(0.17, 0.2, 48), ringMat), new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), discMat));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  marker.renderOrder = 2;
  scene.add(marker);

  /* ───────── Colisiones ───────── */
  const wallObs: Rect[] = walls
    .filter((w) => w.seg.kind === 'wall' && w.seg.y0 < 1)
    .map((w) => {
      const [x0, z0] = at2(w.seg.axis, w.a0, w.n0);
      const [x1, z1] = at2(w.seg.axis, w.a1, w.n1);
      return [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)] as Rect;
    })
    .concat(railObs);
  const inRect = (x: number, z: number, r: Rect, pad: number) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad;
  const inside = (x: number, z: number) => rooms.some((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
  const free = (x: number, z: number, furniture = true) =>
    inside(x, z) && !wallObs.some((r) => inRect(x, z, r, R)) && (!furniture || (!furnObs.some((r) => inRect(x, z, r, 0.15)) && !leafObs.some((r) => inRect(x, z, r, 0.1))));
  const nearestFree = (x: number, z: number) => {
    if (free(x, z)) return new THREE.Vector2(x, z);
    for (let rr = 0.05; rr < 2; rr += 0.05)
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const px = x + Math.cos(a) * rr;
        const pz = z + Math.sin(a) * rr;
        if (free(px, pz)) return new THREE.Vector2(px, pz);
      }
    return new THREE.Vector2(x, z);
  };

  /* ───────── Grafo de estancias por puertas y balconeras ───────── */
  const links: Link[] = [];
  for (const o of plan.openings) {
    if (o.type === 'window') continue;
    const [neg, pos] = sideRooms(o.axis, o.at, (o.from + o.to) / 2);
    if (neg && pos) links.push({ o, a: neg.id, b: pos.id, sa: -1, sb: 1 });
  }
  const roomOf = (x: number, z: number) => {
    const r = roomAt(x, z);
    if (r) return r;
    let best: Room | null = null;
    let bd = Infinity;
    for (const q of rooms) {
      const dx = Math.max(q.x - x, 0, x - (q.x + q.w));
      const dz = Math.max(q.z - z, 0, z - (q.z + q.d));
      const d = dx + dz;
      if (d < bd) (bd = d), (best = q);
    }
    return best;
  };
  const route = (from: string, to: string): Link[] | null => {
    if (from === to) return [];
    const prev = new Map<string, Link | null>([[from, null]]);
    const queue = [from];
    while (queue.length) {
      const id = queue.shift()!;
      for (const l of links) {
        const next = l.a === id ? l.b : l.b === id ? l.a : null;
        if (!next || prev.has(next)) continue;
        prev.set(next, l);
        if (next === to) {
          const path: Link[] = [];
          let cur = to;
          while (cur !== from) {
            const ln = prev.get(cur)!;
            path.unshift(ln);
            cur = ln.a === cur ? ln.b : ln.a;
          }
          return path;
        }
        queue.push(next);
      }
    }
    return null;
  };

  if (import.meta.env.DEV) {
    for (const l of links) {
      const { o } = l;
      const [x0, z0] = at2(o.axis, o.from + 0.12, o.at - 0.6);
      const [x1, z1] = at2(o.axis, o.to - 0.12, o.at + 0.6);
      const zone: Rect = [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)];
      for (const f of furnObs) if (f[0] < zone[2] && f[2] > zone[0] && f[1] < zone[3] && f[3] > zone[1]) console.warn(`[walk ${tour.ref}] mueble junto a la puerta ${l.a}↔${l.b}`, f);
    }
    for (const [id, v] of Object.entries(tour.views)) if (!free(v.x, v.z)) console.warn(`[walk ${tour.ref}] vista ${id} no transitable`);
  }

  /* ───────── Estado del visitante ───────── */
  const s0 = nearestFree(tour.spawn.x, tour.spawn.z);
  const pos = new THREE.Vector2(s0.x, s0.y);
  let yaw = tour.spawn.yaw;
  let pitch = -0.05;
  const vel = new THREE.Vector2();
  const keys = new Set<string>();
  const joy = new THREE.Vector2();
  let zoom = 1;
  let path: { pts: THREE.Vector2[]; i: number; speed: number; endYaw: number | null; stuck: number } | null = null;
  let turnTo: number | null = null;
  let freeLook = false;
  let need = true;

  const doorAssist = (dt: number) => {
    for (const l of links) {
      const { o } = l;
      const mid = (o.from + o.to) / 2;
      const along = o.axis === 'x' ? pos.x : pos.y;
      const across = o.axis === 'x' ? pos.y : pos.x;
      if (Math.abs(across - o.at) > 0.75 || Math.abs(along - mid) > (o.to - o.from) / 2 + 0.45) continue;
      const step = Math.sign(mid - along) * Math.min(Math.abs(mid - along), SPEED * dt);
      const nx = o.axis === 'x' ? pos.x + step : pos.x;
      const nz = o.axis === 'x' ? pos.y : pos.y + step;
      if (free(nx, nz)) {
        pos.set(nx, nz);
        return true;
      }
    }
    return false;
  };
  const tryMove = (dx: number, dz: number, furniture: boolean, dt: number) => {
    const nx = pos.x + dx;
    const nz = pos.y + dz;
    if (free(nx, nz, furniture)) {
      pos.set(nx, nz);
      return true;
    }
    if (Math.abs(dx) > 1e-5 && free(nx, pos.y, furniture)) {
      pos.x = nx;
      return true;
    }
    if (Math.abs(dz) > 1e-5 && free(pos.x, nz, furniture)) {
      pos.y = nz;
      return true;
    }
    return doorAssist(dt);
  };

  const walkTo = (tx: number, tz: number, endYaw: number | null) => {
    const target = nearestFree(tx, tz);
    const from = roomOf(pos.x, pos.y);
    const to = roomOf(target.x, target.y);
    const hops = from && to ? route(from.id, to.id) : [];
    const pts: THREE.Vector2[] = [];
    let cur = from?.id;
    for (const l of hops ?? []) {
      const { o } = l;
      const mid = (o.from + o.to) / 2;
      const sFrom = l.a === cur ? l.sa : l.sb;
      const sTo = -sFrom;
      const [ax, az] = at2(o.axis, mid, o.at + sFrom * 0.55);
      const [bx2, bz] = at2(o.axis, mid, o.at + sTo * 0.55);
      pts.push(new THREE.Vector2(ax, az), new THREE.Vector2(bx2, bz));
      cur = l.a === cur ? l.b : l.a;
    }
    pts.push(target);
    vel.set(0, 0);
    turnTo = null;
    freeLook = false;
    if (opts.reducedMotion) {
      pos.copy(target);
      if (endYaw !== null) yaw = endYaw;
      path = null;
      need = true;
      return;
    }
    let len = 0;
    let p = pos.clone();
    for (const q of pts) (len += p.distanceTo(q)), (p = q);
    path = { pts, i: 0, speed: Math.max(SPEED + 0.2, len / 3.4), endYaw, stuck: 0 };
  };

  const update = (dt: number) => {
    let moved = false;
    const k = (c: string) => keys.has(c);
    const fwd = (k('w') || k('arrowup') ? 1 : 0) - (k('s') || k('arrowdown') ? 1 : 0) + joy.y;
    const str = (k('d') ? 1 : 0) - (k('a') ? 1 : 0) + joy.x;
    const turn = (k('arrowleft') || k('q') ? 1 : 0) - (k('arrowright') || k('e') ? 1 : 0);
    if (turn) (yaw += turn * 1.7 * dt), (moved = true), (turnTo = null);
    if (fwd || str) (path = null), (turnTo = null);
    const F = new THREE.Vector2(-Math.sin(yaw), -Math.cos(yaw));
    const Rt = new THREE.Vector2(Math.cos(yaw), -Math.sin(yaw));
    const want = F.multiplyScalar(fwd).add(Rt.multiplyScalar(str));
    if (want.length() > 1) want.normalize();
    want.multiplyScalar(SPEED);
    vel.lerp(want, 1 - Math.exp(-dt * 9));
    if (vel.lengthSq() > 1e-5) {
      tryMove(vel.x * dt, vel.y * dt, true, dt);
      moved = true;
    }
    if (path) {
      const target = path.pts[path.i];
      const dx = target.x - pos.x;
      const dz = target.y - pos.y;
      const dist = Math.hypot(dx, dz);
      const step = path.speed * dt;
      const last = path.i === path.pts.length - 1;
      if (!freeLook && dist > 0.25) yaw = lerpAngle(yaw, Math.atan2(-dx, -dz), 1 - Math.exp(-dt * 5));
      if (!freeLook && last && path.endYaw !== null && dist < 1.2) yaw = lerpAngle(yaw, path.endYaw, 1 - Math.exp(-dt * 4));
      pitch += (-0.04 - pitch) * (1 - Math.exp(-dt * 3));
      if (dist <= step) {
        pos.copy(target);
        path.i++;
        if (path.i >= path.pts.length) {
          if (path.endYaw !== null && !freeLook) turnTo = path.endYaw;
          path = null;
        }
      } else {
        const before = pos.clone();
        tryMove((dx / dist) * step, (dz / dist) * step, false, dt);
        if (before.distanceTo(pos) < step * 0.2) {
          path.stuck += dt;
          if (path.stuck > 0.5) {
            pos.copy(nearestFree(target.x, target.y));
            path.stuck = 0;
            path.i++;
            if (path.i >= path.pts.length) path = null;
          }
        } else path.stuck = 0;
      }
      moved = true;
    }
    if (turnTo !== null) {
      yaw = lerpAngle(yaw, turnTo, 1 - Math.exp(-dt * 5));
      if (Math.abs(lerpAngle(0, turnTo - yaw, 1)) < 0.004) turnTo = null;
      moved = true;
    }
    return moved;
  };

  /* ───────── Render bajo demanda ───────── */
  let composer: EffectComposer | null = null;
  let aoPass: GTAOPass | null = null;
  if (high) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 0.32, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 16 });
    ao.blendIntensity = 0.9;
    aoPass = ao;
    composer.addPass(ao);
    composer.addPass(new OutputPass());
  }
  const updateFov = () => {
    const v = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(96) / 2) / camera.aspect);
    camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(v), 52, 80) * zoom;
    camera.updateProjectionMatrix();
  };
  let tunedArea = 0;
  let ready = false;
  const resize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (ready && w * h > tunedArea * 1.5) window.setTimeout(tune, 60);
    composer?.setPixelRatio(dpr);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    updateFov();
    need = true;
  };
  resize();

  let lastPose = 0;
  const draw = () => {
    camera.position.set(pos.x, EYE, pos.y);
    camera.rotation.set(pitch, yaw, 0);
    if (composer) composer.render();
    else renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      opts.onReady?.();
      window.setTimeout(tune, 60);
    }
  };
  /** Ajuste automático de calidad: mide frames reales y rebaja AO, resolución y lámparas si hace falta */
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  const bench = () => {
    const f = () => {
      draw();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    };
    f();
    const t = performance.now();
    for (let i = 0; i < 4; i++) f();
    return (performance.now() - t) / 4;
  };
  function tune() {
    if (disposed) return;
    tunedArea = host.clientWidth * host.clientHeight;
    let ms = bench();
    if (ms > 24 && aoPass?.enabled) (aoPass.enabled = false), (ms = bench());
    if (ms > 24 && dpr > 1) {
      dpr = 1;
      resize();
      ms = bench();
    }
    need = true;
  }
  let disposed = false;
  const emitPose = (force = false) => {
    const now = performance.now();
    if (!force && now - lastPose < 90) return;
    lastPose = now;
    opts.onPose?.({ x: pos.x, z: pos.y, yaw, room: roomOf(pos.x, pos.y)?.id ?? null });
  };
  renderer.shadowMap.needsUpdate = true;
  if (import.meta.env.DEV) Object.assign(window, { __walk: { renderer, scene, camera, roomLight, redraw: () => void (need = true), get composer() { return composer; }, set composer(c: EffectComposer | null) { composer = c; } } });
  let raf = 0;
  let running = false;
  let lastT = 0;
  const frame = (t: number) => {
    raf = requestAnimationFrame(frame);
    let rem = Math.min(0.25, Math.max(0.001, (t - lastT) / 1000));
    lastT = t;
    let moved = false;
    while (rem > 0) {
      const dt = Math.min(rem, 0.04);
      moved = update(dt) || moved;
      rem -= dt;
    }
    if (moved || need) {
      draw();
      need = false;
      emitPose();
    }
  };
  const start = () => {
    if (running) return;
    running = true;
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  emitPose(true);

  /* ───────── Entrada: arrastrar, clic en el suelo, rueda, teclado ───────── */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorHit = (cxp: number, cyp: number) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((cxp - rect.left) / rect.width) * 2 - 1, -((cyp - rect.top) / rect.height) * 2 + 1);
    camera.position.set(pos.x, EYE, pos.y);
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pick, false)[0];
    return hit && hit.object.userData.floor ? hit.point : null;
  };
  let drag: { id: number; x: number; y: number; lx: number; ly: number; t: number; moved: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false };
    canvas.setPointerCapture(e.pointerId);
    host.focus({ preventScroll: true });
    opts.onInteract?.();
  };
  const onMove = (e: PointerEvent) => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.lx;
      const dy = e.clientY - drag.ly;
      drag.lx = e.clientX;
      drag.ly = e.clientY;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
        drag.moved = true;
        canvas.style.cursor = 'grabbing';
        marker.visible = false;
      }
      if (drag.moved) {
        const k = THREE.MathUtils.degToRad(camera.fov) / Math.max(1, host.clientHeight);
        yaw += dx * k;
        pitch = THREE.MathUtils.clamp(pitch + dy * k, -1.2, 1.2);
        turnTo = null;
        if (path) freeLook = true;
        need = true;
      }
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const p = floorHit(e.clientX, e.clientY);
    marker.visible = !!p;
    if (p) marker.position.set(p.x, 0.016, p.z);
    canvas.style.cursor = p ? 'pointer' : 'grab';
    need = true;
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const click = !drag.moved && performance.now() - drag.t < 450;
    drag = null;
    canvas.style.cursor = 'grab';
    if (e.type === 'pointercancel' || !click) return;
    const p = floorHit(e.clientX, e.clientY);
    if (!p) return;
    marker.visible = true;
    marker.position.set(p.x, 0.016, p.z);
    walkTo(p.x, p.z, null);
    need = true;
  };
  const onWheel = (e: WheelEvent) => {
    if (document.activeElement !== host && !document.fullscreenElement) return;
    e.preventDefault();
    zoom = THREE.MathUtils.clamp(zoom * (1 + e.deltaY * 0.001), 0.55, 1);
    updateFov();
    need = true;
  };
  const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  const onKey = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (!MOVE_KEYS.has(key) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (e.type === 'keydown') keys.add(key), opts.onInteract?.();
    else keys.delete(key);
  };
  const onBlur = () => keys.clear();
  const onLost = (e: Event) => {
    e.preventDefault();
    opts.onContextLost?.();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', () => (marker.visible = false, (need = true)));
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('webglcontextlost', onLost);
  host.addEventListener('keydown', onKey);
  host.addEventListener('keyup', onKey);
  host.addEventListener('blur', onBlur);

  return {
    goTo(id) {
      const v = tour.views[id];
      const r = rooms.find((q) => q.id === id);
      if (!r) return;
      walkTo(v?.x ?? r.x + r.w / 2, v?.z ?? r.z + r.d / 2, v?.yaw ?? null);
      marker.visible = false;
      need = true;
    },
    setMove(x, y) {
      joy.set(x, y);
      if (x || y) (path = null), (turnTo = null);
    },
    setTouchCapture(on) {
      canvas.style.touchAction = on ? 'none' : 'pan-y';
    },
    dispose() {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      host.removeEventListener('keydown', onKey);
      host.removeEventListener('keyup', onKey);
      host.removeEventListener('blur', onBlur);
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      root.clear();
      pick.forEach((m) => m.geometry.dispose());
      kit.mats.forEach((m) => m.dispose());
      extraMats.forEach((m) => m.dispose());
      envRT.dispose();
      pmrem.dispose();
      composer?.dispose();
      renderer.dispose();
      disposeTextures();
      disposeLeafCache();
      canvas.remove();
    },
  };
}
