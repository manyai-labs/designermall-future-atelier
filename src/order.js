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
  const subtotal = lines.reduce((sum, line) => sum + line.product.usdCents * line.quantity, 0);
  return [
    "FUTURE ATELIER — WATCH RESERVATION REQUEST",
    "",
    "Please confirm insured delivery, applicable taxes, payment instructions, and return terms before I proceed.",
    "",
    ...lines.map(
      ({ product, quantity }) =>
        `SKU ${product.sku} | ${product.name} (${product.specs?.caseDisplay || "Watch"}) | Qty ${quantity} | ${formatUsd(product.usdCents)} USD each | ${formatUsd(product.usdCents * quantity)} USD`,
    ),
    "",
    "Timepiece subtotal: " + formatUsd(subtotal) + " USD",
    "Insured shipping, taxes and any duties: confirmed separately before payment.",
    "Price verified: " + formatSnapshotDate(capturedAt),
    "",
    "Name: " + values.name.trim(),
    "Reply email: " + values.email.trim(),
    "Delivery: " + values.city.trim() + ", " + values.country.trim(),
    ...(values.postal?.trim() ? ["Postal code: " + values.postal.trim()] : []),
    ...(values.notes?.trim() ? ["Notes: " + values.notes.trim()] : []),
    "",
    "No payment was collected on the website.",
  ].join("\n");
}

export function requestEmailLink(body) {
  const base = "mailto:" + store.email + "?subject=" + encodeURIComponent("Future Atelier watch reservation");
  const full = base + "&body=" + encodeURIComponent(body);
  return { href: full.length <= 1900 ? full : base, requiresPaste: full.length > 1900 };
}
