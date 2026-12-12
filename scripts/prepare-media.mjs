import sharp from "sharp";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archive = path.resolve(root, "../product-images");
const watchPhotosDir = path.join(archive, "watch-photos");
const approvedAdsDir = path.join(archive, "approved/watch-ads");

const BLOCKED_SPEC_SHEET_SHAS = new Set([
  "694a1a2c4fe89da7d379f274df4f4bce9f98dceafbd358d34635d08baeff8e32",
  "acc610bf99b22fed9a385da50eeb84ed1575667434c207d205eb47be175f656c",
]);

// Supplier reused Black/Gold gift-box photos across non-black Isabel/Adina colourways;
// keep them only on the matching Black/Gold SKUs (7410 & 7407).
const SKU_SPECIFIC_BOX_SHAS = new Map([
  ["d28ebf7bb7f5e3e9f2df5711fff4b2566bb3798882b0b4c9f79040b7db2f25df", "7410"],
  ["e5d558bec8136b189237a0de9362927d4f3c35a6186df0928c37074a17c0b42b", "7407"],
]);

const WAVE1_SKUS = [
  "6161", "6164", "6162", "6163",
  "6158", "6160", "6157", "6156", "6159",
  "6147", "6148", "6140", "6146",
  "6150", "6149",
  "6155", "6154", "6153",
  "6143", "6144", "6142", "6145", "6141",
  "7410", "7412", "7413", "7411", "7921", "7924", "7922",
  "7918", "7920", "7408", "7407", "7409",
  "7126", "7125", "7124",
  "7122", "7123",
  "7134", "7133", "7135",
  "7127", "7128",
  "7129", "7132", "7131", "7130",
];

async function cornerHex(filePath) {
  const { data } = await sharp(filePath)
    .rotate()
    .resize(32, 32, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const toHex = (r, g, b) =>
    "#" + [r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("");
  return toHex(data[0], data[1], data[2]);
}

const csvText = await readFile(path.join(watchPhotosDir, "Photo index.csv"), "utf8");
const photosBySku = new Map();
for (const line of csvText.trim().split(/\r?\n/).slice(1)) {
  const [, , sku, photo, file, w, h, , , , , sha] = line.split(",");
  if (BLOCKED_SPEC_SHEET_SHAS.has(sha)) continue;
  if (SKU_SPECIFIC_BOX_SHAS.has(sha) && SKU_SPECIFIC_BOX_SHAS.get(sha) !== sku) continue;
  if (Number(w) === 1275 && Number(h) === 1650) continue;
  if (!photosBySku.has(sku)) photosBySku.set(sku, []);
  photosBySku.get(sku).push({ photo: Number(photo), file, sha });
}
for (const list of photosBySku.values()) list.sort((a, b) => a.photo - b.photo);

const adManifest = JSON.parse(await readFile(path.join(approvedAdsDir, "manifest.json"), "utf8"));
const squareAdBySku = new Map(adManifest.ads.filter((a) => a.kind === "square").map((a) => [a.sku, a]));
const heroAd = adManifest.ads.find((a) => a.kind === "hero");

const mediaManifest = {};
let totalOriginalExports = 0;
let totalAdExports = 0;

for (const sku of WAVE1_SKUS) {
  const photos = photosBySku.get(sku);
  if (!photos?.length) throw new Error(`No filtered original photos found for Wave 1 SKU ${sku}`);

  const targetDir = path.join(root, "public/products", sku, "optimized");
  await rm(targetDir, { recursive: true, force: true });
  await mkdir(targetDir, { recursive: true });

  const originalImages = [];
  const imageVariants = {};
  const imageBackgrounds = {};

  for (let i = 0; i < photos.length; i++) {
    const srcPath = path.join(watchPhotosDir, photos[i].file);
    const stem = "original-" + String(i + 1).padStart(2, "0");
    const url1200 = `/products/${sku}/optimized/${stem}-1200.webp`;
    const bg = await cornerHex(srcPath);

    for (const width of [480, 800, 1200]) {
      await sharp(srcPath)
        .rotate()
        .resize({ width, height: width, fit: "contain", background: bg })
        .webp({ quality: 88 })
        .toFile(path.join(targetDir, `${stem}-${width}.webp`));
    }

    originalImages.push(url1200);
    imageVariants[url1200] = [480, 800, 1200]
      .map((w) => `/products/${sku}/optimized/${stem}-${w}.webp ${w}w`)
      .join(", ");
    imageBackgrounds[url1200] = bg;
    totalOriginalExports++;
  }

  let campaignAd = null;
  const images = [...originalImages];
  const retouchedImages = [];

  const ad = squareAdBySku.get(sku);
  if (ad) {
    const adStem = "campaign-ad";
    const adUrl1200 = `/products/${sku}/optimized/${adStem}-1200.webp`;
    const adBg = await cornerHex(ad.approvedPath);
    for (const width of [480, 800, 1200]) {
      await sharp(ad.approvedPath)
        .rotate()
        .resize({ width, height: width, fit: "cover" })
        .webp({ quality: 90 })
        .toFile(path.join(targetDir, `${adStem}-${width}.webp`));
    }
    campaignAd = adUrl1200;
    images.unshift(adUrl1200);
    retouchedImages.push(adUrl1200);
    imageVariants[adUrl1200] = [480, 800, 1200]
      .map((w) => `/products/${sku}/optimized/${adStem}-${w}.webp ${w}w`)
      .join(", ");
    imageBackgrounds[adUrl1200] = adBg;
    totalAdExports++;
  }

  mediaManifest[sku] = {
    images,
    originalImages,
    campaignAd,
    retouchedImages,
    imageVariants,
    imageBackgrounds,
    photographyStatus: campaignAd ? "antigravity-campaign-ad" : "original-studio",
  };
}

await writeFile(path.join(root, "src/data/media.json"), JSON.stringify(mediaManifest, null, 2) + "\n", "utf8");

if (!heroAd) throw new Error("Missing approved 16:9 hero ad in manifest.json");
const campaignDir = path.join(root, "public/campaign");
await mkdir(campaignDir, { recursive: true });
for (const width of [800, 1440, 1920]) {
  await sharp(heroAd.approvedPath)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(path.join(campaignDir, `hero-${width}.webp`));
}

console.log(
  `Prepared media for ${WAVE1_SKUS.length} Wave 1 watches: ${totalOriginalExports} filtered originals + ${totalAdExports} square Antigravity ads + 1 wide 16:9 hero campaign.`,
);
