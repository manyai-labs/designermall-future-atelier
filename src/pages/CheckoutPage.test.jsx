import { describe, expect, it } from "vitest";
import { buildOrderRequest, requestEmailLink, validateRequest } from "../order";
import { getProduct } from "../catalogue/catalogue";

const values = {
  name: "Ari Vale",
  email: "client@example.com",
  country: "Canada",
  city: "Toronto",
  postal: "M5V",
  notes: "Please share a quick wrist video.",
};

describe("honest watch reservation requests", () => {
  it("validates only necessary contact and delivery fields", () => {
    expect(Object.keys(validateRequest({}))).toHaveLength(4);
    expect(validateRequest(values)).toEqual({});
  });

  it("retains watch SKU, dimensions, quantities, USD prices and boundaries", () => {
    const body = buildOrderRequest([{ product: getProduct("6161"), size: "", quantity: 1 }], values);
    expect(body).toContain("SKU 6161");
    expect(body).toContain("55 × 55 × 14 mm");
    expect(body).toContain("$3,857.67 USD");
    expect(body).toContain("No payment was collected on the website.");
    const { href, requiresPaste } = requestEmailLink(body);
    expect(href).toMatch(/^mailto:alinojoumi8@gmail\.com\?/);
    expect(requiresPaste).toBe(false);
    expect(new URL(href).searchParams.get("body")).toBe(body);
  });

  it("never truncates long requests silently", () => {
    const email = requestEmailLink("x".repeat(3000));
    expect(email.requiresPaste).toBe(true);
    expect(new URL(email.href).searchParams.get("body")).toBe(null);
  });
});
