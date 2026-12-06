"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Tiny localStorage-backed list store shared across components. */
function createListStore(key: string, max = 50) {
  const listeners = new Set<() => void>();
  let cache: string[] | null = null;
  const EMPTY: string[] = [];

  const read = (): string[] => {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(key);
      cache = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      cache = [];
    }
    return cache;
  };

  const write = (next: string[]) => {
    cache = next.slice(0, max);
    try {
      localStorage.setItem(key, JSON.stringify(cache));
    } catch {
      /* storage unavailable; keep in memory */
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        l();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { read, write, subscribe, getServerSnapshot: () => EMPTY };
}

const favorites = createListStore("dk:favorites");
const recents = createListStore("dk:recents", 8);

export function useFavorites() {
  const list = useSyncExternalStore(favorites.subscribe, favorites.read, favorites.getServerSnapshot);
  const toggle = useCallback((slug: string) => {
    const cur = favorites.read();
    favorites.write(cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur]);
  }, []);
  return { favorites: list, isFavorite: (slug: string) => list.includes(slug), toggle };
}

export function useRecents() {
  return useSyncExternalStore(recents.subscribe, recents.read, recents.getServerSnapshot);
}

export function trackRecent(slug: string) {
  const cur = recents.read();
  if (cur[0] === slug) return;
  recents.write([slug, ...cur.filter((s) => s !== slug)]);
}

/** Hand a file from the universal drop zone to the next tool page. */
let pendingFile: File | null = null;
export function setPendingFile(f: File) {
  pendingFile = f;
}
export function takePendingFile(): File | null {
  const f = pendingFile;
  pendingFile = null;
  return f;
}
