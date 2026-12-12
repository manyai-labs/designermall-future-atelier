import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archive = path.resolve(root, "../product-images");
const catalogProductsDir = path.join(archive, "_catalog/products");
const photoIndexPath = path.join(archive, "watch-photos/Photo index.csv");

export const BLOCKED_SPEC_SHEET_SHAS = new Set([
  "694a1a2c4fe89da7d379f274df4f4bce9f98dceafbd358d34635d08baeff8e32",
  "acc610bf99b22fed9a385da50eeb84ed1575667434c207d205eb47be175f656c",
]);

export const SILHOUETTES = [
  {
    slug: "conquest-automatic",
    name: "Conquest Automatic",
    brand: "FERI",
    tier: "collector",
    heroSku: "6161",
    edit: "The architectural automatic",
    editorial: "Sculptural high-tech ceramic links, an open-heart mechanical dial, and a clear 10th-anniversary caseback.",
    skus: ["6161", "6164", "6162", "6163"],
    hasCampaignAd: true,
    campaignAdSku: "6161",
    caseShape: "round",
    style: "statement",
  },
  {
    slug: "nikea",
    name: "Nikea",
    brand: "FERI",
    tier: "collector",
    heroSku: "6158",
    edit: "Ceramic & baguette brilliance",
    editorial: "Forty baguette-cut bezel stones framing a luminous mother-of-pearl multifunction Swiss dial on ceramic links.",
    skus: ["6158", "6160", "6157", "6156", "6159"],
    hasCampaignAd: true,
    campaignAdSku: "6158",
    caseShape: "round",
    style: "jewelry",
  },
  {
    slug: "kratos",
    name: "Kratos",
    brand: "FERI",
    tier: "collector",
    heroSku: "6147",
    edit: "Geometric presence",
    editorial: "A sharply faceted architectural bezel paired with a Swiss big-date complication and radial sunburst dial.",
    skus: ["6147", "6148", "6140", "6146"],
    hasCampaignAd: true,
    campaignAdSku: "6147",
    caseShape: "round",
    style: "statement",
  },
  {
    slug: "perces",
    name: "Perces",
    brand: "FERI",
    tier: "collector",
    heroSku: "6150",
    edit: "Faceted dress leather",
    editorial: "The faceted architectural bezel and Swiss big-date dial softened by an embossed genuine leather strap.",
    skus: ["6150", "6149"],
    hasCampaignAd: true,
    campaignAdSku: "6150",
    caseShape: "round",
    style: "dress",
  },
  {
    slug: "aisa",
    name: "Aisa",
    brand: "FERI",
    tier: "collector",
    heroSku: "6155",
    edit: "Radiant 44 mm craftsmanship",
    editorial: "Over eighty clear and coloured stones set around a sunburst Swiss dial in a balanced 44 mm steel silhouette.",
    skus: ["6155", "6154", "6153"],
    hasCampaignAd: true,
    campaignAdSku: "6155",
    caseShape: "round",
    style: "jewelry",
  },
  {
    slug: "helios",
    name: "Helios",
    brand: "FERI",
    tier: "collector",
    heroSku: "6143",
    edit: "Sculptural tonneau dual-time",
    editorial: "A sweeping tonneau silhouette housing Swiss dual-time subdials, sapphire crystal, and embossed leather.",
    skus: ["6143", "6144", "6142", "6145", "6141"],
    hasCampaignAd: true,
    campaignAdSku: "6143",
    caseShape: "tonneau",
    style: "statement",
  },
  {
    slug: "isabel",
    name: "Isabel",
    brand: "POSH",
    tier: "signature",
    heroSku: "7410",
    edit: "Watch & coordinated bracelet set",
    editorial: "A luminous 38 mm Roman-numeral dress watch available solo or paired with three curated pearl and gold bracelets.",
    skus: ["7410", "7412", "7413", "7411", "7921", "7924", "7922"],
    hasCampaignAd: true,
    campaignAdSku: "7410",
    caseShape: "round",
    style: "gift-set",
  },
  {
    slug: "adina",
    name: "Adina",
    brand: "POSH",
    tier: "signature",
    heroSku: "7918",
    edit: "Sculptural chain-link luxury",
    editorial: "Mother-of-pearl and deep lacquer dials framed by a stone-set bezel on a chunky gold Cuban chain bracelet.",
    skus: ["7918", "7920", "7408", "7407", "7409"],
    hasCampaignAd: true,
    campaignAdSku: "7918",
    caseShape: "round",
    style: "gift-set",
  },
  {
    slug: "mika",
    name: "Mika",
    brand: "POSH",
    tier: "signature",
    heroSku: "7126",
    edit: "Art-Deco rectangular mesh",
    editorial: "Twin crystal borders framing a graphic rectangular dial on a fluid stainless-steel Milanese mesh bracelet.",
    skus: ["7126", "7125", "7124"],
    hasCampaignAd: true,
    campaignAdSku: "7126",
    caseShape: "rectangular",
    style: "dress",
  },
  {
    slug: "everleigh",
    name: "Everleigh",
    brand: "POSH",
    tier: "signature",
    heroSku: "7122",
    edit: "Floating-crystal 34 mm",
    editorial: "Delicate loose crystals floating around a crisp 34 mm dial—effortless light-catching elegance for smaller wrists.",
    skus: ["7122", "7123"],
    hasCampaignAd: false,
    campaignAdSku: null,
    caseShape: "round",
    style: "jewelry",
  },
  {
    slug: "emery",
    name: "Emery",
    brand: "POSH",
    tier: "signature",
    heroSku: "7134",
    edit: "Everyday 38 mm bracelet",
    editorial: "A versatile unisex 38 mm silhouette with a textured dial, subtle crystal indices, and a multi-link steel bracelet.",
    skus: ["7134", "7133", "7135"],
    hasCampaignAd: false,
    campaignAdSku: null,
    caseShape: "round",
    style: "everyday",
  },
  {
    slug: "quinn",
    name: "Quinn",
    brand: "POSH",
    tier: "signature",
    heroSku: "7127",
    edit: "Petite 32 mm beaded jewelry",
    editorial: "A refined 32 mm sunburst dial with an inner crystal halo on a tactile beaded bracelet built for petite wrists.",
    skus: ["7127", "7128"],
    hasCampaignAd: false,
    campaignAdSku: null,
    caseShape: "round",
    style: "jewelry",
  },
  {
    slug: "emilia",
    name: "Emilia",
    brand: "POSH",
    tier: "signature",
    heroSku: "7129",
    edit: "Starry dial on leather",
    editorial: "A fine shimmering aventurine-look 35 mm dial with gold Roman numerals on a supple stitched leather strap.",
    skus: ["7129", "7132", "7131", "7130"],
    hasCampaignAd: true,
    campaignAdSku: "7129",
    caseShape: "round",
    style: "everyday",
  },
];

