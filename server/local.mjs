import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import worker from "../worker/application.js";
import { createLocalDatabase } from "./local-d1.mjs";
const root = path.resolve("dist/client"), dataDir = path.resolve(".local-commerce");
await mkdir(dataDir, { recursive: true });
const DB = createLocalDatabase(path.join(dataDir, "orders.sqlite"));
const port = Number(process.env.PORT || 4174);
const owner = "local-preview-owner";
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain" };
const env = {
  DB, ADMIN_USER_ID: owner, LOCAL_DEVELOPMENT: "true", PUBLIC_URL: "http://127.0.0.1:" + port,
  FORMSPREE_ENDPOINT: process.env.FORMSPREE_ENDPOINT || "",
  ASSETS: { fetch: async (request) => {
    if (!["GET", "HEAD"].includes(request.method)) return new Response("Not found", { status: 404 });
    let file;
    try { file = path.resolve(root, "." + decodeURIComponent(new URL(request.url).pathname)); } catch { return new Response("Not found", { status: 404 }); }
    if (file !== root && !file.startsWith(root + path.sep)) return new Response("Not found", { status: 404 });
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
      const content = await readFile(file);
      return new Response(request.method === "HEAD" ? null : content, { headers: { "content-type": mime[path.extname(file)] || "application/octet-stream" } });
    } catch { return new Response("Not found", { status: 404 }); }
  } },
};
const server = createServer(async (incoming, outgoing) => {
  try {
    const host = incoming.headers.host;
    if (!["127.0.0.1:" + port, "localhost:" + port].includes(host)) { outgoing.writeHead(403).end(); return; }
    const url = "http://" + host + incoming.url;
    if (new URL(url).pathname === "/signin-with-chatgpt") { outgoing.writeHead(302, { location: "/atelier" }).end(); return; }
    const headers = new Headers();
    for (const [key, value] of Object.entries(incoming.headers)) if (value && !key.startsWith("oai-") && key !== "cf-connecting-ip") headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    headers.set("oai-authenticated-user-id", owner);
    headers.set("cf-connecting-ip", "127.0.0.1");
    const request = new Request(url, { method: incoming.method, headers, ...(incoming.method !== "GET" && incoming.method !== "HEAD" ? { body: incoming, duplex: "half" } : {}) });
    const response = await worker.fetch(request, env, { waitUntil: (promise) => promise.catch(() => {}) });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch { outgoing.writeHead(500, { "content-type": "application/json" }).end('{"error":"local_server_error"}'); }
});
server.on("error", error => { console.error("Could not start Future Atelier:", error.code); DB.close(); process.exit(1); });
server.listen(port, "127.0.0.1", () => console.log("Future Atelier production preview: http://127.0.0.1:" + port + "/\nPrivate local tracker: http://127.0.0.1:" + port + "/atelier\nOrder storage: .local-commerce/orders.sqlite"));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close(() => { DB.close(); process.exit(0); }));
