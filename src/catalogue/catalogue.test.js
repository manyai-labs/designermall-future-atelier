import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import {
  filterProducts,
  formatExit,
  formatUsd,
  groupedProducts,
  products,
} from "./catalogue";

const publicRoot = path.join(process.cwd(), "public");

describe("Curated Ten catalogue", () => {
  it("contains ten unique SKUs and exactly two products per department", () => {
    expect(products).toHaveLength(10);
    expect(new Set(products.map(({ sku }) => sku)).size).toBe(10);
    expect(groupedProducts).toHaveLength(5);
    for (const group of groupedProducts) expect(group.products).toHaveLength(2);
  });

  it("searches across names, SKUs, brands, and departments", () => {
    expect(filterProducts({ query: "6161" }).map(({ sku }) => sku)).toEqual(["6161"]);
    expect(filterProducts({ query: "monogram" })).toHaveLength(3);
    expect(filterProducts({ department: "care-maintenance" })).toHaveLength(2);
  });

  it("formats integer-backed prices without floating point drift", () => {
    expect(formatExit(96_441_750)).toBe("9,644.1750");
    expect(formatUsd(385_767)).toBe("$3,857.67");
  });

  it("references only present local imagery and promotes approved cleaner editorial repairs", () => {
    for (const product of products) {
      expect(product.images.length).toBeGreaterThan(0);
      for (const image of product.images) {
        expect(image).toMatch(new RegExp(`^/products/${product.sku}/`));
        expect(existsSync(path.join(publicRoot, image.slice(1)))).toBe(true);
      }
    }

    expect(products.find(({ sku }) => sku === "4642")?.images[0]).toBe(
      "/products/4642/cleaner-silver-editorial.png",
    );
    expect(products.find(({ sku }) => sku === "4643")?.images[0]).toBe(
      "/products/4643/cleaner-gold-editorial.png",
    );
    expect(existsSync(publicRoot)).toBe(true);
  });
});
