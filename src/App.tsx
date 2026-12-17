import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CookieBanner, DemoBar, Footer, Header } from './components/layout';
import { useRevealObserver } from './components/ui';
import HomePage from './pages/HomePage';

const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const PropertyPage = lazy(() => import('./pages/PropertyPage'));
const SellPage = lazy(() => import('./pages/SellPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const ExperiencesPage = lazy(() => import('./pages/ExperiencesPage'));
const PersonalShopperPage = lazy(() => import('./pages/PersonalShopperPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

/** Al cambiar de página se vuelve arriba (salvo anclas y cambios de filtros en la misma ruta) */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 60);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function PageFallback() {
  return <div className="min-h-[70svh]" aria-busy="true" />;
}

export default function App() {
  const { pathname } = useLocation();
  useRevealObserver(pathname);
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:px-4 focus:py-2">
        Saltar al contenido
      </a>
      <DemoBar />
      <Header />
      <ScrollManager />
      <main id="contenido" className="flex-1">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/comprar" element={<CatalogPage op="venta" />} />
            <Route path="/alquilar" element={<CatalogPage op="alquiler" />} />
            <Route path="/inmueble/:slug" element={<PropertyPage />} />
            <Route path="/vender" element={<SellPage />} />
            <Route path="/servicios" element={<ServicesPage />} />
            <Route path="/nosotros" element={<AboutPage />} />
            <Route path="/contacto" element={<ContactPage />} />
            <Route path="/favoritos" element={<FavoritesPage />} />
            <Route path="/experiencias" element={<ExperiencesPage />} />
            <Route path="/personal-shopper" element={<PersonalShopperPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <CookieBanner />
    </div>
  );
}
