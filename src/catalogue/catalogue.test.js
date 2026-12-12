import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import {
  catalogueMeta,
  filterProducts,
  formatUsd,
  groupBySilhouette,
  products,
  silhouettes,
} from "./catalogue";

const root = path.join(process.cwd(), "public");
const inventory = JSON.parse(readFileSync("src/data/inventory.json", "utf8"));
const wave2 = JSON.parse(readFileSync("src/data/wave2-backlog.json", "utf8"));

describe("Wave 1 watches-only flagship catalogue", () => {
  it("contains exactly 49 unique Wave 1 watch SKUs across 13 silhouettes plus 22 Wave 2 backlog SKUs (71 total)", () => {
    expect(products).toHaveLength(49);
    expect(new Set(products.map((p) => p.sku)).size).toBe(49);
    expect(silhouettes).toHaveLength(13);
    expect(products.filter((p) => p.brand === "FERI")).toHaveLength(23);
    expect(products.filter((p) => p.brand === "POSH")).toHaveLength(26);
    expect(wave2.totalDeferred).toBe(22);
    expect(wave2.items).toHaveLength(22);
    expect(products.length + wave2.items.length).toBe(71);
    expect(Object.keys(inventory)).toHaveLength(49);
    for (const sku of Object.keys(inventory)) expect(inventory[sku]).toBe(1);
  });

  it("contains zero mojibake, zero wholesale boilerplate, and zero shoe references", () => {
    const serialized = JSON.stringify(products);
    expect(serialized).not.toMatch(/â€|Ã/);
    expect(serialized).not.toMatch(/Anti-Tarnish bags/i);
    expect(serialized).not.toMatch(/myopulence/i);
    expect(products.every((p) => p.sizes.length === 0)).toBe(true);
    expect(products.every((p) => p.departmentSlug !== "shoes")).toBe(true);
  });

  it("preserves exact live USD pricing with zero markup and never fabricates missing thickness or ATM", () => {
    expect(formatUsd(385767)).toBe("$3,857.67");
    expect(catalogueMeta.pricing.markup).toBe(0);
    expect(catalogueMeta.pricing.currency).toBe("USD");
    expect(products.find((p) => p.sku === "6161").usdCents).toBe(385767);
    expect(products.find((p) => p.sku === "7129").usdCents).toBe(27014);

    // Only the 4 Conquest Automatic watches publish case depth (14 mm)
    const withDepth = products.filter((p) => p.specs.caseDepthMm !== null);
    expect(withDepth.map((p) => p.sku).sort()).toEqual(["6161", "6162", "6163", "6164"]);
    for (const p of products.filter((x) => x.specs.caseDepthMm === null)) {
      expect(p.specs.depthDisplay).toBe("Confirmed on request");
    }

    // POSH Mika 7124/7125 omit ATM in source data — never fabricated
    for (const sku of ["7124", "7125"]) {
      const mika = products.find((p) => p.sku === sku);
      expect(mika.specs.atm).toBeNull();
      expect(mika.specs.atmDisplay).toBe("Confirmed on request");
    }
  });

  it("ships 10 approved Antigravity square ads, wide hero campaign, and filtered originals on disk", () => {
    const adBacked = products.filter((p) => Boolean(p.campaignAd));
    expect(adBacked).toHaveLength(10);
    expect(existsSync(path.join(root, "campaign/hero-1920.webp"))).toBe(true);
    expect(existsSync(path.join(root, "campaign/hero-1440.webp"))).toBe(true);
    expect(existsSync(path.join(root, "campaign/hero-800.webp"))).toBe(true);

    for (const p of products) {
      expect(p.originalImages.length).toBeGreaterThanOrEqual(2);
      expect(p.images.length).toBeGreaterThanOrEqual(p.originalImages.length);
      for (const img of p.images) {
        expect(existsSync(path.join(root, img.slice(1)))).toBe(true);
        expect(existsSync(path.join(root, img.replace("-1200.webp", "-800.webp").slice(1)))).toBe(true);
        expect(existsSync(path.join(root, img.replace("-1200.webp", "-480.webp").slice(1)))).toBe(true);
      }
      // FERI galleries previously had 6 photos including the 1275x1650 myopulence spec sheet; now max 5 originals
      if (p.brand === "FERI") expect(p.originalImages.length).toBeLessThanOrEqual(5);
    }
  });

  it("filters cleanly by tier, movement, size band, sets, and groups into silhouettes", () => {
    expect(filterProducts({ department: "feri" })).toHaveLength(23);
    expect(filterProducts({ department: "posh" })).toHaveLength(26);
    expect(filterProducts({ department: "sets" })).toHaveLength(7);
    expect(filterProducts({ query: "6161" }).map((p) => p.sku)).toEqual(["6161"]);
    expect(filterProducts({ sizeBand: "petite" }).every((p) => p.specs.caseMm <= 36)).toBe(true);
    expect(filterProducts({ sizeBand: "statement" }).every((p) => p.specs.caseMm > 44)).toBe(true);
    expect(groupBySilhouette(products)).toHaveLength(13);
  });

  it("retains owner contact email in store configuration", () => {
    expect(JSON.parse(readFileSync("src/data/store.json", "utf8")).email).toBe("alinojoumi8@gmail.com");
  });
});
