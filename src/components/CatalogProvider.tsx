"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { Product } from "@/lib/products/types";

const CatalogContext = createContext<{ products: Product[]; loading: boolean; error: string; reload: () => void } | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let controller: AbortController | null = null;
    async function load() {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      try {
        const response = await fetch("/api/urunler", { cache: "no-store", signal: current.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Eğitimler yüklenemedi.");
        if (!current.signal.aborted) { setProducts(body.products); setError(""); }
      } catch (error) {
        if (!current.signal.aborted) setError(error instanceof Error ? error.message : "Eğitimler yüklenemedi.");
      } finally { if (!current.signal.aborted) setLoading(false); }
    }
    void load();
    window.addEventListener("focus", load);
    window.addEventListener("aog:catalog-refresh", load);
    return () => { controller?.abort(); window.removeEventListener("focus", load); window.removeEventListener("aog:catalog-refresh", load); };
  }, [pathname]);
  function reload() { setLoading(true); window.dispatchEvent(new Event("aog:catalog-refresh")); }
  return <CatalogContext.Provider value={{ products, loading, error, reload }}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("CatalogProvider gerekli.");
  return catalog;
}
