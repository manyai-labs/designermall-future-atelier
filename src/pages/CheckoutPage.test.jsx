import { describe, expect, it } from "vitest";
import { validateDelivery } from "./CheckoutPage";

describe("checkout validation", () => {
  it("reports every missing required field", () => {
    const errors = validateDelivery({
      email: "",
      firstName: "",
      lastName: "",
      address: "",
      city: "",
      province: "",
      postal: "",
      country: "",
    });
    expect(Object.keys(errors)).toHaveLength(8);
  });

  it("accepts a complete delivery profile", () => {
    expect(
      validateDelivery({
        email: "client@example.com",
        firstName: "Ari",
        lastName: "Vale",
        address: "1 Atelier Lane",
        city: "Toronto",
        province: "Ontario",
        postal: "M5V 2T6",
        country: "Canada",
      }),
    ).toEqual({});
  });
});
