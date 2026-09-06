import {describe,expect,it} from "vitest";
import {validateRequest,buildOrderRequest,requestEmailLink} from "../order";
import {getProduct} from "../catalogue/catalogue";
const values={name:"Ari Vale",email:"client@example.com",country:"Canada",city:"Toronto",postal:"M5V",notes:"Please confirm fit."};
describe("honest email requests",()=>{
 it("validates only necessary contact and delivery fields",()=>{expect(Object.keys(validateRequest({}))).toHaveLength(4);expect(validateRequest(values)).toEqual({});});
 it("retains variants, units, prices and purchase boundaries",()=>{
  const body=buildOrderRequest([{product:getProduct("6411"),size:"10",quantity:2}],values);
  expect(body).toContain("Supplier size 10");expect(body).toContain("Qty 2");expect(body).toContain("$929.02 USD");expect(body).toContain("not an accepted order");
  const {href,requiresPaste}=requestEmailLink(body);expect(href).toMatch(/^mailto:alinojoumi8@gmail.com\?/);expect(requiresPaste).toBe(false);expect(new URL(href).searchParams.get("body")).toBe(body);
 });
 it("never truncates long requests silently",()=>{const email=requestEmailLink("x".repeat(3000));expect(email.requiresPaste).toBe(true);expect(new URL(email.href).searchParams.get("body")).toBe(null);});
});
