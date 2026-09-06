import store from "./data/store.json";
import { formatSnapshotDate, formatUsd } from "./catalogue/catalogue";
export function validateRequest(values) {
  const errors = {};
  if (!(values.name ?? "").trim()) errors.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((values.email ?? "").trim())) errors.email = "Enter a valid email address.";
  if (!(values.country ?? "").trim()) errors.country = "Enter your delivery country.";
  if (!(values.city ?? "").trim()) errors.city = "Enter your city or region.";
  return errors;
}
export function buildOrderRequest(lines, values, capturedAt) {
  const subtotal = lines.reduce((sum,line)=>sum+line.product.usdCents*line.quantity,0);
  return ["FUTURE ATELIER — ORDER REQUEST", "", "Please confirm availability, sizing, shipping, taxes, payment method and return terms before I decide to purchase.", "", ...lines.map(({product,size,quantity})=>`SKU ${product.sku} | ${product.name}${size ? " | Supplier size " + size : ""} | Qty ${quantity} | ${formatUsd(product.usdCents)} USD each | ${formatUsd(product.usdCents*quantity)} USD`), "", "Item subtotal: " + formatUsd(subtotal) + " USD", "Shipping, taxes and any duties: to be confirmed separately.", "Catalogue price checked: " + formatSnapshotDate(capturedAt), "", "Name: " + values.name.trim(), "Reply email: " + values.email.trim(), "Delivery: " + values.city.trim() + ", " + values.country.trim(), ...(values.postal?.trim() ? ["Postal code: "+values.postal.trim()] : []), ...(values.notes?.trim()?["Notes: "+values.notes.trim()]:[]), "", "This is a request, not an accepted order, reservation or payment."].join("\n");
}
export function requestEmailLink(body) {
  const base = "mailto:" + store.email + "?subject=" + encodeURIComponent("Future Atelier order request");
  const full = base + "&body=" + encodeURIComponent(body);
  return { href: full.length <= 1900 ? full : base, requiresPaste: full.length > 1900 };
}