// Explicit pairs between Watch & Bracelets Set and Standalone Watch
const SET_PAIRS = {
  "7412": "7921", "7921": "7412",
  "7413": "7924", "7924": "7413",
  "7411": "7922", "7922": "7411",
  "7408": "7918", "7918": "7408",
  "7407": "7920", "7920": "7407",
};

const WAVE2_REASONS = {
  "4593": "Blurry/soft-focus source photograph and missing water-resistance rating; requires fresh macro photo before publishing.",
  "5278": "Missing case dimensions on live DesignerMall, single-angle source gallery, and motorsport ana-digi styling saved for Drop 02.",
  "5279": "Missing case dimensions on live DesignerMall, single-angle source gallery, and motorsport ana-digi styling saved for Drop 02.",
  "5280": "Missing case dimensions on live DesignerMall, single-angle source gallery, and motorsport ana-digi styling saved for Drop 02.",
  "5281": "Missing case dimensions on live DesignerMall, single-angle source gallery, and motorsport ana-digi styling saved for Drop 02.",
  "5282": "Missing case dimensions on live DesignerMall, single-angle source gallery, and motorsport ana-digi styling saved for Drop 02.",
  "3159": "Missing case diameter (only 152 mm band length listed) and movement specification on live DesignerMall.",
  "7136": "Missing case mm dimensions on live DesignerMall; pull into Wave 1B once physical measurement is confirmed.",
  "7137": "Missing case mm dimensions on live DesignerMall; pull into Wave 1B once physical measurement is confirmed.",
  "7138": "Missing case mm dimensions on live DesignerMall; pull into Wave 1B once physical measurement is confirmed.",
  "7139": "Missing case mm dimensions on live DesignerMall; pull into Wave 1B once physical measurement is confirmed.",
  "7140": "Missing case mm dimensions on live DesignerMall; pull into Wave 1B once physical measurement is confirmed.",
  "7141": "Missing case mm dimensions on live DesignerMall; pull into Wave 1B once physical measurement is confirmed.",
  "6135": "Crisp photos and full specs; held for Drop 02 (Sport-Luxe release) to keep Wave 1 focused.",
  "6136": "Crisp photos and full specs; held for Drop 02 (Sport-Luxe release) to keep Wave 1 focused.",
  "6137": "Crisp photos and full specs; held for Drop 02 (Sport-Luxe release) to keep Wave 1 focused.",
  "6138": "Crisp photos and full specs; held for Drop 02 (Sport-Luxe release) to keep Wave 1 focused.",
  "6139": "Crisp photos and full specs; held for Drop 02 (Sport-Luxe release) to keep Wave 1 focused.",
  "6151": "Crisp photos and full specs; leather-strap twin of Aisa held for Drop 02.",
  "6152": "Crisp photos and full specs; leather-strap twin of Aisa held for Drop 02.",
  "7923": "Live DesignerMall pricing anomaly ($616.49 standalone equals Isabel Set $616.49 vs. $440.35 sibling watches); held pending price confirmation.",
  "7919": "Live DesignerMall pricing anomaly ($547.98 standalone equals Adina Set $548.01 vs. $366.00 sibling watches); held pending price confirmation.",
};

