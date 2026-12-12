import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../worker/application.js";
import { createLocalDatabase } from "./local-d1.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
};

function canonicalizePath(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname || "/");
  } catch {
    return null;
  }
  if (decoded.includes("\0") || decoded.includes("\\")) return null;
  const normalized = path.posix.normalize(decoded.startsWith("/") ? decoded : "/" + decoded);
  if (!normalized.startsWith("/")) return null;
  const trimmed = normalized.replace(/\/+$/, "") || "/";
  return { normalized, trimmed };
}

function sha256(value) {
  return createHash("sha256").update(String(value ?? "")).digest();
}

function verifyBasicAuth(header, expectedPassword, allowedUsers) {
  if (!expectedPassword || expectedPassword.length < 12) return false;
  if (!header || !header.startsWith("Basic ")) return false;
  let decoded;
  try {
    decoded = Buffer.from(header.slice(6).trim(), "base64").toString("utf8");
  } catch {
    return false;
  }
  const sep = decoded.indexOf(":");
  if (sep < 0) return false;
  const user = decoded.slice(0, sep).trim().toLowerCase();
  const pass = decoded.slice(sep + 1);
  if (allowedUsers.length && !allowedUsers.includes(user)) return false;
  return timingSafeEqual(sha256(pass), sha256(expectedPassword));
}

function extractClientIp(incoming) {
  // Behind a single trusted reverse proxy (Caddy), the rightmost X-Forwarded-For entry is appended by the proxy.
  const xff = incoming.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) return parts.at(-1);
  }
  return incoming.socket?.remoteAddress || "127.0.0.1";
}

