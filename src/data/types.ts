/**
 * Modelo de inmueble de la web. Contrato estable para la integración futura con el CRM del cliente:
 * cualquier adaptador (feed, API del CRM, export) debe producir exactamente esta forma.
 * Hoy lo genera scripts/build-catalog.mjs a partir del inventario público de lacasa.net.
 */
export type Operation = 'venta' | 'alquiler';
export type Status = 'disponible' | 'reservado';
export type PropertyType = 'piso' | 'apartamento' | 'duplex' | 'planta-baja' | 'chalet' | 'casa' | 'local' | 'terreno';
export type Feature = 'terraza' | 'balcon' | 'garaje' | 'ascensor' | 'jardin' | 'piscina' | 'mascotas';
export type Tag = 'obra-nueva' | 'a-reformar' | 'reformado' | 'exclusiva';

export interface PropertyImage {
  /** Original (≈1600 px) */
  full: string;
  /** Versión optimizada del portal (≈1140 px) */
  large: string;
}

export interface VirtualTour {
  provider: 'floorfy' | 'matterport' | 'kuula' | 'otro';
  url: string;
  /** Quién autorizó su uso en la web (obligatorio para publicar) */
  authorizedBy?: string;
}

export interface Property {
  id: string;
  ref: string;
  slug: string;
  operation: Operation;
  status: Status;
  type: PropertyType;
  typeLabel: string;
  title: string;
  subtitle: string | null;
  /** Euros (venta) o euros/mes (alquiler); null = consultar */
  price: number | null;
  /** m² construidos publicados */
  area: number | null;
  beds: number;
  baths: number;
  year: number | null;
  publishedAt: string | null;
  features: Feature[];
  tags: Tag[];
  details: { floor: string | null; windows: string | null; balconies: number | null; parking: number | null };
  energy: { rating: string; consumption: number | null; emissions: number | null } | null;
  description: string[];
  location: {
    municipality: string;
    province: string;
    zone: string | null;
    /** Centro de una celda de ~500 m: ubicación aproximada, nunca la exacta */
    lat: number | null;
    lng: number | null;
    approxRadiusM: number;
  };
  images: PropertyImage[];
  tour?: VirtualTour;
  source: { portal: string; url: string; capturedAt: string };
}
