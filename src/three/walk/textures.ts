/**
 * Texturas procedurales en canvas para el recorrido 3D (sin descargas ni licencias de terceros).
 * Cada textura representa un tamaño físico: las UV del motor están en metros y `repeat` = 1 / metros.
 * Se cachean por clave y se liberan juntas con disposeTextures().
 */
import * as THREE from 'three';

export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

const rgbOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Color CSS con la luminosidad multiplicada por f */
export const shade = (hex: string, f: number, a = 1) => {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  const [r, g, b] = rgbOf(hex);
  return `rgba(${c(r)},${c(g)},${c(b)},${a})`;
};

let aniso = 4;
export const setAnisotropy = (n: number) => void (aniso = n);
const cache = new Map<string, THREE.Texture>();
export function disposeTextures() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

type Ctx = CanvasRenderingContext2D;
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const toTex = (c: HTMLCanvasElement, srgb: boolean, rx: number, ry: number) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.repeat.set(rx, ry);
  return t;
};

export interface TexPair {
  map: THREE.Texture;
  bump: THREE.Texture;
}

/** Color y relieve dibujados con el mismo trazado (misma semilla) */
function pair(key: string, w: number, h: number, rx: number, ry: number, draw: (c: Ctx, b: Ctx, r: () => number) => void): TexPair {
  const hit = cache.get(key + '|c');
  if (hit) return { map: hit, bump: cache.get(key + '|b')! };
  const cc = canvas(w, h);
  const bc = canvas(w, h);
  const b = bc.getContext('2d')!;
  b.fillStyle = '#808080';
  b.fillRect(0, 0, w, h);
  draw(cc.getContext('2d')!, b, rng(hash(key)));
  const map = toTex(cc, true, rx, ry);
  const bump = toTex(bc, false, rx, ry);
  cache.set(key + '|c', map);
  cache.set(key + '|b', bump);
  return { map, bump };
}

/** Ruido fino por píxel (fibras, poro, motas) */
function grain(g: Ctx, w: number, h: number, amp: number, r: () => number) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amp;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

