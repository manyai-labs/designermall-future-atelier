import { cleanText, db, digest, HttpError, nowIso, rateLimit } from "./common.js";
import { getCatalogue } from "./catalogue.js";
import { ensureInventorySeeded } from "./inventory.js";
import { notifyOrder } from "./notifications.js";

export const ORDER_STATUSES = ["requested", "quoted", "confirmed", "paid", "shipped", "delivered", "cancelled", "refunded"];
const RELEASE_STATUSES = new Set(["cancelled", "refunded"]);

export function validateOrderPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "invalid_request", "Please review your request.");
  if (body.website) throw new HttpError(400, "invalid_request", "Please submit the request from the order form.");
  const contact = body.customer || {};
  const customer = {
    name: cleanText(contact.name, 120, true),
    email: cleanText(contact.email, 254, true).toLowerCase(),
    country: cleanText(contact.country, 120, true),
    city: cleanText(contact.city, 120, true),
    postal: cleanText(contact.postal || "", 32),
    notes: cleanText(contact.notes || "", 800),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new HttpError(400, "invalid_email", "Enter a valid email address.");
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) {
    throw new HttpError(400, "invalid_items", "Choose between one and thirty timepiece selections.");
  }
  const seen = new Set();
  const items = body.items
    .map((item) => {
      const sku = cleanText(item?.sku, 32, true);
      const size = cleanText(item?.size || "", 32);
      const quantity = item?.quantity;
      const unitPriceCents = item?.unitPriceCents;
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10 || !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 1) {
        throw new HttpError(400, "invalid_items", "Check product quantities and prices.");
      }
      const key = JSON.stringify([sku, size]);
      if (seen.has(key)) throw new HttpError(400, "duplicate_variant", "Combine matching timepieces into one bag line.");
      seen.add(key);
      return { sku, size, quantity, unitPriceCents };
    })
    .sort((a, b) => a.sku.localeCompare(b.sku) || a.size.localeCompare(b.size));
  if (items.reduce((sum, item) => sum + item.quantity, 0) > 100) {
    throw new HttpError(400, "invalid_items", "Please contact us directly about larger collection orders.");
  }
  return { customer, items };
}

function receipt(row) {
  return {
    reference: row.reference,
    receivedAt: row.created_at,
    subtotalCents: row.subtotal_cents,
    currency: "USD",
    status: "received",
    reserved: Boolean(row.stock_held ?? 1),
  };
}

