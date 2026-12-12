import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import snapshot from "../data/catalogue.snapshot.json";
import { filterProductList, groupBySilhouette } from "./catalogue";

function model(data) {
  const products = data.products;
  const silhouettes = data.silhouettes ?? snapshot.silhouettes ?? [];
  const bySku = new Map(products.map((p) => [p.sku, p]));
  return {
    products,
    silhouettes,
    capturedAt: data.capturedAt,
    freshness: data.live?.freshness ?? "owner-inventory",
    getProduct: (sku) => bySku.get(String(sku)),
    getSilhouetteVariants: (slug) => products.filter((p) => p.silhouetteSlug === slug),
    filterProducts: (options = {}) => filterProductList(products, options),
    groupBySilhouette: (list = products) => groupBySilhouette(list),
  };
}

const CatalogueContext = createContext({
  ...model(snapshot),
  acceptCatalogue: () => {},
  refresh: async () => {},
});

export function CatalogueProvider({ children }) {
  const [data, setData] = useState(snapshot);

  const acceptCatalogue = useCallback((next) => {
    if (
      !Array.isArray(next?.products) ||
      next.products.length !== snapshot.products.length ||
      !next.products.every((p) => typeof p.sku === "string" && Number.isSafeInteger(p.usdCents) && Number.isSafeInteger(p.stock))
    ) {
      return;
    }
    setData(next);
  }, []);

  const refresh = useCallback(
    async (signal) => {
      try {
        const response = await fetch("/api/catalogue", { signal, headers: { Accept: "application/json" } });
        if (response.ok) acceptCatalogue(await response.json());
      } catch {
        /* Keep committed snapshot offline; reservation always validates against D1 on the server. */
      }
    },
    [acceptCatalogue],
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) refresh(controller.signal);
    });
    const visible = () => {
      if (!document.hidden) refresh(controller.signal);
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", visible);
    };
  }, [refresh]);

  const value = useMemo(() => ({ ...model(data), acceptCatalogue, refresh }), [data, acceptCatalogue, refresh]);
  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}

export const useCatalogue = () => useContext(CatalogueContext);
