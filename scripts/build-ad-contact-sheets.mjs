import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const productImages = path.resolve(root, "../product-images");
const outDir = path.join(root, "qa/watch-ads");
await mkdir(outDir, { recursive: true });

const manifestPath = path.join(productImages, "approved/watch-ads/manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

const tile = 520;
const pad = 24;
const pairW = tile * 2 + pad * 3;
const rowH = tile + pad * 2;

async function buildSheet(items, filename) {
  if (!items.length) return;
  const width = pairW;
  const height = items.length * rowH;
  const composites = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const top = i * rowH + pad;
    const origBuf = await sharp(item.sourcePath)
      .rotate()
      .resize(tile, tile, { fit: "contain", background: "#f7f5f0" })
      .png()
      .toBuffer();
    const adBuf = await sharp(item.approvedPath)
      .rotate()
      .resize(tile, tile, { fit: "contain", background: "#0d0e10" })
      .png()
      .toBuffer();

    composites.push({ input: origBuf, left: pad, top });
    composites.push({ input: adBuf, left: tile + pad * 2, top });
  }

  await sharp({
    create: { width, height, channels: 3, background: "#141518" },
  })
    .composite(composites)
    .png()
    .toFile(path.join(outDir, filename));
}

const feriSquares = manifest.ads.filter((a) => a.brand === "FERI" && a.kind === "square");
const poshSquares = manifest.ads.filter((a) => a.brand === "POSH" && a.kind === "square");
const hero = manifest.ads.find((a) => a.kind === "hero");

await buildSheet(feriSquares, "contact-sheet-feri.png");
await buildSheet(poshSquares, "contact-sheet-posh.png");

if (hero) {
  const orig = await sharp(hero.sourcePath).rotate().resize(540, 540, { fit: "contain", background: "#f7f5f0" }).png().toBuffer();
  const ad = await sharp(hero.approvedPath).rotate().resize(960, 540, { fit: "cover" }).png().toBuffer();
  await sharp({ create: { width: 540 + 960 + pad * 3, height: 540 + pad * 2, channels: 3, background: "#141518" } })
    .composite([
      { input: orig, left: pad, top: pad },
      { input: ad, left: 540 + pad * 2, top: pad },
    ])
    .png()
    .toFile(path.join(outDir, "hero-6161-review.png"));
}

console.log(`Built watch ad contact sheets in ${outDir}: ${feriSquares.length} FERI + ${poshSquares.length} POSH + ${hero ? 1 : 0} hero.`);
