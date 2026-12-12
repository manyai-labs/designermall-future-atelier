import staticWorker from "./index.js";
import store from "../src/data/store.json" with { type: "json" };
import { db, digest, getSetting, HttpError, identity, json, nowIso, readJson, requireAdmin, requireSameOrigin, setSetting } from "../server/common.js";
import { getCatalogue } from "../server/catalogue.js";
import { listInventory, setSkuStock } from "../server/inventory.js";
import { createOrder, exportOrders, getOrder, listOrders, updateOrder } from "../server/orders.js";
import { notificationEndpoint, notifyOrder, retryNotifications, validateNotificationEndpoint } from "../server/notifications.js";
import { listDrafts, saveDraft } from "../server/drafts.js";

async function api(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");

  if (path.startsWith("/api/media/")) {
    if (!["GET", "HEAD"].includes(request.method)) throw new HttpError(405, "method_not_allowed", "This action is not available.");
    const asset = path.slice("/api/media".length);
    if (!/^\/(products|campaign|brand)\/[a-zA-Z0-9/_-]+\.webp$/.test(asset) || !env.ASSETS) {
      throw new HttpError(404, "not_found", "Image not found.");
    }
    const upstream = await env.ASSETS.fetch(new Request(new URL(asset, url.origin), { method: request.method }));
    if (upstream.status !== 200 || !["image/webp", "application/octet-stream"].includes(upstream.headers.get("content-type")?.split(";")[0])) {
      return new Response(null, { status: 404 });
    }
    const headers = new Headers(upstream.headers);
    headers.set("content-type", "image/webp");
    headers.set("cache-control", "public, max-age=86400");
    headers.delete("content-disposition");
    return new Response(request.method === "HEAD" ? null : upstream.body, { headers });
  }

  if (!["GET", "POST", "PATCH"].includes(request.method)) {
    throw new HttpError(405, "method_not_allowed", "This action is not available.");
  }
  if (request.method !== "GET") requireSameOrigin(request);

  if (path === "/api/health" && request.method === "GET") {
    await db(env).prepare("SELECT key FROM commerce_settings LIMIT 1").all();
    return json({ ok: true, storage: "ready", orderMode: "direct-reservation" });
  }

  if (path === "/api/session" && request.method === "GET") {
    const user = await identity(request, env);
    return json({
      authenticated: user.authenticated,
      isAdmin: user.isAdmin,
      userId: user.id,
      development: user.development,
      signInUrl: "/signin-with-chatgpt?return_to=%2Fatelier",
    });
  }

  if (path === "/api/admin/bootstrap" && request.method === "POST") {
    if (!env.OWNER_SETUP_SECRET || env.ADMIN_USER_ID || (await getSetting(env, "owner_user_id"))) {
      throw new HttpError(404, "not_found", "This action is unavailable.");
    }
    const id = request.headers.get("oai-authenticated-user-id");
    if (!id) throw new HttpError(401, "sign_in_required", "Sign in as the store owner first.");
    const supplied = request.headers.get("x-owner-setup") || "";
    if ((await digest(supplied)) !== (await digest(env.OWNER_SETUP_SECRET))) {
      throw new HttpError(403, "owner_required", "Owner setup is restricted.");
    }
    await db(env)
      .prepare("INSERT INTO commerce_settings (key, value, updated_at) VALUES ('owner_user_id', ?, ?) ON CONFLICT(key) DO NOTHING")
      .bind(id, nowIso())
      .run();
    if ((await getSetting(env, "owner_user_id")) !== id) {
      throw new HttpError(403, "owner_required", "The store already has an owner.");
    }
    return json({ configured: true, userId: id });
  }

  if (path === "/api/catalogue" && request.method === "GET") {
    const catalogue = await getCatalogue(env);
    ctx?.waitUntil?.(retryNotifications(env).catch(() => {}));
    return json(catalogue, 200, { "cache-control": "no-store" });
  }

  if (path === "/api/orders" && request.method === "POST") {
    const result = await createOrder(request, env, await readJson(request), ctx);
    return json(result.receipt, result.duplicate ? 200 : 201);
  }

  if (path.startsWith("/api/admin/")) {
    const user = await requireAdmin(request, env);

    if (path === "/api/admin/orders" && request.method === "GET") {
      ctx?.waitUntil?.(retryNotifications(env).catch(() => {}));
      return json(await listOrders(env, url));
    }

    if (path === "/api/admin/export" && request.method === "GET") return exportOrders(env);

    if (path === "/api/admin/inventory" && request.method === "GET") {
      return json(await listInventory(env));
    }

    const invPath = /^\/api\/admin\/inventory\/([a-zA-Z0-9_-]{1,32})$/.exec(path);
    if (invPath && request.method === "PATCH") {
      const body = await readJson(request, 1000);
      return json(await setSkuStock(env, invPath[1], body.stock));
    }

    if (path === "/api/admin/settings") {
      if (request.method === "POST") {
        const body = await readJson(request, 2000);
        const endpoint = validateNotificationEndpoint(body.formspreeEndpoint || "");
        await setSetting(env, "formspree_endpoint", endpoint);
      } else if (request.method !== "GET") {
        throw new HttpError(405, "method_not_allowed", "This action is not available.");
      }
      const endpoint = await notificationEndpoint(env);
      return json({
        notificationConfigured: Boolean(endpoint),
        formspreeEndpoint: endpoint,
        notificationProvider: "Formspree",
        recipient: store.email,
      });
    }

    const draftPath = /^\/api\/admin\/orders\/([a-f0-9-]{36})\/drafts$/.exec(path);
    if (draftPath && request.method === "GET") return json(await listDrafts(env, draftPath[1]));
    if (draftPath && request.method === "POST") return json(await saveDraft(env, draftPath[1], await readJson(request, 60000)));

    const orderPath = /^\/api\/admin\/orders\/([a-f0-9-]{36})(\/notify)?$/.exec(path);
    if (orderPath) {
      const id = orderPath[1];
      if (orderPath[2] && request.method === "POST") {
        await getOrder(env, id);
        const body = await readJson(request, 2000);
        return json(
          await notifyOrder(env, id, {
            force: true,
            resendAccepted: body.resendAccepted === true,
            expectedAttempts: body.expectedAttempts,
            actorId: user.id,
          }),
        );
      }
      if (!orderPath[2] && request.method === "GET") return json(await getOrder(env, id));
      if (!orderPath[2] && request.method === "PATCH") return json(await updateOrder(env, id, await readJson(request, 12000), user));
    }
  }

  throw new HttpError(404, "not_found", "This request could not be found.");
}

