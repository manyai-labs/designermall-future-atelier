import { cleanText, db, digest, HttpError, nowIso, rateLimit } from "./common.js";
import { getCatalogue } from "./catalogue.js";
import { notifyOrder } from "./notifications.js";
export const ORDER_STATUSES = ["requested", "quoted", "confirmed", "paid", "shipped", "delivered", "cancelled", "refunded"];

export function validateOrderPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "invalid_request", "Please review your request.");
  if (body.website) throw new HttpError(400, "invalid_request", "Please submit the request from the order form.");
  const contact = body.customer || {};
  const customer = {
    name: cleanText(contact.name, 120, true), email: cleanText(contact.email, 254, true).toLowerCase(),
    country: cleanText(contact.country, 120, true), city: cleanText(contact.city, 120, true),
    postal: cleanText(contact.postal || "", 32), notes: cleanText(contact.notes || "", 800),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new HttpError(400, "invalid_email", "Enter a valid email address.");
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) throw new HttpError(400, "invalid_items", "Choose between one and thirty product selections.");
  const seen = new Set();
  const items = body.items.map((item) => {
    const sku = cleanText(item?.sku, 32, true), size = cleanText(item?.size || "", 32);
    const quantity = item?.quantity, unitPriceCents = item?.unitPriceCents;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10 || !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 1) throw new HttpError(400, "invalid_items", "Check product quantities and prices.");
    const key = JSON.stringify([sku, size]);
    if (seen.has(key)) throw new HttpError(400, "duplicate_variant", "Combine matching product sizes into one bag line.");
    seen.add(key);
    return { sku, size, quantity, unitPriceCents };
  }).sort((a, b) => a.sku.localeCompare(b.sku) || a.size.localeCompare(b.size));
  if (items.reduce((sum, item) => sum + item.quantity, 0) > 100) throw new HttpError(400, "invalid_items", "Please contact us about larger orders.");
  return { customer, items };
}
function receipt(row) {
  return { reference: row.reference, receivedAt: row.created_at, subtotalCents: row.subtotal_cents, currency: "USD", status: "received" };
}
export async function createOrder(request, env, body, ctx) {
  const input = validateOrderPayload(body);
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[a-zA-Z0-9_-]{20,100}$/.test(key)) throw new HttpError(400, "missing_request_key", "Please refresh the request page and try again.");
  const keyHash = await digest(key), hash = await digest(JSON.stringify(input));
  const database = db(env);
  const duplicate = await database.prepare("SELECT * FROM order_requests WHERE idempotency_key = ?").bind(keyHash).first();
  if (duplicate) {
    if (duplicate.request_hash !== hash) throw new HttpError(409, "request_key_conflict", "Your request changed. Please review it again before submitting.");
    return { receipt: receipt(duplicate), duplicate: true };
  }
  const catalogue = await getCatalogue(env, { requireFresh: true });
  const issues = [];
  const lines = input.items.map((item) => {
    const product = catalogue.products.find((p) => p.sku === item.sku);
    if (!product) { issues.push("A selected product is no longer available."); return null; }
    const size = product.sizes.find((s) => s.label === item.size);
    const available = product.sizes.length ? Math.min(product.stock, size?.quantity || 0) : item.size ? 0 : product.stock;
    if (available < item.quantity) issues.push(product.name + (item.size ? ", size " + item.size : "") + ": check the available quantity.");
    if (product.usdCents !== item.unitPriceCents) issues.push(product.name + ": the catalogue price has changed.");
    return { sku: product.sku, name: product.name, image: product.images[0], size: item.size, quantity: item.quantity, unitPriceCents: product.usdCents };
  });
  const counts = new Map();
  for (const item of input.items) counts.set(item.sku, (counts.get(item.sku) || 0) + item.quantity);
  for (const [sku, quantity] of counts) {
    const product = catalogue.products.find(p => p.sku === sku);
    if (product && quantity > product.stock) issues.push(product.name + ": the combined size quantities exceed available stock.");
  }
  if (issues.length) throw new HttpError(409, "catalogue_changed", "Some product details changed. Review your updated bag before sending.", { issues, catalogue });
  await rateLimit(request, env);
  const id = crypto.randomUUID(), created = nowIso();
  const reference = "FA-" + created.slice(2, 10).replaceAll("-", "") + "-" + id.replaceAll("-", "").slice(0, 10).toUpperCase();
  const subtotal = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) throw new HttpError(400, "invalid_total", "Please review your bag.");
  try {
    await database.batch([
      database.prepare("INSERT INTO order_requests (id, reference, idempotency_key, request_hash, customer_name, customer_email, customer_json, lines_json, subtotal_cents, created_at, updated_at, catalogue_checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(id, reference, keyHash, hash, input.customer.name, input.customer.email, JSON.stringify(input.customer), JSON.stringify(lines), subtotal, created, created, catalogue.capturedAt),
      database.prepare("INSERT INTO order_events (id, order_id, actor_id, detail, created_at) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), id, "customer", "Request received. Stock, delivery and payment still need confirmation.", created),
    ]);
  } catch (error) {
    const existing = await database.prepare("SELECT * FROM order_requests WHERE idempotency_key = ?").bind(keyHash).first();
    if (!existing || existing.request_hash !== hash) throw error;
    return { receipt: receipt(existing), duplicate: true };
  }
  const delivery = notifyOrder(env, id).catch(() => ({ sent: false }));
  if (ctx?.waitUntil) ctx.waitUntil(delivery);
  else await delivery;
  return { receipt: { reference, receivedAt: created, subtotalCents: subtotal, currency: "USD", status: "received" }, duplicate: false };
}
export function mapOrder(row) {
  return {
    id: row.id, reference: row.reference, customer: JSON.parse(row.customer_json), lines: JSON.parse(row.lines_json),
    subtotalCents: row.subtotal_cents, expectedCommissionCents: Math.round(row.subtotal_cents * row.commission_bps / 10000),
    commissionReceivedCents: row.commission_received_cents, quotedTotalCents: row.quoted_total_cents,
    status: row.status, notes: row.notes, tracking: row.tracking, archived: Boolean(row.archived), revision: row.revision,
    createdAt: row.created_at, updatedAt: row.updated_at, catalogueCheckedAt: row.catalogue_checked_at,
    notification: { status: row.notification_status, attempts: row.notification_attempts, error: row.notification_error, sentAt: row.notified_at },
  };
}
export async function listOrders(env, url) {
  const status = url.searchParams.get("status") || "all", query = (url.searchParams.get("q") || "").trim().slice(0, 120).toLowerCase();
  const archived = url.searchParams.get("archived") === "true" ? 1 : 0;
  if (status !== "all" && !ORDER_STATUSES.includes(status)) throw new HttpError(400, "invalid_status", "Choose a valid order status.");
  const offset = Math.max(0, Math.min(100000, Math.trunc(Number(url.searchParams.get("offset"))) || 0));
  const rows = await db(env).prepare("SELECT * FROM order_requests WHERE archived = ? AND (? = 'all' OR status = ?) AND (? = '' OR instr(lower(reference || ' ' || customer_name || ' ' || customer_email), ?) > 0) ORDER BY created_at DESC, id DESC LIMIT 51 OFFSET ?").bind(archived, status, status, query, query, offset).all();
  const totals = await db(env).prepare("SELECT count(*) AS total, sum(CASE WHEN status = 'requested' THEN 1 ELSE 0 END) AS new_requests, coalesce(sum(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN subtotal_cents ELSE 0 END), 0) AS merchandise_cents, coalesce(sum(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN round(subtotal_cents * commission_bps / 10000.0) ELSE 0 END), 0) AS expected_commission_cents, coalesce(sum(commission_received_cents), 0) AS received_commission_cents FROM order_requests WHERE archived = 0").first();
  return { orders: rows.results.slice(0, 50).map(mapOrder), hasMore: rows.results.length > 50, offset, totals };
}
export async function getOrder(env, id) {
  const row = await db(env).prepare("SELECT * FROM order_requests WHERE id = ?").bind(id).first();
  if (!row) throw new HttpError(404, "order_not_found", "This request could not be found.");
  const history = await db(env).prepare("SELECT detail, created_at AS createdAt FROM order_events WHERE order_id = ? ORDER BY created_at DESC, id DESC LIMIT 50").bind(id).all();
  return { ...mapOrder(row), history: history.results };
}
export async function updateOrder(env, id, body, user) {
  if (!ORDER_STATUSES.includes(body.status) || !Number.isInteger(body.revision)) throw new HttpError(400, "invalid_update", "Choose a valid status and reload the request.");
  const notes = cleanText(body.notes || "", 4000), tracking = cleanText(body.tracking || "", 240);
  const money = (value) => {
    if (value === null || value === "") return null;
    if (!Number.isSafeInteger(value) || value < 0 || value > 1000000000) throw new HttpError(400, "invalid_amount", "Enter a valid amount.");
    return value;
  };
  const quoted = money(body.quotedTotalCents), received = money(body.commissionReceivedCents);
  const archived = body.archived === true ? 1 : 0, updated = nowIso(), changeId = crypto.randomUUID();
  const before = await getOrder(env, id);
  const detail = "Status: " + body.status + ". " + (archived ? "Archived. " : "") + "Order details saved.";
  const results = await db(env).batch([
    db(env).prepare("UPDATE order_requests SET status = ?, notes = ?, tracking = ?, quoted_total_cents = ?, commission_received_cents = ?, archived = ?, revision = revision + 1, last_change_id = ?, updated_at = ? WHERE id = ? AND revision = ?").bind(body.status, notes, tracking, quoted, received, archived, changeId, updated, id, body.revision),
    db(env).prepare("INSERT INTO order_events (id, order_id, actor_id, detail, created_at) SELECT ?, id, ?, ?, ? FROM order_requests WHERE id = ? AND last_change_id = ?").bind(changeId, user.id, detail, updated, id, changeId),
  ]);
  if (!results[0].meta.changes) throw new HttpError(409, "order_changed", "This request changed in another window. Reload it before saving.", { currentRevision: before.revision });
  return getOrder(env, id);
}
export async function exportOrders(env) {
  const rows = await db(env).prepare("SELECT * FROM order_requests ORDER BY created_at DESC LIMIT 10000").all();
  const cell = (value) => {
    let text = String(value ?? "");
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const fields = ["Reference", "Created", "Status", "Customer", "Email", "Products and sizes", "Subtotal USD", "Expected commission USD", "Commission received USD", "Quoted total USD", "Tracking", "Archived"];
  const content = [fields.map(cell).join(","), ...rows.results.map((row) => [row.reference, row.created_at, row.status, row.customer_name, row.customer_email, JSON.parse(row.lines_json).map((line) => line.sku + (line.size ? " size " + line.size : "") + " x" + line.quantity).join("; "), (row.subtotal_cents / 100).toFixed(2), (Math.round(row.subtotal_cents * row.commission_bps / 10000) / 100).toFixed(2), row.commission_received_cents === null ? "" : (row.commission_received_cents / 100).toFixed(2), row.quoted_total_cents === null ? "" : (row.quoted_total_cents / 100).toFixed(2), row.tracking, row.archived ? "Yes" : "No"].map(cell).join(","))].join("\r\n");
  return new Response("\uFEFF" + content, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="future-atelier-orders.csv"', "cache-control": "no-store" } });
}
