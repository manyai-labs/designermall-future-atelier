import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { CART_STORAGE_KEY, LEGACY_CART_STORAGE_KEY, cartReducer, getCartCount, getCartLines, getCartTotals, initialCartState, availableQuantity } from "./cart";
import { useCatalogue } from "../catalogue/LiveCatalogue";
const CartContext = createContext(null);
export function CartProvider({ children }) {
  const {getProduct} = useCatalogue();
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    // Restore after the server-rendered first frame; do not overwrite saved bags during hydration.
    queueMicrotask(() => {
      try {
        const stored = localStorage.getItem(CART_STORAGE_KEY);
        const raw = stored !== null ? stored : localStorage.getItem(LEGACY_CART_STORAGE_KEY);
        if (raw) dispatch({ type: "restore", value: JSON.parse(raw) });
        if (stored === null && raw !== null) localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
      } catch { /* Storage is optional. */ }
      setHydrated(true);
    });
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state)); } catch { /* Private mode remains usable. */ }
  }, [state, hydrated]);
  const lines = useMemo(() => getCartLines(state, getProduct), [state, getProduct]);
  const totals = useMemo(() => getCartTotals(state, getProduct), [state, getProduct]);
  const count = useMemo(() => getCartCount(state, getProduct), [state, getProduct]);
  function add(sku, size = "", quantity = 1) {
    const product = getProduct(sku);
    if (!availableQuantity(product, size)) return;
    dispatch({ type: "add", sku, size, quantity, lookup: getProduct });
    setAnnouncement(product.name + (size ? ", size " + size : "") + " added to your bag.");
    setIsOpen(true);
  }
  function setQuantity(key, quantity) {
    dispatch({ type: "set", key, quantity, lookup: getProduct });
    setAnnouncement(quantity > 0 ? "Bag quantity updated." : "Item removed from your bag.");
  }
  function remove(key) { dispatch({ type: "remove", key }); setAnnouncement("Item removed from your bag."); }
  function clear() { dispatch({ type: "clear" }); setAnnouncement("Your bag is now empty."); }
  return <CartContext.Provider value={{ lines, totals, count, isOpen, add, setQuantity, remove, clear, open: () => setIsOpen(true), close: () => setIsOpen(false) }}>
    {children}<div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
  </CartContext.Provider>;
}
export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart requires CartProvider");
  return cart;
}
