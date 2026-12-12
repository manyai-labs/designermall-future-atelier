// @ts-check
import snapshot from "../data/catalogue.snapshot.json";
import { departments } from "../data/departments";

export const catalogueMeta = Object.freeze({
  capturedAt: snapshot.capturedAt,
  source: snapshot.source,
  sourceStatus: snapshot.sourceStatus,
  pricing: Object.freeze(snapshot.pricing),
});

export const silhouettes = Object.freeze((snapshot.silhouettes || []).map((s) => Object.freeze(s)));
export const silhouetteBySlug = new Map(silhouettes.map((s) => [s.slug, s]));

export const products = Object.freeze(snapshot.products.map((product) => Object.freeze(product)));
export const productBySku = new Map(products.map((product) => [product.sku, product]));

export const groupedProducts = Object.freeze(
  departments.map((department) =>
    Object.freeze({
      ...department,
      products: Object.freeze(
        products.filter((product) =>
          department.slug === "sets"
            ? product.isSet
            : department.slug === "posh"
            ? product.brand === "POSH"
            : product.brand === "FERI",
        ),
      ),
    }),
  ),
);

/**
 * @param {string | number} sku
 */
export function getProduct(sku) {
  return productBySku.get(String(sku));
}

/**
 * @param {ReadonlyArray<any>} allProducts
 * @param {string} silhouetteSlug
 */
export function getSilhouetteVariants(allProducts, silhouetteSlug) {
  return allProducts.filter((p) => p.silhouetteSlug === silhouetteSlug);
}

/**
 * @typedef {Object} FilterOptions
 * @property {string} [query]
 * @property {string} [department]
 * @property {string} [movement]
 * @property {string} [sizeBand]
 * @property {string} [tone]
 * @property {boolean} [inStockOnly]
 */

/**
 * @param {ReadonlyArray<any>} list
 * @param {FilterOptions} [options]
 */
export function filterProductList(
  list,
  { query = "", department = "all", movement = "all", sizeBand = "all", tone = "all", inStockOnly = false } = {},
) {
  const normalized = query.trim().toLocaleLowerCase();
  return list.filter((product) => {
    if (department === "feri" && product.brand !== "FERI") return false;
    if (department === "posh" && product.brand !== "POSH") return false;
    if (department === "sets" && !product.isSet) return false;
    if (movement !== "all" && product.type !== movement) return false;
    if (tone !== "all" && product.metalTone !== tone) return false;
    if (inStockOnly && !(product.stock > 0)) return false;

    const mm = product.specs?.caseMm ?? 0;
    if (sizeBand === "petite" && !(mm > 0 && mm <= 36)) return false;
    if (sizeBand === "mid" && !(mm > 36 && mm <= 44)) return false;
    if (sizeBand === "statement" && !(mm > 44)) return false;

    if (!normalized) return true;
    const haystack = [
      product.name,
      product.sku,
      product.brand,
      product.silhouetteName,
      product.variantLabel,
      product.department,
      product.editorial,
      product.specs?.movement,
      product.specs?.strapMaterial,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
    return haystack.includes(normalized);
  });
}

/**
 * @param {FilterOptions} [options]
 */
export function filterProducts(options = {}) {
  return filterProductList(products, options);
}

/**
 * Group a filtered product list by silhouette while preserving curated silhouette order.
 * @param {ReadonlyArray<any>} list
 */
export function groupBySilhouette(list) {
  const bySlug = new Map();
  for (const product of list) {
    if (!bySlug.has(product.silhouetteSlug)) bySlug.set(product.silhouetteSlug, []);
    bySlug.get(product.silhouetteSlug).push(product);
  }
  return silhouettes
    .filter((s) => bySlug.has(s.slug))
    .map((s) => {
      const variants = bySlug.get(s.slug);
      const lead = variants.find((v) => v.sku === s.heroSku) || variants[0];
      return { ...s, lead, variants };
    });
}

/**
 * @param {number} usdCents
 * @returns {string}
 */
export function formatUsd(usdCents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(usdCents / 100);
}

/**
 * @param {string} [iso]
 * @returns {string}
 */
export function formatSnapshotDate(iso = catalogueMeta.capturedAt) {
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Toronto",
  }).format(new Date(iso));
}