/** Manchas suaves de baja frecuencia (variación de tono) */
function blotches(g: Ctx, w: number, h: number, n: number, color: string, alpha: number, r: () => number, size = 0.25) {
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = (0.3 + r()) * size * w;
    for (const [ox, oy] of [[0, 0], [-w, 0], [0, -h], [w, 0], [0, h]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, color.replace('A', String(alpha * r())));
      gr.addColorStop(1, color.replace('A', '0'));
      g.fillStyle = gr;
      g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
}

/* ───────── Suelos de madera: tablas con veta, juntas y variación por tabla ───────── */
export function woodFloor(base: string, dark: string, plank: number): TexPair {
  const cols = 8;
  const M = plank * cols;
  return pair(`wood${base}${dark}${plank}`, 1024, 1024, 1 / M, 1 / M, (c, b, r) => {
    const S = 1024;
    const cw = S / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      let y = r() * S;
      const end = y + S;
      while (y < end - 2) {
        const L = Math.min(((0.75 + r() * 0.85) / M) * S, end - y);
        const tone = 0.82 + r() * 0.3;
        const warm = r();
        const seed = r() * 1000;
        for (const off of [0, -S]) {
          const y0 = y + off;
          c.fillStyle = shade(base, tone);
          c.fillRect(x, y0, cw, L);
          // Deriva de tono entre tablas (más rojizas o más miel)
          c.fillStyle = warm < 0.5 ? `rgba(150,70,20,${0.05 + warm * 0.08})` : `rgba(230,190,120,${(warm - 0.5) * 0.14})`;
          c.fillRect(x, y0, cw, L);
          const gr = c.createLinearGradient(x, 0, x + cw, 0);
          gr.addColorStop(0, shade(dark, 1, 0.1 + r() * 0.08));
          gr.addColorStop(0.5, 'rgba(255,255,255,0.03)');
          gr.addColorStop(1, shade(dark, 1, 0.08 + r() * 0.08));
          c.fillStyle = gr;
          c.fillRect(x, y0, cw, L);
          // Veta: trazos largos ligeramente ondulados
          const lines = Math.round(cw * 0.55);
          for (let k = 0; k < lines; k++) {
            const gx = x + 2 + ((k + 0.5) / lines) * (cw - 4) + (r() - 0.5) * 3;
            c.strokeStyle = r() < 0.8 ? shade(dark, 0.8 + r() * 0.4, 0.05 + r() * 0.12) : `rgba(255,240,220,${0.04 + r() * 0.06})`;
            c.lineWidth = 0.5 + r() * 1.6;
            c.beginPath();
            c.moveTo(gx, y0);
            const amp = 1 + r() * 3;
            for (let t = 0; t <= L; t += 28) c.lineTo(gx + Math.sin((t + seed + k * 37) * 0.012) * amp, y0 + t);
            c.stroke();
          }
          // Veta en catedral (arcos anidados) en parte de las tablas
          if (r() < 0.55) {
            const ax = x + cw * (0.3 + r() * 0.4);
            const ay = y0 + L * (0.2 + r() * 0.5);
            const span = L * (0.25 + r() * 0.35);
            const rings = 5 + Math.floor(r() * 6);
            for (let k = 0; k < rings; k++) {
              const wdt = cw * (0.08 + k * 0.07);
              c.strokeStyle = shade(dark, 0.75 + r() * 0.3, 0.1 + r() * 0.14);
              c.lineWidth = 0.8 + r() * 1.4;
              c.beginPath();
              c.moveTo(ax - wdt, ay + span);
              c.quadraticCurveTo(ax - wdt * 0.9, ay - k * 6, ax, ay - k * 7 - 6);
              c.quadraticCurveTo(ax + wdt * 0.9, ay - k * 6, ax + wdt, ay + span);
              c.stroke();
            }
          }
          if (r() < 0.14) {
            const kx = x + cw * (0.25 + r() * 0.5);
            const ky = y0 + L * (0.2 + r() * 0.6);
            for (let k = 5; k > 0; k--) {
              c.strokeStyle = shade(dark, 0.7, 0.12);
              c.lineWidth = 1.2;
              c.beginPath();
              c.ellipse(kx, ky, k * 2.2, k * 5, 0, 0, Math.PI * 2);
              c.stroke();
            }
          }
          // Juntas (bisel) en color y en relieve
          c.fillStyle = shade(dark, 0.45, 0.75);
          c.fillRect(x + cw - 1.5, y0, 1.5, L);
          c.fillRect(x, y0 + L - 1.5, cw, 1.5);
          b.fillStyle = `rgb(${120 + tone * 20},${120 + tone * 20},${120 + tone * 20})`;
          b.fillRect(x, y0, cw, L);
          b.fillStyle = '#202020';
          b.fillRect(x + cw - 2, y0, 2, L);
          b.fillRect(x, y0 + L - 2, cw, 2);
        }
        y += L;
      }
    }
    grain(c, S, S, 10, r);
    grain(b, S, S, 14, r);
  });
}

/* ───────── Baldosas: rejilla con llaga, variación por pieza y aparejo trabado opcional ───────── */
export function tiles(base: string, tw: number, th: number, opts: { bond?: boolean; grout?: string; key?: string } = {}): TexPair {
  const nx = Math.max(1, Math.round(1.2 / tw));
  const ny = Math.max(1, Math.round(1.2 / th));
  const S = 1024;
  return pair(`tile${base}${tw}x${th}${opts.bond ? 'b' : ''}${opts.key ?? ''}`, S, S, 1 / (nx * tw), 1 / (ny * th), (c, b, r) => {
    const cw = S / nx;
    const ch = S / ny;
    const gw = Math.max(2, (0.0025 / (nx * tw)) * S);
    c.fillStyle = opts.grout ?? shade(base, 0.86);
    c.fillRect(0, 0, S, S);
    b.fillStyle = '#303030';
    b.fillRect(0, 0, S, S);
    for (let j = 0; j < ny; j++) {
      const off = opts.bond && j % 2 ? 0.5 : 0;
      for (let i = -1; i <= nx; i++) {
        const x = (i + off) * cw;
        const y = j * ch;
        const tone = 0.95 + r() * 0.08;
        c.fillStyle = shade(base, tone);
        c.fillRect(x + gw / 2, y + gw / 2, cw - gw, ch - gw);
        const gr = c.createLinearGradient(x, y, x + cw, y + ch);
        gr.addColorStop(0, `rgba(255,255,255,${0.04 + r() * 0.05})`);
        gr.addColorStop(1, `rgba(0,0,0,${0.03 + r() * 0.04})`);
        c.fillStyle = gr;
        c.fillRect(x + gw / 2, y + gw / 2, cw - gw, ch - gw);
        b.fillStyle = '#d0d0d0';
        b.fillRect(x + gw / 2, y + gw / 2, cw - gw, ch - gw);
        b.fillStyle = '#e8e8e8';
        b.fillRect(x + gw * 1.5, y + gw * 1.5, cw - gw * 3, ch - gw * 3);
      }
    }
    blotches(c, S, S, 30, 'rgba(120,110,100,A)', 0.05, r, 0.08);
    grain(c, S, S, 6, r);
  });
}

