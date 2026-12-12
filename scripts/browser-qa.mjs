/* global window, document, innerWidth, getComputedStyle */
import { chromium, webkit } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const base = process.env.QA_BASE_URL ?? "http://127.0.0.1:4174";
const out = "qa/watches";
await mkdir(out, { recursive: true });

const catalogue = JSON.parse(await readFile("src/data/catalogue.snapshot.json", "utf8"));
const browser = await chromium.launch({ headless: true });

const report = {
  base,
  checkedAt: new Date().toISOString(),
  routes: [],
  viewports: [],
  checks: [],
  errors: [],
  webkit: {},
  boundary: "Local Playwright Chromium + WebKit QA; no live Formspree email or payment attempted.",
};

const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on("pageerror", (e) => report.errors.push("pageerror: " + e.message));
page.on("console", (m) => {
  if (m.type() === "error") report.errors.push("console: " + m.text());
});
page.on("response", (r) => {
  if (r.status() >= 400) report.errors.push(`${r.status()} ${r.url()}`);
});

const axePath = require.resolve("axe-core/axe.min.js");

async function audit(label) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
    }));
  });
  if (result.length) report.checks.push({ label, violations: result });
  else report.checks.push({ label, axe: "pass" });
}

async function snap(name, fullPage = true) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: `${out}/${name}.png`, fullPage, animations: "disabled" });
}

