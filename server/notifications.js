import { db, getSetting, HttpError, nowIso } from "./common.js";
import store from "../src/data/store.json" with { type: "json" };

export function validateNotificationEndpoint(value) {
  if (!value) return "";
  if (!/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]{6,64}$/.test(value)) {
    throw new HttpError(400, "invalid_email_connection", "Use the Formspree form endpoint beginning https://formspree.io/f/.");
  }
  return value;
}

export async function notificationEndpoint(env) {
  // A saved empty value is an intentional disconnect, not a fallback to old hosting settings.
  return validateNotificationEndpoint((await getSetting(env, "formspree_endpoint")) ?? env.FORMSPREE_ENDPOINT ?? "");
}

export async function notifyOrder(env, id, { force = false, resendAccepted = false, expectedAttempts, actorId } = {}) {
  const endpoint = await notificationEndpoint(env);
  if (!endpoint) return { sent: false, configured: false };
  const database = db(env);
  const time = Date.now();
  if (resendAccepted && (!Number.isSafeInteger(expectedAttempts) || expectedAttempts < 0 || !actorId)) {
    throw new HttpError(400, "invalid_resend", "Reload the request before resending its alert.");
  }
  const claim = await database
    .prepare(
      "UPDATE order_requests SET notification_lease_until = ?, notification_attempts = notification_attempts + 1 WHERE id = ? AND archived = 0 AND status NOT IN ('cancelled', 'refunded') AND (notification_status != 'sent' OR ? = 1) AND notification_lease_until <= ? AND (? = 1 OR notification_next_attempt <= ?) AND (? = 0 OR notification_attempts = ?)",
    )
    .bind(time + 60000, id, resendAccepted ? 1 : 0, time, force ? 1 : 0, time, resendAccepted ? 1 : 0, expectedAttempts ?? -1)
    .run();
  if (!claim.meta.changes) return { sent: false, configured: true, reason: "not_eligible_or_changed" };

  if (actorId) {
    await database
      .prepare("INSERT INTO order_events (id, order_id, actor_id, detail, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(
        crypto.randomUUID(),
        id,
        actorId,
        resendAccepted
          ? "Owner requested another email alert. Provider acceptance does not confirm inbox delivery."
          : "Owner requested an email retry.",
        nowIso(),
      )
      .run();
  }

  const order = await database.prepare("SELECT * FROM order_requests WHERE id = ?").bind(id).first();
  const customer = JSON.parse(order.customer_json);
  const lines = JSON.parse(order.lines_json);
  const money = (cents) => "$" + (cents / 100).toFixed(2) + " USD";
  const message = [
    "New Future Atelier watch reservation: " + order.reference,
    "On-hand stock has been held automatically. Confirm shipping, taxes and payment directly with the client.",
    "",
    ...lines.map((line) => `${line.name} | SKU ${line.sku} | Qty ${line.quantity} | ${money(line.unitPriceCents)}`),
    "",
    "Order subtotal: " + money(order.subtotal_cents),
    "Stock status: " + (order.stock_held ? "Held in D1 inventory" : "Released"),
    "",
    "Name: " + customer.name,
    "Reply email: " + customer.email,
    "Delivery area: " + customer.city + ", " + customer.country,
    "Postal code: " + (customer.postal || "Not supplied"),
    "Notes: " + (customer.notes || "None"),
    "",
    "Manage orders & inventory: " + (env.PUBLIC_URL || store.publicUrl) + "/atelier",
    "Received: " + order.created_at,
  ].join("\n");

  try {
    const source = new URL("/checkout", env.PUBLIC_URL || store.publicUrl);
    const response = await (env.NOTIFICATION_FETCH || fetch)(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        referer: source.href,
        origin: source.origin,
      },
      body: JSON.stringify({
        email: customer.email,
        name: customer.name,
        _subject: "Future Atelier watch reservation " + order.reference,
        message,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("email_service_http_" + response.status);
    const result = await response.json();
    if (result.ok !== true) throw new Error("email_service_rejected");
    await database
      .prepare("UPDATE order_requests SET notification_status = 'sent', notified_at = ?, notification_error = NULL, notification_lease_until = 0 WHERE id = ?")
      .bind(nowIso(), id)
      .run();
    return { sent: true, configured: true };
  } catch (error) {
    const code = /email_service_http_\d{3}|email_service_rejected/.exec(error.message)?.[0] || "email_service_unavailable";
    const delay = Math.min(86400000, 60000 * 2 ** Math.min(order.notification_attempts, 10));
    await database
      .prepare("UPDATE order_requests SET notification_status = 'failed', notification_error = ?, notification_next_attempt = ?, notification_lease_until = 0 WHERE id = ?")
      .bind(code, time + delay, id)
      .run();
    return { sent: false, configured: true, error: code };
  }
}

export async function retryNotifications(env) {
  if (!(await notificationEndpoint(env))) return;
  const rows = await db(env)
    .prepare(
      "SELECT id FROM order_requests WHERE archived = 0 AND status NOT IN ('cancelled', 'refunded') AND notification_status != 'sent' AND notification_next_attempt <= ? AND notification_lease_until <= ? ORDER BY created_at ASC LIMIT 2",
    )
    .bind(Date.now(), Date.now())
    .all();
  for (const row of rows.results) await notifyOrder(env, row.id);
}