/** Enlucido / pintura plástica: variación mínima de tono y poro (blanco: se tiñe con el color del material) */
export function plaster(size = 2): TexPair {
  return pair(`plaster${size}`, 512, 512, 1 / size, 1 / size, (c, b, r) => {
    for (const g of [c, b]) {
      g.fillStyle = '#f6f6f6';
      g.fillRect(0, 0, 512, 512);
    }
    blotches(c, 512, 512, 40, 'rgba(200,196,190,A)', 0.18, r, 0.18);
    grain(c, 512, 512, 7, r);
    blotches(b, 512, 512, 60, 'rgba(90,90,90,A)', 0.12, r, 0.05);
    grain(b, 512, 512, 26, r);
  });
}

/** Tejido: trama y urdimbre con irregularidades (se tiñe con el color del material) */
export function fabric(kind: 'tela' | 'lino' = 'tela'): TexPair {
  const M = kind === 'lino' ? 0.2 : 0.12;
  return pair(`fabric${kind}`, 256, 256, 1 / M, 1 / M, (c, b, r) => {
    for (const g of [c, b]) {
      g.fillStyle = '#e9e9e9';
      g.fillRect(0, 0, 256, 256);
    }
    const step = kind === 'lino' ? 3 : 4;
    for (let y = 0; y < 256; y += step) {
      const a = 0.08 + r() * 0.12;
      for (const g of [c, b]) {
        g.fillStyle = `rgba(0,0,0,${g === b ? a * 2.4 : a})`;
        g.fillRect(0, y, 256, 1);
      }
    }
    for (let x = 0; x < 256; x += step) {
      const a = 0.06 + r() * 0.1;
      for (const g of [c, b]) {
        g.fillStyle = `rgba(0,0,0,${g === b ? a * 2.4 : a})`;
        g.fillRect(x, 0, 1, 256);
      }
    }
    // Hilos gruesos (slubs) del lino
    for (let i = 0; i < (kind === 'lino' ? 60 : 20); i++) {
      const y = Math.floor(r() * 256);
      const x = r() * 256;
      c.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.2})`;
      c.fillRect(x, y, 10 + r() * 40, 1.4);
    }
    grain(c, 256, 256, 14, r);
    grain(b, 256, 256, 30, r);
  });
}

/** Tejidos con cuerpo: jaspeado (hilos de varios tonos), terciopelo, bouclé y punto */
export function cloth(kind: 'jaspe' | 'terciopelo' | 'boucle' | 'punto'): TexPair {
  const M = kind === 'punto' ? 0.12 : kind === 'boucle' ? 0.18 : 0.3;
  return pair(`cloth${kind}`, 512, 512, 1 / M, 1 / M, (c, b, r) => {
    for (const g of [c, b]) {
      g.fillStyle = '#e6e6e6';
      g.fillRect(0, 0, 512, 512);
    }
    if (kind === 'terciopelo') {
      blotches(c, 512, 512, 40, 'rgba(255,255,255,A)', 0.16, r, 0.22);
      blotches(c, 512, 512, 40, 'rgba(0,0,0,A)', 0.12, r, 0.2);
      grain(c, 512, 512, 8, r);
      grain(b, 512, 512, 10, r);
      return;
    }
    if (kind === 'boucle') {
      for (let i = 0; i < 5200; i++) {
        const x = r() * 512;
        const y = r() * 512;
        const rr = 2 + r() * 3.5;
        const v = r();
        c.fillStyle = v < 0.5 ? `rgba(255,255,255,${0.12 + r() * 0.2})` : `rgba(0,0,0,${0.06 + r() * 0.12})`;
        b.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.3})`;
        for (const g of [c, b]) {
          g.beginPath();
          g.arc(x, y, rr, 0, Math.PI * 2);
          g.fill();
        }
      }
      grain(b, 512, 512, 30, r);
      return;
    }
    if (kind === 'punto') {
      // Punto grueso en espiga
      for (let y = 0; y < 512; y += 16)
        for (let x = 0; x < 512; x += 16)
          for (const g of [c, b]) {
            g.strokeStyle = g === b ? 'rgba(255,255,255,0.7)' : `rgba(255,255,255,${0.15 + r() * 0.1})`;
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(x + 1, y + 2);
            g.lineTo(x + 8, y + 14);
            g.lineTo(x + 15, y + 2);
            g.stroke();
            g.strokeStyle = 'rgba(0,0,0,0.25)';
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(x + 8, y);
            g.lineTo(x + 8, y + 16);
            g.stroke();
          }
      grain(c, 512, 512, 10, r);
      return;
    }
    // Jaspe: trama fina y hebras más claras y más oscuras
    for (let y = 0; y < 512; y += 3)
      for (const g of [c, b]) {
        g.fillStyle = `rgba(0,0,0,${(g === b ? 2.2 : 1) * (0.05 + r() * 0.08)})`;
        g.fillRect(0, y, 512, 1);
      }
    for (let x = 0; x < 512; x += 3)
      for (const g of [c, b]) {
        g.fillStyle = `rgba(0,0,0,${(g === b ? 2.2 : 1) * (0.04 + r() * 0.06)})`;
        g.fillRect(x, 0, 1, 512);
      }
    for (let i = 0; i < 2600; i++) {
      const light = r() < 0.55;
      c.fillStyle = light ? `rgba(255,255,255,${0.12 + r() * 0.22})` : `rgba(0,0,0,${0.08 + r() * 0.14})`;
      const vert = r() < 0.5;
      const len = 3 + r() * 9;
      c.fillRect(r() * 512, r() * 512, vert ? 1.5 : len, vert ? len : 1.5);
    }
    blotches(c, 512, 512, 18, 'rgba(0,0,0,A)', 0.06, r, 0.25);
    grain(c, 512, 512, 10, r);
    grain(b, 512, 512, 26, r);
  });
}

