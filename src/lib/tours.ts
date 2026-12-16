import type { VirtualTour } from '../data/types';

/**
 * Visores de visitas virtuales existentes. Solo se incrustan URL https de proveedores conocidos
 * (lista blanca); el iframe va aislado (sandbox) y no se carga hasta que el usuario lo pide.
 */
const PROVIDERS: { id: VirtualTour['provider']; name: string; test: RegExp; embed: (u: URL) => string }[] = [
  { id: 'floorfy', name: 'Floorfy', test: /^(www\.)?floorfy\.com$/, embed: (u) => (u.pathname.startsWith('/tour/') ? `${u.origin}${u.pathname}?sound=no&load=true` : '') },
  { id: 'matterport', name: 'Matterport', test: /^my\.matterport\.com$/, embed: (u) => (u.searchParams.get('m') ? `https://my.matterport.com/show/?m=${encodeURIComponent(u.searchParams.get('m')!)}&play=1&qs=1` : '') },
  { id: 'kuula', name: 'Kuula', test: /^(www\.)?kuula\.co$/, embed: (u) => (/^\/(share|post)\//.test(u.pathname) ? `https://kuula.co${u.pathname.replace('/post/', '/share/')}?fs=1&vr=1&thumbs=1&info=0&logo=-1` : '') },
];

export function resolveTour(url: string): { embed: string; provider: string } | null {
  try {
    const u = new URL(url.trim());
    if (u.protocol !== 'https:') return null;
    const p = PROVIDERS.find((x) => x.test.test(u.hostname));
    const embed = p?.embed(u);
    return p && embed ? { embed, provider: p.name } : null;
  } catch {
    return null;
  }
}
