// Potenaris: NAV-INM-001 (transparente sobre el hero de la home) + NAV-INM-002 (comercial blanca con CTA) · FOOT-INM-001
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Heart, Menu, Phone, X } from 'lucide-react';
import { SITE, waLink, PHOTO_CREDITS } from '../config/site';
import { useFavorites } from '../lib/favorites';
import { reopenConsent, setConsent, track, useConsent } from '../lib/analytics';
import { Logo } from './ui';

export const NAV = [
  { to: '/comprar', label: 'Comprar' },
  { to: '/alquilar', label: 'Alquilar' },
  { to: '/vender', label: 'Vender' },
  { to: '/servicios', label: 'Servicios' },
  { to: '/personal-shopper', label: 'Personal Shopper' },
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
];

export function DemoBar() {
  return (
    <div className="bg-ink text-[0.72rem] text-white/80">
      <div className="container-x flex h-8 items-center justify-between gap-4">
        <p className="truncate">
          <span className="font-semibold text-white">Demo privada de Potenaris</span>
          <span className="hidden sm:inline"> · Propuesta para La Casa Agency Punto Mantería. No indexada; los formularios no envían datos.</span>
        </p>
        <Link to="/experiencias" className="hidden shrink-0 font-semibold text-white underline-offset-4 hover:underline md:inline">
          Experiencias 3D
        </Link>
      </div>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const favs = useFavorites();
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  // En la home la cabecera flota transparente sobre la foto y se vuelve blanca al desplazarse
  const clear = pathname === '/' && !scrolled;
  return (
    <header
      data-clear={clear || undefined}
      className={`sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow,color] duration-300 ${clear ? 'border-white/15 bg-transparent text-white' : 'border-line/80 bg-white/92 text-ink backdrop-blur-md'} ${scrolled ? 'shadow-[0_8px_24px_-18px_rgb(22_28_40/0.35)]' : ''}`}
    >
      <div className="container-x flex h-[var(--header-h)] items-center gap-4 xl:gap-6">
        <Logo className={`h-8 w-auto transition-[filter] duration-300 lg:h-9 ${clear ? 'brightness-0 invert' : ''}`} />
        <nav aria-label="Principal" className="ml-2 hidden flex-1 xl:ml-6 items-center gap-0.5 lg:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `relative whitespace-nowrap px-2.5 py-2 text-[0.85rem] font-medium xl:px-3 xl:text-[0.875rem] tracking-[-0.005em] transition-colors ${clear ? (isActive ? 'text-white' : 'text-white/80 hover:text-white') : isActive ? 'text-brand' : 'text-ink-2 hover:text-ink'} after:absolute after:inset-x-2.5 xl:after:inset-x-3 after:bottom-0.5 after:h-px after:origin-left after:transition-transform after:duration-300 ${clear ? 'after:bg-white' : 'after:bg-brand'} ${isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <Link to="/vender#valoracion" className={`group hidden items-center gap-1 px-3 py-2 text-[0.84rem] font-semibold transition-colors xl:inline-flex ${clear ? 'text-white hover:text-white/80' : 'text-accent-600 hover:text-accent'}`}>
            Valoración gratuita <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
          </Link>
          <Link to="/favoritos" className={`relative grid size-10 place-items-center rounded-ui transition-colors ${clear ? 'text-white hover:bg-white/10' : 'text-ink-2 hover:bg-sand'}`} aria-label={`Favoritos (${favs.length})`}>
            <Heart className="size-5" />
            {favs.length > 0 && <span className="num absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.6rem] font-bold text-white">{favs.length}</span>}
          </Link>
          <a href={SITE.phoneHref} onClick={() => track('call_click', { from: 'header' })} className={`btn btn-sm hidden sm:inline-flex ${clear ? 'border border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white hover:text-ink' : 'btn-primary'}`}>
            <Phone className="size-4" /> {SITE.phone}
          </a>
          <button className={`grid size-10 place-items-center rounded-ui lg:hidden ${clear ? 'hover:bg-white/10' : 'hover:bg-sand'}`} onClick={() => setOpen(true)} aria-label="Abrir menú" aria-expanded={open}>
            <Menu className="size-5" />
          </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="fade-in absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="seq-in absolute inset-y-0 right-0 flex w-[min(86vw,360px)] flex-col bg-white text-ink">
            <div className="flex h-[var(--header-h)] items-center justify-between border-b border-line px-5">
              <Logo className="h-7 w-auto" />
              <button className="grid size-10 place-items-center rounded-ui hover:bg-sand" onClick={() => setOpen(false)} aria-label="Cerrar menú">
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex flex-col p-3" aria-label="Principal móvil">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => `border-b border-line px-2 py-3.5 text-[1rem] font-medium ${isActive ? 'text-brand' : 'text-ink'}`}>
                  {n.label}
                </NavLink>
              ))}
              <NavLink to="/experiencias" className="px-2 py-3.5 text-[1rem] font-medium text-ink">
                Experiencias 3D
              </NavLink>
            </nav>
            <div className="mt-auto grid gap-2 p-5">
              <a href={SITE.phoneHref} className="btn btn-primary" onClick={() => track('call_click', { from: 'menu' })}>
                <Phone className="size-4" /> Llamar · {SITE.phone}
              </a>
              <a href={waLink('Hola, quería información sobre un inmueble de La Casa Agency Valladolid.')} target="_blank" rel="noopener noreferrer" className="btn btn-wa" onClick={() => track('whatsapp_click', { from: 'menu' })}>
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/75">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="inline-block rounded-ui bg-white px-3 py-2">
            <img src="/brand/lacasa-logo.png" alt="La Casa Agency" width={253} height={64} className="h-8 w-auto" loading="lazy" />
          </div>
          <p className="mt-5 max-w-xs text-[0.85rem] leading-relaxed">
            Oficina Punto Mantería · {SITE.address.street}, {SITE.address.postalCode} {SITE.address.city}.
          </p>
          <p className="mt-3 text-[0.85rem]">
            <a className="text-white hover:underline" href={SITE.phoneHref}>
              {SITE.phone}
            </a>{' '}
            ·{' '}
            <a className="text-white hover:underline" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
          </p>
        </div>
        <FooterCol title="Inmuebles" links={[['/comprar', 'Comprar en Valladolid'], ['/alquilar', 'Alquilar'], ['/comprar?vista=mapa', 'Buscar en el mapa'], ['/personal-shopper', 'Personal Shopper'], ['/favoritos', 'Favoritos']]} />
        <FooterCol title="Propietarios" links={[['/vender', 'Vender mi vivienda'], ['/vender#valoracion', 'Valoración gratuita'], ['/vender#compra-directa', 'Compra directa del grupo'], ['/servicios', 'Servicios']]} />
        <FooterCol
          title="La Casa Agency"
          links={[
            [SITE.links.company, 'La empresa'],
            [SITE.links.blog, 'Blog'],
            [SITE.links.magazine, 'Revista Valladolid'],
            [SITE.links.users, 'Área de usuarios'],
          ]}
        />
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-5 text-[0.72rem] text-white/55 md:flex-row md:items-center md:justify-between">
          <p>
            © {SITE.legalName} · Franquicia de La Casa Agency.{' '}
            <a className="hover:text-white" href={SITE.links.legal} target="_blank" rel="noopener noreferrer">
              Aviso legal
            </a>{' '}
            ·{' '}
            <a className="hover:text-white" href={SITE.links.privacy} target="_blank" rel="noopener noreferrer">
              Privacidad
            </a>{' '}
            ·{' '}
            <button className="hover:text-white" onClick={reopenConsent}>
              Cookies
            </button>
          </p>
          <p>
            Fotos de portada: {PHOTO_CREDITS[0].author} (Unsplash). Inventario: anuncios públicos de lacasa.net (16/12/2026). Demo de{' '}
            <span className="text-white/80">Potenaris</span>.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-white">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[0.86rem]">
        {links.map(([href, label]) => (
          <li key={href}>
            {href.startsWith('http') ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {label}
              </a>
            ) : (
              <Link to={href} className="hover:text-white">
                {label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Aviso de cookies: sin consentimiento no hay analítica. Rechazar es tan fácil como aceptar. */
export function CookieBanner() {
  const consent = useConsent();
  if (consent) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-ui border border-line bg-white p-4 shadow-[0_12px_40px_-12px_rgb(22_28_40/0.35)] sm:inset-x-auto sm:right-4 sm:bottom-4" role="region" aria-label="Cookies">
      <p className="text-[0.82rem] leading-relaxed text-ink-2">
        Usamos almacenamiento técnico para recordar tus favoritos. Con tu permiso mediríamos, de forma anónima, qué búsquedas y contactos se usan para mejorar la web. No cargamos publicidad.
      </p>
      <div className="mt-3 flex gap-2">
        <button className="btn btn-outline btn-sm flex-1" onClick={() => setConsent(false)}>
          Solo necesarias
        </button>
        <button className="btn btn-primary btn-sm flex-1" onClick={() => setConsent(true)}>
          Aceptar medición
        </button>
      </div>
    </div>
  );
}

/** Barra fija de contacto en móvil */
export function MobileContactBar({ text = 'Hola, quería información sobre La Casa Agency Valladolid.' }: { text?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-line bg-white/97 p-2.5 backdrop-blur md:hidden" style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}>
      <a href={SITE.phoneHref} className="btn btn-primary btn-sm" onClick={() => track('call_click', { from: 'mobile-bar' })}>
        <Phone className="size-4" /> Llamar
      </a>
      <a href={waLink(text)} target="_blank" rel="noopener noreferrer" className="btn btn-wa btn-sm" onClick={() => track('whatsapp_click', { from: 'mobile-bar' })}>
        WhatsApp
      </a>
    </div>
  );
}