try {
  // 1. Crawl ALL 60 public watch routes (11 editorial/tool routes + all 49 /product/:sku routes)
  const routes = [
    "/",
    "/shop",
    "/shop/feri",
    "/shop/posh",
    "/shop/sets",
    "/compare",
    "/matcher",
    "/client-care",
    "/journal",
    "/journal/choosing-your-watch",
    "/journal/wrist-sizing-and-care",
    ...catalogue.products.map((p) => "/product/" + p.sku),
  ];

  for (const route of routes) {
    const response = await page.goto(base + route, { waitUntil: "networkidle" });
    assert.equal(response.status(), 200, `Expected 200 on ${route}`);
    await page.locator("h1").waitFor();
    await page.evaluate(() => document.fonts.ready);
    // Force eager decode of visible images on route check
    const info = await page.evaluate(async () => {
      for (const img of document.images) {
        img.loading = "eager";
      }
      await Promise.all(
        [...document.images].map(
          (img) =>
            img.complete ||
            new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
            }),
        ),
      );
      return {
        title: document.title,
        h1: document.querySelector("h1")?.textContent?.trim(),
        overflow: document.documentElement.scrollWidth > innerWidth,
        brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
        deadLinks: [...document.querySelectorAll("a")].filter((a) => a.getAttribute("href")?.includes("/shop/shoes")).length,
      };
    });
    assert.equal(info.overflow, false, `Overflow on ${route}`);
    assert.equal(info.deadLinks, 0, `Shoe link leaked on ${route}`);
    assert.deepEqual(info.brokenImages, [], `Broken images on ${route}: ${info.brokenImages.join(", ")}`);
    report.routes.push({ route, ...info });

    if (["/shop", "/product/6161", "/compare", "/matcher", "/client-care", "/journal/choosing-your-watch"].includes(route)) {
      await audit(route + " desktop");
    }
  }
  report.checks.push({ label: `All ${routes.length} watch routes (including 49 SKUs), zero broken images & zero shoe links`, result: "pass" });

  // 2. Responsive checks across 5 widths (1440, 1024, 768, 390, 320)
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    for (const route of ["/", "/shop", "/product/6161", "/compare", "/matcher"]) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(overflow, false, `Horizontal overflow at ${width}px on ${route}`);
      report.viewports.push({ width, route, overflow });
    }
    if (width === 1440 || width === 390) {
      await page.goto(base + "/", { waitUntil: "networkidle" });
      await snap("home-" + width);
      await audit("home " + width);
    }
  }

  // 3. Interactive watch superpowers in Chromium (1440px)
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3a. Shop live swatch switching, search & sort
  await page.goto(base + "/shop", { waitUntil: "networkidle" });
  await snap("shop-desktop");
  const firstCard = page.locator(".silhouette-card").first();
  const initialHref = await firstCard.locator("h3 a").getAttribute("href");
  await firstCard.locator(".swatch-dot").nth(1).click();
  const switchedHref = await firstCard.locator("h3 a").getAttribute("href");
  assert.notEqual(switchedHref, initialHref, "Live swatch click should switch SKU");

  await page.getByLabel("Search watches by name, SKU, brand, colour, or movement").fill("zzzzzz");
  assert.equal(await page.getByRole("heading", { name: "No timepieces match those filters." }).count(), 1);
  await page.getByRole("button", { name: "Clear filters", exact: true }).last().click();
  await page.getByRole("button", { name: /All SKUs/i }).click();
  await page.waitForFunction(() => new URLSearchParams(window.location.search).get("view") === "all");
  const minPrice = (Math.min(...catalogue.products.map((p) => p.usdCents)) / 100).toFixed(2);
  await page.getByLabel("Sort watches").selectOption("price-asc");
  await page.waitForFunction((expected) => document.querySelector(".shop-grid .price__primary")?.textContent.includes(expected), minPrice);
  report.checks.push({ label: "Shop live finish swatch switching, search, empty state, All SKUs view, and price sort", result: "pass" });

  // 3b. Product page Campaign Ad <-> Unedited Macro toggle, zoom dialog & Wrist-Fit Visualizer
  await page.goto(base + "/product/6161", { waitUntil: "networkidle" });
  await snap("product-6161-desktop");
  const mainImg = page.locator(".product-gallery__main img");
  const campaignSrc = await mainImg.getAttribute("src");
  assert(campaignSrc.includes("campaign-ad"), "SKU 6161 should lead with Antigravity Campaign Ad");
  await page.getByRole("button", { name: /Unedited Macro/i }).click();
  const macroSrc = await mainImg.getAttribute("src");
  assert(macroSrc.includes("original-01"), "Toggle should switch cleanly to untouched original macro");
  await page.getByRole("button", { name: "View larger product image" }).click();
  assert(await page.locator("dialog").evaluate((d) => d.open));
  await page.keyboard.press("Escape");
  assert(!(await page.locator("dialog").evaluate((d) => d.open)));

  // Wrist-Fit Visualizer preset changes readout
  await page.getByRole("button", { name: /^Petite/i }).click();
  assert(await page.locator(".wrist-fit__summary").innerText().then((t) => t.includes("150 mm")));
  await page.getByRole("button", { name: /^Large/i }).click();
  assert(await page.locator(".wrist-fit__summary").innerText().then((t) => t.includes("196 mm")));
  report.checks.push({ label: "PDP Campaign Ad <-> Unedited Macro toggle, zoom dialog, and Wrist-Fit Visualizer", result: "pass" });

  // 3c. Compare Tray & 1:1 Scale Comparer
  await page.getByRole("button", { name: /Compare 1:1/i }).click();
  await page.goto(base + "/product/7918", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Compare 1:1/i }).click();
  await page.locator(".compare-tray__cta").click();
  await page.locator(".compare-scale-stage").waitFor();
  assert.equal(await page.locator(".compare-scale-card").count(), 2);
  await snap("compare-desktop");
  report.checks.push({ label: "Compare tray & 1:1 Scale Comparer flow", result: "pass" });

  // 3d. Guided Watch Matcher
  await page.goto(base + "/matcher", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Petite/i }).click();
  await page.getByRole("button", { name: /Coordinated Gift Set/i }).click();
  assert.equal(await page.locator(".matcher-card").count(), 3);
  await snap("matcher-desktop");
  report.checks.push({ label: "Guided Watch Matcher 3-silhouette recommendations", result: "pass" });

  // 3e. Bag persistence & Checkout review (without submitting live)
  await page.goto(base + "/product/6161", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Add to bag & hold/i }).click();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open bag, 1 items", exact: true }).click();
  await page.getByRole("link", { name: /Reserve your timepiece/i }).click();
  await page.getByRole("button", { name: /Review reservation/i }).click();
  assert(await page.getByRole("alert").isVisible());
  for (const [label, value] of [
    ["Your name", "Preview Collector"],
    ["Email address", "preview@example.com"],
    ["Delivery country", "Canada"],
    ["City or region", "Toronto"],
  ]) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  await page.getByRole("button", { name: /Review reservation/i }).click();
  assert(await page.getByRole("button", { name: /Confirm & hold timepiece/i }).isVisible());
  await audit("checkout review desktop");
  await page.getByRole("button", { name: "Edit your bag" }).click();
  await page.getByRole("button", { name: "Clear bag", exact: true }).click();
  await page.getByRole("button", { name: "Close bag", exact: true }).click();
  report.checks.push({ label: "Bag persistence, checkout validation, and reservation review", result: "pass" });

  // Mobile product screenshot
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/product/6161", { waitUntil: "networkidle" });
  await snap("product-6161-mobile");

  // Reduced motion
  await page.emulateMedia({ reducedMotion: "reduce" });
  const duration = await page.locator(".product-stage img").first().evaluate((e) => getComputedStyle(e).transitionDuration);
  report.checks.push({ label: "Reduced motion", transitionDuration: duration });

  // 4. WebKit (Safari) smoke pass
  const wkBrowser = await webkit.launch({ headless: true });
  try {
    const wkCtx = await wkBrowser.newContext({ viewport: { width: 1280, height: 840 } });
    const wkPage = await wkCtx.newPage();
    const wkErrors = [];
    wkPage.on("pageerror", (e) => wkErrors.push(e.message));
    for (const route of ["/", "/shop", "/product/6161", "/compare", "/matcher"]) {
      const res = await wkPage.goto(base + route, { waitUntil: "networkidle" });
      assert.equal(res.status(), 200);
      const ov = await wkPage.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(ov, false, `WebKit overflow on ${route}`);
    }
    await wkPage.setViewportSize({ width: 390, height: 844 });
    await wkPage.goto(base + "/product/6161", { waitUntil: "networkidle" });
    assert.equal(await wkPage.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "WebKit 390px overflow");
    assert.deepEqual(wkErrors, [], "WebKit page errors: " + wkErrors.join("; "));
    report.webkit = { routesChecked: 5, mobile390Checked: true, errors: wkErrors, result: "pass" };
    report.checks.push({ label: "WebKit (Safari) desktop & 390px smoke pass", result: "pass" });
  } finally {
    await wkBrowser.close();
  }

  assert.deepEqual(report.errors, [], "Browser errors encountered: " + report.errors.join("; "));
  const violations = report.checks.filter((c) => c.violations?.length);
  report.result = violations.length ? "needs accessibility fixes" : "passed";
  await writeFile(`${out}/browser-report.json`, JSON.stringify(report, null, 2) + "\n");
  console.log(
    JSON.stringify(
      {
        result: report.result,
        routes: report.routes.length,
        viewports: report.viewports.length,
        webkit: report.webkit.result,
        errors: report.errors,
        violations,
      },
      null,
      2,
    ),
  );
  if (violations.length) process.exitCode = 1;
} catch (error) {
  report.result = "failed";
  report.failure = error.stack;
  await snap("failure");
  await writeFile(`${out}/browser-report.json`, JSON.stringify(report, null, 2));
  throw error;
} finally {
  await browser.close();
}
