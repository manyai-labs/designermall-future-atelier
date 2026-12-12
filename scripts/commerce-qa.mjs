/* global window, document, innerWidth */
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const base = process.env.QA_BASE_URL || "http://127.0.0.1:4174";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) {
  throw new Error("This test creates a local synthetic reservation only.");
}
const out = "qa/commerce";
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
const page = await context.newPage();
const errors = [];
const checks = [];
page.on("pageerror", (error) => errors.push(error.message));

async function audit(label) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })) }));
  });
  checks.push({ label, violations });
  assert.deepEqual(violations, []);
}

let order;
try {
  const settings = await (await context.request.get(base + "/api/admin/settings")).json();
  assert.equal(settings.notificationConfigured, false, "Do not send live Formspree emails from local synthetic QA.");

  // 1. Reserve 1-of-1 SKU 6161
  await page.goto(base + "/product/6161", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Add to bag & hold/i }).click();
  await page.getByRole("link", { name: /Reserve your timepiece/i }).click();
  for (const [name, value] of [
    ["Your name", "Local QA Collector"],
    ["Email address", "qa@example.com"],
    ["Delivery country", "Canada"],
    ["City or region", "Toronto"],
  ]) {
    await page.getByLabel(name, { exact: true }).fill(value);
  }
  await page.getByRole("button", { name: /Review reservation/i }).click();
  await page.getByRole("button", { name: /Confirm & hold timepiece/i }).click();
  await page.locator(".receipt-reference").waitFor();
  const reference = (await page.locator(".receipt-reference").innerText()).replace(/^Request /, "");
  assert.match(reference, /^FA-/);

  // Capture persisted order immediately so finally always releases SKU 6161 even if a receipt UI assertion fails
  const list = await (await context.request.get(base + "/api/admin/orders")).json();
  order = list.orders.find((o) => o.reference === reference);
  assert(order);
  assert.equal(order.stockHeld, true);

  await audit("saved reservation receipt desktop");
  await page.screenshot({ path: out + "/receipt-desktop.png", fullPage: true });

  // 2. Verify live D1 stock dropped 1 -> 0 on storefront immediately
  await page.goto(base + "/product/6161", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Reserved \/ Out of stock/i }).waitFor();
  checks.push({ label: "Live D1 atomic hold drops SKU 6161 to Reserved / Out of stock", result: "pass" });

  // 3. Verify /atelier displays reservation & On-Hand Watch Stock editor

  await page.goto(base + "/atelier", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: reference, exact: true }).waitFor();
  await audit("private atelier desktop");
  await page.screenshot({ path: out + "/tracker-desktop.png", fullPage: true });

  // Test live stock adjustment in /atelier for SKU 6158 -> 2 -> 1
  const stockInput = page.getByLabel("Stock count for SKU 6158");
  await stockInput.fill("2");
  await stockInput.locator("xpath=ancestor::tr").getByRole("button", { name: "Save" }).click();
  await page.getByRole("status").filter({ hasText: "SKU 6158 updated to 2" }).waitFor();
  await stockInput.fill("1");
  await stockInput.locator("xpath=ancestor::tr").getByRole("button", { name: "Save" }).click();
  await page.getByRole("status").filter({ hasText: "SKU 6158 updated to 1" }).waitFor();
  checks.push({ label: "Atelier live D1 stock editor updates & restores SKU 6158", result: "pass" });

  // Open & edit reservation
  await Promise.all([
    page.waitForResponse((response) => response.url() === base + "/api/admin/orders/" + order.id && response.request().method() === "GET"),
    page.getByRole("button", { name: reference, exact: true }).click(),
  ]);
  await page.getByLabel("Order status", { exact: true }).selectOption("quoted");
  await page.getByLabel("Final quote total · USD").fill("3900.00");
  await page.getByLabel("Private fulfilment notes").fill("LOCAL QA ONLY — cancelling after verification.");
  await page.getByRole("button", { name: "Save request", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Request updated." }).waitFor();
  await audit("order editor desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "Atelier mobile overflow");
  await audit("order editor mobile");

  const csv = await context.request.get(base + "/api/admin/export");
  assert.equal(csv.status(), 200);
  assert((await csv.text()).includes(reference));
  checks.push({ label: "Watch reservation, D1 hold, owner edit, live inventory edit, and CSV export", result: "pass" });
  assert.deepEqual(errors, []);
} catch (error) {
  await page.screenshot({ path: out + "/failure.png", fullPage: true });
  throw error;
} finally {
  if (order) {
    const saved = await (await context.request.get(base + "/api/admin/orders/" + order.id)).json();
    const result = await context.request.patch(base + "/api/admin/orders/" + order.id, {
      headers: { Origin: base },
      data: {
        revision: saved.revision,
        status: "cancelled",
        notes: "Archived synthetic local QA reservation. Stock automatically restored.",
        tracking: "",
        quotedTotalCents: saved.quotedTotalCents,
        paymentReceivedCents: null,
        archived: true,
      },
    });
    assert.equal(result.status(), 200);
    // Verify SKU 6161 stock automatically restored back to 1
    const cat = await (await context.request.get(base + "/api/catalogue")).json();
    assert.equal(cat.products.find((p) => p.sku === "6161").stock, 1, "Cancelling QA reservation must restore SKU 6161 stock to 1");
  }
  await writeFile(out + "/report.json", JSON.stringify({ base, checkedAt: new Date().toISOString(), checks, errors }, null, 2) + "\n");
  await browser.close();
}

console.log(JSON.stringify({ checks: checks.length, errors, result: "passed", stockRestored: true }, null, 2));
