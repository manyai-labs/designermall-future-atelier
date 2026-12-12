import { createServer } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist/client");
const template = await readFile(path.join(output, "index.html"), "utf8");
const snapshot = JSON.parse(await readFile(path.join(root, "src/data/catalogue.snapshot.json"), "utf8"));
const store = JSON.parse(await readFile(path.join(root, "src/data/store.json"), "utf8"));

const routes = [
  "/",
  "/shop",
  "/shop/feri",
  "/shop/posh",
  "/shop/sets",
  "/compare",
  "/matcher",
  "/client-care",
  "/journal",
  "/journal/choosing-your-watch",
  "/journal/wrist-sizing-and-care",
  "/checkout",
  "/atelier",
  ...snapshot.products.map((p) => "/product/" + p.sku),
];

const escape = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: "custom",
  ssr: {
    noExternal: ["react-router-dom", "react-router", "@phosphor-icons/react"],
    resolve: { conditions: ["module", "node", "module-sync"] },
  },
});

try {
  const { render } = await server.ssrLoadModule("/src/entry-server.jsx");
  for (const route of routes) {
    const { html, meta } = render(route);
    const head = [
      "<title>" + escape(meta.title) + "</title>",
      '<meta name="description" content="' + escape(meta.description) + '" />',
      '<meta name="robots" content="' + (meta.noindex ? "noindex, nofollow" : "index, follow") + '" />',
      '<meta property="og:title" content="' + escape(meta.title) + '" />',
      '<meta property="og:description" content="' + escape(meta.description) + '" />',
      '<meta property="og:type" content="website" />',
      ...(meta.canonical
        ? [
            '<link rel="canonical" href="' + escape(meta.canonical) + '" />',
            '<meta property="og:url" content="' + escape(meta.canonical) + '" />',
            '<meta property="og:image" content="' + escape(new URL(meta.image, meta.canonical).href) + '" />',
          ]
        : []),
      ...(meta.schema
        ? ['<script type="application/ld+json" data-product-schema>' + JSON.stringify(meta.schema).replaceAll("<", "\\u003c") + "</script>"]
        : []),
    ].join("\n");

    const page = template
      .replace(/<title>[\s\S]*?<\/title>/, "")
      .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
      .replace("</head>", head + "\n</head>")
      .replace('<div id="root"></div>', '<div id="root" data-prerendered="true" data-route="' + escape(route) + '">' + html + "</div>");

    const dir = route === "/" ? output : path.join(output, route.slice(1));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), page);
  }

  await writeFile(
    path.join(output, "robots.txt"),
    store.publicUrl
      ? "User-agent: *\nAllow: /\nDisallow: /checkout\nDisallow: /atelier\nDisallow: /api/\nAllow: /api/media/\nSitemap: " +
          store.publicUrl.replace(/\/$/, "") +
          "/sitemap.xml\n"
      : "User-agent: *\nDisallow: /\n",
  );

  if (store.publicUrl) {
    await writeFile(
      path.join(output, "sitemap.xml"),
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        routes
          .filter((r) => r !== "/checkout" && r !== "/atelier")
          .map((r) => "<url><loc>" + escape(store.publicUrl.replace(/\/$/, "") + r) + "</loc></url>")
          .join("") +
        "</urlset>",
    );
  }

  console.log(
    `Prerendered ${routes.length} watch storefront routes. ${
      !store.publicUrl ? "Preview indexing disabled until publicUrl is configured." : "Canonical URLs and sitemap enabled."
    }`,
  );
} finally {
  await server.close();
}
