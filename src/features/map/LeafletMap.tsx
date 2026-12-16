/**
 * Adaptador de mapa en MODO DEMOSTRACIÓN: Leaflet + teselas de OpenStreetMap (sin clave, sin coste,
 * con atribución). Marcadores con precio, agrupación propia y selección sincronizada con la lista.
 */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { shortPrice } from '../../lib/format';
import { clusterProperties, focusExtent, VALLADOLID } from './cluster';
import type { MapAdapterProps } from './types';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export default function LeafletMap({ items, highlight, selected, onPick, onUserMove, fit, circle, scrollZoom = true, onReady }: MapAdapterProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const programmatic = useRef(false);
  const cb = useRef({ onPick, onUserMove });
  cb.current = { onPick, onUserMove };
  const state = useRef({ items, highlight, selected });
  state.current = { items, highlight, selected };

  const render = () => {
    const m = map.current;
    const lg = layer.current;
    if (!m || !lg) return;
    lg.clearLayers();
    const { items, highlight, selected } = state.current;
    const byId = new Map(items.map((p) => [p.id, p]));
    for (const c of clusterProperties(items, m.getZoom())) {
      if (c.ids.length === 1) {
        const p = byId.get(c.ids[0])!;
        const cls = ['price-pin', p.status === 'reservado' ? 'is-reserved' : '', highlight === p.id || selected.includes(p.id) ? 'is-active' : ''].join(' ');
        const icon = L.divIcon({ className: 'lc-pin', html: `<span class="${cls}" role="button" aria-label="${esc(shortPrice(p))}, ${esc(p.title)}">${esc(shortPrice(p))}</span>`, iconSize: [0, 0] });
        L.marker([c.lat, c.lng], { icon, keyboard: true, title: p.title, zIndexOffset: highlight === p.id ? 1000 : 0, riseOnHover: true })
          .on('click', (e) => (L.DomEvent.stopPropagation(e), cb.current.onPick([p.id])))
          .addTo(lg);
      } else {
        const on = c.ids.includes(highlight ?? '') || c.ids.some((id) => selected.includes(id));
        const icon = L.divIcon({ className: 'lc-pin', html: `<span class="cluster-pin${on ? ' is-active' : ''}" aria-label="${c.ids.length} inmuebles">${c.ids.length}</span>`, iconSize: [0, 0] });
        L.marker([c.lat, c.lng], { icon, keyboard: true, title: `${c.ids.length} inmuebles`, zIndexOffset: 500 })
          .on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            const ps = c.ids.map((id) => byId.get(id)!).filter(Boolean);
            const b = L.latLngBounds(ps.map((p) => [p.location.lat!, p.location.lng!] as [number, number]));
            if (c.samePlace || m.getZoom() >= 16) cb.current.onPick(c.ids);
            else m.flyToBounds(b.pad(0.4), { maxZoom: Math.min(m.getZoom() + 3, 17), duration: 0.5 });
          })
          .addTo(lg);
      }
    }
  };

  // Creación del mapa
  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: scrollZoom, center: [VALLADOLID.lat, VALLADOLID.lng], zoom: 13, minZoom: 7, maxZoom: 18 });
    L.control.zoom({ position: 'topright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    layer.current = L.layerGroup().addTo(m);
    m.on('zoomend', render);
    m.on('moveend', () => {
      if (programmatic.current) return void (programmatic.current = false);
      const b = m.getBounds();
      cb.current.onUserMove?.({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() });
    });
    m.on('click', () => cb.current.onPick(null));
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    onReady?.();
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Encuadre: zona del filtro o extensión de los resultados
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    programmatic.current = true;
    if (circle) {
      m.setView([circle.lat, circle.lng], 15, { animate: false });
      return;
    }
    const b = fit.bounds ?? focusExtent(items);
    if (!b) return void m.setView([VALLADOLID.lat, VALLADOLID.lng], 13, { animate: false });
    const lb = L.latLngBounds([b.south, b.west], [b.north, b.east]);
    if (fit.bounds) m.fitBounds(lb, { animate: false });
    else m.fitBounds(lb.pad(0.12), { maxZoom: 15, animate: false, padding: [24, 24] });
    // Sin movimiento real Leaflet no emite moveend: liberar la marca
    setTimeout(() => (programmatic.current = false), 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit.key, circle?.lat, circle?.lng]);

  // Círculo de ubicación aproximada (ficha)
  useEffect(() => {
    const m = map.current;
    if (!m || !circle) return;
    const c = L.circle([circle.lat, circle.lng], { radius: circle.radius, color: '#1d4e9b', weight: 1.5, fillColor: '#1d4e9b', fillOpacity: 0.12 }).addTo(m);
    return () => void c.remove();
  }, [circle]);

  // Marcadores
  useEffect(render, [items, highlight, selected]);

  return <div ref={el} className="map-tiles-muted h-full w-full" />;
}
