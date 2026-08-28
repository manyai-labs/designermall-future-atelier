import snapshot from "../data/catalogue.snapshot.json";
import { departments } from "../data/departments";

export const catalogueMeta = Object.freeze({
  capturedAt: snapshot.capturedAt,
  source: snapshot.source,
  sourceStatus: snapshot.sourceStatus,
  pricing: Object.freeze(snapshot.pricing),
});

export const products = Object.freeze(snapshot.products.map((product) => Object.freeze(product)));
export const productBySku = new Map(products.map((product) => [product.sku, product]));

export const groupedProducts = Object.freeze(
  departments.map((department) =>
    Object.freeze({
      ...department,
      products: Object.freeze(products.filter((product) => product.departmentSlug === department.slug)),
    }),
  ),
);

export function getProduct(sku) {
  return productBySku.get(String(sku));
}

export function filterProducts({ query = "", department = "all" } = {}) {
  const normalized = query.trim().toLocaleLowerCase();
  return products.filter((product) => {
    const departmentMatch = department === "all" || product.departmentSlug === department;
    if (!departmentMatch) return false;
    if (!normalized) return true;
    const haystack = [
      product.name,
      product.sku,
      product.brand,
      product.department,
      product.editorial,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return haystack.includes(normalized);
  });
}

export function formatExit(exitTenThousandths) {
  const whole = Math.trunc(exitTenThousandths / 10_000);
  const fraction = Math.abs(exitTenThousandths % 10_000).toString().padStart(4, "0");
  return `${new Intl.NumberFormat("en-US").format(whole)}.${fraction}`;
}

export function formatUsd(usdCents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(usdCents / 100);
}

export function formatSnapshotDate(iso = catalogueMeta.capturedAt) {
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Toronto",
  }).format(new Date(iso));
}