export async function createOrder(request, env, body, ctx) {
  const input = validateOrderPayload(body);
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[a-zA-Z0-9_-]{20,100}$/.test(key)) {
    throw new HttpError(400, "missing_request_key", "Please refresh the request page and try again.");
  }
  const keyHash = await digest(key);
  const hash = await digest(JSON.stringify(input));
  const database = db(env);

  const duplicate = await database.prepare("SELECT * FROM order_requests WHERE idempotency_key = ?").bind(keyHash).first();
  if (duplicate) {
    if (duplicate.request_hash !== hash) {
      throw new HttpError(409, "request_key_conflict", "Your request changed. Please review it again before submitting.");
    }
    return { receipt: receipt(duplicate), duplicate: true };
  }

  await ensureInventorySeeded(env);
  const catalogue = await getCatalogue(env);
  const issues = [];
  const lines = input.items.map((item) => {
    const product = catalogue.products.find((p) => p.sku === item.sku);
    if (!product) {
      issues.push("A selected timepiece is no longer in the active edit.");
      return null;
    }
    if (item.size) {
      issues.push(`${product.name}: watch references do not require a separate size option.`);
    }
    if (product.stock < item.quantity) {
      issues.push(`${product.name}: ${product.stock === 0 ? "currently reserved / out of stock." : `only ${product.stock} available.`}`);
    }
    if (product.usdCents !== item.unitPriceCents) {
      issues.push(`${product.name}: the listed USD price has been updated.`);
    }
    return {
      sku: product.sku,
      name: product.name,
      image: product.images[0],
      size: item.size,
      quantity: item.quantity,
      unitPriceCents: product.usdCents,
    };
  });

  const counts = new Map();
  for (const item of input.items) counts.set(item.sku, (counts.get(item.sku) || 0) + item.quantity);
  for (const [sku, quantity] of counts) {
    const product = catalogue.products.find((p) => p.sku === sku);
    if (product && quantity > product.stock && !issues.some((i) => i.startsWith(product.name))) {
      issues.push(`${product.name}: requested quantity exceeds available on-hand stock.`);
    }
  }

  if (issues.length) {
    throw new HttpError(409, "catalogue_changed", "Availability or pricing changed. Review your updated bag before reserving.", {
      issues,
      catalogue,
    });
  }

  await rateLimit(request, env);
  const id = crypto.randomUUID();
  const created = nowIso();
  const reference = "FA-" + created.slice(2, 10).replaceAll("-", "") + "-" + id.replaceAll("-", "").slice(0, 10).toUpperCase();
  const subtotal = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) throw new HttpError(400, "invalid_total", "Please review your bag.");

  // Atomic D1/SQLite batch: CHECK(stock >= 0) guarantees zero overselling under concurrent 1-of-1 orders.
  const decrementStatements = [...counts.entries()].map(([sku, qty]) =>
    database.prepare("UPDATE inventory SET stock = stock - ?, updated_at = ? WHERE sku = ?").bind(qty, created, sku),
  );

  try {
    await database.batch([
      ...decrementStatements,
      database
        .prepare(
          "INSERT INTO order_requests (id, reference, idempotency_key, request_hash, customer_name, customer_email, customer_json, lines_json, subtotal_cents, commission_bps, stock_held, created_at, updated_at, catalogue_checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?, ?)",
        )
        .bind(
          id,
          reference,
          keyHash,
          hash,
          input.customer.name,
          input.customer.email,
          JSON.stringify(input.customer),
          JSON.stringify(lines),
          subtotal,
          created,
          created,
          catalogue.capturedAt,
        ),
      database
        .prepare("INSERT INTO order_events (id, order_id, actor_id, detail, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(
          crypto.randomUUID(),
          id,
          "customer",
          "Reservation received and on-hand stock held. Delivery and payment details pending owner confirmation.",
          created,
        ),
    ]);
  } catch (error) {
    const existing = await database.prepare("SELECT * FROM order_requests WHERE idempotency_key = ?").bind(keyHash).first();
    if (existing) {
      if (existing.request_hash !== hash) {
        throw new HttpError(409, "request_key_conflict", "Your request changed. Please review it again before submitting.");
      }
      return { receipt: receipt(existing), duplicate: true };
    }
    const msg = String(error?.message || "");
    if (/CHECK constraint|inventory_stock_non_negative|CONSTRAINT/i.test(msg)) {
      const latestCatalogue = await getCatalogue(env);
      throw new HttpError(
        409,
        "catalogue_changed",
        "One of your selected timepieces was just reserved. Review your updated bag.",
        {
          issues: ["On-hand stock was just claimed by another reservation."],
          catalogue: latestCatalogue,
        },
      );
    }
    throw error;
  }

  const delivery = notifyOrder(env, id).catch(() => ({ sent: false }));
  if (ctx?.waitUntil) ctx.waitUntil(delivery);
  else await delivery;

  return {
    receipt: { reference, receivedAt: created, subtotalCents: subtotal, currency: "USD", status: "received", reserved: true },
    duplicate: false,
  };
}