/** Colcha estampada (damasco) en dos colores; motivo repetido cada 0,5 m */
export function damask(ink: string, ground: string): TexPair {
  return pair(`damask${ink}${ground}`, 512, 512, 2, 2, (c, b, r) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, 512, 512);
    b.fillStyle = '#9a9a9a';
    b.fillRect(0, 0, 512, 512);
    const motif = (cx: number, cy: number, s: number) => {
      c.save();
      c.translate(cx, cy);
      c.scale(s, s);
      c.fillStyle = ink;
      for (const m of [1, -1]) {
        c.save();
        c.scale(m, 1);
        c.beginPath();
        c.moveTo(0, -95);
        c.bezierCurveTo(40, -70, 70, -30, 22, 0);
        c.bezierCurveTo(70, 30, 40, 70, 0, 95);
        c.lineTo(0, 60);
        c.bezierCurveTo(20, 40, 30, 15, 8, 0);
        c.bezierCurveTo(30, -15, 20, -40, 0, -60);
        c.fill();
        c.beginPath();
        c.ellipse(46, 0, 14, 30, 0.2, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(28, -62, 9, 0, Math.PI * 2);
        c.arc(28, 62, 9, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      c.beginPath();
      c.arc(0, 0, 12, 0, Math.PI * 2);
      c.fillStyle = ground;
      c.fill();
      c.restore();
    };
    // Motivo grande en rejilla al tresbolillo y pequeño en los huecos (repetición sin costuras)
    for (const ox of [-512, 0, 512])
      for (const oy of [-512, 0, 512]) {
        motif(128 + ox, 128 + oy, 1);
        motif(384 + ox, 384 + oy, 1);
        motif(384 + ox, 128 + oy, 0.55);
        motif(128 + ox, 384 + oy, 0.55);
      }
    for (let y = 0; y < 512; y += 3) {
      c.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`;
      c.fillRect(0, y, 512, 1);
      b.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.1})`;
      b.fillRect(0, y, 512, 1);
    }
    grain(c, 512, 512, 10, r);
  });
}

/** Madera de mobiliario (roble claro; el color del material la oscurece para nogal) */
export function furnitureWood(): TexPair {
  return pair('fwood', 512, 512, 1 / 0.8, 1 / 0.8, (c, b, r) => {
    c.fillStyle = '#dcc3a0';
    c.fillRect(0, 0, 512, 512);
    b.fillStyle = '#909090';
    b.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 260; k++) {
      const y = r() * 512;
      const amp = 2 + r() * 6;
      const ph = r() * 100;
      c.strokeStyle = r() < 0.85 ? `rgba(110,72,40,${0.06 + r() * 0.14})` : `rgba(255,235,205,${0.05 + r() * 0.08})`;
      c.lineWidth = 0.6 + r() * 2.2;
      b.strokeStyle = `rgba(40,40,40,${0.1 + r() * 0.2})`;
      b.lineWidth = c.lineWidth;
      for (const g of [c, b]) {
        g.beginPath();
        for (let x = -10; x <= 522; x += 16) g.lineTo(x, y + Math.sin((x + ph) * 0.015) * amp + Math.sin((x + ph) * 0.05) * amp * 0.25);
        g.stroke();
      }
    }
    grain(c, 512, 512, 10, r);
  });
}

