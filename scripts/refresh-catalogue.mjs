import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Explicit CLI-only USD price-parity audit against api.designermall.io.
// Preserves all cleaned watch copy, parsed specs, silhouette groupings, approved media, and owner stock counts.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshotPath = path.join(root, "src/data/catalogue.snapshot.json");
const API = "https://api.designermall.io/olp/bep-20/api/v1/products";

const snapshot = JSON.parse(await readFile(snapshotPath, "utf8"));
const wanted = new Set(snapshot.products.map((p) => p.sku));
const found = new Map();
let page = 1;
let pages;

do {
  const response = await fetch(`${API}?limit=100&page=${page}`, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Catalogue page ${page}: HTTP ${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload.data)) throw new Error("Unexpected catalogue response");
  pages = Number(payload.totalPages ?? payload.totalPage ?? 1);
  if (!Number.isSafeInteger(pages) || pages < 1 || pages > 100) throw new Error("Invalid page count");
  for (const item of payload.data) {
    const sku = String(item.source_product_id);
    if (wanted.has(sku)) found.set(sku, item);
  }
  page++;
} while (page <= pages && found.size < wanted.size);

let updatedPrices = 0;
const products = snapshot.products.map((product) => {
  const source = found.get(product.sku);
  if (!source || source.is_deleted || source.deleted_at) {
    throw new Error(`Missing active SKU ${product.sku} during price audit`);
  }
  const price = Number(source.price);
  if (!Number.isFinite(price) || price <= 0) throw new Error(`Invalid price for ${product.sku}`);
  const nextCents = Math.round(price * 100);
  if (nextCents !== product.usdCents) updatedPrices++;
  return {
    ...product,
    usdCents: nextCents,
    sourceUpdatedAt: source.updatedAt ?? source.last_synced_at ?? product.sourceUpdatedAt,
  };
});

const nextSnapshot = {
  ...snapshot,
  capturedAt: new Date().toISOString(),
  sourceStatus: "owner-inventory-price-audited",
  products,
};

await writeFile(snapshotPath, JSON.stringify(nextSnapshot, null, 2) + "\n", "utf8");
console.log(`Audited USD prices for ${products.length} Wave 1 watches (${updatedPrices} changed) at ${nextSnapshot.capturedAt}.`);
