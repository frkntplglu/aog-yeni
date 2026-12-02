"use client";

import { useSyncExternalStore } from "react";
import { useCatalog } from "@/components/CatalogProvider";
import type { Product } from "@/lib/products/types";

/**
 * Client-side cart persisted in localStorage. Programs are personal
 * services, so each product can be in the cart at most once.
 * Prices are never stored here — the server recomputes the total from
 * the catalog when payment starts.
 */
const KEY = "aog-cart";
const EMPTY: string[] = [];

let cache: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw)
      ? [...new Set(raw.filter((s): s is string => typeof s === "string" && /^[a-z0-9-]{1,120}$/.test(s)))].slice(0, 40)
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode / quota) — keep in memory only.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const cart = {
  add(slug: string) {
    const cur = read();
    if (!cur.includes(slug)) write([...cur, slug]);
  },
  remove(slug: string) {
    write(read().filter((s) => s !== slug));
  },
  clear() {
    write([]);
  },
};

export function useCart() {
  const catalog = useCatalog();
  const slugs = useSyncExternalStore(subscribe, read, () => EMPTY);
  const items = slugs.map(slug => catalog.products.find(product => product.slug === slug)).filter((p): p is Product => !!p);
  const total = items.reduce((sum, p) => sum + p.price, 0);
  const unavailableSlugs = !catalog.loading && !catalog.error ? slugs.filter(slug => !items.some(item => item.slug === slug)) : [];
  return { slugs, items, total, count: slugs.length, unavailableSlugs, loading: catalog.loading, error: catalog.error, reload: catalog.reload };
}

/** True after hydration; lets UI avoid flashing an empty cart on first paint. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
