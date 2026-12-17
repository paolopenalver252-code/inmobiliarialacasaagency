/**
 * Contenido de confianza VERIFICADO (lacasa.net, 16/12/2026). Cada bloque indica su fuente.
 * Nada de lo que aquí aparece es inventado; lo pendiente se marca como tal en la interfaz.
 */
import { SITE } from '../config/site';

/** Reseñas publicadas en la ficha oficial de la oficina (extractos literales; «…» = recorte) */
export const REVIEWS_SOURCE = SITE.links.office;
export const REVIEWS = [
  { author: 'Januel Yoel Torres', text: 'Muy buena experiencia con Javier. Fue amable, profesional y atento en todo momento al enseñarme el inmueble. Resolvió todas mis dudas y me transmitió confianza durante el proceso.' },
  { author: 'Carlos Olmedo', text: 'Quiero expresar mi más sincero agradecimiento a Javier por su gran profesionalidad y dedicación durante todo el proceso de venta de mi piso. […] hicieron que todo fuera mucho más fácil y rápido de lo esperado.' },
  { author: 'Anil Shrestha', text: 'Quiero destacar la excelente atención recibida en La Casa Agency Valladolid – Punto Mantería, especialmente por parte de Alejandro. Desde el primer momento fue muy profesional, cercano y siempre dispuesto a ayudar.' },
  { author: 'Esther Garcia Garcia', text: '[…] Fue muy amable, cercano y profesional en todo momento. Nos explicó todo con claridad, resolvió nuestras dudas sin problema y nos hizo sentir muy cómodos durante las visitas.' },
  { author: 'Brian Colina', text: '[…] Me sentí acompañado en cada paso del proceso y me transmitieron mucha seguridad. Si buscas un trato humano y honesto, este es el lugar' },
];

export type ServiceScope = 'oficina' | 'grupo';
export interface Service {
  id: string;
  title: string;
  text: string;
  scope: ServiceScope;
  /** Dónde se ha verificado */
  source: string;
  href?: string;
  cta?: string;
}

/**
 * «oficina»: confirmado en la ficha o en los anuncios de Punto Mantería.
 * «grupo»: lo ofrece La Casa Agency como red; la oficina debe confirmar cómo lo presta en Valladolid.
 */
export const SERVICES: Service[] = [
  { id: 'compraventa', title: 'Compraventa', text: 'Comercialización de pisos, casas, locales y terrenos en Valladolid y provincia: publicación, visitas, negociación y acompañamiento hasta la firma.', scope: 'oficina', source: 'Inventario publicado por la oficina', href: '/comprar', cta: 'Ver inmuebles en venta' },
  { id: 'alquiler', title: 'Alquiler', text: 'Viviendas en alquiler en Valladolid y búsqueda de inquilinos para propietarios.', scope: 'oficina', source: 'Anuncios de alquiler de la oficina', href: '/alquilar', cta: 'Ver alquileres' },
  { id: 'valoracion', title: 'Valoración gratuita', text: 'Estimación del precio de venta de tu vivienda con datos de la zona, sin compromiso.', scope: 'oficina', source: 'Anuncios de la oficina («valoraciones gratuitas»)', href: '/vender#valoracion', cta: 'Pedir valoración' },
  { id: 'financiacion', title: 'Financiación hipotecaria', text: 'Departamento financiero con convenio con más de 16 entidades bancarias para estudiar tu hipoteca, en colaboración con Finanzate, el socio financiero del grupo.', scope: 'oficina', source: 'Anuncios de la oficina y lacasa.net', href: '#simulador', cta: 'Simular cuota' },
  { id: 'reformas', title: 'Reformas', text: 'El grupo ofrece reformas para vender o entrar a vivir. Presupuesto y alcance a confirmar con la oficina.', scope: 'grupo', source: 'lacasa.net/vender-piso', href: '/experiencias#reformas', cta: 'Ver simulador de acabados' },
  { id: 'patrimonio', title: 'Gestión patrimonial', text: 'Gestión del patrimonio inmobiliario de propietarios e inversores a través del grupo.', scope: 'grupo', source: 'lacasa.net/vender-piso', href: '/contacto?asunto=patrimonio', cta: 'Consultar' },
  { id: 'compra-directa', title: 'Compra directa', text: 'La Casa Agency compra viviendas al contado o adelanta el dinero mientras se venden. Es una operación del grupo, distinta de la intermediación de la oficina.', scope: 'grupo', source: 'lacasa.net/building-properties', href: '/vender#compra-directa', cta: 'Cómo funciona' },
];

/** Datos de la red publicados por el grupo */
export const NETWORK = {
  since: 2009,
  offices: ['Madrid', 'Barcelona', 'Bilbao', 'Sevilla', 'Valladolid'],
  abroad: ['Italia', 'México'],
  agencies: 'más de 60 agencias',
  sources: [SITE.links.company, SITE.links.directPurchase],
};

/** Compra directa del grupo (lacasa.net/building-properties): opciones y proceso publicados */
export const DIRECT_PURCHASE = {
  claim: 'Compramos tu casa al contado',
  options: [
    { key: 'A', title: 'Compra directa', text: 'El grupo compra tu vivienda al contado.' },
    { key: 'B', title: 'Adelanto del dinero', text: 'Te adelantan parte del importe mientras se vende tu vivienda.' },
    { key: 'C', title: 'Venta en la red', text: 'Se comercializa en la red de agencias de La Casa Agency.' },
  ],
  response: 'Contacto en menos de 24 horas',
  source: SITE.links.directPurchase,
};

/**
 * Equipo de la oficina. VACÍO a propósito: no se publican nombres ni fotos sin la confirmación de
 * Punto Mantería. Al rellenarlo, la página Nosotros muestra las tarjetas de agente automáticamente.
 */
export interface Agent {
  name: string;
  role: string;
  /** Ruta a /public/team/… (foto autorizada) */
  photo?: string;
  specialty?: string;
}
export const TEAM: Agent[] = [];

/**
 * Nota de las reseñas en la ficha de la oficina en lacasa.net (REVIEWS_SOURCE): las 5 reseñas publicadas
 * tienen 5 de 5 estrellas. Comprobado el 17/12/2026; revisar si cambian las reseñas de la ficha.
 */
export const REVIEWS_RATING = { average: 5, max: 5, count: 5, checked: '2026-12-17' };
