import seedInventory from "../src/data/inventory.json" with { type: "json" };
import seedCatalogue from "../src/data/catalogue.snapshot.json" with { type: "json" };
import { db, HttpError, nowIso } from "./common.js";

const validSkus = new Set(seedCatalogue.products.map((p) => p.sku));

export async function ensureInventorySeeded(env) {
  const database = db(env);
  const existing = await database.prepare("SELECT sku FROM inventory").all();
  const present = new Set((existing.results || []).map((row) => String(row.sku)));
  const missing = Object.entries(seedInventory).filter(([sku]) => !present.has(sku));
  if (!missing.length) return;
  const now = nowIso();
  await database.batch(
    missing.map(([sku, stock]) =>
      database
        .prepare("INSERT INTO inventory (sku, stock, updated_at) VALUES (?, ?, ?) ON CONFLICT(sku) DO NOTHING")
        .bind(sku, Math.max(0, Math.trunc(Number(stock) || 0)), now),
    ),
  );
}

export async function getInventoryMap(env) {
  await ensureInventorySeeded(env);
  const rows = await db(env).prepare("SELECT sku, stock, updated_at FROM inventory").all();
  const map = new Map();
  for (const row of rows.results || []) {
    map.set(String(row.sku), { stock: Math.max(0, Math.trunc(Number(row.stock) || 0)), updatedAt: row.updated_at });
  }
  return map;
}

export async function listInventory(env) {
  const map = await getInventoryMap(env);
  return {
    items: seedCatalogue.products.map((p) => {
      const entry = map.get(p.sku) ?? { stock: seedInventory[p.sku] ?? 0, updatedAt: seedCatalogue.capturedAt };
      return {
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        silhouetteName: p.silhouetteName,
        variantLabel: p.variantLabel,
        usdCents: p.usdCents,
        stock: entry.stock,
        updatedAt: entry.updatedAt,
      };
    }),
  };
}

export async function setSkuStock(env, sku, stock) {
  const normalized = String(sku || "").trim();
  if (!validSkus.has(normalized)) throw new HttpError(404, "sku_not_found", "This watch SKU is not in the active catalogue.");
  if (!Number.isSafeInteger(stock) || stock < 0 || stock > 999) {
    throw new HttpError(400, "invalid_stock", "Enter a whole stock count between 0 and 999.");
  }
  await ensureInventorySeeded(env);
  const updatedAt = nowIso();
  await db(env)
    .prepare("INSERT INTO inventory (sku, stock, updated_at) VALUES (?, ?, ?) ON CONFLICT(sku) DO UPDATE SET stock = excluded.stock, updated_at = excluded.updated_at")
    .bind(normalized, stock, updatedAt)
    .run();
  return { sku: normalized, stock, updatedAt };
}
