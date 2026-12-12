import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createProductionApp } from "../server/production.mjs";

const PASS = "tenpast-test-vault-password-2026";
const authHeader = "Basic " + Buffer.from(`admin:${PASS}`).toString("base64");

async function startTestServer(t, overrides = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "tenpast-prod-"));
  const app = await createProductionApp({
    dataDir: dir,
    publicUrl: "https://tenpast.shop",
    adminPassword: PASS,
    ...overrides,
  });
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  const { port } = app.server.address();
  const base = `http://127.0.0.1:${port}`;
  t.after(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });
  return { base };
}

test("serves public watch storefront, health, catalogue, and brand media without auth", async (t) => {
  const { base } = await startTestServer(t);
  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);

  const cat = await fetch(`${base}/api/catalogue`);
  assert.equal(cat.status, 200);
  assert.equal((await cat.json()).products.length, 49);

  const fav = await fetch(`${base}/api/media/brand/favicon-64.webp`);
  assert.equal(fav.status, 200);
  assert.equal(fav.headers.get("content-type"), "image/webp");

  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /tenpast/i);
});

test("blocks spoofed oai headers and enforces Basic Auth on /atelier and /api/admin/*", async (t) => {
  const { base } = await startTestServer(t);

  // Anonymous /api/admin/* must reject even with spoofed oai-authenticated-user-id
  const spoofed = await fetch(`${base}/api/admin/orders`, {
    headers: { "oai-authenticated-user-id": "tenpast-owner" },
  });
  assert.equal(spoofed.status, 401);

  // /atelier/ normalizes to /atelier so browser Basic Auth applies at "/" scope for /api/admin/*
  const slashAtelier = await fetch(`${base}/atelier/`, { redirect: "manual" });
  assert.equal(slashAtelier.status, 302);
  assert.equal(slashAtelier.headers.get("location"), "/atelier");

  // /atelier prompts Basic Auth cleanly (including percent-encoded & malformed paths)
  const unauthAtelier = await fetch(`${base}/atelier`);
  assert.equal(unauthAtelier.status, 401);
  assert.match(unauthAtelier.headers.get("www-authenticate") || "", /^Basic realm=/);

  const encodedAtelier = await fetch(`${base}/%61telier/index.html`);
  assert.equal(encodedAtelier.status, 401);

  const encodedRoot = await fetch(`${base}/%61telier`);
  assert.equal(encodedRoot.status, 401);

  const malformed = await fetch(`${base}/%E0%A4%A`);
  assert.equal(malformed.status, 400);

  // Valid Basic Auth opens /atelier and authorizes HTTPS-proxied admin mutations
  const authedAtelier = await fetch(`${base}/atelier`, { headers: { authorization: authHeader } });
  assert.equal(authedAtelier.status, 200);

  const invUpdate = await fetch(`${base}/api/admin/inventory/6161`, {
    method: "PATCH",
    headers: {
      authorization: authHeader,
      "content-type": "application/json",
      "x-forwarded-proto": "https",
      "x-forwarded-host": "tenpast.shop",
      origin: "https://tenpast.shop",
    },
    body: JSON.stringify({ stock: 3 }),
  });
  assert.equal(invUpdate.status, 200);
  assert.equal((await invUpdate.json()).stock, 3);
});

test("fails closed on /atelier when ATELIER_ADMIN_PASSWORD is unset or too short", async (t) => {
  const { base } = await startTestServer(t, { adminPassword: "" });
  const res = await fetch(`${base}/atelier`, { headers: { authorization: authHeader } });
  assert.equal(res.status, 503);
  const apiRes = await fetch(`${base}/api/admin/inventory`, { headers: { authorization: authHeader } });
  assert.equal(apiRes.status, 401);
});
