# Future Atelier — independent reseller storefront

A responsive watch-and-shoe storefront built from the approved Future Atelier design. The owner is an approved DesignerMall reseller selling directly, not through referral links. The launch edit contains five watches and five shoes at the supplier catalogue USD prices captured in the committed snapshot.

The buying journey is **product → size-aware bag → reviewed on-site request → saved receipt**. Requests are stored in D1 and sent automatically through a configured Formspree form to **alinojoumi8@gmail.com**. The private `/atelier` tracker manages requests, shipping notes and estimated 30% commission. This is assisted commerce: no payment processor, supplier order placement or inventory reservation.

## What is included

- Cinematic watch hero, responsive editorial catalogue, watch/shoe collections, search and price sorting.
- Ten product pages with specifications, original-image galleries, working thumbnails/arrows and zoom.
- Required shoe-size selection, separate bag lines for different sizes, quantity caps and device-local bag persistence.
- Validated direct order-request form, server-side price and size checks, duplicate-request protection, saved receipts and an email fallback.
- Client-care information and two original buying guides.
- Six visually reviewed GPT Image retouches; four safely reframed originals. All original gallery photographs remain available.
- Responsive WebP product exports at 480/800/1200 px and a 49 KB 1440 px campaign image.
- Twenty prerendered routes; route-specific titles/descriptions. Canonicals, product structured data and a sitemap are enabled only after a real public URL is configured.
- Keyboard and dialog support, reduced-motion handling and browser accessibility checks.

![Current storefront](qa/reseller/home-desktop.png)

## Run locally

Tested with Node.js 24 and npm on Windows. The committed catalogue and public assets let the app build without logging into DesignerMall or refreshing its API.

```powershell
npm ci
npm run dev -- --host 127.0.0.1 --port 4173
```

To serve the production build:

```powershell
npm run build
npm start
```

These local URLs work only while the server is running on this computer. Use the hosting manifest to identify the published Sites deployment. Local order data is separate from hosted order data.

## Store settings

Edit [src/data/store.json](src/data/store.json):

| Setting | Current value / purpose |
| --- | --- |
| `email` | `alinojoumi8@gmail.com`; change this one public setting when a business inbox is ready. |
| `name` | `Future Atelier`. |
| `currency` | `USD`; no simulated cryptocurrency conversion is shown. |
| `publicUrl` | `https://future-atelier.info375412.chatgpt.site`; canonical URLs and sitemap are enabled. Checkout, management and API routes are not indexed. |
| `orderMode` | `direct-request`; durable D1 submission plus a retryable Formspree notification. |

Confirm the independent reseller name, operating details and fulfilment terms before public launch. Do not present this as DesignerMall's official website.

## Catalogue maintenance

The ten launch products are selected in [src/data/launch-selection.json](src/data/launch-selection.json). Prices, sizes, supplier descriptions and availability come from DesignerMall's public product API:

`https://api.designermall.io/olp/bep-20/api/v1/products`

The verified snapshot was captured at **2026-09-09 00:05:05 UTC**. Refresh intentionally, review the resulting diff, then rebuild:

```powershell
npm run refresh:catalogue
npm test
npm run test:commerce
npm run build
```

Refresh failure stops the refresh command without overwriting the committed snapshot or falsely advancing its capture time. Normal builds do not silently fetch changing prices. The running server refreshes a shared D1 cache every 15 minutes on site activity; checkout rejects stale/unverifiable submissions and checks both per-size and combined product quantities. Availability shown on the site is a snapshot, not a reservation; confirm stock, exact size, delivery, taxes and final total for every request before arranging payment.

## Image workflow

The full downloaded catalogue archive remains outside this repository at `../product-images/originals/<sku>/`. Working candidates and exact prompts are under `../product-images/working/<sku>/`; approved masters are under `../product-images/approved/<sku>/`. None of these archive originals were overwritten.

The storefront serves optimized files from `public/products/<sku>/optimized/`. Its manifest is [src/data/media.json](src/data/media.json).

```powershell
# Requires the existing private original-image archive:
npm run prepare:media
# Requires the reviewed working retouch candidates as well:
node scripts/publish-retouches.mjs
```

Keep original files as the authority for fine product detail. Do not publish rejected candidates. [Image decisions and exact GPT prompts](docs/image-retouch-notes.md) explain all ten results and the final accepted set.

## Verify

