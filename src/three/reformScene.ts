/**
 * Simulador visual de reformas (three.js vanilla). Una estancia ILUSTRATIVA (cocina-comedor) que se
 * dibuja dos veces por fotograma con recorte (scissor): a la izquierda «antes», a la derecha
 * «después» con los acabados elegidos. Texturas procedurales (canvas): sin descargas extra.
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Tier } from './tier';

export type FloorFinish = 'roble' | 'gres' | 'micro';
export type WallFinish = 'blanco' | 'piedra' | 'salvia';
export type FrontFinish = 'blanco' | 'roble' | 'grafito';
export interface Finishes {
  floor: FloorFinish;
  wall: WallFinish;
  front: FrontFinish;
}

export interface ReformEngine {
  setFinishes(f: Finishes): void;
  setSplit(x: number): void;
  reset(): void;
  dispose(): void;
}

/* ---------- Texturas procedurales ---------- */
function canvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!] as const;
}
function rand(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
function planks(base: string, seed = 7) {
  const [c, g] = canvas();
  const r = rand(seed);
  const rows = 8;
  const h = c.height / rows;
  for (let i = 0; i < rows; i++) {
    let x = -r() * 300;
    while (x < c.width) {
      const w = 260 + r() * 200;
      const col = new Color(base).offsetHSL(0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.08);
      g.fillStyle = `#${col.getHexString()}`;
      g.fillRect(x, i * h, w, h);
      g.globalAlpha = 0.12;
      for (let k = 0; k < 6; k++) {
        g.fillStyle = r() > 0.5 ? '#000' : '#fff';
        g.fillRect(x, i * h + r() * h, w, 1 + r() * 1.5);
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x, i * h, 2, h);
      x += w;
    }
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, i * h, c.width, 2);
  }
  return c;
}
function tiles(base: string, grout: string, n: number, noise = 0.04, seed = 3) {
  const [c, g] = canvas();
  const r = rand(seed);
  const s = c.width / n;
  g.fillStyle = grout;
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const col = new Color(base).offsetHSL(0, 0, (r() - 0.5) * noise);
      g.fillStyle = `#${col.getHexString()}`;
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    }
  return c;
}
function mottled(base: string, amount = 0.06, seed = 11) {
  const [c, g] = canvas(256);
  const r = rand(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 900; k++) {
    const col = new Color(base).offsetHSL(0, 0, (r() - 0.5) * amount * 2);
    g.fillStyle = `#${col.getHexString()}`;
    g.globalAlpha = 0.35;
    const rad = 4 + r() * 18;
    g.beginPath();
    g.arc(r() * 256, r() * 256, rad, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  return c;
}

export function createReform(host: HTMLElement, opts: { tier: Tier; reducedMotion: boolean; initial: Finishes; split: number; onContextLost: () => void }): ReformEngine {
  const hi = opts.tier === 'high';
  const renderer = new WebGLRenderer({ antialias: hi, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, hi ? 2 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = hi;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.autoClear = false;
  const cv = renderer.domElement;
  cv.setAttribute('aria-hidden', 'true');
  cv.style.display = 'block';
  cv.style.touchAction = 'none';
  host.appendChild(cv);

  const scene = new Scene();
  scene.background = new Color('#dfe3ea');
  const camera = new PerspectiveCamera(48, 1, 0.05, 50);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const tex = (c: HTMLCanvasElement, rx: number, ry: number) => {
    const t = keep(new CanvasTexture(c));
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = hi ? 8 : 2;
    return t;
  };
  const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => keep(new MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o }));

  // Juegos de materiales
  const FLOORS: Record<'antes' | FloorFinish, Material> = {
    antes: std({ map: tex(tiles('#d8c7a3', '#9c8a6a', 6, 0.08), 5, 4), roughness: 0.45 }),
    roble: std({ map: tex(planks('#c39a6b'), 2.2, 3.2), roughness: 0.7 }),
    gres: std({ map: tex(tiles('#bfbfba', '#a7a7a2', 4, 0.03), 4.3, 3.3), roughness: 0.35 }),
    micro: std({ map: tex(mottled('#cbc5bb', 0.05), 2, 2), roughness: 0.6 }),
  };
  const WALLS: Record<'antes' | WallFinish, Material> = {
    antes: std({ map: tex(mottled('#e6d6a2', 0.05, 5), 3, 2), roughness: 0.95 }),
    blanco: std({ color: '#f3f1ec', roughness: 0.95 }),
    piedra: std({ color: '#cfc9bf', roughness: 0.95 }),
    salvia: std({ color: '#b8c3ad', roughness: 0.95 }),
  };
  const FRONTS: Record<'antes' | FrontFinish, Material> = {
    antes: std({ color: '#8a4f33', roughness: 0.35 }),
    blanco: std({ color: '#f1f1ee', roughness: 0.6 }),
    roble: std({ map: tex(planks('#c8a27a', 13), 1, 1), roughness: 0.65 }),
    grafito: std({ color: '#3b3e44', roughness: 0.55 }),
  };
  const COUNTERS: Record<'antes' | FrontFinish, Material> = {
    antes: std({ map: tex(mottled('#5e4f42', 0.12, 9), 2, 1), roughness: 0.25 }),
    blanco: std({ color: '#2e2f33', roughness: 0.3 }),
    roble: std({ color: '#ecebe7', roughness: 0.35 }),
    grafito: std({ color: '#e7e5df', roughness: 0.35 }),
  };
  const SPLASH: Record<'antes' | 'despues', Material> = {
    antes: std({ map: tex(tiles('#e9e4d2', '#bdb6a0', 8, 0.05, 17), 4, 1), roughness: 0.3 }),
    despues: std({ color: '#ffffff', roughness: 0.4 }),
  };

  // Geometría de la estancia: 5,2 × 4 m, 2,7 m de alto
  const W = 5.2;
  const D = 4;
  const H = 2.7;
  const add = (geo: BoxGeometry | PlaneGeometry, m: Material, p: Vector3, ry = 0, rx = 0) => {
    keep(geo);
    const mesh = new Mesh(geo, m);
    mesh.position.copy(p);
    mesh.rotation.set(rx, ry, 0);
    mesh.castShadow = hi;
    mesh.receiveShadow = hi;
    scene.add(mesh);
    return mesh;
  };
  const floor = add(new PlaneGeometry(W, D), FLOORS.antes, new Vector3(0, 0, 0), 0, -Math.PI / 2);
  floor.castShadow = false;
  const back = add(new PlaneGeometry(W, H), WALLS.antes, new Vector3(0, H / 2, -D / 2));
  const left = add(new PlaneGeometry(D, H), WALLS.antes, new Vector3(-W / 2, H / 2, 0), Math.PI / 2);
  const right = add(new PlaneGeometry(D, H), WALLS.antes, new Vector3(W / 2, H / 2, 0), -Math.PI / 2);
  // Ventana en el muro izquierdo (paño luminoso + marco)
  const glow = add(new PlaneGeometry(1.5, 1.3), keep(new MeshBasicMaterial({ color: '#f4f8ff' })), new Vector3(-W / 2 + 0.01, 1.55, 0.3), Math.PI / 2);
  glow.castShadow = false;
  const frameM = std({ color: '#e9e9e6', roughness: 0.5 });
  add(new BoxGeometry(0.06, 1.42, 0.06), frameM, new Vector3(-W / 2 + 0.03, 1.55, 0.3 - 0.75));
  add(new BoxGeometry(0.06, 1.42, 0.06), frameM, new Vector3(-W / 2 + 0.03, 1.55, 0.3 + 0.75));
  add(new BoxGeometry(0.06, 0.06, 1.56), frameM, new Vector3(-W / 2 + 0.03, 0.9, 0.3));
  add(new BoxGeometry(0.06, 0.06, 1.56), frameM, new Vector3(-W / 2 + 0.03, 2.2, 0.3));
  add(new BoxGeometry(0.05, 1.3, 0.04), frameM, new Vector3(-W / 2 + 0.03, 1.55, 0.3));

  // Cocina en el muro del fondo: muebles bajos con puertas, encimera, frontal, altos y columna
  const z0 = -D / 2;
  const fronts: Mesh[] = [];
  const carcassM = std({ color: '#d9d6cf' });
  const runX0 = -1.6;
  const runW = 3.0;
  add(new BoxGeometry(runW, 0.82, 0.58), carcassM, new Vector3(runX0 + runW / 2, 0.41 + 0.06, z0 + 0.3));
  const plinth = add(new BoxGeometry(runW, 0.08, 0.5), std({ color: '#2b2b2b' }), new Vector3(runX0 + runW / 2, 0.04, z0 + 0.27));
  plinth.castShadow = false;
  const doors = 5;
  const dw = runW / doors;
  for (let i = 0; i < doors; i++) fronts.push(add(new BoxGeometry(dw - 0.012, 0.8, 0.02), FRONTS.antes, new Vector3(runX0 + dw * (i + 0.5), 0.48, z0 + 0.6)));
  const counter = add(new BoxGeometry(runW + 0.04, 0.04, 0.64), COUNTERS.antes, new Vector3(runX0 + runW / 2, 0.92, z0 + 0.32));
  const splash = add(new PlaneGeometry(runW, 0.6), SPLASH.antes, new Vector3(runX0 + runW / 2, 1.24, z0 + 0.005));
  splash.castShadow = false;
  const uppers = 4;
  const uw = 2.2 / uppers;
  for (let i = 0; i < uppers; i++) fronts.push(add(new BoxGeometry(uw - 0.012, 0.72, 0.36), FRONTS.antes, new Vector3(runX0 + 0.8 + uw * (i + 0.5), 1.92, z0 + 0.18)));
  fronts.push(add(new BoxGeometry(0.66, 2.2, 0.62), FRONTS.antes, new Vector3(runX0 + runW + 0.36, 1.1, z0 + 0.31)));
  // Placa y fregadero (volúmenes oscuros)
  add(new BoxGeometry(0.6, 0.012, 0.5), std({ color: '#151515', roughness: 0.2 }), new Vector3(runX0 + 0.7, 0.946, z0 + 0.32));
  add(new BoxGeometry(0.55, 0.012, 0.4), std({ color: '#9aa0a8', metalness: 0.7, roughness: 0.3 }), new Vector3(runX0 + 2.2, 0.946, z0 + 0.32));

  // Mesa y sillas
  const tableM = std({ color: '#b48a60', roughness: 0.6 });
  add(new BoxGeometry(1.4, 0.04, 0.85), tableM, new Vector3(0.2, 0.75, 0.55));
  for (const [x, z] of [[-0.42, 0.2], [0.82, 0.2], [-0.42, 0.9], [0.82, 0.9]]) add(new BoxGeometry(0.05, 0.73, 0.05), tableM, new Vector3(x, 0.365, z));
  const chairM = std({ color: '#2f3238', roughness: 0.5 });
  // Sillas al otro lado de la mesa: no tapan el primer plano
  for (const x of [-0.25, 0.65]) {
    add(new BoxGeometry(0.44, 0.04, 0.42), chairM, new Vector3(x, 0.46, -0.05));
    add(new BoxGeometry(0.44, 0.45, 0.04), chairM, new Vector3(x, 0.7, -0.25));
    for (const [dx, dz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.16], [0.19, 0.16]]) add(new BoxGeometry(0.03, 0.44, 0.03), chairM, new Vector3(x + dx, 0.22, -0.05 + dz));
  }
  // Lámpara colgante
  add(new BoxGeometry(0.01, 0.8, 0.01), chairM, new Vector3(0.2, H - 0.4, 0.55)).castShadow = false;
  add(new BoxGeometry(0.34, 0.16, 0.34), chairM, new Vector3(0.2, H - 0.85, 0.55)).castShadow = false;

  // Luz natural desde la ventana
  scene.add(new HemisphereLight('#ffffff', '#b9b2a5', 1.1));
  const sun = new DirectionalLight('#fff4e2', 2.2);
  sun.position.set(-6, 3.2, 1.2);
  sun.target.position.set(0.5, 0, -0.5);
  scene.add(sun.target);
  if (hi) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 15 });
    sun.shadow.bias = -0.0008;
    sun.shadow.radius = 3;
  }
  scene.add(sun);

  // Cámara: dentro de la estancia, mirando a la cocina
  const controls = new OrbitControls(camera, cv);
  controls.enableDamping = !opts.reducedMotion;
  controls.dampingFactor = 0.1;
  controls.enablePan = false;
  controls.minDistance = 2.4;
  controls.maxDistance = 4.4;
  const HOME = { pos: new Vector3(1.3, 1.5, 2.45), target: new Vector3(-0.35, 1.0, -0.9) };
  camera.position.copy(HOME.pos);
  controls.target.copy(HOME.target);
  controls.update();
  const az = controls.getAzimuthalAngle();
  controls.minAzimuthAngle = az - 0.45;
  controls.maxAzimuthAngle = az + 0.35;
  controls.minPolarAngle = 1.05;
  controls.maxPolarAngle = 1.55;

  let finishes = opts.initial;
  let split = opts.split;
  const apply = (state: 'antes' | 'despues') => {
    const a = state === 'antes';
    floor.material = a ? FLOORS.antes : FLOORS[finishes.floor];
    for (const w of [back, left, right]) w.material = a ? WALLS.antes : WALLS[finishes.wall];
    for (const f of fronts) f.material = a ? FRONTS.antes : FRONTS[finishes.front];
    counter.material = a ? COUNTERS.antes : COUNTERS[finishes.front];
    splash.material = a ? SPLASH.antes : SPLASH.despues;
  };

  let frame = 0;
  let visible = true;
  let alive = true;
  const request = () => {
    if (!frame && alive) frame = requestAnimationFrame(tick);
  };
  function tick() {
    frame = 0;
    if (!visible) return;
    const moving = controls.update();
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    const sx = Math.round(w * split);
    renderer.setScissorTest(true);
    renderer.clear();
    if (sx > 0) {
      apply('antes');
      renderer.setScissor(0, 0, sx, h);
      renderer.setViewport(0, 0, w, h);
      renderer.render(scene, camera);
    }
    if (sx < w) {
      apply('despues');
      renderer.setScissor(sx, 0, w - sx, h);
      renderer.setViewport(0, 0, w, h);
      renderer.render(scene, camera);
    }
    renderer.setScissorTest(false);
    if (moving) request();
  }
  controls.addEventListener('change', request);

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cv.style.width = '100%';
    cv.style.height = '100%';
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 62 : 48;
    camera.updateProjectionMatrix();
    request();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) request();
  });
  io.observe(host);
  const lost = (e: Event) => (e.preventDefault(), opts.onContextLost());
  cv.addEventListener('webglcontextlost', lost);

  return {
    setFinishes(f) {
      finishes = f;
      request();
    },
    setSplit(x) {
      split = Math.min(1, Math.max(0, x));
      request();
    },
    reset() {
      camera.position.copy(HOME.pos);
      controls.target.copy(HOME.target);
      controls.update();
      request();
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      cv.removeEventListener('webglcontextlost', lost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      cv.remove();
    },
  };
}
