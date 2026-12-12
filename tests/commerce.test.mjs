import test from "node:test";
import assert from "node:assert/strict";
import { createLocalDatabase } from "../server/local-d1.mjs";
import worker from "../worker/application.js";
import { catalogueSeed, getCatalogue } from "../server/catalogue.js";
import { notifyOrder, notificationEndpoint, validateNotificationEndpoint } from "../server/notifications.js";
import { setSetting } from "../server/common.js";

const origin = "https://atelier.test";
const p0 = catalogueSeed.products[0]; // 6161 Conquest Automatic
const p1 = catalogueSeed.products[1];

const input = (overrides = {}) => ({
  customer: { name: "Test Collector", email: "collector@example.com", country: "Canada", city: "Toronto", postal: "", notes: "Test only" },
  items: [{ sku: p0.sku, size: "", quantity: 1, unitPriceCents: p0.usdCents }],
  ...overrides,
});

function setup(t, extra = {}) {
  const DB = createLocalDatabase(":memory:");
  const env = { DB, ADMIN_USER_ID: "owner", RATE_LIMIT_SALT: "test", ...extra };
  const pending = [];
  t.after(async () => {
    await Promise.allSettled(pending);
    DB.close();
  });
  const request = async (path, { method = "GET", body, owner = false, headers = {} } = {}) => {
    const req = new Request(origin + path, {
      method,
      headers: {
        origin,
        "content-type": "application/json",
        "cf-connecting-ip": "192.0.2.1",
        ...(owner ? { "oai-authenticated-user-id": "owner" } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return worker.fetch(req, env, { waitUntil: (promise) => pending.push(promise) });
  };
  const order = async (body = input(), key = crypto.randomUUID()) =>
    request("/api/orders", { method: "POST", body, headers: { "idempotency-key": key } });
  return { DB, env, request, order, pending };
}

test("saves a watch reservation, atomically decrements D1 stock 1->0, and blocks a second buyer", async (t) => {
  const { order, request, DB } = setup(t);
  const first = await order();
  assert.equal(first.status, 201);
  const receipt = await first.json();
  assert.match(receipt.reference, /^FA-/);
  assert.equal(receipt.status, "received");
  assert.equal(receipt.reserved, true);
  assert.equal(receipt.customer, undefined);

  const invAfter = await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first();
  assert.equal(invAfter.stock, 0);

  // Second buyer attempting to order the same 1-of-1 watch gets 409 and stock never goes negative
  const second = await order();
  assert.equal(second.status, 409);
  const invAfterSecond = await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first();
  assert.equal(invAfterSecond.stock, 0);
  assert.equal((await DB.prepare("SELECT count(*) AS count FROM order_requests").first()).count, 1);

  // Public /api/catalogue immediately reflects 0 stock offline-first
  const cat = await (await request("/api/catalogue")).json();
  assert.equal(cat.products.find((p) => p.sku === p0.sku).stock, 0);
});

test("concurrent 1-of-1 orders from two distinct buyers allow exactly one reservation", async (t) => {
  const { order, DB } = setup(t);
  const results = await Promise.all([order(input(), crypto.randomUUID()), order(input(), crypto.randomUUID())]);
  const statuses = results.map((r) => r.status).sort();
  assert.deepEqual(statuses, [201, 409]);
  const inv = await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first();
  assert.equal(inv.stock, 0);
  assert.equal((await DB.prepare("SELECT count(*) AS count FROM order_requests").first()).count, 1);
});

test("repeat submissions with the same idempotency key return 200 without decrementing stock twice", async (t) => {
  const { order, request, DB } = setup(t);
  await request(`/api/admin/inventory/${p0.sku}`, { method: "PATCH", owner: true, body: { stock: 3 } });
  const key = crypto.randomUUID();
  assert.equal((await order(input(), key)).status, 201);
  assert.equal((await order(input(), key)).status, 200);
  const inv = await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first();
  assert.equal(inv.stock, 2);
  assert.equal((await DB.prepare("SELECT count(*) AS count FROM order_requests").first()).count, 1);
  const conflict = await order(input({ customer: { ...input().customer, name: "Different client" } }), key);
  assert.equal(conflict.status, 409);
});

test("cancelling restores held stock exactly once; repeated cancel/refund edits never double-restore", async (t) => {
  const { order, request, DB } = setup(t);
  assert.equal((await order()).status, 201);
  assert.equal((await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first()).stock, 0);

  let saved = (await (await request("/api/admin/orders", { owner: true })).json()).orders[0];
  assert.equal(saved.stockHeld, true);

  // Cancel -> restores stock 0 -> 1 and clears stockHeld
  const r1 = await request(`/api/admin/orders/${saved.id}`, {
    owner: true,
    method: "PATCH",
    body: { revision: saved.revision, status: "cancelled", notes: "Client changed mind", tracking: "", quotedTotalCents: null, paymentReceivedCents: null, archived: false },
  });
  assert.equal(r1.status, 200);
  saved = await r1.json();
  assert.equal(saved.stockHeld, false);
  assert.equal((await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first()).stock, 1);

  // Reopening a released order back to an active status must be rejected (409 order_released) so it cannot bypass atomic stock holds
  const reopen = await request(`/api/admin/orders/${saved.id}`, {
    owner: true,
    method: "PATCH",
    body: { revision: saved.revision, status: "confirmed", notes: "Try reopen", tracking: "", quotedTotalCents: null, paymentReceivedCents: null, archived: false },
  });
  assert.equal(reopen.status, 409);
  assert.equal((await reopen.json()).error, "order_released");
  assert.equal((await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first()).stock, 1);

  // Follow-up edit moving cancelled -> refunded must succeed and NOT restore a second time!
  const r2 = await request(`/api/admin/orders/${saved.id}`, {
    owner: true,
    method: "PATCH",
    body: { revision: saved.revision, status: "refunded", notes: "Updated record", tracking: "", quotedTotalCents: null, paymentReceivedCents: null, archived: true },
  });
  assert.equal(r2.status, 200);
  assert.equal((await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first()).stock, 1);

  // Legacy pre-migration row (default stock_held = 0) must never fabricate phantom stock on cancellation
  const legacyId = crypto.randomUUID();
  const now = new Date().toISOString();
  await DB.prepare(
    "INSERT INTO order_requests (id, reference, idempotency_key, request_hash, customer_name, customer_email, customer_json, lines_json, subtotal_cents, created_at, updated_at, catalogue_checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      legacyId,
      "FA-LEGACY-0001",
      "legacy-key",
      "legacy-hash",
      "Legacy Client",
      "legacy@example.com",
      JSON.stringify({ name: "Legacy Client", email: "legacy@example.com", country: "Canada", city: "Toronto" }),
      JSON.stringify([{ sku: p0.sku, name: p0.name, image: p0.images[0], size: "", quantity: 1, unitPriceCents: p0.usdCents }]),
      p0.usdCents,
      now,
      now,
      now,
    )
    .run();
  const cancelLegacy = await request(`/api/admin/orders/${legacyId}`, {
    owner: true,
    method: "PATCH",
    body: { revision: 1, status: "cancelled", notes: "Cancel legacy", tracking: "", quotedTotalCents: null, paymentReceivedCents: null, archived: true },
  });
  assert.equal(cancelLegacy.status, 200);
  assert.equal((await DB.prepare("SELECT stock FROM inventory WHERE sku = ?").bind(p0.sku).first()).stock, 1);
});

test("owner can view and update live on-hand inventory in /atelier without redeploying", async (t) => {
  const { request } = setup(t);
  assert.equal((await request("/api/admin/inventory")).status, 401);
  assert.equal((await request("/api/admin/inventory", { headers: { "oai-authenticated-user-id": "other" } })).status, 403);

  const list = await (await request("/api/admin/inventory", { owner: true })).json();
  assert.equal(list.items.length, 49);

  const upd = await request(`/api/admin/inventory/${p1.sku}`, { method: "PATCH", owner: true, body: { stock: 4 } });
  assert.equal(upd.status, 200);
  assert.equal((await upd.json()).stock, 4);

  const cat = await (await request("/api/catalogue")).json();
  assert.equal(cat.products.find((p) => p.sku === p1.sku).stock, 4);

  // Validation guards
  assert.equal((await request(`/api/admin/inventory/${p1.sku}`, { method: "PATCH", owner: true, body: { stock: -1 } })).status, 400);
  assert.equal((await request("/api/admin/inventory/999999", { method: "PATCH", owner: true, body: { stock: 2 } })).status, 404);
});

test("offline-first catalogue makes zero DesignerMall API calls and removes legacy refresh route", async (t) => {
  const { env, request } = setup(t);
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("Unexpected outbound network fetch during offline catalogue check!");
  };
  try {
    const cat = await getCatalogue(env);
    assert.equal(cat.products.length, 49);
    assert.equal(cat.live.freshness, "owner-inventory");
    assert.equal((await request("/api/admin/catalogue/refresh", { method: "POST", owner: true, body: {} })).status, 404);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("rejects tampered prices, shoe sizes, and non-existent SKUs without inserting", async (t) => {
  const { order, DB } = setup(t);
  assert.equal((await order(input({ items: [{ sku: p0.sku, size: "", quantity: 1, unitPriceCents: 1 }] }))).status, 409);
  assert.equal((await order(input({ items: [{ sku: p0.sku, size: "10", quantity: 1, unitPriceCents: p0.usdCents }] }))).status, 409);
  assert.equal((await order(input({ items: [{ sku: "6411", size: "", quantity: 1, unitPriceCents: 46451 }] }))).status, 409);
  assert.equal((await DB.prepare("SELECT count(*) AS count FROM order_requests").first()).count, 0);
});

test("rejects anonymous, different-account, cross-origin, and malformed requests", async (t) => {
  const { request, order } = setup(t);
  await order();
  for (const path of ["/api/admin/orders", "/api/admin/settings", "/api/admin/export", "/api/admin/inventory"]) {
    assert.equal((await request(path)).status, 401);
    assert.equal((await request(path, { headers: { "oai-authenticated-user-id": "someone-else" } })).status, 403);
  }
  assert.equal((await request("/api/orders", { method: "POST", body: input(), headers: { origin: "https://evil.test" } })).status, 403);
  assert.equal((await order(input({ customer: { ...input().customer, name: "x".repeat(121) } }))).status, 400);
  assert.equal((await order(input({ website: "spam" }))).status, 400);
  assert.equal((await order(input({ customer: { ...input().customer, notes: "x".repeat(25000) } }))).status, 413);
  assert.equal((await request("/api/orders", { method: "POST", body: input(), headers: { "content-type": "text/plain" } })).status, 415);
});

test("owner bootstrap is authenticated, secret-protected and cannot replace an owner", async (t) => {
  const { request, env } = setup(t, { ADMIN_USER_ID: undefined, OWNER_SETUP_SECRET: "test-secret" });
  assert.equal((await request("/api/admin/bootstrap", { method: "POST", body: {}, headers: { "x-owner-setup": "test-secret" } })).status, 401);
  assert.equal((await request("/api/admin/bootstrap", { method: "POST", owner: true, body: {}, headers: { "x-owner-setup": "wrong" } })).status, 403);
  assert.equal((await request("/api/admin/bootstrap", { method: "POST", owner: true, body: {}, headers: { "x-owner-setup": "test-secret" } })).status, 200);
  assert.equal((await request("/api/admin/bootstrap", { method: "POST", body: {}, headers: { "x-owner-setup": "test-secret", "oai-authenticated-user-id": "other" } })).status, 404);
  assert.equal((await (await request("/api/session", { owner: true })).json()).isAdmin, true);
  env.OWNER_SETUP_SECRET = undefined;
  assert.equal((await request("/api/admin/bootstrap", { method: "POST", owner: true, body: {} })).status, 404);
});

test("email failure never loses a reservation; explicit retry sends once and omits reseller commission text", async (t) => {
  let calls = 0;
  const { order, request, env, pending } = setup(t, {
    FORMSPREE_ENDPOINT: "https://formspree.io/f/testform",
    NOTIFICATION_FETCH: async (_url, options) => {
      calls++;
      const payload = JSON.parse(options.body);
      assert.match(payload.message, /SKU 6161/);
      assert.match(payload.message, /Order subtotal/);
      assert.ok(!payload.message.includes("Expected commission"));
      return calls === 1 ? new Response("", { status: 503 }) : Response.json({ ok: true });
    },
  });
  assert.equal((await order()).status, 201);
  await Promise.all(pending);
  let list = await (await request("/api/admin/orders", { owner: true })).json();
  const id = list.orders[0].id;
  assert.equal(list.orders[0].notification.status, "failed");
  assert.equal((await notifyOrder(env, id, { force: true })).sent, true);
  await notifyOrder(env, id, { force: true });
  assert.equal(calls, 2);
  list = await (await request("/api/admin/orders", { owner: true })).json();
  assert.equal(list.orders[0].notification.status, "sent");
});

test("rate limits new requests while allowing idempotent receipt recovery", async (t) => {
  const { order, request } = setup(t);
  await request(`/api/admin/inventory/${p0.sku}`, { method: "PATCH", owner: true, body: { stock: 20 } });
  const key = crypto.randomUUID();
  assert.equal((await order(input(), key)).status, 201);
  for (let i = 1; i < 10; i++) assert.equal((await order()).status, 201);
  assert.equal((await order()).status, 429);
  assert.equal((await order(input(), key)).status, 200);
});

test("CSV is private, lists watch items cleanly, and escapes spreadsheet formulas", async (t) => {
  const { order, request } = setup(t);
  await order(input({ customer: { ...input().customer, name: "=SUM(1+1)" } }));
  const r = await request("/api/admin/export", { owner: true });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("cache-control"), "no-store");
  const csv = await r.text();
  assert(csv.includes("\"'=SUM(1+1)\""));
  assert(csv.includes("6161 x1"));
  assert(csv.includes("Order Subtotal USD"));
});

test("validates Formspree endpoints, drafts persistence, and WebP media routes", async (t) => {
  for (const endpoint of ["https://evil.test/f/abcdef", "http://127.0.0.1/f/abcdef", "https://formspree.io/f/abcdef?x=1"]) {
    assert.throws(() => validateNotificationEndpoint(endpoint));
  }
  assert.equal(validateNotificationEndpoint("https://formspree.io/f/abcdefgh"), "https://formspree.io/f/abcdefgh");

  const { order, request, env } = setup(t, {
    ASSETS: {
      fetch: async (req) => {
        assert.equal(new URL(req.url).pathname, "/products/6161/optimized/campaign-ad-1200.webp");
        return new Response(req.method === "HEAD" ? null : "WEBP", { headers: { "content-type": "application/octet-stream" } });
      },
    },
  });
  await setSetting(env, "formspree_endpoint", "https://formspree.io/f/newform1");
  assert.equal(await notificationEndpoint(env), "https://formspree.io/f/newform1");

  const mediaRes = await request("/api/media/products/6161/optimized/campaign-ad-1200.webp");
  assert.equal(mediaRes.status, 200);
  assert.equal(mediaRes.headers.get("content-type"), "image/webp");
  assert.equal((await request("/api/media/assets/private.json")).status, 404);

  await order();
  const saved = (await (await request("/api/admin/orders", { owner: true })).json()).orders[0];
  const draftRes = await request(`/api/admin/orders/${saved.id}/drafts`, {
    method: "POST",
    owner: true,
    body: { kind: "quote", subject: "Quote for review", body: "PRIVATE DRAFT", revision: 0, orderRevision: saved.revision },
  });
  assert.equal(draftRes.status, 200);
  assert.equal((await draftRes.json()).drafts[0].revision, 1);
});
