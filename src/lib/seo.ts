import { useEffect } from 'react';
import { SITE } from '../config/site';

/**
 * Metadatos por ruta (SPA). En build, scripts/postbuild-seo.mjs genera además HTML estático por
 * inmueble con título, descripción, Open Graph y JSON-LD. DEMO PRIVADA: noindex en todo.
 */
export function useSeo({ title, description, jsonLd }: { title: string; description?: string; jsonLd?: object }) {
  useEffect(() => {
    document.title = title.includes(SITE.brand) ? title : `${title} · ${SITE.brand} Valladolid`;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    let script: HTMLScriptElement | null = null;
    if (jsonLd) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.route = '1';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => script?.remove();
  }, [title, description, jsonLd]);
}

export const AGENCY_LD = {
  '@context': 'https://schema.org',
  '@type': 'RealEstateAgent',
  name: `${SITE.brand} · ${SITE.office}`,
  legalName: SITE.legalName,
  telephone: '+34 622 43 36 04',
  email: SITE.email,
  address: { '@type': 'PostalAddress', streetAddress: SITE.address.street, postalCode: SITE.address.postalCode, addressLocality: SITE.address.city, addressRegion: SITE.address.region, addressCountry: 'ES' },
  geo: { '@type': 'GeoCoordinates', latitude: SITE.geo.lat, longitude: SITE.geo.lng },
  areaServed: ['Valladolid', 'Simancas', 'La Cistérniga', 'Cigales', 'Fuensaldaña'],
  parentOrganization: { '@type': 'Organization', name: 'La Casa Agency', url: SITE.links.group },
};