function cleanText(raw = "") {
  return String(raw)
    .replaceAll("â€™", "’")
    .replaceAll("â€œ", "“")
    .replaceAll("â€ ", "”")
    .replaceAll("â€\u009d", "”")
    .replaceAll("â€“", "–")
    .replaceAll("â€”", "—")
    .replaceAll("\u00a0", " ")
    .replace(/\r/g, "")
    .trim();
}

function cleanDescriptionLines(raw = "") {
  return cleanText(raw)
    .split("\n")
    .map((line) => line.replace(/^\s*-\s*/, "").trim())
    .filter(
      (line) =>
        line &&
        !/^FERI\s*-\s*Exclusive Luxury/i.test(line) &&
        !/^POSH\s*-\s*Everyone/i.test(line) &&
        !/Anti-Tarnish bags/i.test(line) &&
        !/^Dimensions:?$/i.test(line),
    );
}

function swatchForVariant(label) {
  const s = label.toLowerCase();
  if (s.includes("black") && s.includes("gunmetal")) return { hex: "#2d3035", accent: "#c5a059", tone: "dark" };
  if (s.includes("rose") && s.includes("blue")) return { hex: "#b88473", accent: "#234a7c", tone: "rose" };
  if (s.includes("rose") && s.includes("brown")) return { hex: "#b88473", accent: "#6d4835", tone: "rose" };
  if (s.includes("rose") && s.includes("red")) return { hex: "#b88473", accent: "#8c2329", tone: "rose" };
  if (s.includes("rose") && s.includes("silver")) return { hex: "#c79b8b", accent: "#d8dce0", tone: "two-tone" };
  if (s.includes("rose")) return { hex: "#c8927f", accent: "#e5c3b5", tone: "rose" };
  if (s.includes("gold") && s.includes("red")) return { hex: "#c5a059", accent: "#911e24", tone: "gold" };
  if (s.includes("gold") && s.includes("blue")) return { hex: "#c5a059", accent: "#1e3a6d", tone: "gold" };
  if (s.includes("gold") && s.includes("black")) return { hex: "#1f2023", accent: "#c5a059", tone: "gold" };
  if (s.includes("gold") && s.includes("silver")) return { hex: "#d6d9de", accent: "#c5a059", tone: "two-tone" };
  if (s.includes("mother of pearl") && s.includes("gold")) return { hex: "#ede9df", accent: "#c5a059", tone: "gold" };
  if (s.includes("navy") && s.includes("gold")) return { hex: "#1b2e52", accent: "#c5a059", tone: "gold" };
  if (s.includes("gold") && s.includes("yellow")) return { hex: "#d2ad56", accent: "#2d6d4e", tone: "gold" };
  if (s.includes("gold")) return { hex: "#c9a458", accent: "#e7d29d", tone: "gold" };
  if (s.includes("gunmetal")) return { hex: "#4a4e54", accent: "#787d85", tone: "dark" };
  if (s.includes("silver") && s.includes("blue")) return { hex: "#cbd0d6", accent: "#1c3866", tone: "silver" };
  if (s.includes("silver") && s.includes("brown")) return { hex: "#cbd0d6", accent: "#6b4735", tone: "silver" };
  if (s.includes("silver") && s.includes("black")) return { hex: "#cbd0d6", accent: "#1f2024", tone: "silver" };
  if (s.includes("silver")) return { hex: "#cfd4da", accent: "#f4f6f8", tone: "silver" };
  if (s.includes("dark brown") || s.includes("brown")) return { hex: "#593c2d", accent: "#b69158", tone: "dark" };
  if (s.includes("blue")) return { hex: "#213a6e", accent: "#c5a059", tone: "gold" };
  if (s.includes("blush")) return { hex: "#dfbab8", accent: "#c8927f", tone: "rose" };
  if (s.includes("raspberry")) return { hex: "#8e2348", accent: "#c5a059", tone: "gold" };
  if (s.includes("black")) return { hex: "#1c1d21", accent: "#8d929a", tone: "dark" };
  return { hex: "#c5a059", accent: "#2a2b2f", tone: "gold" };
}

