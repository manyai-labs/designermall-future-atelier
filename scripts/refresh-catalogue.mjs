import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const API_URL = "https://api.designermall.io/olp/bep-20/api/v1/products";
const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, "..");
const ARCHIVE_ROOT = path.join(WORKSPACE_ROOT, "product-images", "_catalog", "products");
const PUBLIC_PRODUCTS = path.join(PROJECT_ROOT, "public", "products");
const OUTPUT = path.join(PROJECT_ROOT, "src", "data", "catalogue.snapshot.json");
const EXIT_PER_USD = 2.5;

const selections = [
  { sku: "6161", department: "Jewellery & Watches", slug: "jewellery-watches", editorial: "A sculptural automatic with ceramic links and a clear anniversary caseback." },
  { sku: "6143", department: "Jewellery & Watches", slug: "jewellery-watches", editorial: "Swiss movement, a lacquer-red dial, and a printed leather strap cut an unmistakable profile." },
  { sku: "7915", department: "Bags & Wallets", slug: "bags-wallets", editorial: "Italian croco-embossed patent leather, balanced by a precise signature clasp." },
  { sku: "7712", department: "Bags & Wallets", slug: "bags-wallets", editorial: "A compact monogram sling with an architectural vertical silhouette." },
  { sku: "6411", department: "Shoes", slug: "shoes", editorial: "A polished monogram loafer shaped for quiet, everyday distinction." },
  { sku: "7726", department: "Shoes", slug: "shoes", editorial: "A red patent stiletto with a sweeping swan line and jewellery-like hardware." },
  { sku: "7855", department: "Accessories", slug: "accessories", editorial: "Italian silk twill framed by florals, hand-rolled edges, and the house monogram." },
  { sku: "7670", department: "Accessories", slug: "accessories", editorial: "Hand-finished black tweed leather with a restrained gunmetal buckle." },
  { sku: "4642", department: "Care & Maintenance", slug: "care-maintenance", editorial: "A complete silver-care ritual with spray, suede pouch, and detailing brushes." },
  { sku: "4643", department: "Care & Maintenance", slug: "care-maintenance", editorial: "A considered gold-care kit designed for precise at-home maintenance." },
];

const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function sanitizeText(value = "") {
  return String(value)
    .replaceAll("â€œ", "\u201c")
    .replaceAll("â€", "\u201d")
    .replaceAll("â€™", "\u2019")
    .replaceAll("â€“", "\u2013")
    .replaceAll("â€”", "\u2014")
    .replace(/\r/g, "")
    .trim();
}

function normalizeSizes(sizes) {
  if (!Array.isArray(sizes)) return [];
  return sizes
    .filter((entry) => entry && String(entry.size) !== "0" && Number(entry.quantity) > 0)
    .map((entry) => ({ label: String(entry.size), quantity: Number(entry.quantity) }));
}

async function fetchLiveSelections() {
  const wanted = new Set(selections.map(({ sku }) => sku));
  const found = new Map();
  let page = 1;
  let totalPages;

  do {
    const response = await fetch(`${API_URL}?limit=100&page=${page}`, {
      headers: { "user-agent": "DesignerMallFutureAtelier/1.0" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Catalogue page ${page} returned HTTP ${response.status}`);
    const payload = await response.json();
    totalPages = Number(payload.totalPages ?? payload.totalPage ?? 1);
    for (const product of payload.data ?? []) {
      const sku = String(product.source_product_id ?? product.sku ?? "");
      if (wanted.has(sku)) found.set(sku, product);
    }
    page += 1;
  } while (page <= totalPages && found.size < wanted.size);

  if (found.size !== wanted.size) {
    const missing = [...wanted].filter((sku) => !found.has(sku));
    throw new Error(`Public catalogue is missing selected SKUs: ${missing.join(", ")}`);
  }
  return found;
}

async function readArchivedSelection(sku) {
  const raw = await readFile(path.join(ARCHIVE_ROOT, `${sku}.json`), "utf8");
  return JSON.parse(raw);
}

async function localImagesFor(sku) {
  const directory = path.join(PUBLIC_PRODUCTS, sku);
  const files = (await readdir(directory))
    .filter((name) => imageExtensions.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const editorialPrimary = {
    4642: "cleaner-silver-editorial.png",
    4643: "cleaner-gold-editorial.png",
  }[sku];
  const editorial = files.find((name) => name === editorialPrimary);
  const repair = files.find((name) => name === "cleaner-repair.png");
  const primary = editorial ?? repair;
  const ordered = primary ? [primary, ...files.filter((name) => name !== primary)] : files;
  if (!ordered.length) throw new Error(`No local images found for SKU ${sku}`);
  return ordered.map((name) => `/products/${sku}/${name}`);
}

async function main() {
  let live = null;
  let liveError = null;
  try {
    live = await fetchLiveSelections();
  } catch (error) {
    liveError = error instanceof Error ? error.message : String(error);
    console.warn(`Catalogue refresh fallback: ${liveError}`);
  }

  const products = [];
  for (const selection of selections) {
    const source = live?.get(selection.sku) ?? (await readArchivedSelection(selection.sku));
    const usdCents = Math.round(Number(source.price) * 100);
    products.push({
      sku: selection.sku,
      department: selection.department,
      departmentSlug: selection.slug,
      name: sanitizeText(source.product_name),
      brand: sanitizeText(source.brand || "FERI"),
      editorial: selection.editorial,
      description: sanitizeText(source.description),
      stock: Number(source.stock_available ?? 0),
      stockState: Number(source.stock_available ?? 0) > 0 ? "In atelier" : "By request",
      country: sanitizeText(source.man_country || ""),
      sizes: normalizeSizes(source.sizes),
      usdCents,
      exitTenThousandths: Math.round(usdCents * EXIT_PER_USD * 100),
      images: await localImagesFor(selection.sku),
      sourceUpdatedAt: source.updatedAt ?? source.last_synced_at ?? null,
    });
  }

  const departmentCounts = Object.groupBy(products, ({ department }) => department);
  const invalid = Object.entries(departmentCounts).filter(([, entries]) => entries.length !== 2);
  if (products.length !== 10 || new Set(products.map(({ sku }) => sku)).size !== 10 || invalid.length) {
    throw new Error("Curated Ten invariant failed");
  }

  const snapshot = {
    capturedAt: new Date().toISOString(),
    source: live ? API_URL : "local archive fallback",
    sourceStatus: live ? "refreshed" : "archived fallback",
    sourceError: liveError,
    pricing: {
      exitPerUsd: EXIT_PER_USD,
      note: "Prototype snapshot conversion; not a live exchange rate.",
    },
    products,
  };

  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  console.log(`Wrote ${products.length} reconciled products to ${path.relative(PROJECT_ROOT, OUTPUT)} (${snapshot.sourceStatus}).`);
}

await main();
