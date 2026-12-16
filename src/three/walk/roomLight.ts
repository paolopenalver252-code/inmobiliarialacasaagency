/**
 * Luz interior «horneada» en el sombreador: sustituye la luz ambiente uniforme por una aproximación
 * de iluminación global barata, válida en gráficas integradas:
 *  · luz de cielo que entra por cada ventana y decae hacia el fondo de la estancia (factor de forma),
 *  · oclusión en los encuentros pared-suelo, pared-techo y entre paredes (sin postproceso),
 *  · lámpara de techo encendida por estancia (cálida, sin sombras).
 * La luz directa del sol (con sombras) no se toca. Fuera de las estancias el material queda igual.
 */
import * as THREE from 'three';
import type { Opening, Room } from '../floorplan';

const MAXR = 12;
const MAXW = 16;
const MAXD = 32;

export interface RoomLightOptions {
  /** Grosor de tabique (las caras interiores quedan a T/2 del eje) */
  T: number;
  H: number;
  /** Multiplicador de la luz ambiente uniforme (hemisferio + entorno) dentro de las estancias */
  ambient: number;
  /** Intensidad de la luz de cielo por ventanas */
  daylight: number;
  /** Intensidad de las lámparas de techo */
  lamps: number;
  /** Fuerza de la oclusión de rincones (0–1) */
  ao: number;
  sky: string;
  lampColor: string;
}

export interface RoomLight {
  uniforms: Record<string, THREE.IUniform>;
  patch: (m: THREE.Material) => void;
}