export function mapOrder(row) {
  return {
    id: row.id,
    reference: row.reference,
    customer: JSON.parse(row.customer_json),
    lines: JSON.parse(row.lines_json),
    subtotalCents: row.subtotal_cents,
    expectedCommissionCents: Math.round((row.subtotal_cents * (row.commission_bps || 0)) / 10000),
    commissionReceivedCents: row.commission_received_cents,
    paymentReceivedCents: row.commission_received_cents,
    quotedTotalCents: row.quoted_total_cents,
    status: row.status,
    stockHeld: Boolean(row.stock_held ?? 1),
    notes: row.notes,
    tracking: row.tracking,
    archived: Boolean(row.archived),
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    catalogueCheckedAt: row.catalogue_checked_at,
    notification: {
      status: row.notification_status,
      attempts: row.notification_attempts,
      error: row.notification_error,
      sentAt: row.notified_at,
    },
  };
}

export async function listOrders(env, url) {
  const status = url.searchParams.get("status") || "all";
  const query = (url.searchParams.get("q") || "").trim().slice(0, 120).toLowerCase();
  const archived = url.searchParams.get("archived") === "true" ? 1 : 0;
  if (status !== "all" && !ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, "invalid_status", "Choose a valid order status.");
  }
  const offset = Math.max(0, Math.min(100000, Math.trunc(Number(url.searchParams.get("offset"))) || 0));
  const rows = await db(env)
    .prepare(
      "SELECT * FROM order_requests WHERE archived = ? AND (? = 'all' OR status = ?) AND (? = '' OR instr(lower(reference || ' ' || customer_name || ' ' || customer_email), ?) > 0) ORDER BY created_at DESC, id DESC LIMIT 51 OFFSET ?",
    )
    .bind(archived, status, status, query, query, offset)
    .all();
  const totals = await db(env)
    .prepare(
      "SELECT count(*) AS total, sum(CASE WHEN status = 'requested' THEN 1 ELSE 0 END) AS new_requests, coalesce(sum(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN subtotal_cents ELSE 0 END), 0) AS merchandise_cents, coalesce(sum(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN round(subtotal_cents * commission_bps / 10000.0) ELSE 0 END), 0) AS expected_commission_cents, coalesce(sum(commission_received_cents), 0) AS received_commission_cents, coalesce(sum(CASE WHEN stock_held = 1 THEN 1 ELSE 0 END), 0) AS held_orders FROM order_requests WHERE archived = 0",
    )
    .first();
  return { orders: rows.results.slice(0, 50).map(mapOrder), hasMore: rows.results.length > 50, offset, totals };
}

export async function getOrder(env, id) {
  const row = await db(env).prepare("SELECT * FROM order_requests WHERE id = ?").bind(id).first();
  if (!row) throw new HttpError(404, "order_not_found", "This request could not be found.");
  const history = await db(env)
    .prepare("SELECT detail, created_at AS createdAt FROM order_events WHERE order_id = ? ORDER BY created_at DESC, id DESC LIMIT 50")
    .bind(id)
    .all();
  return { ...mapOrder(row), history: history.results };
}

