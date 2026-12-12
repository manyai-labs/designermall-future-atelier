import { db, HttpError, nowIso } from "./common.js";
import { getOrder } from "./orders.js";

export async function listDrafts(env, orderId) {
  await getOrder(env, orderId);
  const rows = await db(env).prepare("SELECT kind, subject, body, revision, order_revision AS orderRevision, updated_at AS updatedAt FROM customer_drafts WHERE order_id = ?").bind(orderId).all();
  return { drafts: rows.results };
}

// Subjects are single-line email headers; reject control characters.
/* eslint-disable no-control-regex */
export async function saveDraft(env, orderId, input) {
  const order = await getOrder(env, orderId);
  if (!["quote", "shipping"].includes(input.kind) || !Number.isSafeInteger(input.revision) || input.revision < 0 || !Number.isSafeInteger(input.orderRevision)) throw new HttpError(400, "invalid_draft", "Choose a draft type and reload its latest version.");
  if (typeof input.subject !== "string" || !input.subject.trim() || input.subject.length > 200 || /[\r\n\x00-\x1f\x7f]/.test(input.subject) || typeof input.body !== "string" || !input.body.trim() || input.body.length > 12000 || input.body.includes("\0")) throw new HttpError(400, "invalid_draft", "Enter a subject up to 200 characters and a message up to 12,000 characters.");
  if (order.revision !== input.orderRevision) throw new HttpError(409, "order_changed", "The order changed. Reload it and review the draft against the latest details.");
  const result = await db(env).prepare("INSERT INTO customer_drafts (id, order_id, kind, subject, body, revision, order_revision, updated_at) SELECT ?, id, ?, ?, ?, 1, revision, ? FROM order_requests WHERE id = ? AND revision = ? AND (? = 0 OR EXISTS (SELECT 1 FROM customer_drafts WHERE order_id = ? AND kind = ?)) ON CONFLICT(order_id, kind) DO UPDATE SET subject = excluded.subject, body = excluded.body, revision = customer_drafts.revision + 1, order_revision = excluded.order_revision, updated_at = excluded.updated_at WHERE customer_drafts.revision = ?").bind(crypto.randomUUID(), input.kind, input.subject.trim(), input.body, nowIso(), orderId, input.orderRevision, input.revision, orderId, input.kind, input.revision).run();
  if (!result.meta.changes) throw new HttpError(409, "draft_changed", "The draft or order changed in another window. Reload before saving; your text has been kept here.");
  return listDrafts(env, orderId);
}
