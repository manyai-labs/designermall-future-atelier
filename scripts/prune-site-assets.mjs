import { readFile, readdir, unlink, stat } from "node:fs/promises";
import path from "node:path";

// Only prune disposable build copies in dist/client. Source photographs and approved masters are never changed.
const root = path.resolve("dist/client");
const snapshot = JSON.parse(await readFile("src/data/catalogue.snapshot.json", "utf8"));
const keep = new Set([
  "/campaign/hero-800.webp",
  "/campaign/hero-1440.webp",
  "/campaign/hero-1920.webp",
  "/brand/favicon-64.webp",
  "/brand/emblem-1010-128.webp",
  "/brand/emblem-1010-512.webp",
  "/brand/wordmark-dark.webp",
  "/brand/wordmark-light.webp",
  "/brand/packaging-800.webp",
  "/brand/packaging-1200.webp",
]);

for (const product of snapshot.products) {
  const urls = new Set([
    ...(product.images || []),
    ...(product.originalImages || []),
    ...(product.campaignAd ? [product.campaignAd] : []),
  ]);
  for (const image of urls) {
    keep.add(image);
    keep.add(image.replace("-1200.webp", "-480.webp"));
    keep.add(image.replace("-1200.webp", "-800.webp"));
  }
  for (const variants of Object.values(product.imageVariants || {})) {
    for (const entry of variants.split(",")) keep.add(entry.trim().split(/\s+/)[0]);
  }
}

let removedBytes = 0;
let removed = 0;

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.resolve(directory, entry.name);
    if (!target.startsWith(root + path.sep) || entry.isSymbolicLink()) throw new Error("Unsafe build asset target.");
    if (entry.isDirectory()) await walk(target);
    else if (entry.isFile()) {
      const url = "/" + path.relative(root, target).split(path.sep).join("/");
      if (!keep.has(url)) {
        removedBytes += (await stat(target)).size;
        await unlink(target);
        removed++;
      }
    }
  }
}

for (const group of ["products", "campaign"]) await walk(path.join(root, group));

for (const url of keep) {
  const target = path.resolve(root, "." + url);
  if (!target.startsWith(root + path.sep) || !(await stat(target)).isFile()) {
    throw new Error("Missing shipped media: " + url);
  }
}

console.log(
  `Deployment media: ${keep.size} referenced assets verified; omitted ${removed} unused build copies (${(removedBytes / 1048576).toFixed(1)} MB). Source originals preserved.`,
);