/** Piedra / cuarzo / mármol: fondo con motas y vetas suaves */
export function stone(kind: 'cuarzo' | 'piedra' | 'marmol' | 'granito'): TexPair {
  const M = kind === 'cuarzo' || kind === 'granito' ? 0.6 : 1.2;
  const base = kind === 'cuarzo' ? '#f0eee9' : kind === 'piedra' ? '#cfcac2' : kind === 'granito' ? '#9d9b98' : '#f2f0ec';
  return pair(`stone${kind}`, 1024, 1024, 1 / M, 1 / M, (c, b, r) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 1024, 1024);
    b.fillStyle = '#c0c0c0';
    b.fillRect(0, 0, 1024, 1024);
    blotches(c, 1024, 1024, 26, kind === 'piedra' ? 'rgba(150,140,128,A)' : 'rgba(190,186,180,A)', 0.25, r, 0.2);
    if (kind === 'granito') {
      for (let i = 0; i < 26000; i++) {
        const v = r();
        const g = v < 0.45 ? 30 + r() * 40 : v < 0.8 ? 200 + r() * 50 : 120 + r() * 40;
        c.fillStyle = `rgba(${g},${g},${g + (v > 0.9 ? 8 : 0)},${0.5 + r() * 0.5})`;
        const sz = 1 + r() * 3.2;
        c.fillRect(r() * 1024, r() * 1024, sz, sz * (0.6 + r() * 0.8));
      }
    } else if (kind !== 'cuarzo') {
      for (let v = 0; v < (kind === 'marmol' ? 9 : 6); v++) {
        let x = r() * 1024;
        let y = r() * 1024;
        const dir = r() * Math.PI * 2;
        const w = kind === 'marmol' ? 0.8 + r() * 1.6 : 2 + r() * 4;
        c.strokeStyle = kind === 'marmol' ? `rgba(110,110,118,${0.25 + r() * 0.3})` : `rgba(120,110,98,${0.12 + r() * 0.12})`;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x, y);
        let a = dir;
        for (let s = 0; s < 60; s++) {
          a += (r() - 0.5) * 0.6;
          x += Math.cos(a) * 22;
          y += Math.sin(a) * 22;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    }
    // Motas
    const n = kind === 'cuarzo' ? 9000 : kind === 'granito' ? 0 : 2500;
    for (let i = 0; i < n; i++) {
      const g = 90 + r() * 90;
      c.fillStyle = `rgba(${g},${g},${g - 6},${0.15 + r() * 0.35})`;
      const s = r() < 0.92 ? 1 : 2.2;
      c.fillRect(r() * 1024, r() * 1024, s, s);
    }
    grain(c, 1024, 1024, 5, r);
    grain(b, 1024, 1024, 18, r);
  });
}

