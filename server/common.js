export class HttpError extends Error {
  constructor(status, code, message, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
export const nowIso = () => new Date().toISOString();
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
}
export async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
export function db(env) {
  if (!env.DB) throw new HttpError(503, "storage_unavailable", "Requests are temporarily unavailable. Please try again shortly.");
  return env.DB;
}
export async function readJson(request, maxBytes = 24000) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new HttpError(415, "invalid_content_type", "Please submit the request from this website.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "invalid_body", "The request is empty.");
  let bytes = 0;
  const chunks = [];
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    bytes += part.value.length;
    if (bytes > maxBytes) { await reader.cancel(); throw new HttpError(413, "request_too_large", "Please shorten your request."); }
    chunks.push(part.value);
  }
  const joined = new Uint8Array(bytes);
  let offset = 0;
  for (const part of chunks) { joined.set(part, offset); offset += part.length; }
  try { return JSON.parse(new TextDecoder().decode(joined)); }
  catch { throw new HttpError(400, "invalid_json", "The request could not be read. Please try again."); }
}
export function requireSameOrigin(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) throw new HttpError(403, "invalid_origin", "Please submit the request from this website.");
}
export function cleanText(value, max, required = false) {
  // Reject hidden control characters in customer-provided fields.
  // eslint-disable-next-line no-control-regex
  if (typeof value !== "string" || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new HttpError(400, "invalid_fields", "Please check the request fields.");
  const text = value.trim();
  if (required && !text) throw new HttpError(400, "invalid_fields", "Please complete the required fields.");
  return text;
}
export async function getSetting(env, key) {
  const row = await db(env).prepare("SELECT value FROM commerce_settings WHERE key = ?").bind(key).first();
  return row?.value ?? null;
}
export async function setSetting(env, key, value) {
  await db(env).prepare("INSERT INTO commerce_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(key, value, nowIso()).run();
}
export async function identity(request, env) {
  // Sites dispatch strips visitor-supplied identity and forwards authenticated headers.
  // The local runner supplies its own development identity; hosted code has no local bypass.
  const id = request.headers.get("oai-authenticated-user-id");
  const owner = env.ADMIN_USER_ID || await getSetting(env, "owner_user_id");
  return { id, owner, isAdmin: Boolean(id && owner && id === owner), authenticated: Boolean(id), development: env.LOCAL_DEVELOPMENT === "true" };
}
export async function requireAdmin(request, env) {
  const user = await identity(request, env);
  if (!user.id) throw new HttpError(401, "sign_in_required", "Sign in to manage the atelier.");
  if (!user.isAdmin) throw new HttpError(403, "owner_required", "This management page is available to the store owner.");
  return user;
}
export async function rateLimit(request, env) {
  const time = Date.now();
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipKey = await digest((env.RATE_LIMIT_SALT || "future-atelier") + ":" + ip);
  const buckets = [
    { key: "request:" + ipKey + ":" + Math.floor(time / 3600000), max: 10, expires: time + 7200000 },
    { key: "daily:" + Math.floor(time / 86400000), max: 250, expires: time + 172800000 },
  ];
  await db(env).prepare("DELETE FROM rate_limits WHERE expires_at < ?").bind(time).run();
  for (const bucket of buckets) {
    const row = await db(env).prepare("INSERT INTO rate_limits (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count").bind(bucket.key, bucket.expires).first();
    if (row.count > bucket.max) throw new HttpError(429, "too_many_requests", "There have been too many requests. Please try later or contact the atelier by email.");
  }
}
