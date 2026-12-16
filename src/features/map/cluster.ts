/**
 * Agrupación de marcadores independiente del proveedor de mapas (Leaflet o Google): proyecta a
 * píxeles de Mercator con el zoom actual y agrupa de forma voraz por distancia. Sin dependencias.
 */
import type { Property } from '../../data/types';
import type { Bounds } from '../../lib/search';

export interface MapCluster {
  key: string;
  ids: string[];
  lat: number;
  lng: number;
  /** Todos en la misma celda aproximada: acercarse no los separa */
  samePlace: boolean;
}

export function project(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const size = 256 * 2 ** zoom;
  const s = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size };
}

export function clusterProperties(items: Property[], zoom: number, radiusPx = 64): MapCluster[] {
  const pts = items
    .filter((p) => p.location.lat !== null && p.location.lng !== null)
    .map((p) => ({ p, ...project(p.location.lat!, p.location.lng!, zoom) }))
    .sort((a, b) => a.x - b.x);
  const used = new Set<string>();
  const out: MapCluster[] = [];
  for (const a of pts) {
    if (used.has(a.p.id)) continue;
    const group = pts.filter((b) => !used.has(b.p.id) && Math.abs(b.x - a.x) < radiusPx && Math.abs(b.y - a.y) < radiusPx * 0.6);
    group.forEach((g) => used.add(g.p.id));
    const lat = group.reduce((s, g) => s + g.p.location.lat!, 0) / group.length;
    const lng = group.reduce((s, g) => s + g.p.location.lng!, 0) / group.length;
    const samePlace = group.every((g) => g.p.location.lat === a.p.location.lat && g.p.location.lng === a.p.location.lng);
    out.push({ key: group.map((g) => g.p.id).sort().join('|'), ids: group.map((g) => g.p.id), lat, lng, samePlace });
  }
  return out;
}

export function extentOf(items: Property[]): Bounds | null {
  const pts = items.filter((p) => p.location.lat !== null && p.location.lng !== null);
  if (!pts.length) return null;
  const lats = pts.map((p) => p.location.lat!);
  const lngs = pts.map((p) => p.location.lng!);
  return { south: Math.min(...lats), north: Math.max(...lats), west: Math.min(...lngs), east: Math.max(...lngs) };
}

/** Centro de Valladolid (Plaza Mayor) para vistas por defecto */
export const VALLADOLID = { lat: 41.6523, lng: -4.7245 };

/**
 * Encuadre por defecto: si la mayoría de resultados está en Valladolid y su entorno (≈15 km), se encuadra
 * esa área y los inmuebles lejanos (León, Palencia…) quedan a un zoom de distancia.
 */
export function focusExtent(items: Property[]): Bounds | null {
  const near = items.filter((p) => p.location.lat !== null && Math.hypot(p.location.lat - VALLADOLID.lat, (p.location.lng! - VALLADOLID.lng) * 0.75) < 0.13);
  return extentOf(near.length >= Math.max(2, items.length * 0.6) ? near : items);
}