/** Alfombra (UV 0..1 sobre toda la pieza) */
export function rug(variant: string, accents: string[], seedKey: string): TexPair {
  return pair(`rug${variant}${accents.join('')}${seedKey}`, 512, 512, 1, 1, (c, b, r) => {
    const [a0, a1, a2, a3] = accents;
    const base = variant === 'liso' ? '#d9d2c6' : variant === 'runner' ? '#cfc6b8' : '#e6dfd2';
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    if (variant === 'lineas') {
      for (let i = 0; i < 14; i++) {
        const x = 40 + i * 31 + r() * 6;
        c.fillStyle = shade([a0, a1, a2, a3][i % 4], 1, 0.5);
        c.fillRect(x, 24, 3 + r() * 5, 464);
      }
      c.strokeStyle = shade(a3, 1, 0.6);
      c.lineWidth = 10;
      c.strokeRect(14, 14, 484, 484);
    } else if (variant === 'borde') {
      c.strokeStyle = shade(a0, 1, 0.9);
      c.lineWidth = 26;
      c.strokeRect(26, 26, 460, 460);
      c.strokeStyle = shade(a1, 1, 0.7);
      c.lineWidth = 4;
      c.strokeRect(54, 54, 404, 404);
    } else if (variant === 'runner') {
      c.strokeStyle = shade(a0, 0.9, 0.85);
      c.lineWidth = 18;
      c.strokeRect(14, 14, 484, 484);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = shade(i % 2 ? a1 : a3, 1, 0.45);
        c.fillRect(60 + i * 46, 60, 18, 392);
      }
    } else {
      c.strokeStyle = 'rgba(80,70,60,0.18)';
      c.lineWidth = 8;
      c.strokeRect(20, 20, 472, 472);
    }
    blotches(c, 512, 512, 20, 'rgba(90,80,70,A)', 0.08, r, 0.2);
    grain(c, 512, 512, 34, r);
    grain(b, 512, 512, 90, r);
  });
}

