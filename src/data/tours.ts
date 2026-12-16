import type { VirtualTour } from './types';

/**
 * Visitas virtuales 3D existentes de la oficina (Floorfy u otro proveedor), por referencia.
 *
 * Estado (16/12/2026): el grupo La Casa Agency trabaja con Floorfy (anuncio de colaboración en
 * blog.floorfy.com), pero los anuncios actuales de Punto Mantería en lacasa.net no incrustan ningún
 * tour y en idealista solo publican vídeo y plano. Por eso esta tabla está vacía: la oficina debe
 * facilitar las URL de sus tours y autorizar su uso.
 *
 * Formatos admitidos (ver src/lib/tours.ts): https://floorfy.com/tour/<id>, https://my.matterport.com/show/?m=<id>,
 * https://kuula.co/share/<id>. Ejemplo:
 *   LCVA44363: { provider: 'floorfy', url: 'https://floorfy.com/tour/000000', authorizedBy: 'Oficina Punto Mantería' },
 */
export const TOURS: Record<string, VirtualTour> = {};

/**
 * Recorrido público de muestra que Floorfy incrusta en su propia portada (floorfy.com). Solo se usa
 * en el laboratorio de experiencias y en la vista previa de maquetación (?preview-tour=1), siempre
 * rotulado como muestra del proveedor: NO corresponde a ningún inmueble de la oficina.
 */
export const FLOORFY_SAMPLE: VirtualTour = { provider: 'floorfy', url: 'https://floorfy.com/tour/968874' };
