/**
 * Recorridos 3D ILUSTRATIVOS de dos inmuebles del catálogo (Potenaris EXP · recorrido en primera persona).
 * No hay planos reales: el programa (dormitorios, baños, cocina, balcón) sale del anuncio publicado y los
 * acabados (suelo, pintura, puertas, carpintería, cocina, baño) se inspiran en sus fotografías. La
 * distribución exacta, el mobiliario y la decoración son una recreación de demostración.
 * Coordenadas en metros: x hacia la derecha, z hacia el interior (fachada principal en z = 0).
 */
import type { Plan } from '../floorplan';

/** Mueble o elemento: centro (x, z), giro en grados (0 = de espaldas al muro z menor, mirando a +z) */
export interface Item {
  t: string;
  x: number;
  z: number;
  r?: number;
  w?: number;
  d?: number;
  h?: number;
  /** Variante: color, estilo o semilla según el elemento */
  v?: string;
  /** Estilo del mueble (forja, colcha, wengue, blanca, cubos, madera…) */
  s?: string;
  y?: number;
}

export interface Finish {
  floor: { base: string; dark: string; plank: number; label: string };
  wall: string;
  ceiling: string;
  bathWall: { base: string; w: number; h: number };
  bathFloor: { base: string; w: number; h: number };
  kitchenFloor: { base: string; w: number; h: number };
  kitchenFront: string;
  counter: 'cuarzo' | 'piedra' | 'granito' | 'madera';
  /** La cocina continúa el suelo de madera */
  kitchenWood?: boolean;
  splash: { base: string; w: number; h: number };
  door: string;
  frame: string;
  /** Puertas de paso y tapajuntas de madera (tinte); sin él, lacadas */
  doorWood?: string;
  /** Fresados horizontales en las puertas lacadas */
  doorGrooves?: boolean;
  /** Rodapié: color, si es de madera y altura */
  skirting?: { color: string; wood?: boolean; h?: number };
  /** Moldura de escayola en el encuentro de pared y techo */
  cornice?: boolean;
  /** Radiadores de columnas bajo las ventanas de salón y dormitorios */
  radiators?: boolean;
  /** Carpintería exterior de aluminio */
  windowFrame: string;
  sofa: string;
  /** Tapicería del sofá */
  sofaCloth: 'jaspe' | 'terciopelo' | 'boucle';
  /** Madera de los muebles: clara y oscura (tinte sobre la textura) */
  woods: { light: string; dark: string };
  vanityWood: string;
  /** Fachada propia y edificios vecinos */
  facade: string;
  neighbours: string[];
  accents: string[];
}

export interface View {
  x: number;
  z: number;
  yaw: number;
}

export interface WalkTour {
  ref: string;
  title: string;
  summary: string;
  plan: Plan;
  finish: Finish;
  items: Item[];
  /** Puertas que giran sobre el extremo «to» del hueco (por defecto, «from») */
  hingeTo?: string[];
  spawn: View;
  views: Record<string, View>;
}