function parseSpecs(desc, brand) {
  const text = cleanText(desc);

  // Case dimensions — exact parsed values only, never fabricated
  let caseWidthMm = null;
  let caseHeightMm = null;
  let caseDepthMm = null;

  const face3 = text.match(/Face:\s*(\d+(?:\.\d+)?)\s*mm\s*x\s*(\d+(?:\.\d+)?)\s*mm\s*x\s*(\d+(?:\.\d+)?)\s*mm/i);
  const face2 = text.match(/Face:\s*(\d+(?:\.\d+)?)\s*mm\s*x\s*(\d+(?:\.\d+)?)\s*mm/i);
  const caseSingle = text.match(/Case Size:\s*(\d+(?:\.\d+)?)\s*mm/i);

  if (face3) {
    caseWidthMm = Number(face3[1]);
    caseHeightMm = Number(face3[2]);
    caseDepthMm = Number(face3[3]);
  } else if (face2) {
    caseWidthMm = Number(face2[1]);
    caseHeightMm = Number(face2[2]);
  } else if (caseSingle) {
    caseWidthMm = Number(caseSingle[1]);
    caseHeightMm = Number(caseSingle[1]);
  }

  const bandMatch = text.match(/(?:Band(?:\s+Width)?|Watch Bracelet Width|Bracelet Width):\s*(\d+(?:\.\d+)?)\s*mm/i);
  const bandWidthMm = bandMatch ? Number(bandMatch[1]) : null;

  const lengthMatch = text.match(/(?:Watch Bracelet Length|Bracelet Length)[^:\n]*:\s*([^\n]+)/i);
  const braceletLength = lengthMatch ? lengthMatch[1].trim() : null;

  const atmMatch = text.match(/(\d+)\s*ATM/i);
  const atm = atmMatch ? Number(atmMatch[1]) : null;
  const atmPlain =
    atm === 10
      ? "10 ATM (100 m) — swim & shower safe"
      : atm === 5
      ? "5 ATM (50 m) — light swimming safe"
      : atm === 3
      ? "3 ATM (30 m) — everyday splash resistant; remove before swimming"
      : "Confirmed on request";

  const movement = /automatic\s+japan|japanese\s+automatic/i.test(text)
    ? "Japanese Automatic"
    : /swiss\s+made/i.test(text)
    ? "Swiss Quartz / Multifunction"
    : /japanese\s+quartz/i.test(text)
    ? "Japanese Quartz"
    : "Confirmed on request";

  const movementType = /automatic/i.test(movement)
    ? "Automatic"
    : /swiss/i.test(movement)
    ? "Swiss"
    : "Quartz";

  const crystal = /sapphire/i.test(text) ? "Sapphire crystal" : "Mineral / confirmed on request";
  const warrantyMatch = text.match(/(\d+\s*year[^.\n]*warranty)/i);
  const warranty = warrantyMatch
    ? warrantyMatch[1].replace(/^(\d+)\s+year/i, "$1-year")
    : brand === "FERI"
    ? "3-year limited manufacturer warranty"
    : "Manufacturer details confirmed on request";

  const strapMaterial = /ceramic/i.test(text)
    ? "High-tech ceramic"
    : /mesh/i.test(text)
    ? "Stainless steel mesh"
    : /leather/i.test(text)
    ? "Leather strap"
    : /chain link/i.test(text)
    ? "Stainless steel chain link"
    : "Stainless steel bracelet";

  const caseDisplay =
    caseWidthMm && caseHeightMm && caseDepthMm
      ? `${caseWidthMm} × ${caseHeightMm} × ${caseDepthMm} mm`
      : caseWidthMm && caseHeightMm && caseWidthMm !== caseHeightMm
      ? `${caseWidthMm} × ${caseHeightMm} mm`
      : caseWidthMm
      ? `${caseWidthMm} mm`
      : "Confirmed on request";

  return {
    movement,
    movementType,
    caseMm: caseWidthMm,
    caseWidthMm,
    caseHeightMm,
    caseDepthMm,
    caseDisplay,
    depthDisplay: caseDepthMm ? `${caseDepthMm} mm` : "Confirmed on request",
    bandWidthMm,
    bandDisplay: bandWidthMm ? `${bandWidthMm} mm` : "Confirmed on request",
    braceletLength,
    atm,
    atmDisplay: atm ? `${atm} ATM` : "Confirmed on request",
    atmPlain,
    crystal,
    warranty,
    strapMaterial,
    hypoallergenic: /hypoallergenic/i.test(text),
  };
}