/** Cuadro abstracto (UV 0..1) generado por semilla con la paleta de acentos */
export function art(seedKey: string, accents: string[]): THREE.Texture {
  const key = `art${seedKey}${accents.join('')}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const g = c.getContext('2d')!;
  const r = rng(hash(key));
  g.fillStyle = '#f3efe6';
  g.fillRect(0, 0, 512, 512);
  const style = seedKey.startsWith('bn') ? -1 : hash(seedKey) % 3;
  if (style === -1) {
    // Fotografía urbana en blanco y negro (como el lienzo del anuncio)
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#d9d9d9');
    sky.addColorStop(0.6, '#9a9a9a');
    sky.addColorStop(1, '#3a3a3a');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 512);
    let x = 0;
    while (x < 512) {
      const w = 18 + r() * 46;
      const h = 90 + r() * 260;
      const v = 30 + r() * 60;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, 512 - h - 60, w, h + 60);
      g.fillStyle = 'rgba(235,235,235,0.55)';
      for (let wy = 512 - h - 50; wy < 470; wy += 9) for (let wx = x + 3; wx < x + w - 4; wx += 7) if (r() < 0.45) g.fillRect(wx, wy, 3, 4);
      x += w + r() * 4;
    }
    g.fillStyle = 'rgba(20,20,20,0.85)';
    g.fillRect(0, 470, 512, 42);
  } else if (style === 0) {
    // Composición de formas orgánicas
    for (let i = 0; i < 5; i++) {
      g.fillStyle = shade(accents[i % accents.length], 0.9 + r() * 0.25, 0.75 + r() * 0.2);
      g.beginPath();
      g.ellipse(80 + r() * 350, 80 + r() * 350, 60 + r() * 120, 50 + r() * 110, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  } else if (style === 1) {
    // Horizonte en bandas (paisaje abstracto)
    let y = 0;
    for (let i = 0; i < 6; i++) {
      const hh = 50 + r() * 110;
      g.fillStyle = shade(accents[(i + 1) % accents.length], 0.85 + r() * 0.35, 0.65 + r() * 0.3);
      g.beginPath();
      g.moveTo(0, y + hh);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + hh + Math.sin(x * 0.01 + i) * 18 * r());
      g.lineTo(512, 512);
      g.lineTo(0, 512);
      g.fill();
      y += hh * 0.7;
    }
  } else {
    // Arcos y líneas (estilo lámina contemporánea)
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = shade(accents[i % accents.length], 1, 0.9);
      g.lineWidth = 18 + r() * 40;
      g.beginPath();
      g.arc(256 + (r() - 0.5) * 200, 300 + (r() - 0.5) * 200, 70 + r() * 140, Math.PI * (0.8 + r()), Math.PI * (1.8 + r()));
      g.stroke();
    }
    g.fillStyle = shade(accents[0], 0.6, 0.9);
    g.fillRect(60 + r() * 300, 420, 140, 10);
  }
  grain(g, 512, 512, 12, r);
  const t = toTex(c, true, 1, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, t);
  return t;
}

/** Fachada de edificio vecino (12 × 12 m por repetición) */
export function facade(seedKey: string, base: string): THREE.Texture {
  const key = `facade${seedKey}${base}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const g = c.getContext('2d')!;
  const r = rng(hash(key));
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  blotches(g, 512, 512, 30, 'rgba(90,80,70,A)', 0.12, r, 0.2);
  const px = 512 / 12;
  for (let fy = 0; fy < 4; fy++) {
    // Forjado
    g.fillStyle = shade(base, 0.86);
    g.fillRect(0, fy * 3 * px + 2.85 * px, 512, 0.15 * px);
    for (let fx = 0; fx < 4; fx++) {
      const x = (fx * 3 + 0.9) * px;
      const y = (fy * 3 + 0.7) * px;
      const w = 1.2 * px;
      const h = 1.6 * px;
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, '#9fb3c4');
      gr.addColorStop(0.5, '#4b5866');
      gr.addColorStop(1, '#2d3640');
      g.fillStyle = gr;
      g.fillRect(x, y, w, h);
      g.strokeStyle = '#f2f0ea';
      g.lineWidth = 2;
      g.strokeRect(x, y, w, h);
      g.fillRect(x + w / 2 - 1, y, 2, h);
      const sh = r();
      if (sh < 0.7) {
        g.fillStyle = '#b8b3aa';
        const sd = h * (0.1 + r() * 0.75);
        g.fillRect(x, y, w, sd);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        for (let s = 0; s < sd; s += 3) g.fillRect(x, y + s, w, 1);
      }
      if (r() < 0.4) {
        g.fillStyle = '#3a3a3a';
        g.fillRect(x - 6, y + h - 0.95 * px, w + 12, 2);
        for (let s = x - 6; s < x + w + 6; s += 4) g.fillRect(s, y + h - 0.95 * px, 1, 0.95 * px);
      }
    }
  }
  grain(g, 512, 512, 12, r);
  const t = toTex(c, true, 1 / 12, 1 / 12);
  cache.set(key, t);
  return t;
}

/** Lamas de persiana (repetición vertical cada 0,045 m) */
export function slats(): THREE.Texture {
  const key = 'slats';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(16, 64);
  const g = c.getContext('2d')!;
  for (let y = 0; y < 64; y++) {
    const t = (y % 16) / 16;
    const v = 150 + Math.sin(t * Math.PI) * 70 - (y % 16 === 15 ? 70 : 0);
    g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    g.fillRect(0, y, 16, 1);
  }
  const t = toTex(c, true, 1, 1 / 0.18);
  cache.set(key, t);
  return t;
}

/** Sombra de contacto: rectángulo difuminado (negro con alfa) */
export function contactShadow(): THREE.Texture {
  const key = 'contact';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(128, 128);
  const g = c.getContext('2d')!;
  g.shadowColor = 'rgba(0,0,0,1)';
  g.shadowBlur = 22;
  g.shadowOffsetX = 1000;
  g.fillStyle = '#000';
  g.fillRect(30 - 1000, 30, 68, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}
