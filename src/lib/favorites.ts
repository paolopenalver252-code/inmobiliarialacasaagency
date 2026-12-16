import { useSyncExternalStore } from 'react';
import { track } from './analytics';

/** Favoritos en el navegador (localStorage). Preparado para sincronizar con el área de usuarios del grupo. */
const KEY = 'lca:favoritos';
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    cache = [];
  }
  return cache!;
}
function write(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* modo privado: se mantiene en memoria */
  }
  listeners.forEach((l) => l());
}

export function toggleFavorite(id: string) {
  const cur = read();
  const on = !cur.includes(id);
  write(on ? [...cur, id] : cur.filter((x) => x !== id));
  track(on ? 'favorite_add' : 'favorite_remove', { ref: id });
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && ((cache = null), cb());
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
};
const EMPTY: string[] = [];
export const useFavorites = () => useSyncExternalStore(subscribe, read, () => EMPTY);
