/**
 * Motor del plano 3D interactivo (three.js vanilla, sin React Three Fiber: menos peso).
 * Candidato reutilizable para Potenaris-Code (EXP): recibe un Plan JSON y devuelve una API imperativa.
 * - Render bajo demanda (solo cuando algo cambia) y pausa fuera de pantalla.
 * - Canvas decorativo (aria-hidden): toda la información y los controles viven en el DOM.
 * - Muros seccionados a 1,25 m («casa de muñecas») para ver el interior de cada estancia.
 */
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  Spherical,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildWalls, type Plan, type Room } from './floorplan';
import type { Tier } from './tier';

export interface FloorplanEngine {
  select(id: string | null): void;
  setView(v: '3d' | 'top'): void;
  zoom(factor: number): void;
  rotate(rad: number): void;
  reset(): void;
  dispose(): void;
}

const CUT = 1.25;
const FLOOR: Record<Room['kind'], string> = { estar: '#d2b48f', dormitorio: '#d8bf9c', paso: '#d2b48f', cocina: '#d9dbdf', bano: '#cfd6dc', exterior: '#b9a083' };
const SELECTED = new Color('#8fb0e3');
const HOVER = new Color('#ffffff');

export function createFloorplan(
  host: HTMLElement,
  plan: Plan,
  opts: { tier: Tier; reducedMotion: boolean; onSelect: (id: string | null) => void; label: (id: string) => HTMLElement | null; onContextLost: () => void },
): FloorplanEngine {
  const hi = opts.tier === 'high';
  const renderer = new WebGLRenderer({ antialias: hi, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, hi ? 2 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = hi;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  host.appendChild(canvas);

  const scene = new Scene();
  scene.background = new Color('#eef0f4');
  const camera = new PerspectiveCamera(36, 1, 0.1, 200);

  // Encuadre: centro del plano en el origen
  const minX = Math.min(...plan.rooms.map((r) => r.x));
  const maxX = Math.max(...plan.rooms.map((r) => r.x + r.w));
  const minZ = Math.min(...plan.rooms.map((r) => r.z));
  const maxZ = Math.max(...plan.rooms.map((r) => r.z + r.d));
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxZ - minZ);

  // Luz
  scene.add(new HemisphereLight('#ffffff', '#c7cad3', 1.5));
  scene.add(new AmbientLight('#ffffff', 0.25));
  const sun = new DirectionalLight('#fff6ea', 1.7);
  sun.position.set(-6, 14, -8);
  if (hi) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = span * 0.75;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 40 });
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 4;
  }
  scene.add(sun);

  const disposables: { dispose(): void }[] = [];
  const mat = (color: string, extra: Partial<MeshStandardMaterial> = {}) => {
    const m = new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });
    disposables.push(m);
    return m;
  };
  const box = (w: number, h: number, d: number, m: MeshStandardMaterial, x: number, y: number, z: number, parent: Object3D = scene) => {
    const g = new BoxGeometry(w, h, d);
    disposables.push(g);
    const mesh = new Mesh(g, m);
    mesh.position.set(x - cx, y, z - cz);
    mesh.castShadow = hi;
    mesh.receiveShadow = hi;
    parent.add(mesh);
    return mesh;
  };

  // Losa
  box(maxX - minX + 0.6, 0.22, maxZ - minZ + 0.6, mat('#dcdfe6'), cx, -0.12, cz);

  // Suelos por estancia (seleccionables)
  const floors = new Map<string, { mesh: Mesh; m: MeshStandardMaterial; base: Color; room: Room }>();
  for (const r of plan.rooms) {
    const g = new PlaneGeometry(r.w, r.d);
    disposables.push(g);
    const m = mat(FLOOR[r.kind], { roughness: r.kind === 'bano' || r.kind === 'cocina' ? 0.55 : 0.8 });
    const mesh = new Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(r.x + r.w / 2 - cx, 0.005, r.z + r.d / 2 - cz);
    mesh.receiveShadow = hi;
    mesh.userData.room = r.id;
    scene.add(mesh);
    floors.set(r.id, { mesh, m, base: m.color.clone(), room: r });
  }

  // Muros, vidrios y barandillas
  const wallM = mat('#fbfaf8', { roughness: 0.92 });
  const capM = mat('#5d6472');
  const glassM = mat('#a9c4e4', { transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
  const railM = mat('#7d838f', { metalness: 0.6, roughness: 0.35 });
  const T = 0.14;
  for (const s of buildWalls(plan)) {
    const y0 = s.y0;
    const y1 = s.kind === 'rail' ? s.y1 : Math.min(s.y1, CUT);
    if (y1 <= y0) continue;
    const len = s.to - s.from;
    const mid = (s.from + s.to) / 2;
    const thick = s.kind === 'glass' ? 0.03 : s.kind === 'rail' ? 0.05 : T;
    const w = s.axis === 'x' ? len + (s.kind === 'wall' ? T : 0) : thick;
    const d = s.axis === 'x' ? thick : len + (s.kind === 'wall' ? T : 0);
    const x = s.axis === 'x' ? mid : s.at;
    const z = s.axis === 'x' ? s.at : mid;
    const m = s.kind === 'glass' ? glassM : s.kind === 'rail' ? railM : wallM;
    const mesh = box(w, y1 - y0, d, m, x, y0 + (y1 - y0) / 2, z);
    if (s.kind === 'glass') mesh.castShadow = false;
    // Canto superior oscuro en los muros seccionados: lectura de plano arquitectónico
    if (s.kind === 'wall' && s.y1 > CUT) box(w, 0.012, d, capM, x, CUT + 0.006, z).castShadow = false;
  }

  // Mobiliario esquemático (volúmenes simples, ilustrativo)
  const furnM = mat('#ecebe8');
  const softM = mat('#9ea7b8');
  const woodM = mat('#a57f5a');
  const whiteM = mat('#ffffff', { roughness: 0.4 });
  for (const r of plan.rooms) {
    const X = (fx: number) => r.x + fx * r.w;
    const Z = (fz: number) => r.z + fz * r.d;
    switch (r.id) {
      case 'salon':
        box(2.3, 0.75, 0.9, softM, X(0.32), 0.375, Z(0.86));
        box(1.1, 0.4, 0.6, woodM, X(0.32), 0.2, Z(0.6));
        box(1.7, 0.76, 0.95, woodM, X(0.72), 0.38, Z(0.32));
        for (const dx of [-0.45, 0.45]) for (const dz of [-0.75, 0.75]) box(0.45, 0.85, 0.45, furnM, X(0.72) + dx, 0.425, Z(0.32) + dz);
        box(1.8, 0.5, 0.42, furnM, X(0.08) - 0.05, 0.25, Z(0.5)).rotation.y = Math.PI / 2;
        break;
      case 'cocina':
        box(r.w - 0.3, 0.92, 0.62, furnM, X(0.5), 0.46, r.z + 0.38);
        box(0.62, 0.92, 1.6, furnM, r.x + r.w - 0.38, 0.46, r.z + 1.5);
        box(1.2, 0.76, 0.75, woodM, X(0.38), 0.38, Z(0.66));
        break;
      case 'principal':
      case 'dorm2':
        box(1.6, 0.5, 2.0, whiteM, X(0.5), 0.25, r.z + 1.15);
        box(1.7, 1.0, 0.08, woodM, X(0.5), 0.5, r.z + 0.12);
        box(0.45, 0.5, 0.4, woodM, X(0.5) - 1.1, 0.25, r.z + 0.35);
        box(1.8, 1.25, 0.6, furnM, X(0.5), 0.62, r.z + r.d - 0.4);
        break;
      case 'dorm3':
        box(0.95, 0.5, 1.95, whiteM, r.x + 0.6, 0.25, Z(0.62));
        box(1.3, 0.75, 0.6, woodM, X(0.6), 0.375, r.z + 0.42);
        break;
      case 'bano':
        box(1.7, 0.56, 0.75, whiteM, X(0.5), 0.28, r.z + r.d - 0.45);
        box(0.85, 0.85, 0.48, whiteM, r.x + 0.5, 0.42, Z(0.45));
        box(0.4, 0.42, 0.6, whiteM, r.x + r.w - 0.35, 0.21, Z(0.4));
        break;
      case 'suite':
        box(1.2, 0.06, 0.95, whiteM, r.x + r.w - 0.68, 0.03, r.z + r.d - 0.6);
        box(1.4, 0.85, 0.5, whiteM, X(0.45), 0.42, r.z + 0.45);
        box(0.4, 0.42, 0.6, whiteM, r.x + 0.35, 0.21, Z(0.65));
        break;
      case 'terraza':
        box(0.8, 0.72, 0.8, woodM, X(0.7), 0.36, Z(0.5));
        box(1.9, 0.4, 0.75, softM, X(0.28), 0.2, Z(0.5));
        break;
    }
  }

  // Cámara y controles
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !opts.reducedMotion;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.minDistance = span * 0.55;
  controls.maxDistance = span * 2.4;
  controls.maxPolarAngle = 1.2;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;

  const HOME = { radius: span * 1.45, phi: 0.82, theta: -0.55 };
  const sph = new Spherical(HOME.radius, HOME.phi, HOME.theta);
  const target = new Vector3(0, 0, 0);
  const place = () => {
    camera.position.setFromSpherical(sph).add(target);
    controls.target.copy(target);
    controls.update();
  };
  place();

  // Animación de cámara (interpolación propia; instantánea con movimiento reducido)
  let tween: { from: { r: number; p: number; t: number; tg: Vector3 }; to: { r: number; p: number; t: number; tg: Vector3 }; t0: number; dur: number } | null = null;
  const goTo = (to: { r?: number; p?: number; t?: number; tg?: Vector3 }) => {
    const cur = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const from = { r: cur.radius, p: cur.phi, t: cur.theta, tg: controls.target.clone() };
    const dest = { r: to.r ?? from.r, p: to.p ?? from.p, t: to.t ?? from.t, tg: to.tg ?? from.tg };
    if (opts.reducedMotion) {
      sph.set(dest.r, dest.p, dest.t);
      target.copy(dest.tg);
      place();
      return request();
    }
    tween = { from, to: dest, t0: performance.now(), dur: 650 };
    request();
  };
  const ease = (x: number) => 1 - Math.pow(1 - x, 3);

  // Etiquetas HTML sobre el canvas
  const v = new Vector3();
  const updateLabels = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    for (const [id, f] of floors) {
      const el = opts.label(id);
      if (!el) continue;
      v.copy(f.mesh.position).setY(0.1).project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.opacity = visible ? '' : '0';
      el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
    }
  };

  // Bucle bajo demanda
  let frame = 0;
  let visible = true;
  let alive = true;
  function request() {
    if (!frame && alive) frame = requestAnimationFrame(tick);
  }
  function tick(now: number) {
    frame = 0;
    if (!visible) return;
    let moving = false;
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / tween.dur);
      const e = ease(k);
      const { from: a, to: b } = tween;
      sph.set(a.r + (b.r - a.r) * e, a.p + (b.p - a.p) * e, a.t + (b.t - a.t) * e);
      target.lerpVectors(a.tg, b.tg, e);
      place();
      moving = k < 1;
      if (!moving) tween = null;
    }
    if (controls.update()) moving = true;
    renderer.render(scene, camera);
    updateLabels();
    if (moving) request();
  }
  controls.addEventListener('change', request);
  controls.addEventListener('start', () => (tween = null));

  // Tamaño
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // Pausa fuera de pantalla
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) request();
  });
  io.observe(host);

  // Pérdida de contexto WebGL → alternativa estática
  const lost = (e: Event) => (e.preventDefault(), opts.onContextLost());
  canvas.addEventListener('webglcontextlost', lost);

  // Selección con puntero (sin arrastre) y resaltado al pasar
  const ray = new Raycaster();
  const ndc = new Vector2();
  const floorMeshes = [...floors.values()].map((f) => f.mesh);
  let selected: string | null = null;
  let hovered: string | null = null;
  const pick = (ev: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return (ray.intersectObjects(floorMeshes, false)[0]?.object.userData.room as string | undefined) ?? null;
  };
  const paint = () => {
    for (const [id, f] of floors) {
      f.m.color.copy(f.base);
      if (id === selected) f.m.color.lerp(SELECTED, 0.75);
      else if (id === hovered) f.m.color.lerp(HOVER, 0.35);
    }
    request();
  };
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return void (down = null);
    down = null;
    opts.onSelect(pick(e));
  };
  let moveRaf = 0;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || moveRaf) return;
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0;
      const id = pick(e);
      if (id !== hovered) {
        hovered = id;
        canvas.style.cursor = id ? 'pointer' : 'grab';
        paint();
      }
    });
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);

  let view: '3d' | 'top' = '3d';
  return {
    select(id) {
      selected = id;
      paint();
      const f = id ? floors.get(id) : null;
      if (f) goTo({ tg: new Vector3(f.mesh.position.x * 0.6, 0, f.mesh.position.z * 0.6), r: Math.max(controls.minDistance * 1.25, span * 1.05) });
    },
    setView(next) {
      view = next;
      controls.minPolarAngle = 0;
      goTo(view === 'top' ? { p: 0.0001, t: 0, r: span * 1.55, tg: new Vector3() } : { p: HOME.phi, t: HOME.theta, r: HOME.radius, tg: new Vector3() });
    },
    zoom(factor) {
      const cur = camera.position.distanceTo(controls.target);
      goTo({ r: Math.min(controls.maxDistance, Math.max(controls.minDistance, cur * factor)) });
    },
    rotate(rad) {
      const cur = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      goTo({ t: cur.theta + rad });
    },
    reset() {
      selected = null;
      paint();
      view = '3d';
      goTo({ p: HOME.phi, t: HOME.theta, r: HOME.radius, tg: new Vector3() });
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(moveRaf);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      canvas.removeEventListener('webglcontextlost', lost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      canvas.remove();
    },
  };
}
