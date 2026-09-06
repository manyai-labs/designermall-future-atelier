import seed from "../src/data/catalogue.snapshot.json" with { type: "json" };
import { db, HttpError, nowIso } from "./common.js";
export const CATALOGUE_TTL_MS = 15 * 60 * 1000;
export const SOURCE_API = "https://api.designermall.io/olp/bep-20/api/v1/products";
const KEY = "launch";
export const catalogueSeed = seed;

export async function fetchSupplierCatalogue(fetcher = fetch) {
  const wanted = new Set(seed.products.map((product) => product.sku));
  const found = new Map();
  let page = 1, pages;
  do {
    const response = await fetcher(SOURCE_API + "?limit=100&page=" + page, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("supplier_http_" + response.status);
    const payload = await response.json();
    if (!Array.isArray(payload.data)) throw new Error("supplier_invalid_response");
    pages = Number(payload.totalPages ?? payload.totalPage ?? 1);
    if (!Number.isSafeInteger(pages) || pages < 1 || pages > 100) throw new Error("supplier_invalid_pagination");
    for (const item of payload.data) if (wanted.has(String(item.source_product_id))) found.set(String(item.source_product_id), item);
    page += 1;
  } while (page <= pages && found.size < wanted.size);
  const products = seed.products.map((original) => {
    const source = found.get(original.sku);
    if (!source || source.is_deleted || source.deleted_at) return { ...original, stock: 0, sizes: original.sizes.map((size) => ({...size, quantity: 0})), supplierUnavailable: true };
    const price = Number(source.price), stock = Number(source.stock_available);
    if (!Number.isFinite(price) || price <= 0 || !Number.isSafeInteger(Math.round(price * 100)) || price > 1000000 || !Number.isSafeInteger(stock) || stock < 0) throw new Error("supplier_invalid_product");
    const sizes = (source.sizes ?? []).filter((size) => size && String(size.size) !== "0").map((size) => {
      const quantity = Number(size.quantity);
      if (!Number.isFinite(quantity) || quantity < 0) throw new Error("supplier_invalid_size");
      return { label: String(size.size).slice(0, 32), quantity: Math.trunc(quantity) };
    });
    if (original.sizes.length && !sizes.length) return { ...original, stock: 0, sizes: original.sizes.map(size => ({...size, quantity: 0})), supplierUnavailable: true };
    if (new Set(sizes.map(size => size.label)).size !== sizes.length) throw new Error("supplier_duplicate_sizes");
    // Editorial specifications and reviewed media stay tied to the selected SKU.
    return { ...original, name: String(source.product_name || original.name).trim(), description: String(source.description || original.description).trim(),
      brand: String(source.brand || original.brand).trim(), stock: Math.trunc(stock), sizes, usdCents: Math.round(price * 100),
      supplierUnavailable: false, sourceUpdatedAt: source.updatedAt ?? source.last_synced_at ?? null };
  });
  if (found.size === 0) throw new Error("supplier_no_matching_products");
  return { capturedAt: nowIso(), source: SOURCE_API, sourceStatus: "refreshed", pricing: seed.pricing, products };
}
export async function getCatalogue(env, { force = false, requireFresh = false } = {}) {
  const database = db(env);
  await database.prepare("INSERT INTO catalogue_cache (key, data) VALUES (?, ?) ON CONFLICT(key) DO NOTHING").bind(KEY, JSON.stringify(seed)).run();
  let row = await database.prepare("SELECT * FROM catalogue_cache WHERE key = ?").bind(KEY).first();
  let data = JSON.parse(row.data);
  const time = Date.now();
  if ((force || time - Date.parse(data.capturedAt) >= CATALOGUE_TTL_MS) && (force || row.next_attempt <= time)) {
    const token = crypto.randomUUID();
    const lease = await database.prepare("UPDATE catalogue_cache SET refresh_token = ?, lease_until = ? WHERE key = ? AND lease_until <= ?").bind(token, time + 120000, KEY, time).run();
    if (lease.meta.changes) {
      try {
        data = await fetchSupplierCatalogue(env.SUPPLIER_FETCH || fetch);
        await database.prepare("UPDATE catalogue_cache SET data = ?, refresh_token = NULL, lease_until = 0, next_attempt = 0, last_error = NULL WHERE key = ? AND refresh_token = ?").bind(JSON.stringify(data), KEY, token).run();
      } catch {
        await database.prepare("UPDATE catalogue_cache SET refresh_token = NULL, lease_until = 0, next_attempt = ?, last_error = ? WHERE key = ? AND refresh_token = ?").bind(time + 60000, "Supplier check unavailable. Last successful catalogue retained.", KEY, token).run();
      }
    }
    row = await database.prepare("SELECT * FROM catalogue_cache WHERE key = ?").bind(KEY).first();
    data = JSON.parse(row.data);
  }
  const fresh = Date.now() - Date.parse(data.capturedAt) < CATALOGUE_TTL_MS;
  if (requireFresh && !fresh) throw new HttpError(503, "catalogue_check_pending", "We couldn’t confirm the latest product details. Your bag is saved; please try again shortly.");
  return { ...data, live: { freshness: fresh ? "current" : "stale", checkedAt: data.capturedAt, nextCheckAt: new Date(Date.parse(data.capturedAt) + CATALOGUE_TTL_MS).toISOString() } };
}
