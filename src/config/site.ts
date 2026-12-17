/**
 * Datos de la oficina. Solo datos verificados (brief de Potenaris + lacasa.net, 16/12/2026).
 * Lo pendiente de confirmar por el cliente se marca como tal y no se muestra como dato.
 */
export const SITE = {
  brand: 'La Casa Agency',
  office: 'Punto Mantería',
  legalName: 'Punto Mantería S.L.',
  address: { street: 'Calle Mantería, 1', postalCode: '47004', city: 'Valladolid', region: 'Castilla y León' },
  /** Teléfono comercial (brief) */
  phone: '622 43 36 04',
  phoneHref: 'tel:+34622433604',
  /** Teléfono fijo publicado en la ficha de la oficina en lacasa.net */
  landline: '983 09 34 23',
  landlineHref: 'tel:+34983093423',
  /** Pendiente: confirmar que el número comercial tiene WhatsApp Business */
  whatsapp: '34622433604',
  email: '47004a@lacasa.net',
  /** Oficina (dirección pública de la empresa) */
  geo: { lat: 41.64879, lng: -4.72413 }, // Calle Mantería 1 (OpenStreetMap)
  hours: null as string | null, // no publicado en lacasa.net: pendiente del cliente
  links: {
    office: 'https://www.lacasa.net/inmobiliarias/176-punto-manteria-s-l',
    group: 'https://www.lacasa.net/',
    company: 'https://www.lacasa.net/empresa',
    blog: 'https://www.lacasa.net/blog/',
    magazine: 'https://www.lacasa.net/revista/valladolid',
    users: 'https://www.lacasa.net/acceso-usuario',
    directPurchase: 'https://www.lacasa.net/building-properties/',
    sell: 'https://www.lacasa.net/vender-piso',
    finance: 'https://www.finanzate.com/',
    idealista: 'https://www.idealista.com/pro/la-casa-agency-47004/',
    instagram: 'https://www.instagram.com/lacasa_agency',
    facebook: 'https://www.facebook.com/lacasaagencyES',
    linkedin: 'https://www.linkedin.com/company/la-casa-agency/',
    privacy: 'https://www.lacasa.net/politica-de-privacidad',
    legal: 'https://www.lacasa.net/aviso-legal',
  },
} as const;

export const waLink = (text: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

/** Créditos de fotografía (licencia Unsplash) */
export const PHOTO_CREDITS = [
  { what: 'Plaza Mayor de Valladolid (portada)', author: 'Fernando Santander', url: 'https://unsplash.com/@pucelano' },
  { what: 'Vista aérea de Valladolid', author: 'Fernando Santander', url: 'https://unsplash.com/@pucelano' },
  { what: 'Llaves en un recibidor (Personal Shopper)', author: 'Jakub Żerdzicki', url: 'https://unsplash.com/es/fotos/sosteniendo-las-llaves-de-la-casa-frente-a-la-entrada-bqUZEAeWuok' },
];
