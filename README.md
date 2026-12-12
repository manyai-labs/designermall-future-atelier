# tenpast — Private Watch Vault (Direct From In-Hand Inventory)

A dedicated watches-only luxury storefront built to sell **49 authentic in-hand FERI & POSH timepieces** across **13 distinct silhouettes** at exact live DesignerMall USD catalogue prices (zero product markup).

The buying journey is **Size & Compare → Zero-Account Bag → Direct Reservation (Atomic D1 Stock Hold) → Saved Receipt & Owner Confirmation**. Reservations are persisted in D1/SQLite, automatically decrement on-hand stock (`CHECK(stock >= 0)` prevents 1-of-1 oversells), and restore held stock once if cancelled or refunded. The private `/atelier` desk manages reservations, customer quotes/shipping drafts, and live on-hand inventory counts without redeploying.

## What is included

- **Brand Identity System (`docs/brand/`):** Complete `tenpast` Brand Book ([TENPAST_BRAND_BOOK.md](docs/brand/TENPAST_BRAND_BOOK.md)), design tokens ([BRAND_TOKENS.json](docs/brand/BRAND_TOKENS.json)), and Nano Banana master logos/packaging visuals (`docs/brand/assets/` & `public/brand/`), built around the 10:10 horological standard.
- **Antigravity Product-Ad Studio (11 verified visuals):** 1 widescreen 16:9 Conquest Automatic hero campaign (`6161`) + 10 square dark-stone editorial ads (`6161`, `6158`, `6147`, `6150`, `6155`, `6143`, `7410`, `7918`, `7126`, `7129`), visually audited side-by-side against untouched originals (`qa/watch-ads/`).
- **Model-first merchandising (13 silhouettes · 49 Wave 1 SKUs):** Live finish/colourway swatch switching directly on collection cards and product pages, plus Watch ↔ Watch & Bracelet Set switching on Isabel & Adina. All 37 generic `myopulence.com` spec sheets and raw wholesale copy are stripped; 22 deferred watches live in `src/data/wave2-backlog.json` for Drop 02.
- **Watch-buyer superpowers:**
  - **True-to-Wrist Fit Visualizer:** Calibrated millimeter wrist slider (`5.5"`–`8.5"` / `140–215 mm`), preset wrist buttons, dashed `40 mm` / `44 mm` reference watch rings, and honest *"Confirmed on request"* disclosures where case depth or ATM is unpublished.
  - **1:1 Side-by-Side Scale Comparer (`/compare` + floating Compare Tray):** Compare up to 3 references at exact millimeter scale alongside a structured spec diff table.
  - **Guided Watch Matcher (`/matcher`):** 20-second preference matcher returning top 3 distinct silhouettes with fit reasoning.
  - **Campaign Ad ↔ Unedited Macro Transparency Toggle:** Instant flip between styled Antigravity campaign ads and raw studio macro originals with keyboard-navigable zoom.
- **Dynamic D1 Inventory & Offline-First Commerce:** Forward-only Drizzle migration (`inventory` table + `order_requests.stock_held`), live `/atelier` stock editor (`PATCH /api/admin/inventory/:sku`), zero runtime dependency on `api.designermall.io`.
- **62 prerendered routes**, responsive WebP variants (`480 / 800 / 1200`, hero `800 / 1440 / 1920`), and intact Cloudflare Sites packaging (`dist/client/index.html`, `dist/server/index.js`, `dist/.openai/hosting.json`).

## Run locally

Tested with Node.js 24 and npm on Windows:

```powershell
npm ci
npm run build
npm start
```

Local production preview runs at `http://127.0.0.1:4174/` and the private local owner desk at `http://127.0.0.1:4174/atelier`. Local SQLite storage lives in ignored `.local-commerce/orders.sqlite`.

## Maintenance & Verification

```powershell
# Re-export filtered originals + approved Antigravity ads & rebuild 49-SKU snapshot:
npm run prepare:media
npm run build:catalogue

# Explicit CLI-only USD price-parity audit against api.designermall.io:
npm run refresh:catalogue

# Full quality & verification gate:
npm run lint
npm run typecheck
npm test
npm run test:commerce
npm run build
npm run test:sites

# Against a running local production preview (127.0.0.1:4174):
$env:QA_BASE_URL = 'http://127.0.0.1:4174'
npm run test:browser
npm run test:commerce:browser
```

> Note: Local synthetic QA uses local SQLite with email notifications disabled (`notificationConfigured === false`) and does **not** constitute proof of live Formspree inbox delivery or live payment capture.
