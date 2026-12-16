import raw from './catalog.json';
import { TOURS } from './tours';
import type { Property } from './types';

/**
 * Fuente de datos centralizada. Para conectar el CRM basta con sustituir este módulo por un
 * adaptador asíncrono que devuelva Property[] (la interfaz pública no cambia).
 */
export const CATALOG_DATE = raw.generatedAt;
export const PROPERTIES: Property[] = (raw.properties as unknown as Property[]).map((p) => (TOURS[p.ref] ? { ...p, tour: TOURS[p.ref] } : p));
export const BY_SLUG = new Map(PROPERTIES.map((p) => [p.slug, p]));
export const BY_REF = new Map(PROPERTIES.map((p) => [p.ref.toUpperCase(), p]));
export const propertyPath = (p: Property) => `/inmueble/${p.slug}`;