/* ───────────── LCVA46245 · Calle Nicolás Salmerón · 83 m² · 2 dormitorios · 1 baño ───────────── */
const SALMERON: WalkTour = {
  ref: 'LCVA46245',
  title: 'Piso en calle Nicolás Salmerón',
  summary: 'Salón-comedor exterior con balcón y parquet, cocina equipada, dormitorio principal con armario empotrado, dormitorio individual y baño con plato de ducha.',
  plan: {
    name: 'Recorrido ilustrativo · 2 dormitorios',
    wallHeight: 2.6,
    rooms: [
      { id: 'salon', name: 'Salón-comedor', kind: 'estar', x: 0, z: 0, w: 5.6, d: 4.4, note: 'Exterior, con balcón.' },
      { id: 'principal', name: 'Dormitorio principal', kind: 'dormitorio', x: 5.6, z: 0, w: 3.2, d: 4.4, note: 'Con armario empotrado.' },
      { id: 'pasillo', name: 'Pasillo', kind: 'paso', x: 0, z: 4.4, w: 8.8, d: 1.1, note: 'Distribuidor.' },
      { id: 'dorm2', name: 'Dormitorio individual', kind: 'dormitorio', x: 0, z: 5.5, w: 3.0, d: 2.8, note: 'Dormitorio individual.' },
      { id: 'bano', name: 'Baño', kind: 'bano', x: 3.0, z: 5.5, w: 2.0, d: 2.8, note: 'Con plato de ducha.' },
      { id: 'cocina', name: 'Cocina', kind: 'cocina', x: 5.0, z: 5.5, w: 3.8, d: 2.8, note: 'Equipada.' },
      { id: 'balcon', name: 'Balcón', kind: 'exterior', x: 1.0, z: -1.0, w: 2.4, d: 1.0, note: 'Acceso desde el salón.' },
    ],
    openings: [
      { axis: 'x', at: 0, from: 1.15, to: 2.15, type: 'balcony' },
      { axis: 'x', at: 0, from: 3.4, to: 4.9, type: 'window' },
      { axis: 'x', at: 0, from: 6.6, to: 7.8, type: 'window' },
      { axis: 'x', at: 4.4, from: 3.6, to: 4.8, type: 'door' },
      { axis: 'x', at: 4.4, from: 6.0, to: 6.8, type: 'door' },
      { axis: 'x', at: 5.5, from: 1.8, to: 2.6, type: 'door' },
      { axis: 'x', at: 5.5, from: 3.2, to: 3.9, type: 'door' },
      { axis: 'x', at: 5.5, from: 5.3, to: 6.1, type: 'door' },
      { axis: 'z', at: 8.8, from: 4.5, to: 5.4, type: 'door' },
      { axis: 'x', at: 8.3, from: 0.9, to: 2.1, type: 'window' },
      { axis: 'x', at: 8.3, from: 3.6, to: 4.4, type: 'window' },
      { axis: 'x', at: 8.3, from: 6.4, to: 7.8, type: 'window' },
    ],
  },
  finish: {
    floor: { base: '#b37a48', dark: '#6b4124', plank: 0.19, label: 'Parquet' },
    wall: '#efe6d2',
    ceiling: '#f8f5ee',
    bathWall: { base: '#d9ccb6', w: 0.6, h: 0.3 },
    bathFloor: { base: '#b8a88f', w: 0.45, h: 0.45 },
    kitchenFloor: { base: '#d6d1c8', w: 0.6, h: 0.6 },
    kitchenWood: true,
    kitchenFront: '#f5f4f0',
    counter: 'granito',
    splash: { base: '#f4f3ef', w: 0.15, h: 0.15 },
    door: '#f4f3ef',
    frame: '#f4f3ef',
    doorWood: '#d8a468',
    skirting: { color: '#d8a468', wood: true, h: 0.07 },
    radiators: true,
    windowFrame: '#f2f1ed',
    sofa: '#e9e3d6',
    sofaCloth: 'jaspe',
    woods: { light: '#fff3df', dark: '#57392a' },
    vanityWood: '#9a452a',
    facade: '#e4d8c4',
    neighbours: ['#ddd0ba', '#cbb8a2', '#e4ddd1', '#c9a88a'],
    accents: ['#b6532e', '#55606b', '#d9c6a3', '#8a9a7b'],
  },
  items: [
    // Salón: zona de estar
    { t: 'tvUnit', x: 0.21, z: 2.7, r: 90, w: 1.9 },
    { t: 'sofa', x: 3.05, z: 2.75, r: -90, w: 2.3 },
    { t: 'rug', x: 1.65, z: 2.75, w: 2.0, d: 2.6, v: 'lineas' },
    { t: 'coffeeTable', x: 1.6, z: 2.75, w: 0.75, d: 1.05, s: 'wenge' },
    { t: 'armchair', x: 0.72, z: 0.95, r: 125, v: '#e3dccd' },
    { t: 'sideTable', x: 3.05, z: 1.22, s: 'wenge' },
    { t: 'floorLamp', x: 2.75, z: 4.08, s: 'oscura' },
    { t: 'shelf', x: 5.42, z: 3.2, r: -90, w: 1.2 },
    { t: 'art', x: 1.6, z: 4.33, r: 180, w: 1.1, h: 0.75, v: 'bn1', y: 1.6 },
    { t: 'art', x: 0.01, z: 2.7, r: 90, w: 0.5, h: 0.7, v: 'a5', y: 1.75 },
    { t: 'plant', x: 5.2, z: 0.4, h: 1.5, v: 'ficus' },
    { t: 'plant', x: 0.35, z: 4.05, h: 0.9, v: 'monstera' },
    // Salón: comedor junto a la ventana
    { t: 'diningRound', x: 4.25, z: 1.15, w: 1.1, s: 'cristal' },
    { t: 'pendant', x: 4.25, z: 1.15, v: 'negro' },
    { t: 'pendant', x: 1.6, z: 2.75, v: 'lino' },
    // Balcón
    { t: 'bistro', x: 2.75, z: -0.5 },
    { t: 'planter', x: 1.65, z: -0.82, w: 0.8 },
    // Dormitorio principal
    { t: 'bed', x: 7.85, z: 2.05, r: -90, w: 1.5, d: 1.95, s: 'forja' },
    { t: 'nightstand', x: 8.55, z: 0.82, r: -90 },
    { t: 'nightstand', x: 8.55, z: 3.28, r: -90 },
    { t: 'wardrobe', x: 5.9, z: 2.3, r: 90, w: 2.3, h: 2.45, s: 'madera' },
    { t: 'rug', x: 7.45, z: 2.05, w: 1.7, d: 2.5, v: 'liso' },
    { t: 'art', x: 8.79, z: 2.05, r: -90, w: 0.9, h: 0.6, v: 'a2', y: 1.82 },
    { t: 'plant', x: 6.0, z: 0.4, h: 1.1, v: 'olivo' },
    // Pasillo
    { t: 'console', x: 7.45, z: 5.32, r: 180, w: 1.0 },
    { t: 'rug', x: 3.0, z: 4.95, w: 3.6, d: 0.75, v: 'runner' },
    { t: 'art', x: 1.8, z: 4.47, r: 0, w: 0.7, h: 0.9, v: 'a3', y: 1.5 },
    // Dormitorio individual
    { t: 'bed', x: 0.98, z: 7.35, r: 90, w: 0.9, d: 1.9, v: '#aab4bd' },
    { t: 'nightstand', x: 0.25, z: 6.55, r: 90 },
    { t: 'desk', x: 2.72, z: 7.3, r: -90, w: 1.1 },
    { t: 'art', x: 0.01, z: 7.35, r: 90, w: 0.6, h: 0.8, v: 'a4', y: 1.5 },
    // Baño
    { t: 'vanity', x: 3.24, z: 6.95, r: 90, w: 0.9 },
    { t: 'toilet', x: 3.35, z: 8.0, r: 90 },
    { t: 'shower', x: 4.58, z: 7.55, r: -90, w: 1.4, d: 0.8 },
    { t: 'towelRail', x: 4.98, z: 6.1, r: -90 },
    // Cocina (en L)
    { t: 'fridge', x: 8.48, z: 5.92, r: -90 },
    { t: 'kitchen', x: 8.49, z: 7.25, r: -90, w: 1.98, v: 'hob' },
    { t: 'kitchen', x: 6.75, z: 7.99, r: 180, w: 2.78, v: 'sink' },
    { t: 'plant', x: 5.62, z: 8.0, h: 0.3, v: 'hierbas', y: 0.93 },
  ],
  spawn: { x: 4.3, z: 3.75, yaw: 0.6 },
  views: {
    salon: { x: 4.4, z: 3.8, yaw: 0.6 },
    balcon: { x: 1.65, z: -0.42, yaw: -0.35 },
    principal: { x: 6.45, z: 3.8, yaw: -0.75 },
    pasillo: { x: 0.9, z: 4.95, yaw: -Math.PI / 2 },
    dorm2: { x: 2.3, z: 5.95, yaw: 2.45 },
    bano: { x: 3.55, z: 5.95, yaw: Math.PI - 0.35 },
    cocina: { x: 5.75, z: 5.95, yaw: -2.35 },
  },
};

