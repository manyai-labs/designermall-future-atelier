import { afterEach, describe, expect, it, vi } from "vitest";
import { getMetadata } from "./metadata";
import store from "./data/store.json";

vi.mock("./data/store.json", () => ({ default: { publicUrl: "" } }));
afterEach(() => {
  store.publicUrl = "";
});

describe("watch storefront metadata", () => {
  it("uses identical metadata for routes with a trailing slash and has zero shoe routes", () => {
    for (const route of ["/shop/feri", "/shop/posh", "/shop/sets", "/compare", "/matcher", "/journal", "/product/6161", "/checkout"]) {
      expect(getMetadata(route + "/")).toEqual(getMetadata(route));
    }
    expect(getMetadata("/").title).toContain("Luxury Watches");
    expect(getMetadata("/").title).not.toMatch(/shoes/i);
    expect(getMetadata("/shop/shoes").title).toBe("Page not found | Future Atelier");
  });

  it("keeps unconfigured local previews out of search indexes", () => {
    expect(getMetadata("/")).toMatchObject({ noindex: true, canonical: null, schema: null });
    expect(getMetadata("/product/6161").noindex).toBe(true);
  });

  it("does not give unknown routes or removed products a valid catalogue title", () => {
    for (const route of ["/unknown", "/product/missing", "/product/6411"]) {
      expect(getMetadata(route)).toMatchObject({ title: "Page not found | Future Atelier", noindex: true });
    }
  });

  it("enables canonical Product + Offer schema when a public URL is configured", () => {
    store.publicUrl = "https://atelier.example/";
    const meta = getMetadata("/product/6161/");
    expect(meta.canonical).toBe("https://atelier.example/product/6161");
    expect(meta.noindex).toBe(false);
    expect(meta.schema).toMatchObject({
      "@type": "Product",
      sku: "6161",
      url: meta.canonical,
      offers: { "@type": "Offer", priceCurrency: "USD", price: "3857.67" },
    });
    expect(getMetadata("/checkout").noindex).toBe(true);
    expect(getMetadata("/atelier").noindex).toBe(true);
  });
});