export function makeRoomLight(rooms: Room[], openings: Opening[], o: RoomLightOptions): RoomLight {
  const inner = rooms.filter((r) => r.kind !== 'exterior').slice(0, MAXR);
  const roomAt = (x: number, z: number) => inner.findIndex((r) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d);
  const e = o.T / 2;
  const R = inner.map((r) => new THREE.Vector4(r.x + e, r.z + e, r.x + r.w - e, r.z + r.d - e));
  // Estancias sin ventanas (pasillo, baños interiores) tienen la lámpara más fuerte
  const winRooms = new Set<number>();
  const Wr: { w: THREE.Vector4; n: THREE.Vector4; ri: number }[] = [];
  const Dr: { d: THREE.Vector4; ri: number }[] = [];
  const D = { length: 0, push: (v: THREE.Vector4, ...ri: number[]) => ri.filter((i) => i >= 0).forEach((i) => Dr.push({ d: v, ri: i })) };
  for (const op of openings) {
    const mid = (op.from + op.to) / 2;
    const at = (a: number, n: number) => (op.axis === 'x' ? [a, n] : [n, a]);
    const [xa, za] = at(mid, op.at - 0.3);
    const [xb, zb] = at(mid, op.at + 0.3);
    const ia = roomAt(xa, za);
    const ib = roomAt(xb, zb);
    if (op.type === 'door') {
      const [x0, z0] = at(op.from - 0.05, op.at - 0.45);
      const [x1, z1] = at(op.to + 0.05, op.at + 0.45);
      D.push(new THREE.Vector4(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)), ia, ib);
      continue;
    }
    // Ventana o balconera: la estancia interior es la que recibe la luz
    const ri = ia >= 0 ? ia : ib;
    if (ri < 0) continue;
    const sign = ia >= 0 ? -1 : 1; // hacia la estancia
    const balcony = op.type === 'balcony';
    const y0 = balcony ? 0 : 0.95;
    const y1 = 2.15;
    const [cx, cz] = at(mid, op.at);
    const area = (op.to - op.from) * (y1 - y0);
    Wr.push({ w: new THREE.Vector4(cx, (y0 + y1) / 2, cz, area), n: new THREE.Vector4(op.axis === 'z' ? sign : 0, 0, op.axis === 'x' ? sign : 0, ri), ri });
    winRooms.add(ri);
    if (balcony) {
      // La balconera también es paso: sin oclusión de muro en su hueco
      const [x0, z0] = at(op.from - 0.05, op.at - 0.45);
      const [x1, z1] = at(op.to + 0.05, op.at + 0.45);
      D.push(new THREE.Vector4(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)), ri);
    }
  }
  // Orden por estancia y rango (inicio, número) de ventanas y huecos de cada una
  Wr.sort((a, b) => a.ri - b.ri);
  Dr.sort((a, b) => a.ri - b.ri);
  const Wl = Wr.slice(0, MAXW);
  const Dl = Dr.slice(0, MAXD);
  const range = inner.map((_, i) => {
    const ws = Wl.findIndex((x) => x.ri === i);
    const ds = Dl.findIndex((x) => x.ri === i);
    return new THREE.Vector4(Math.max(ws, 0), Wl.filter((x) => x.ri === i).length, Math.max(ds, 0), Dl.filter((x) => x.ri === i).length);
  });
  const lamp = inner.map((r, i) => {
    const area = r.w * r.d;
    const base = r.kind === 'paso' ? 1.5 : r.kind === 'bano' ? 1.6 : r.kind === 'cocina' ? 1.2 : 1.0;
    return (winRooms.has(i) ? 0.75 : 1.25) * base * Math.min(1.4, 0.6 + area * 0.04);
  });
  const pad = <V>(a: V[], n: number, fill: () => V) => {
    const out = a.slice(0, n);
    while (out.length < n) out.push(fill());
    return out;
  };
  const uniforms: Record<string, THREE.IUniform> = {
    uRLRooms: { value: pad(R, MAXR, () => new THREE.Vector4()) },
    uRLLamp: { value: pad(lamp, MAXR, () => 0) },
    uRLRoomCount: { value: R.length },
    uRLWin: { value: pad(Wl.map((x) => x.w), MAXW, () => new THREE.Vector4()) },
    uRLWinN: { value: pad(Wl.map((x) => x.n), MAXW, () => new THREE.Vector4(0, 0, 0, -1)) },
    uRLDoor: { value: pad(Dl.map((x) => x.d), MAXD, () => new THREE.Vector4()) },
    uRLRange: { value: pad(range, MAXR, () => new THREE.Vector4()) },
    uRLH: { value: o.H },
    uRLAmb: { value: o.ambient },
    uRLDay: { value: o.daylight },
    uRLLampK: { value: o.lamps },
    uRLAO: { value: o.ao },
    uRLSky: { value: new THREE.Color(o.sky) },
    uRLLampCol: { value: new THREE.Color(o.lampColor) },
  };

  const vertDecl = /* glsl */ `
varying vec3 vRLPos;
varying vec3 vRLNrm;`;
  const vertMain = /* glsl */ `
vRLPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vRLNrm = normalize(mat3(modelMatrix) * objectNormal);`;
  const fragDecl = /* glsl */ `
varying vec3 vRLPos;
varying vec3 vRLNrm;
uniform vec4 uRLRooms[${MAXR}];
uniform float uRLLamp[${MAXR}];
uniform int uRLRoomCount;
uniform vec4 uRLWin[${MAXW}];
uniform vec4 uRLWinN[${MAXW}];
uniform vec4 uRLDoor[${MAXD}];
uniform vec4 uRLRange[${MAXR}];
uniform float uRLH;
uniform float uRLAmb;
uniform float uRLDay;
uniform float uRLLampK;
uniform float uRLAO;
uniform vec3 uRLSky;
uniform vec3 uRLLampCol;`;
  const fragMain = /* glsl */ `
#include <aomap_fragment>
{
  vec3 p = vRLPos;
  vec3 n = normalize(vRLNrm);
  if (!gl_FrontFacing) n = -n;
  int ri = -1;
  if (p.y > -0.06 && p.y < uRLH + 0.06) {
    for (int i = 0; i < ${MAXR}; i++) {
      if (i >= uRLRoomCount) break;
      vec4 r = uRLRooms[i];
      if (p.x > r.x - 0.075 && p.x < r.z + 0.075 && p.z > r.y - 0.075 && p.z < r.w + 0.075) { ri = i; break; }
    }
  }
  if (ri >= 0) {
    vec4 r = uRLRooms[ri];
    ivec4 rg = ivec4(uRLRange[ri] + 0.5);
    // Oclusión de rincones (se anula en los huecos de puerta)
    float wallK = 1.0;
    for (int i = rg.z; i < rg.z + rg.w; i++) {
      vec4 d = uRLDoor[i];
      if (p.x > d.x && p.x < d.z && p.z > d.y && p.z < d.w && p.y < 2.1) { wallK = 0.0; break; }
    }
    float s = 0.23;
    float ao = 1.0;
    ao *= 1.0 - uRLAO * wallK * exp(-max(p.x - r.x, 0.0) / s) * step(n.x, 0.6);
    ao *= 1.0 - uRLAO * wallK * exp(-max(r.z - p.x, 0.0) / s) * step(-n.x, 0.6);
    ao *= 1.0 - uRLAO * wallK * exp(-max(p.z - r.y, 0.0) / s) * step(n.z, 0.6);
    ao *= 1.0 - uRLAO * wallK * exp(-max(r.w - p.z, 0.0) / s) * step(-n.z, 0.6);
    ao *= 1.0 - uRLAO * 0.9 * exp(-max(p.y, 0.0) / 0.28) * step(n.y, 0.6);
    ao *= 1.0 - uRLAO * 0.8 * exp(-max(uRLH - p.y, 0.0) / 0.2) * step(-n.y, 0.6);
    // Luz de cielo por las ventanas de la estancia
    float E = 0.0;
    for (int j = rg.x; j < rg.x + rg.y; j++) {
      vec4 wn = uRLWinN[j];
      vec4 w = uRLWin[j];
      vec3 v = w.xyz - p;
      float dd = dot(v, v);
      vec3 l = v * inversesqrt(dd);
      float cp = max(dot(n, l), 0.0) * 0.9 + 0.1;
      float cw = max(dot(wn.xyz, -l), 0.0);
      float down = mix(0.55, 1.0, clamp(0.5 + l.y * 1.3, 0.0, 1.0));
      E += w.w * cp * cw * down / (3.14159 * dd + w.w * 0.7);
    }
    // Lámpara de techo
    vec3 lp = vec3((r.x + r.z) * 0.5, uRLH - 0.35, (r.y + r.w) * 0.5);
    vec3 lv = lp - p;
    float ld = dot(lv, lv);
    float La = uRLLamp[ri] * (max(dot(n, lv * inversesqrt(ld)), 0.0) * 0.8 + 0.2) / (ld + 1.4);
    vec3 add = uRLSky * (E * uRLDay) + uRLLampCol * (La * uRLLampK);
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * (ao * uRLAmb) + material.diffuseContribution * add * ao;
    reflectedLight.indirectSpecular *= ao * clamp(uRLAmb + E * uRLDay * 0.6 + La * uRLLampK * 0.25, 0.0, 1.0);
  }
}`;

  const patched = new WeakSet<THREE.Material>();
  const patch = (m: THREE.Material) => {
    if (patched.has(m) || !(m instanceof THREE.MeshStandardMaterial)) return;
    patched.add(m);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      prev?.call(m, sh, r);
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>${vertDecl}`)
        .replace('#include <project_vertex>', `#include <project_vertex>${vertMain}`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>${fragDecl}`)
        .replace('#include <aomap_fragment>', fragMain);
    };
    const key = m.customProgramCacheKey?.bind(m);
    m.customProgramCacheKey = () => `${key ? key() : ''}|roomlight`;
    m.needsUpdate = true;
  };
  return { uniforms, patch };
}
