# La Casa Agency · Punto Mantería (Valladolid) — demo privada de Potenaris

Propuesta comercial para la oficina de La Casa Agency en Calle Mantería, 1 (Valladolid). **Demo privada y no indexada**: `noindex` en el HTML, cabecera `X-Robots-Tag` (vercel.json) y `robots.txt` con `Disallow: /`. Los formularios no envían datos.

## Ejecutar

```bash
npm install
npm run dev        # http://localhost:5180
npm test           # 26 tests (hipoteca y búsqueda en lenguaje natural)
npm run build      # tsc + vite build → dist/
npm run preview    # http://localhost:5181
npm run data       # regenera src/data/catalog.json desde data-src/
```

Sin `.env` todo funciona en **modo demostración**: mapa OpenStreetMap, búsqueda por texto con reglas locales y formularios simulados. Variables en `.env.example`.

## Stack

Vite 8 · React 19 · TypeScript estricto · Tailwind v4 (tokens en `src/styles/index.css`) · react-router 7 · lucide-react · Leaflet (demo) / Google Maps (con clave) · three.js en vanilla (carga diferida) · `@anthropic-ai/sdk` solo en servidor.

Marca: azul corporativo `#1d4e9b`, azul web `#0057a2`, naranja de acción `#eb6e00`, Montserrat y el logotipo original (`public/brand/`).

## Componentes Potenaris usados

| ID | Dónde |
|---|---|
| HERO-INM-003 | `src/pages/HomePage.tsx`: hero a pantalla completa con el buscador como protagonista |
| BUS-INM-003 | `src/features/search/HeroSearch.tsx` y `src/lib/search.ts` (lógica de MyM adaptada) |
| NAV-INM-002 · FOOT-INM-001 | `src/components/layout.tsx` |
| TAR-INM-002 | `src/components/PropertyCard.tsx` |
| CAT-INM-001 | `src/pages/CatalogPage.tsx` y `src/features/catalog/Filters.tsx` |
| FIC-INM-002 | `src/pages/PropertyPage.tsx` y `src/features/property/Gallery.tsx` |
| HIP-INM-001 | `src/features/mortgage/MortgageSimulator.tsx` y `src/lib/mortgage.ts` (Potenaris-Code, sin cambios) |
| SER-INM | `src/pages/ServicesPage.tsx`: servicios de la oficina y del grupo, por separado |

Nuevos en este proyecto (candidatos a la biblioteca):
- **Mapa con adaptadores**: `src/features/map/`. Contrato común `MapAdapterProps`, agrupación propia (`cluster.ts`) y adaptadores Leaflet y Google.
- **Contrato de IA**: `src/lib/aiContract.ts` y `server/ai-search.ts`. Esquema JSON limitado al vocabulario real del catálogo.
- **Plano 3D**: `src/three/floorplan*.ts` y `FloorPlan3D.tsx`. Plano descrito como datos, con alternativa SVG.
- **Simulador de reformas**: `src/three/reform*.ts`. Render doble con scissor y alternativa SVG.
- **Visor de tours**: `src/features/tours/TourViewer.tsx`. Floorfy, Matterport o Kuula en un iframe aislado, con pantalla completa.
- **Recorridos 3D ilustrativos** (solo LCVA46245 y LCVA44363): `src/three/walk/`. Primera persona con colisiones, rutas por puertas, joystick táctil, minimapa y pantalla completa; materiales, texturas y mobiliario generados por código (sin descargas). Distribución recreada a partir del anuncio y rotulada como demostración: no son planos reales. Ajuste automático de calidad (AO, resolución, lámparas) según la gráfica.

## Datos

- `src/data/catalog.json`: 39 anuncios publicados por la oficina en lacasa.net, exportados el 16/12/2026 con `scripts/build-catalog.mjs`. Tipado en `src/data/types.ts` y punto único de acceso en `src/data/catalog.ts`, listo para cambiarlo por el CRM.
- Ubicaciones **aproximadas**: celdas de unos 500 m; la ficha muestra un círculo de unos 450 m. No se publica ningún portal exacto.
- `src/data/content.ts`: reseñas literales de la ficha oficial de la oficina en lacasa.net, servicios con su fuente y datos de la red.
- `src/data/tours.ts`: hoy está vacío, porque ningún anuncio de la oficina tiene tour. Para añadir uno: `TOURS['LCVA12345'] = { url: 'https://floorfy.com/tour/…' }`. La ficha y la tarjeta muestran el acceso automáticamente.

## Integraciones que necesitan credenciales o autorización

| Integración | Variable / acción | Sin ella |
|---|---|---|
| Google Maps | `VITE_GOOGLE_MAPS_API_KEY` (clave restringida por referrer), `VITE_GOOGLE_MAPS_MAP_ID` (vista 3D inclinada) | OpenStreetMap, modo demostración |
| Autocompletado Places | `VITE_GOOGLE_PLACES_ENABLED=true` (se factura aparte) | Buscador de barrios del catálogo |
| Búsqueda con IA | `AI_SEARCH_PROVIDER=claude` + `ANTHROPIC_API_KEY` en el servidor; límites `AI_SEARCH_DAILY_*` | Reglas locales, marcadas como «Reglas locales» |
| CRM y envío de formularios | Endpoint y credenciales del CRM de la oficina | Éxito simulado: «no se ha enviado ningún dato» |
| Analítica | Contenedor GTM/GA4 del cliente (no se carga en la demo) | Con consentimiento, los eventos van a `window.dataLayer`; sin él no se registra nada |
| Tours virtuales | URL de Floorfy de cada inmueble, con autorización | Muestra pública de Floorfy, rotulada como tal |

## Pendiente de la oficina

- Autorización para usar el inventario y las fotos de lacasa.net en la web final.
- Nombres y fotos del equipo de Valladolid (la página Nosotros los marca como pendientes).
- Horario de atención (la ficha oficial no lo publica).
- Confirmar el número de WhatsApp Business (se usa el comercial 622 43 36 04).
- Planos reales y certificados completos (hoy solo se muestra la calificación publicada).

## Fuentes y créditos

- Inventario, reseñas y servicios: lacasa.net (ficha de la oficina 176 y anuncios) y web corporativa.
- Colaboración con Floorfy: blog.floorfy.com, anuncio de la alianza con La Casa Agency.
- Fotos de Valladolid: Fernando Santander en Unsplash (licencia Unsplash), con crédito en la página.

## Pruebas rápidas

- `/inmueble/<slug>?preview-tour=1` muestra la muestra de Floorfy en una ficha; `?tour=1` la abre directamente.
- `/experiencias?3d=off` fuerza las alternativas estáticas sin WebGL.