function variantLabelFromName(name) {
  const idx = name.indexOf(" - ");
  return idx >= 0 ? name.slice(idx + 3).trim() : name;
}

const csvText = await readFile(photoIndexPath, "utf8");
const csvRows = csvText
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [brand, product, sku, photo, file, w, h, , , , , sha] = line.split(",");
    return { brand, product, sku, photo: Number(photo), file, width: Number(w), height: Number(h), sha };
  });

const photosBySku = new Map();
for (const row of csvRows) {
  if (!photosBySku.has(row.sku)) photosBySku.set(row.sku, []);
  photosBySku.get(row.sku).push(row);
}

// Read existing media.json if available so catalogue can wire up image URLs cleanly
let mediaManifest;
try {
  mediaManifest = JSON.parse(await readFile(path.join(root, "src/data/media.json"), "utf8"));
} catch {
  mediaManifest = {};
}

const wave1SkuSet = new Set(SILHOUETTES.flatMap((s) => s.skus));
const products = [];
const inventory = {};

for (const sil of SILHOUETTES) {
  for (const sku of sil.skus) {
    const raw = JSON.parse(await readFile(path.join(catalogProductsDir, `${sku}.json`), "utf8"));
    const name = cleanText(raw.product_name);
    const brand = cleanText(raw.brand);
    const price = Number(raw.price);
    const usdCents = Math.round(price * 100);
    const isSet = /bracelets set/i.test(name);
    const variantLabel = variantLabelFromName(name);
    const swatch = swatchForVariant(variantLabel);
    const specs = parseSpecs(raw.description, brand);
    const highlights = cleanDescriptionLines(raw.description);
    const media = mediaManifest[sku] || {
      images: [],
      originalImages: [],
      campaignAd: null,
      imageVariants: {},
      imageBackgrounds: {},
      photographyStatus: "original-reframed",
    };

    inventory[sku] = 1;

    products.push({
      sku,
      silhouetteSlug: sil.slug,
      silhouetteName: sil.name,
      brand,
      tier: sil.tier,
      department: brand === "FERI" ? "FERI Collector" : isSet ? "POSH Gift Sets" : "POSH Signature",
      departmentSlug: brand === "FERI" ? "feri" : isSet ? "sets" : "posh",
      type: specs.movementType,
      style: sil.style,
      caseShape: sil.caseShape,
      name,
      variantLabel,
      swatchHex: swatch.hex,
      swatchAccent: swatch.accent,
      metalTone: swatch.tone,
      isSet,
      pairedSku: SET_PAIRS[sku] || null,
      edit: sil.edit,
      editorial: sil.editorial,
      highlights,
      specs,
      usdCents,
      stock: 1,
      sizes: [],
      country: cleanText(raw.man_country || ""),
      sourceUpdatedAt: raw.updatedAt ?? raw.last_synced_at ?? null,
      ...media,
    });
  }
}