/* ───────────── LCVA44363 · Calle Cadena · 117 m² · 4 dormitorios · 2 baños ───────────── */
const CADENA: WalkTour = {
  ref: 'LCVA44363',
  title: 'Piso en calle Cadena',
  summary: 'Salón-comedor exterior con balcón, cuatro dormitorios (principal exterior con baño en suite y bañera), segundo baño con plato de ducha, cocina independiente con galería, puertas lacadas en blanco y suelo laminado.',
  plan: {
    name: 'Recorrido ilustrativo · 4 dormitorios',
    wallHeight: 2.65,
    rooms: [
      { id: 'salon', name: 'Salón-comedor', kind: 'estar', x: 0, z: 0, w: 5.4, d: 4.2, note: 'Exterior, orientación este.' },
      { id: 'dorm2', name: 'Dormitorio 2', kind: 'dormitorio', x: 5.4, z: 0, w: 3.0, d: 4.2, note: 'Exterior.' },
      { id: 'principal', name: 'Dormitorio principal', kind: 'dormitorio', x: 8.4, z: 0, w: 3.4, d: 4.2, note: 'Exterior, con baño en suite.' },
      { id: 'pasillo', name: 'Pasillo', kind: 'paso', x: 0, z: 4.2, w: 9.4, d: 1.2, note: 'Recibidor y pasillo.' },
      { id: 'suite', name: 'Baño en suite', kind: 'bano', x: 9.4, z: 4.2, w: 2.4, d: 2.6, note: 'Con bañera.' },
      { id: 'dorm4', name: 'Dormitorio 4', kind: 'dormitorio', x: 0, z: 5.4, w: 2.4, d: 3.4, note: 'Dormitorio individual o despacho.' },
      { id: 'dorm3', name: 'Dormitorio 3', kind: 'dormitorio', x: 2.4, z: 5.4, w: 2.8, d: 3.4, note: 'Amplio.' },
      { id: 'bano', name: 'Baño 2', kind: 'bano', x: 5.2, z: 5.4, w: 1.8, d: 3.4, note: 'Con plato de ducha.' },
      { id: 'cocina', name: 'Cocina', kind: 'cocina', x: 7.0, z: 5.4, w: 2.4, d: 3.4, note: 'Independiente, conectada a la galería.' },
      { id: 'galeria', name: 'Galería', kind: 'cocina', x: 9.4, z: 6.8, w: 2.4, d: 2.0, note: 'Luminosa, junto a la cocina.' },
      { id: 'balcon', name: 'Balcón', kind: 'exterior', x: 1.0, z: -1.0, w: 3.0, d: 1.0, note: 'Acceso desde el salón.' },
    ],
    openings: [
      { axis: 'x', at: 0, from: 1.6, to: 2.6, type: 'balcony' },
      { axis: 'x', at: 0, from: 3.2, to: 4.7, type: 'window' },
      { axis: 'x', at: 0, from: 6.2, to: 7.6, type: 'window' },
      { axis: 'x', at: 0, from: 9.4, to: 10.8, type: 'window' },
      { axis: 'z', at: 11.8, from: 1.4, to: 2.8, type: 'window' },
      { axis: 'x', at: 4.2, from: 3.4, to: 4.6, type: 'door' },
      { axis: 'x', at: 4.2, from: 6.0, to: 6.8, type: 'door' },
      { axis: 'x', at: 4.2, from: 8.5, to: 9.3, type: 'door' },
      { axis: 'x', at: 4.2, from: 9.9, to: 10.6, type: 'door' },
      { axis: 'z', at: 0, from: 4.35, to: 5.25, type: 'door' },
      { axis: 'x', at: 5.4, from: 0.8, to: 1.6, type: 'door' },
      { axis: 'x', at: 5.4, from: 3.0, to: 3.8, type: 'door' },
      { axis: 'x', at: 5.4, from: 5.6, to: 6.3, type: 'door' },
      { axis: 'x', at: 5.4, from: 7.9, to: 8.7, type: 'door' },
      { axis: 'z', at: 9.4, from: 7.1, to: 7.9, type: 'door' },
      { axis: 'z', at: 11.8, from: 4.7, to: 5.6, type: 'window' },
      { axis: 'x', at: 8.8, from: 0.6, to: 1.8, type: 'window' },
      { axis: 'x', at: 8.8, from: 3.4, to: 4.6, type: 'window' },
      { axis: 'x', at: 8.8, from: 5.7, to: 6.5, type: 'window' },
      { axis: 'x', at: 8.8, from: 7.6, to: 8.9, type: 'window' },
      { axis: 'x', at: 8.8, from: 9.6, to: 11.6, type: 'window' },
      { axis: 'z', at: 11.8, from: 7.0, to: 8.6, type: 'window' },
    ],
  },
  finish: {
    floor: { base: '#bb7a3f', dark: '#6c3f1c', plank: 0.19, label: 'Laminado' },
    wall: '#f0e0b9',
    ceiling: '#faf6ec',
    bathWall: { base: '#c2a17f', w: 0.25, h: 0.5 },
    bathFloor: { base: '#cdbb9f', w: 0.4, h: 0.4 },
    kitchenFloor: { base: '#a8262c', w: 0.33, h: 0.33 },
    kitchenFront: '#f7f7f4',
    counter: 'madera',
    splash: { base: '#f2f1ed', w: 0.2, h: 0.3 },
    door: '#f6f5f1',
    frame: '#f6f5f1',
    doorGrooves: true,
    skirting: { color: '#f6f5f1', h: 0.08 },
    cornice: true,
    radiators: true,
    windowFrame: '#efeeea',
    sofa: '#b98840',
    sofaCloth: 'terciopelo',
    woods: { light: '#ffeeda', dark: '#9b4f2b' },
    vanityWood: '#5b4a3c',
    facade: '#b65a43',
    neighbours: ['#b65a43', '#c98a6a', '#dccbb0', '#a9533f'],
    accents: ['#b8302f', '#d4a03a', '#efe6d4', '#3b4048'],
  },
  hingeTo: ['x:4.2:9.9'],
  items: [
    // Salón
    { t: 'tvUnit', x: 5.19, z: 2.1, r: -90, w: 1.6, s: 'blanco' },
    { t: 'wallShelf', x: 5.33, z: 2.1, r: -90, w: 1.1, y: 1.62 },
    { t: 'sofa', x: 1.9, z: 2.1, r: 90, w: 2.6, v: 'chaise' },
    { t: 'rug', x: 3.0, z: 2.3, w: 2.6, d: 2.1, v: 'borde' },
    { t: 'coffeeTable', x: 3.3, z: 2.4, w: 0.55, d: 0.9, s: 'blanca' },
    { t: 'pouf', x: 2.85, z: 3.5 },
    { t: 'diningRect', x: 3.95, z: 0.98, w: 1.4, d: 0.85, s: 'blanca' },
    { t: 'pendant', x: 3.95, z: 0.98, v: 'globo' },
    { t: 'pendant', x: 3.1, z: 2.4, v: 'globo' },
    { t: 'shelf', x: 0.2, z: 1.55, r: 90, w: 1.47, h: 1.47, s: 'cubos' },
    { t: 'sideboard', x: 1.2, z: 3.98, r: 180, w: 1.8, s: 'blanco' },
    { t: 'art', x: 0.85, z: 4.13, r: 180, w: 0.55, h: 0.7, v: 'b1', y: 1.65 },
    { t: 'art', x: 1.55, z: 4.13, r: 180, w: 0.55, h: 0.7, v: 'b5', y: 1.65 },
    { t: 'floorLamp', x: 0.6, z: 3.35 },
    { t: 'plant', x: 5.05, z: 0.38, h: 1.6, v: 'ficus' },
    { t: 'plant', x: 0.4, z: 0.4, h: 1.0, v: 'monstera' },
    // Balcón
    { t: 'bistro', x: 3.3, z: -0.5 },
    { t: 'planter', x: 1.45, z: -0.82, w: 0.8 },
    // Dormitorio 2
    { t: 'bed', x: 7.43, z: 1.95, r: -90, w: 1.4, d: 1.9, v: '#9fb0bf' },
    { t: 'nightstand', x: 8.15, z: 0.85, r: -90 },
    { t: 'nightstand', x: 8.15, z: 3.05, r: -90 },
    { t: 'wardrobe', x: 5.7, z: 2.0, r: 90, w: 2.0, h: 2.45 },
    { t: 'art', x: 8.39, z: 1.95, r: -90, w: 0.9, h: 0.65, v: 'b2', y: 1.7 },
    // Dormitorio principal
    { t: 'accentWall', x: 8.47, z: 2.1, r: 90, w: 4.08, v: '#d6a640' },
    { t: 'bed', x: 9.42, z: 1.8, r: 90, w: 1.6, d: 2.0, v: '#efe6d6', s: 'colcha' },
    { t: 'nightstand', x: 8.65, z: 0.6, r: 90, s: 'blanca' },
    { t: 'nightstand', x: 8.65, z: 3.0, r: 90, s: 'blanca' },
    { t: 'dresser', x: 11.55, z: 0.62, r: -90, w: 0.9 },
    { t: 'wardrobe', x: 11.5, z: 3.55, r: -90, w: 1.2, h: 2.45 },
    { t: 'rug', x: 9.9, z: 1.8, w: 2.2, d: 2.6, v: 'liso' },
    { t: 'art', x: 8.41, z: 1.8, r: 90, w: 1.1, h: 0.7, v: 'b3', y: 1.8 },
    // Baño en suite
    { t: 'bathtub', x: 10.55, z: 6.42, r: 180, w: 1.7 },
    { t: 'vanity', x: 9.64, z: 5.3, r: 90, w: 1.2 },
    { t: 'toilet', x: 11.45, z: 5.45, r: -90 },
    // Pasillo
    { t: 'console', x: 1.7, z: 4.37, r: 0, w: 1.1 },
    { t: 'rug', x: 4.6, z: 4.8, w: 5.0, d: 0.8, v: 'runner' },
    { t: 'art', x: 4.5, z: 5.38, r: 180, w: 0.8, h: 1.0, v: 'b4', y: 1.5 },
    // Dormitorio 3
    { t: 'bed', x: 4.25, z: 7.3, r: -90, w: 1.35, d: 1.9, v: '#b8a38b' },
    { t: 'nightstand', x: 4.95, z: 6.25, r: -90 },
    { t: 'wardrobe', x: 4.55, z: 5.7, r: 0, w: 1.3, h: 2.45 },
    { t: 'desk', x: 2.95, z: 8.52, r: 180, w: 1.1 },
    // Dormitorio 4
    { t: 'bed', x: 0.96, z: 7.9, r: 90, w: 0.9, d: 1.9, v: '#c2a98f' },
    { t: 'desk', x: 2.12, z: 6.6, r: -90, w: 1.1 },
    { t: 'shelf', x: 0.16, z: 6.15, r: 90, w: 0.8, h: 1.8 },
    // Baño 2
    { t: 'vanity', x: 5.44, z: 6.8, r: 90, w: 0.8 },
    { t: 'toilet', x: 5.55, z: 7.95, r: 90 },
    { t: 'shower', x: 6.6, z: 8.05, r: -90, w: 1.3, d: 0.8 },
    { t: 'towelRail', x: 6.98, z: 6.3, r: -90 },
    // Cocina en L y galería
    { t: 'fridge', x: 7.32, z: 5.83, r: 90 },
    { t: 'kitchen', x: 7.31, z: 7.46, r: 90, w: 2.56, v: 'hob' },
    { t: 'kitchen', x: 8.5, z: 8.49, r: 180, w: 1.68, v: 'sink' },
    { t: 'washer', x: 10.4, z: 8.45, r: 180 },
    { t: 'washer', x: 11.05, z: 8.45, r: 180 },
    { t: 'plant', x: 11.45, z: 7.2, h: 0.8, v: 'monstera' },
  ],
  spawn: { x: 4.0, z: 3.45, yaw: 0.75 },
  views: {
    salon: { x: 4.2, z: 3.5, yaw: 0.75 },
    balcon: { x: 2.4, z: -0.45, yaw: -0.2 },
    dorm2: { x: 6.4, z: 3.6, yaw: -0.75 },
    principal: { x: 9.05, z: 3.65, yaw: 0.45 },
    suite: { x: 10.25, z: 4.7, yaw: Math.PI - 0.3 },
    pasillo: { x: 0.8, z: 4.8, yaw: -Math.PI / 2 },
    dorm4: { x: 1.2, z: 5.8, yaw: 2.6 },
    dorm3: { x: 3.4, z: 5.85, yaw: -2.55 },
    bano: { x: 5.95, z: 5.8, yaw: Math.PI - 0.2 },
    cocina: { x: 8.65, z: 5.85, yaw: 2.4 },
    galeria: { x: 9.85, z: 7.25, yaw: -2.3 },
  },
};

export const WALK_TOURS: Record<string, WalkTour> = { [SALMERON.ref]: SALMERON, [CADENA.ref]: CADENA };
