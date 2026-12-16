import type { Property } from '../../data/types';
import type { Bounds } from '../../lib/search';

/** Contrato común de los adaptadores de mapa (Leaflet en demo, Google Maps con clave) */
export interface MapAdapterProps {
  items: Property[];
  /** Inmueble resaltado desde la lista (hover) */
  highlight: string | null;
  /** Inmuebles seleccionados en el mapa (marcador o grupo en la misma celda) */
  selected: string[];
  onPick: (ids: string[] | null) => void;
  /** El usuario ha movido o acercado el mapa: zona visible */
  onUserMove?: (b: Bounds) => void;
  /** Cuando cambia `key`, el mapa encuadra `bounds` o, si no hay, todos los inmuebles */
  fit: { key: string; bounds?: Bounds };
  /** Ficha: círculo de ubicación aproximada en lugar de marcadores */
  circle?: { lat: number; lng: number; radius: number };
  /** Rueda del ratón para hacer zoom (desactivada en mapas incrustados en páginas largas) */
  scrollZoom?: boolean;
  onReady?: () => void;
}
