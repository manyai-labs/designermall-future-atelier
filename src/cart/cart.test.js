import { describe, expect, it } from "vitest";
import {
  availableQuantity,
  cartReducer,
  getCartCount,
  getCartLines,
  getCartTotals,
  initialCartState,
  restoreCart,
} from "./cart";
import { getProduct } from "../catalogue/catalogue";

describe("watch-only direct reservation bag", () => {
  it("adds, updates, removes, and clears watches cleanly", () => {
    let s = cartReducer(initialCartState, { type: "add", sku: "6161", quantity: 1 });
    s = cartReducer(s, { type: "add", sku: "6143", quantity: 1 });
    expect(getCartCount(s)).toBe(2);
    s = cartReducer(s, { type: "remove", sku: "6143" });
    expect(getCartCount(s)).toBe(1);
    expect(cartReducer(s, { type: "clear" }).items).toHaveLength(0);
  });

  it("bounds watch quantity to live on-hand stock (default 1) and rejects invalid/shoe SKUs", () => {
    let s = cartReducer(initialCartState, { type: "add", sku: "6161", quantity: 5 });
    expect(s.items[0].quantity).toBe(availableQuantity(getProduct("6161")));
    expect(s.items[0].quantity).toBe(1);
    expect(cartReducer(s, { type: "add", sku: "6161", quantity: Infinity })).toEqual(s);
    expect(cartReducer(s, { type: "add", sku: "6161", quantity: -2 })).toEqual(s);
    expect(cartReducer(s, { type: "add", sku: "unknown" })).toEqual(s);
    expect(cartReducer(s, { type: "add", sku: "6411", size: "10" })).toEqual(s);
  });

  it("totals integer USD cents using live catalogue prices", () => {
    let s = cartReducer(initialCartState, { type: "add", sku: "6161", quantity: 1 });
    s = cartReducer(s, { type: "add", sku: "7918", quantity: 1 });
    expect(getCartTotals(s)).toEqual({
      usdCents: getProduct("6161").usdCents + getProduct("7918").usdCents,
    });
    expect(getCartLines(s)).toHaveLength(2);
  });

  it("sanitizes corrupt storage, drops obsolete shoe SKUs and duplicates, and preserves multi-unit quantities for live D1 stock", () => {
    expect(restoreCart(null)).toEqual({ items: [] });
    expect(restoreCart({ items: [null, { sku: "6411", size: "10", quantity: 1 }, { sku: "removed", quantity: 2 }] }).items).toHaveLength(0);
    const restored = restoreCart({ items: [{ sku: "6161", quantity: 3 }, { sku: "6161", quantity: 4 }] });
    expect(restored.items).toHaveLength(1);
    expect(restored.items[0].quantity).toBe(3);
  });
});
