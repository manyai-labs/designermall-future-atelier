import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import snapshot from "../data/catalogue.snapshot.json";

function model(data) {
  const products = data.products;
  const bySku = new Map(products.map(p => [p.sku, p]));
  return {
    products, capturedAt: data.capturedAt, freshness: data.live?.freshness ?? "snapshot",
    getProduct: sku => bySku.get(String(sku)),
    filterProducts: ({query = "", department = "all"} = {}) => {
      const term = query.trim().toLocaleLowerCase();
      return products.filter(p => (department === "all" || p.departmentSlug === department) &&
        (!term || [p.name,p.sku,p.brand,p.department,p.editorial].join(" ").toLocaleLowerCase().includes(term)));
    },
  };
}
const CatalogueContext = createContext({...model(snapshot), acceptCatalogue: () => {}, refresh: async () => {}});
export function CatalogueProvider({children}) {
  const [data, setData] = useState(snapshot);
  const acceptCatalogue = useCallback(next => {
    if (!Array.isArray(next?.products) || next.products.length !== snapshot.products.length ||
      !next.products.every(p => typeof p.sku === "string" && Number.isSafeInteger(p.usdCents) && Array.isArray(p.sizes))) return;
    setData(current => Date.parse(next.capturedAt) >= Date.parse(current.capturedAt) ? next : current);
  }, []);
  const refresh = useCallback(async (signal) => {
    try {
      const response = await fetch("/api/catalogue", {signal, headers: {Accept: "application/json"}});
      if (response.ok) acceptCatalogue(await response.json());
    } catch { /* Keep the last catalogue. Submission always rechecks on the server. */ }
  }, [acceptCatalogue]);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) refresh(controller.signal); });
    const interval = setInterval(() => { if (!document.hidden) refresh(controller.signal); }, 15 * 60 * 1000);
    const visible = () => { if (!document.hidden) refresh(controller.signal); };
    document.addEventListener("visibilitychange", visible);
    return () => { controller.abort(); clearInterval(interval); document.removeEventListener("visibilitychange", visible); };
  }, [refresh]);
  const value = useMemo(() => ({...model(data), acceptCatalogue, refresh}), [data, acceptCatalogue, refresh]);
  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}
export const useCatalogue = () => useContext(CatalogueContext);
