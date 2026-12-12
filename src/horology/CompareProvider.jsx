import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "tenpast.compare.v1";
const LEGACY_STORAGE_KEY = "future-atelier.compare.v1";
const MAX_COMPARE = 3;

function loadStored() {
  if (typeof window === "undefined") return [];
  try {
    const current = window.localStorage.getItem(STORAGE_KEY);
    const raw = current !== null ? current : window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (current === null && raw !== null) {
      window.localStorage.setItem(STORAGE_KEY, raw);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string").slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

const CompareContext = createContext({
  skus: [],
  max: MAX_COMPARE,
  toggleCompare: () => {},
  removeCompare: () => {},
  clearCompare: () => {},
  isCompared: () => false,
  canAdd: true,
});

export function CompareProvider({ children }) {
  // Always start empty to match prerendered SSR HTML identically, then hydrate saved picks after mount.
  const [skus, setSkus] = useState([]);
  const hydrated = useRef(false);

  useEffect(() => {
    const saved = loadStored();
    hydrated.current = true;
    if (saved.length) {
      queueMicrotask(() => setSkus(saved));
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(skus));
    } catch {
      /* Ignore storage quota errors */
    }
  }, [skus]);

  const toggleCompare = useCallback((sku) => {
    const id = String(sku);
    hydrated.current = true;
    setSkus((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_COMPARE) return [...current.slice(1), id];
      return [...current, id];
    });
  }, []);

  const removeCompare = useCallback((sku) => {
    const id = String(sku);
    hydrated.current = true;
    setSkus((current) => current.filter((item) => item !== id));
  }, []);

  const clearCompare = useCallback(() => {
    hydrated.current = true;
    setSkus([]);
  }, []);

  const value = useMemo(
    () => ({
      skus,
      max: MAX_COMPARE,
      toggleCompare,
      removeCompare,
      clearCompare,
      isCompared: (sku) => skus.includes(String(sku)),
      canAdd: skus.length < MAX_COMPARE,
    }),
    [skus, toggleCompare, removeCompare, clearCompare],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export const useCompare = () => useContext(CompareContext);
