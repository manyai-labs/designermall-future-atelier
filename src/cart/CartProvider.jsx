import { createContext, useContext, useMemo, useReducer, useState } from "react";
import {
  cartReducer,
  getCartCount,
  getCartLines,
  getCartTotals,
  initialCartState,
} from "./cart";
import { getProduct } from "../catalogue/catalogue";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  const [isOpen, setIsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const lines = useMemo(() => getCartLines(state), [state]);
  const totals = useMemo(() => getCartTotals(state), [state]);
  const count = useMemo(() => getCartCount(state), [state]);

  function add(sku, quantity = 1) {
    const product = getProduct(sku);
    dispatch({ type: "add", sku, quantity });
    setAnnouncement(`${product?.name ?? "Item"} added to your bag.`);
    setIsOpen(true);
  }

  function setQuantity(sku, quantity) {
    dispatch({ type: "set", sku, quantity });
    const product = getProduct(sku);
    setAnnouncement(
      quantity > 0
        ? `${product?.name ?? "Item"} quantity changed to ${quantity}.`
        : `${product?.name ?? "Item"} removed from your bag.`,
    );
  }

  function remove(sku) {
    const product = getProduct(sku);
    dispatch({ type: "remove", sku });
    setAnnouncement(`${product?.name ?? "Item"} removed from your bag.`);
  }

  function clear() {
    dispatch({ type: "clear" });
    setAnnouncement("Your bag is now empty.");
  }

  const value = {
    lines,
    totals,
    count,
    isOpen,
    announcement,
    add,
    setQuantity,
    remove,
    clear,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </CartContext.Provider>
  );
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
