import { describe, expect, it } from "vitest";
import { computeWristFit, inchesToMm, mmToInches, REFERENCE_WATCHES, scaleWatchPx } from "./sizing";
import { matchWatches } from "./matcher";
import { products } from "../catalogue/catalogue";

describe("horology sizing & matcher domain logic", () => {
  it("computes accurate proportional wrist coverage and distinguishes 36 mm vs 55 mm", () => {
    const adina = computeWristFit({ caseMm: 36, caseDepthMm: null, bandWidthMm: 16, wristMm: 165 });
    const conquest = computeWristFit({ caseMm: 55, caseDepthMm: 14, bandWidthMm: 25, wristMm: 165 });

    expect(adina.hasMeasurements).toBe(true);
    expect(conquest.hasMeasurements).toBe(true);
    expect(adina.coverageRatio).toBeLessThan(0.7);
    expect(conquest.coverageRatio).toBeGreaterThan(0.92);
    expect(conquest.fitLabel).toBe("Statement oversized silhouette");
    expect(conquest.depthLabel).toBe("14 mm case depth");
    expect(adina.depthLabel).toBe("Case thickness confirmed on request");
  });

  it("never fabricates dimensions when caseMm is missing", () => {
    const unknown = computeWristFit({ caseMm: null, caseDepthMm: null, wristMm: 170 });
    expect(unknown.hasMeasurements).toBe(false);
    expect(unknown.coverageRatio).toBeNull();
    expect(unknown.fitLabel).toBe("Dimensions confirmed on request");
    expect(unknown.depthLabel).toBe("Case thickness confirmed on request");
  });

  it("converts wrist measurements and scales reference watches monotonically", () => {
    expect(mmToInches(170)).toBe(6.7);
    expect(inchesToMm(7)).toBe(178);
    expect(REFERENCE_WATCHES).toHaveLength(3);
    expect(scaleWatchPx(32)).toBeLessThan(scaleWatchPx(40));
    expect(scaleWatchPx(40)).toBeLessThan(scaleWatchPx(55));
  });

  it("returns 3 distinct silhouettes tailored to buyer preferences", () => {
    const petiteGift = matchWatches(products, {
      wristSize: "petite",
      occasion: "gift-set",
      tone: "gold",
      budget: "400-700",
    });
    expect(petiteGift).toHaveLength(3);
    expect(new Set(petiteGift.map((m) => m.product.silhouetteSlug)).size).toBe(3);
    expect(petiteGift[0].product.isSet).toBe(true);
    expect(petiteGift[0].reasons.length).toBeGreaterThan(0);

    const collectorStatement = matchWatches(products, {
      wristSize: "large",
      occasion: "statement",
      tone: "dark",
      budget: "2000-plus",
    });
    expect(collectorStatement).toHaveLength(3);
    expect(collectorStatement[0].product.brand).toBe("FERI");
    expect(collectorStatement[0].product.sku).toBe("6161");
  });
});