export async function updateOrder(env, id, body, user) {
  if (!ORDER_STATUSES.includes(body.status) || !Number.isInteger(body.revision)) {
    throw new HttpError(400, "invalid_update", "Choose a valid status and reload the request.");
  }
  const notes = cleanText(body.notes || "", 4000);
  const tracking = cleanText(body.tracking || "", 240);
  const money = (value) => {
    if (value === null || value === undefined || value === "") return null;
    if (!Number.isSafeInteger(value) || value < 0 || value > 1000000000) {
      throw new HttpError(400, "invalid_amount", "Enter a valid amount.");
    }
    return value;
  };
  const quoted = money(body.quotedTotalCents);
  const rawPayment = body.paymentReceivedCents !== undefined ? body.paymentReceivedCents : body.commissionReceivedCents;
  const received = money(rawPayment);
  const archived = body.archived === true ? 1 : 0;
  const updated = nowIso();
  const changeId = crypto.randomUUID();
  const before = await getOrder(env, id);

  if (!before.stockHeld && RELEASE_STATUSES.has(before.status) && !RELEASE_STATUSES.has(body.status)) {
    throw new HttpError(
      409,
      "order_released",
      "Released orders cannot be reopened directly because their stock hold was returned. Ask the client to submit a new reservation so on-hand inventory is checked atomically.",
    );
  }

  const shouldReleaseStock = RELEASE_STATUSES.has(body.status) && before.stockHeld;
  const nextStockHeld = shouldReleaseStock ? 0 : before.stockHeld ? 1 : 0;
  const detail =
    `Status: ${body.status}. ` +
    (shouldReleaseStock ? "Held watch inventory restored to stock. " : "") +
    (archived ? "Archived. " : "") +
    "Order details saved.";

  const database = db(env);
  await ensureInventorySeeded(env);

  const statements = [
    database
      .prepare(
        "UPDATE order_requests SET status = ?, stock_held = ?, notes = ?, tracking = ?, quoted_total_cents = ?, commission_received_cents = ?, archived = ?, revision = revision + 1, last_change_id = ?, updated_at = ? WHERE id = ? AND revision = ?",
      )
      .bind(body.status, nextStockHeld, notes, tracking, quoted, received, archived, changeId, updated, id, body.revision),
    database
      .prepare(
        "INSERT INTO order_events (id, order_id, actor_id, detail, created_at) SELECT ?, id, ?, ?, ? FROM order_requests WHERE id = ? AND last_change_id = ?",
      )
      .bind(changeId, user.id, detail, updated, id, changeId),
  ];

  // Atomic single-restore guard: only restores if THIS exact optimistic-lock update won and flipped stock_held 1 -> 0.
  if (shouldReleaseStock) {
    const restoreCounts = new Map();
    for (const line of before.lines) {
      restoreCounts.set(line.sku, (restoreCounts.get(line.sku) || 0) + line.quantity);
    }
    for (const [sku, qty] of restoreCounts.entries()) {
      statements.push(
        database
          .prepare(
            "UPDATE inventory SET stock = stock + ?, updated_at = ? WHERE sku = ? AND EXISTS (SELECT 1 FROM order_requests WHERE id = ? AND last_change_id = ? AND stock_held = 0)",
          )
          .bind(qty, updated, sku, id, changeId),
      );
    }
  }

  const results = await database.batch(statements);
  if (!results[0].meta.changes) {
    throw new HttpError(409, "order_changed", "This request changed in another window. Reload it before saving.", {
      currentRevision: before.revision,
    });
  }
  return getOrder(env, id);
}

export async function exportOrders(env) {
  const rows = await db(env).prepare("SELECT * FROM order_requests ORDER BY created_at DESC LIMIT 10000").all();
  const cell = (value) => {
    let text = String(value ?? "");
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const fields = [
    "Reference",
    "Created",
    "Status",
    "Stock Held",
    "Customer",
    "Email",
    "Timepieces",
    "Order Subtotal USD",
    "Quoted Total USD",
    "Payment Recorded USD",
    "Tracking",
    "Archived",
  ];
  const content = [
    fields.map(cell).join(","),
    ...rows.results.map((row) =>
      [
        row.reference,
        row.created_at,
        row.status,
        row.stock_held ? "Yes" : "Released",
        row.customer_name,
        row.customer_email,
        JSON.parse(row.lines_json)
          .map((line) => `${line.sku} x${line.quantity}`)
          .join("; "),
        (row.subtotal_cents / 100).toFixed(2),
        row.quoted_total_cents === null ? "" : (row.quoted_total_cents / 100).toFixed(2),
        row.commission_received_cents === null ? "" : (row.commission_received_cents / 100).toFixed(2),
        row.tracking,
        row.archived ? "Yes" : "No",
      ]
        .map(cell)
        .join(","),
    ),
  ].join("\r\n");
  return new Response("\uFEFF" + content, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="future-atelier-watch-orders.csv"',
      "cache-control": "no-store",
    },
  });
}