```powershell
npm run lint
npm test
npm run build
npm run test:sites
npx playwright install chromium
# Run against a production preview already listening on port 4174:
$env:QA_BASE_URL = 'http://127.0.0.1:4174'
npm run test:browser
node scripts/qa-comparison.mjs
```

The browser suite uses synthetic contact data and does not click Send, submit payments or deploy anything. It checks routes, five screen widths, images, accessibility, search, galleries, size-aware bags and the direct-request review journey. The separate `npm run test:commerce:browser` test submits an isolated local synthetic request, verifies owner edits and exports, then archives it. It refuses to run against a public URL or an email-configured local database.

See [design QA](design-qa.md), [browser evidence](qa/reseller/browser-report.json) and the [launch checklist](docs/launch-checklist.md).

## Hosting and scope

The existing Sites runtime remains intact. A production build creates `dist/client/index.html`, `dist/server/index.js` and `dist/.openai/hosting.json`. Publish a verified build only after the owner requests deployment and configures the actual address.

This is an independent reseller request storefront with a persistent order backend and owner authentication, not a payment or supplier-fulfilment integration. There are no customer accounts, analytics trackers, automated newsletters, wallet connections or online payments. Submitted contact details are stored in D1 and sent to Formspree; only the bag and an opaque retry identifier persist in the browser.

## Direct commerce operations

- Node 24 production preview: `npm run build`, then `npm start` (127.0.0.1:4174). `PORT` may override it. The standalone Vite preview is visual-only and has no API.
- Local data lives in ignored `.local-commerce/orders.sqlite`. Never commit or package it. Local access is owner-only by loopback isolation and strict Host/Origin checks; the hosted application requires trusted Sites identity.
- Hosted D1 binding: `DB`. Source schema: `db/schema.ts`; generate new forward migrations with `npm run db:generate`. The build stages migrations; runtime code never creates tables.
- Owner settings: `ADMIN_USER_ID` (verified per-site ChatGPT user ID), `RATE_LIMIT_SALT` (secret), optional `FORMSPREE_ENDPOINT` and `PUBLIC_URL`. Prefer storing the form endpoint through the private management page so it can be changed without redeploying. Never add these values to source code.
- One-time owner setup uses authenticated `/api/admin/bootstrap` plus a secret `OWNER_SETUP_SECRET`. It closes automatically once an owner is configured; also remove the setup secret after setup. Other signed-in visitors remain forbidden.
- Formspree must have a verified receiving email. A saved request does not prove inbox delivery: management shows pending/failed/provider-sent states. Failed alerts retry during site activity, with exponential backoff; there is also an owner Retry email button. Check the provider's account allowance. D1 retains the authoritative request independently.
- The owner confirms actual stock, full delivery address, shipping, taxes, payment and return terms by email before accepting payment. Internal statuses do not send customer emails or place supplier orders.
- Archive/restore and CSV export are owner-only. CSV exports contain customer data and must be kept private. Archiving is not deletion; handle privacy requests and data retention deliberately.
- Rebuild and republish after public store email changes; also update the receiving email in Formspree. No customer marketing, advertising trackers or payment secrets are stored.

Deployment packaging prunes unused copies from dist/client/products and dist/client/campaign only. All source originals and reviewed assets remain in public and in the private archive. The shipping build asserts every referenced product image and responsive variant exists.

## Owner alerts and customer drafts

Provider acceptance is labelled **inbox unverified**. An owner can deliberately resend an accepted alert after acknowledging the duplicate-email risk. The server checks the observed attempt count and holds an exclusive lease, so double clicks or replayed requests do not produce another resend. Archived, cancelled and refunded requests remain excluded. Explicit attempts appear in request history. A failed resend uses the existing retry queue; provider acceptance still cannot establish inbox delivery.

Each request has separate, private **Final quote** and **Shipping update** drafts. Edit and save them in the tracker; they persist in D1 with conflict protection. Templates use the saved products, quote and tracking only. They exclude private fulfilment notes and commission, and leave unknown terms in brackets. Complete those details, save, and check the review box before opening the draft in your email app. The app never sends customer email or changes order status from a draft action. Saving an order after drafting makes the draft visibly stale until reviewed and saved again.

Images displayed by the storefront use the bounded `/api/media/products/...` and `/api/media/campaign/...` routes, which serve the original optimized bytes as `image/webp`. Original `/products` assets remain packaged; their host-controlled MIME headers are outside the application route. No new external image service is used.
