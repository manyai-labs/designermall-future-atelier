import { describe, it, expect } from "vitest";
import { createCustomerDraft, draftMailto } from "./customerDrafts";
const order = { reference:"FA-TEST", revision:3, customer:{name:"Alex\nBcc: hidden",email:"alex@example.com",notes:"PRIVATE CUSTOMER NOTE"}, lines:[{sku:"6161",name:"Watch",size:"",quantity:1}], quotedTotalCents:60000, tracking:"Carrier ABC", notes:"PRIVATE SUPPLIER NOTE", expectedCommissionCents:18000 };
describe("customer correspondence", () => {
  it("uses saved quote details, excludes private data and leaves unknown terms explicit", () => {
    const draft = createCustomerDraft(order, "quote");
    expect(draft.body).toContain("$600.00 USD"); expect(draft.body).toContain("[Confirm availability]");
    expect(draft.body).not.toMatch(/PRIVATE|commission|18000/); expect(draft.body).not.toContain("Alex\nBcc");
    expect(draft.orderRevision).toBe(3);
  });
  it("never invents payment or dispatch confirmation", () => {
    expect(createCustomerDraft({...order,quotedTotalCents:null},"quote").body).toContain("[Add confirmed final total in USD]");
    const draft=createCustomerDraft(order,"shipping"); expect(draft.body).toContain("Carrier ABC"); expect(draft.body).toContain("[Confirm dispatch status and date]");
    expect(draftMailto(order.customer.email,{subject:"A & B",body:"Line 1\nLine 2 & cc=other"})).toBe("mailto:alex%40example.com?subject=A%20%26%20B&body=Line%201%0ALine%202%20%26%20cc%3Dother");
  });
});
