import sharp from "sharp";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archive = path.resolve(root, "../product-images");
const selections = JSON.parse(await readFile(path.join(root, "src/data/launch-selection.json"), "utf8"));
const manifest = {};
for (const { sku } of selections) {
  const sourceDir = path.join(archive, "originals", sku);
  const files = (await readdir(sourceDir)).filter((file) => /^\d+\.(jpg|jpeg|png|webp)$/i.test(file)).sort();
  const target = path.join(root, "public/products", sku, "optimized");
  await mkdir(target, { recursive: true });
  const images = [], imageVariants = {};
  for (const [i, file] of files.entries()) {
    const name = "original-" + String(i + 1).padStart(2, "0");
    const url = "/products/" + sku + "/optimized/" + name + "-1200.webp";
    for (const width of [480, 800, 1200]) {
      await sharp(path.join(sourceDir, file)).rotate().resize({ width, height: width, fit: "inside" }).webp({ quality: 88 }).toFile(path.join(target, name + "-" + width + ".webp"));
    }
    images.push(url);
    imageVariants[url] = [480, 800, 1200].map((w) => url.replace("1200.webp", w + ".webp") + " " + w + "w").join(", ");
  }
  manifest[sku] = { images, imageVariants, retouchedImages: [] };
}
await writeFile(path.join(root, "src/data/media.json"), JSON.stringify(manifest, null, 2) + "\n");
for (const width of [800, 1440, 1920]) {
  await sharp(path.join(root, "public/campaign/hero-campaign-wow.png")).resize({width, withoutEnlargement:true}).webp({quality:86}).toFile(path.join(root, "public/campaign/hero-" + width + ".webp"));
}
console.log("Prepared original galleries for " + selections.length + " products; masters unchanged.");