export default {
  async fetch(request, env, ctx) {
    let response;
    if (new URL(request.url).pathname.startsWith("/api/")) {
      try {
        response = await api(request, env, ctx);
      } catch (error) {
        const known = error instanceof HttpError;
        response = json(
          {
            error: known ? error.code : "service_unavailable",
            message: known ? error.message : "We couldn’t complete that action. Please try again shortly.",
            ...(known ? error.details : {}),
          },
          known ? error.status : 503,
        );
        if (known && error.status === 429) response.headers.set("retry-after", "3600");
      }
    } else {
      response = await staticWorker.fetch(request, env, ctx);
    }

    const secured = new Response(response.body, response);
    if (
      secured.status === 200 &&
      ["GET", "HEAD"].includes(request.method) &&
      /^\/(products|campaign|brand)\/.+\.webp$/i.test(new URL(request.url).pathname) &&
      secured.headers.get("content-type")?.split(";")[0] === "application/octet-stream"
    ) {
      secured.headers.set("content-type", "image/webp");
    }
    secured.headers.set("x-content-type-options", "nosniff");
    secured.headers.set("referrer-policy", "strict-origin-when-cross-origin");
    if (new URL(request.url).pathname.startsWith("/atelier")) secured.headers.set("x-robots-tag", "noindex, nofollow");
    return secured;
  },
};
