import { getProduct } from "../catalogue/catalogue";
export const CART_STORAGE_KEY = "tenpast.bag.v1";
export const LEGACY_CART_STORAGE_KEY = "future-atelier.bag.v2";
export const initialCartState = Object.freeze({ items: [] });
export const lineKey = (sku, size = "") => JSON.stringify([String(sku), String(size)]);
export function availableQuantity(product, size = "") {
  if (!product) return 0;
  const stock = Math.max(0, Math.trunc(product.stock));
  if (!product.sizes.length) return size ? 0 : Math.min(stock, 10);
  const variant = product.sizes.find((s) => s.label === String(size));
  return Math.min(stock, variant?.quantity ?? 0, 10);
}
function normalizedLine(sku, size, quantity, lookup = getProduct) {
  const product = lookup(sku);
  const limit = availableQuantity(product, size);
  if (!Number.isFinite(Number(quantity)) || !limit) return null;
  const count = Math.min(limit, Math.max(0, Math.trunc(Number(quantity))));
  return count ? { key: lineKey(sku, size), sku: String(sku), size: String(size ?? ""), quantity: count } : null;
}
function restoredLine(sku, size, quantity, lookup = getProduct) {
  const product = lookup(sku);
  if (!product) return null;
  const normalizedSize = String(size ?? "");
  if (!product.sizes.length && normalizedSize) return null;
  if (product.sizes.length && !product.sizes.some((s) => s.label === normalizedSize)) return null;
  if (!Number.isFinite(Number(quantity))) return null;
  const count = Math.min(10, Math.max(0, Math.trunc(Number(quantity))));
  return count ? { key: lineKey(sku, normalizedSize), sku: String(sku), size: normalizedSize, quantity: count } : null;
}
export function restoreCart(value) {
  if (!value || !Array.isArray(value.items)) return { items: [] };
  const seen = new Set();
  return { items: value.items.slice(0, 100).map((i) => i && restoredLine(i.sku, i.size ?? "", i.quantity)).filter((i) => {
    if (!i || seen.has(i.key)) return false;
    seen.add(i.key); return true;
  }) };
}
export function cartReducer(state, action) {
  if (action.type === "clear") return { items: [] };
  if (action.type === "restore") return restoreCart(action.value);
  const key = action.key ?? lineKey(action.sku, action.size ?? "");
  const existing = state.items.find((i) => i.key === key);
  if (action.type === "remove") return { items: state.items.filter((i) => i.key !== key) };
  if (!["add", "set"].includes(action.type)) return state;
  if (action.type === "add" && (!Number.isFinite(Number(action.quantity ?? 1)) || Number(action.quantity ?? 1) <= 0)) return state;
  const sku = existing?.sku ?? action.sku, size = existing?.size ?? action.size ?? "";
  const quantity = action.type === "add" ? (existing?.quantity ?? 0) + Number(action.quantity ?? 1) : Number(action.quantity);
  if (!Number.isFinite(quantity) || (action.type === "add" && quantity < 1)) return state;
  const line = normalizedLine(sku, size, quantity, action.lookup);
  if (!line && quantity > 0) return state;
  return { items: existing ? state.items.flatMap((i) => i.key === key ? (line ? [line] : []) : [i]) : [...state.items, ...(line ? [line] : [])] };
}
export function getCartLines(state, lookup = getProduct) {
  return state.items.filter(item => lookup(item.sku)).map(item => {
    const product = lookup(item.sku);
    return {...item, product, availabilityIssue: item.quantity > availableQuantity(product, item.size)};
  });
}
export function getCartCount(state, lookup = getProduct) {
  return getCartLines(state, lookup).reduce((sum, line) => sum + line.quantity, 0);
}
export function getCartTotals(state, lookup = getProduct) {
  return { usdCents: getCartLines(state, lookup).reduce((sum, {product, quantity}) => sum + product.usdCents * quantity, 0) };
}
