import { describe, expect, it } from "vitest";
import {
  cartReducer,
  getCartCount,
  getCartLines,
  getCartTotals,
  initialCartState,
} from "./cart";

describe("cart arithmetic", () => {
  it("adds, changes, and removes quantities", () => {
    let state = cartReducer(initialCartState, { type: "add", sku: "6161" });
    state = cartReducer(state, { type: "add", sku: "6161", quantity: 2 });
    state = cartReducer(state, { type: "add", sku: "4642" });
    expect(getCartCount(state)).toBe(4);
    expect(getCartLines(state)).toHaveLength(2);
    state = cartReducer(state, { type: "set", sku: "6161", quantity: 1 });
    expect(getCartCount(state)).toBe(2);
    state = cartReducer(state, { type: "remove", sku: "4642" });
    expect(getCartCount(state)).toBe(1);
  });

  it("totals EXIT and USD using integer units", () => {
    let state = cartReducer(initialCartState, { type: "add", sku: "6161", quantity: 2 });
    state = cartReducer(state, { type: "add", sku: "4642" });
    expect(getCartTotals(state)).toEqual({
      exitTenThousandths: 194_038_000,
      usdCents: 776_152,
    });
  });
});