// Build Wave 2 backlog (exact 22 remaining SKUs from the 71 active watches)
const wave2Backlog = [];
for (const [sku, rows] of photosBySku.entries()) {
  if (wave1SkuSet.has(sku)) continue;
  const raw = JSON.parse(await readFile(path.join(catalogProductsDir, `${sku}.json`), "utf8"));
  wave2Backlog.push({
    sku,
    brand: cleanText(raw.brand),
    name: cleanText(raw.product_name),
    usdCents: Math.round(Number(raw.price) * 100),
    photoCount: rows.filter((r) => !BLOCKED_SPEC_SHEET_SHAS.has(r.sha)).length,
    reason: WAVE2_REASONS[sku] || "Deferred to Wave 2.",
  });
}
wave2Backlog.sort((a, b) => a.brand.localeCompare(b.brand) || b.usdCents - a.usdCents || a.sku.localeCompare(b.sku));

if (products.length !== 49 || new Set(products.map((p) => p.sku)).size !== 49) {
  throw new Error(`Expected 49 unique Wave 1 SKUs, got ${products.length}`);
}
if (wave2Backlog.length !== 22) {
  throw new Error(`Expected 22 Wave 2 backlog SKUs, got ${wave2Backlog.length}`);
}

const silhouettesMeta = SILHOUETTES.map((sil) => {
  const members = products.filter((p) => p.silhouetteSlug === sil.slug);
  const prices = members.map((p) => p.usdCents);
  return {
    slug: sil.slug,
    name: sil.name,
    brand: sil.brand,
    tier: sil.tier,
    heroSku: sil.heroSku,
    edit: sil.edit,
    editorial: sil.editorial,
    caseShape: sil.caseShape,
    style: sil.style,
    hasCampaignAd: sil.hasCampaignAd,
    campaignAdSku: sil.campaignAdSku,
    minUsdCents: Math.min(...prices),
    maxUsdCents: Math.max(...prices),
    skus: sil.skus,
    hasSets: members.some((m) => m.isSet),
  };
});

const snapshot = {
  capturedAt: "2026-12-11T15:00:00.000Z",
  source: "https://api.designermall.io/olp/bep-20/api/v1/products",
  sourceStatus: "owner-inventory-verified",
  pricing: {
    currency: "USD",
    markup: 0,
    note: "Exact live DesignerMall USD catalogue price verified Dec 11, 2026; zero product markup. Shipping and applicable taxes confirmed before payment.",
  },
  silhouettes: silhouettesMeta,
  products,
};

await writeFile(path.join(root, "src/data/catalogue.snapshot.json"), JSON.stringify(snapshot, null, 2) + "\n", "utf8");
await writeFile(path.join(root, "src/data/inventory.json"), JSON.stringify(inventory, null, 2) + "\n", "utf8");
await writeFile(path.join(root, "src/data/wave2-backlog.json"), JSON.stringify({ totalDeferred: wave2Backlog.length, items: wave2Backlog }, null, 2) + "\n", "utf8");

console.log(`Built watch catalogue: ${products.length} Wave 1 SKUs (${silhouettesMeta.length} silhouettes) + ${wave2Backlog.length} Wave 2 backlog SKUs.`);
