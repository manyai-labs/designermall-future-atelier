import { afterEach, describe, expect, it, vi } from "vitest";
import { getMetadata } from "./metadata";
import store from "./data/store.json";

vi.mock("./data/store.json", () => ({ default: { publicUrl: "" } }));
afterEach(() => { store.publicUrl = ""; });

describe("storefront metadata", () => {
  it("uses the same metadata for a route with a trailing slash", () => {
    for (const route of ["/shop/watches", "/shop/shoes", "/journal", "/product/6161", "/checkout"]) {
      expect(getMetadata(route + "/")).toEqual(getMetadata(route));
    }
    expect(getMetadata("/").title).toContain("Watches & Shoes");
  });

  it("keeps an unconfigured local preview out of search indexes", () => {
    expect(getMetadata("/")).toMatchObject({ noindex: true, canonical: null, schema: null });
    expect(getMetadata("/product/6161").noindex).toBe(true);
  });

  it("does not give unknown routes or products a valid catalogue title", () => {
    for (const route of ["/unknown", "/product/missing"]) {
      expect(getMetadata(route)).toMatchObject({ title: "Page not found | Future Atelier", noindex: true });
    }
  });

  it("enables canonical product metadata only when a public address is configured", () => {
    store.publicUrl = "https://atelier.example/";
    const meta = getMetadata("/product/6161/");
    expect(meta.canonical).toBe("https://atelier.example/product/6161");
    expect(meta.noindex).toBe(false);
    expect(meta.schema).toMatchObject({ "@type": "Product", sku: "6161", url: meta.canonical });
    expect(getMetadata("/checkout").noindex).toBe(true);
  });
});
