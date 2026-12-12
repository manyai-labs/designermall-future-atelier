import seed from "../src/data/catalogue.snapshot.json" with { type: "json" };
import { nowIso } from "./common.js";
import { getInventoryMap } from "./inventory.js";

export const catalogueSeed = seed;

/**
 * Offline-first catalogue merged with live authoritative D1 owner inventory.
 * Never calls api.designermall.io at runtime and never overwrites cleaned watch copy.
 */
export async function getCatalogue(env) {
  const invMap = await getInventoryMap(env);
  const products = seed.products.map((product) => {
    const entry = invMap.get(product.sku);
    return {
      ...product,
      stock: entry ? entry.stock : product.stock,
      sizes: [],
    };
  });
  return {
    ...seed,
    products,
    live: {
      freshness: "owner-inventory",
      checkedAt: nowIso(),
    },
  };
}
