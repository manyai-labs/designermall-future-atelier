import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const selections = JSON.parse(await readFile(path.join(root, "src/data/launch-selection.json"), "utf8"));
const output = path.join(root, "src/data/catalogue.snapshot.json");
const API = "https://api.designermall.io/olp/bep-20/api/v1/products";
const media = JSON.parse(await readFile(path.join(root, "src/data/media.json"), "utf8"));
const clean = (value = "") => String(value).replaceAll("â€™", "’").replaceAll("â€œ", "“").replaceAll("â€", "”").replaceAll("â€“", "–").replaceAll("â€”", "—").replace(/\r/g, "").trim();
const found = new Map();
let page = 1, pages;
// Explicit refresh only: failure leaves the snapshot AND its real timestamp untouched.
do {
  const response = await fetch(API + "?limit=100&page=" + page, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("Catalogue page " + page + ": HTTP " + response.status);
  const payload = await response.json();
  if (!Array.isArray(payload.data)) throw new Error("Unexpected catalogue response");
  pages = Number(payload.totalPages ?? payload.totalPage ?? 1);
  if (!Number.isSafeInteger(pages) || pages < 1 || pages > 100) throw new Error("Invalid page count");
  for (const item of payload.data) found.set(String(item.source_product_id), item);
  page++;
} while (page <= pages && selections.some(({ sku }) => !found.has(sku)));
const products = selections.map((selection) => {
  const source = found.get(selection.sku);
  if (!source || source.is_deleted || source.deleted_at) throw new Error("Missing active SKU " + selection.sku);
  const price = Number(source.price);
  if (!Number.isFinite(price) || price <= 0) throw new Error("Invalid price for " + selection.sku);
  const sizes = (source.sizes ?? []).filter((size) => size && String(size.size) !== "0").map((size) => ({ label: String(size.size), quantity: Math.max(0, Math.trunc(Number(size.quantity) || 0)) }));
  if (!media[selection.sku]?.images?.length) throw new Error("Missing media for " + selection.sku);
  return { ...selection, departmentSlug: selection.slug,
    name: clean(source.product_name), brand: clean(source.brand), description: clean(source.description),
    stock: Math.max(0, Math.trunc(Number(source.stock_available) || 0)), country: clean(source.man_country),
    sizes, usdCents: Math.round(price * 100), ...media[selection.sku],
    sourceUpdatedAt: source.updatedAt ?? source.last_synced_at ?? null,
  };
});
if (products.length !== 10 || new Set(products.map((p) => p.sku)).size !== 10) throw new Error("Launch edit must have ten unique products");
const snapshot = { capturedAt: new Date().toISOString(), source: API, sourceStatus: "refreshed", pricing: { currency: "USD", markup: 0, note: "Supplier catalogue price at the recorded check time; delivery and taxes quoted separately." }, products };
await writeFile(output, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
console.log("Refreshed " + products.length + " products at " + snapshot.capturedAt + "; zero product markup.");