function resolveOrigin(incoming, publicUrl) {
  const fallback = new URL(publicUrl);
  const protoHeader = String(incoming.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  const proto = protoHeader === "https" || protoHeader === "http" ? protoHeader : "http";
  const rawHost = String(incoming.headers["x-forwarded-host"] || incoming.headers.host || "").split(",")[0].trim();
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : fallback.host;
  return `${proto}://${safeHost}`;
}

export async function createProductionApp(options = {}) {
  const root = path.resolve(options.clientRoot || process.env.CLIENT_ROOT || "dist/client");
  const dataDir = path.resolve(options.dataDir || process.env.DATA_DIR || "/data");
  const migrationsDir = path.resolve(options.migrationsDir || process.env.MIGRATIONS_DIR || "drizzle");
  const publicUrl = (options.publicUrl || process.env.PUBLIC_URL || "https://tenpast.shop").replace(/\/+$/, "");
  const adminUserId = options.adminUserId || process.env.ADMIN_USER_ID || "tenpast-owner";
  const adminPassword = options.adminPassword ?? process.env.ATELIER_ADMIN_PASSWORD ?? "";
  const allowedUsers = (options.adminUsers || process.env.ATELIER_ADMIN_USERS || "admin,owner,tenpast")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  await mkdir(dataDir, { recursive: true });
  const DB = createLocalDatabase(options.dbPath || path.join(dataDir, "orders.sqlite"), migrationsDir);

  const env = {
    DB,
    ADMIN_USER_ID: adminUserId,
    PUBLIC_URL: publicUrl,
    FORMSPREE_ENDPOINT: options.formspreeEndpoint ?? process.env.FORMSPREE_ENDPOINT ?? "",
    RATE_LIMIT_SALT: options.rateLimitSalt ?? process.env.RATE_LIMIT_SALT ?? "tenpast-vps",
    ASSETS: {
      fetch: async (request) => {
        if (!["GET", "HEAD"].includes(request.method)) return new Response("Not found", { status: 404 });
        const canonical = canonicalizePath(new URL(request.url).pathname);
        if (!canonical) return new Response("Not found", { status: 404 });
        const pathname = canonical.normalized;
        let file = path.resolve(root, "." + pathname);
        if (file !== root && !file.startsWith(root + path.sep)) return new Response("Not found", { status: 404 });
        try {
          if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
          const content = await readFile(file);
          const ext = path.extname(file).toLowerCase();
          const cacheControl = pathname.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : ext === ".html"
              ? "no-cache"
              : "public, max-age=86400";
          return new Response(request.method === "HEAD" ? null : content, {
            headers: {
              "content-type": MIME[ext] || "application/octet-stream",
              "cache-control": cacheControl,
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  };

  const server = createServer(async (incoming, outgoing) => {
    try {
      const origin = resolveOrigin(incoming, publicUrl);
      const rawUrl = new URL(incoming.url || "/", origin);
      const canonical = canonicalizePath(rawUrl.pathname);
      if (!canonical) {
        outgoing.writeHead(400, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
        outgoing.end("Bad request.");
        return;
      }
      if (canonical.normalized === "/atelier/") {
        outgoing.writeHead(302, { location: `/atelier${rawUrl.search}`, "cache-control": "no-store" });
        outgoing.end();
        return;
      }
      const pathname = canonical.trimmed;
      const lowerPath = pathname.toLowerCase();
      const url = new URL(canonical.normalized + rawUrl.search, origin);

      const isAuthedOwner = verifyBasicAuth(incoming.headers.authorization, adminPassword, allowedUsers);

      // Protect private /atelier UI & sign-in endpoint with fail-closed HTTP Basic Auth
      if (lowerPath === "/atelier" || lowerPath.startsWith("/atelier/") || lowerPath === "/signin-with-chatgpt") {
        if (!adminPassword || adminPassword.length < 12) {
          outgoing.writeHead(503, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
          outgoing.end("Private vault authentication is not configured.");
          return;
        }
        if (!isAuthedOwner) {
          outgoing.writeHead(401, {
            "www-authenticate": 'Basic realm="tenpast Private Vault", charset="UTF-8"',
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "no-store",
            "x-robots-tag": "noindex, nofollow",
          });
          outgoing.end("Authentication required.");
          return;
        }
        if (pathname === "/signin-with-chatgpt") {
          outgoing.writeHead(302, { location: "/atelier", "cache-control": "no-store" });
          outgoing.end();
          return;
        }
      }

      const headers = new Headers();
      for (const [key, value] of Object.entries(incoming.headers)) {
        const lower = key.toLowerCase();
        if (!value || lower.startsWith("oai-") || lower === "cf-connecting-ip" || lower === "authorization") continue;
        headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
      headers.set("cf-connecting-ip", extractClientIp(incoming));
      if (isAuthedOwner) {
        headers.set("oai-authenticated-user-id", adminUserId);
      }

      const request = new Request(url.href, {
        method: incoming.method,
        headers,
        ...(incoming.method !== "GET" && incoming.method !== "HEAD" ? { body: incoming, duplex: "half" } : {}),
      });

      const response = await worker.fetch(request, env, { waitUntil: (promise) => promise.catch(() => {}) });
      const responseHeaders = Object.fromEntries(response.headers);
      outgoing.writeHead(response.status, responseHeaders);
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error("tenpast server error:", error?.message || error);
      if (!outgoing.headersSent) {
        outgoing.writeHead(500, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      }
      outgoing.end('{"error":"server_error"}');
    }
  });

  return { server, DB, close: () => new Promise((resolve) => server.close(() => { DB.close(); resolve(); })) };
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
  const port = Number(process.env.PORT || 4174);
  const host = process.env.HOST || "0.0.0.0";
  const { server, close } = await createProductionApp();
  server.on("error", (error) => {
    console.error("Could not start tenpast production server:", error.code || error.message);
    process.exit(1);
  });
  server.listen(port, host, () => {
    console.log(`tenpast production server listening on http://${host}:${port} (public: ${process.env.PUBLIC_URL || "https://tenpast.shop"})`);
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      close().then(() => process.exit(0));
    });
  }
}
