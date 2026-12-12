# Watches-only direct boutique update — 2026-12-11

Supersedes the earlier watch-and-shoe reseller edition below (retained for history). Future Atelier is now a **watches-only** direct-to-buyer storefront carrying **49 Wave 1 in-hand FERI & POSH references** grouped into **13 architectural silhouettes** (with 22 additional watches cleanly staged in `src/data/wave2-backlog.json`).

## Milestone 1 — Antigravity Watch Product-Ad Studio (11/11 verified)
- Generated **11 dark-stone editorial ads** via Antigravity (`image-generator` / Nano Banana) directly from untouched original photographs: 1 wide 16:9 hero (`6161` Conquest Automatic) plus 10 flagship 1:1 campaign ads (`6161`, `6158`, `6147`, `6150`, `6155`, `6143`, `7410`, `7918`, `7126`, `7129`).
- Every generated ad was visually inspected side-by-side against its untouched source photograph on contact sheets ([hero-6161-review.png](qa/watch-ads/hero-6161-review.png), [contact-sheet-feri.png](qa/watch-ads/contact-sheet-feri.png), [contact-sheet-posh.png](qa/watch-ads/contact-sheet-posh.png)) and documented in [watch-ad-notes.md](docs/watch-ad-notes.md).
- All 37 promotional `www.myopulence.com` spec sheets are stripped by SHA-256 + `1275×1650` guard during `npm run prepare:media`; source originals in `product-images/watch-photos/` remain untouched.

## Milestone 2 — Verification & Regression Gates (all passed on final production build)
- `npm run lint`: passed (0 errors, 0 warnings).
- `npm run typecheck` (`tsc -p tsconfig.check.json`): passed (0 errors).
- `npm test` (Vitest): **10 files, 38 tests passed** (horology sizing & matcher math, catalogue grouping, cart, metadata, checkout flows, customer drafts, and `axe-core` WCAG 2.1 AA across `/`, `/shop`, `/product/6161`, `/compare`, `/matcher`, `/checkout`).
- `npm run test:commerce`: **13/13 tests passed** (atomic D1 `inventory` decrement with `CHECK(stock >= 0)`, concurrent 1-of-1 double-order race returning `[201, 409]`, single-restore on `cancelled`/`refunded` guarded by `stock_held`, live `/atelier` inventory `PATCH /api/admin/inventory/:sku`, offline-first zero external `api.designermall.io` calls, security/origin checks, CSV formula escaping, and WebP media delivery).
- `npm run build`: passed — **62 prerendered watch routes**, **633 referenced WebP assets verified** on disk (162 unused build copies pruned, 33.9 MB saved), `dist/client/index.html`, `dist/server/index.js`, `dist/.openai/hosting.json`, and forward-only D1 migration `drizzle/0002_concerned_swordsman.sql` staged.
- `npm run test:sites`: **4/4 tests passed**.
- `npm run test:browser` (Playwright Chromium + WebKit against `http://127.0.0.1:4174`): **passed — 60 routes checked, 25 responsive route/viewport checks across 1440/1024/768/390/320 px, WebKit smoke pass, zero console/page/hydration errors, zero horizontal overflow, zero `axe-core` WCAG 2.1 AA violations**.
- `npm run test:commerce:browser` (Playwright + real local SQLite): **passed — 7/7 checks, zero errors, `stockRestored: true`** (live reservation holds SKU `6161` `1 → 0`, storefront flips to `Reserved / Out of stock`, `/atelier` live inventory editor updates SKU `6158` `1 → 2 → 1`, quote edit, CSV export, and cancel & archive restores SKU `6161` `0 → 1`).

## Visual Polish Caught & Fixed During QA
1. Fixed React SSR hydration mismatch (`#418`) in `CompareProvider.jsx` by hydrating saved comparison SKUs after mount instead of during initial render.
2. Added luminance-aware dark ink contrast on light-dial SVG scale diagrams (`ComparePage.jsx` & `WristFitVisualizer.jsx`) so pearl dials like Adina (`36 mm`) remain legible.
3. Added `.product-stage--campaign` dark obsidian framing (`#0d0e10`) and `object-fit: contain` so dark campaign ads display full bracelets without pearl sidebars or cropped edges.
4. Removed duplicate desktop `CLIENT CARE` nav link, added vertical breathing room on `.product-story h2` and `.product-info__demo`, stacked mobile `.guide-card` vertically (`<= 560 px`), and harmonized `.atelier-inventory` with `/atelier`'s light-parchment ledger to clear WCAG 2.1 AA contrast.

## Explicit Non-Claims / Remaining Live Production Gates
- Local synthetic QA uses local SQLite (`.local-commerce/orders.sqlite`) and deliberately runs with Formspree disconnected (`notificationConfigured: false`). **Local tests do NOT prove live Formspree inbox delivery to `alinojoumi8@gmail.com` or live payment capture.**
- Live production verification gates remaining before public launch: enter exact real on-hand unit counts per SKU in `/atelier`, connect your Formspree endpoint and verify a real hosted test email lands in `alinojoumi8@gmail.com`, and deploy to Cloudflare Sites.

---

# Direct commerce update — 2026-09-06

The original visual review below is retained as history. Its email-draft and local-only limitations are superseded by this update.

- 28 frontend tests, 16 backend tests and 4 Sites runtime tests pass. Lint passes.
- Catalogue/content browser sweep: 18 routes, 20 route/viewport combinations, no captured browser errors or automated accessibility violations.
- Direct-commerce browser QA: saved receipt at desktop/mobile, private tracker at desktop/mobile, order editing at desktop/320px, CSV export and reversible test-record archival. Seven checks passed with no browser errors or Axe violations.
- Corrected low-contrast controls on the pearl owner screen, isolated table scrolling on mobile and made the order-status select explicitly labelled.
- Server tests cover tampered prices, invalid sizes, aggregate stock across sizes, stale supplier data, idempotent retries, notification failure/recovery, private access, cross-origin writes, body limits, rate limits, optimistic revisions and CSV formula safety.
- Preview data is stored only in ignored .local-commerce/. Synthetic commerce captures stay in ignored qa/commerce/ and are excluded from publication.
- Supplier snapshot refreshed 2026-09-06T14:41:52.519Z. Hosted requests recheck a 15-minute traffic-driven cache; no stock reservation or payment collection is claimed.
- Shipping media is validated against all 168 referenced images/variants. Unused legacy copies are omitted from dist only; source originals remain intact.
- Formspree setup was verified in the owner account. Hosted email acceptance and the final deployment remain separate live verification gates, not implied by local tests.

---

# Future Atelier — watch and shoe storefront QA

Audit date: 2026-09-05

final result: passed

## Findings

No actionable P0, P1 or P2 findings remain in the approved **local, independent-reseller email-request** scope. The completed experience is not an online payment system or a deployed public shop.

The final production browser run passed with **18 catalogue/content routes, 20 responsive route/viewport combinations, 13 Axe checks, zero reported accessibility violations and zero captured browser errors**. The checkout journey was exercised separately from the 18 route sweep.

This verdict replaces the older crypto-demo QA report. No independent whole-site critic verdict is claimed for this release; the current comparison was reviewed directly, with separate asset-only reviewers contributing candidate inspections.

## Source, implementation and normalization

- Source visual truth: `../design-references/future-atelier-approved.png`.
- Implementation: `http://127.0.0.1:4174/`, production build, HTTP 200.
- Source pixels: 752 × 2091, a static approved design image with no independently recorded CSS viewport or density.
- Implementation pixels: 1440 × 4775, captured at 1440 × 900 CSS px, deviceScaleFactor 1, full page.
- Comparison normalization: implementation resized to 752 × 2494; source retained at native width. Both are aligned at the top, without browser chrome.
- State: home route, dark theme, empty bag, no modal, page at top, fonts loaded, screenshot animations disabled.
- The comparison is a direction-and-composition review, not a claim of pixel equivalence. Content now follows the owner's later approval: five watches, five shoes, independent branding and direct email requests.

Opened and judged together in a single input:

- [Full reference versus implementation](qa/reseller/reference-vs-implementation.png)
- [Focused reference versus implementation hero](qa/reseller/hero-comparison.png)

Additional focused inspection:

- [Ten product cards at readable size](qa/reseller/curated-desktop.png)
- [Product, gallery, size selector and supplier details](qa/reseller/product-desktop.png)
- [Size-aware bag](qa/reseller/bag-desktop.png)
- [Reviewed email request](qa/reseller/request-desktop.png)
- [Mobile request](qa/reseller/request-mobile.png)

The curated crop is extracted from the clean full-page screenshot. An earlier element-screenshot method drew the sticky header over the crop; that was a capture artifact and has been corrected, not accepted as UI.

## Required fidelity surfaces

| Surface | Visible assessment and final classification |
| --- | --- |
| Fonts / typography | Self-hosted Cormorant Garamond supplies the editorial display and product names; Manrope supplies navigation, prices, labels and forms. The approved serif/sans hierarchy is retained. The headline's italic final line and shorter independent identity are intentional. At desktop and mobile the heading wraps without truncation; long factual product names wrap naturally. UI weights, line spacing and letter spacing remain readable, with no visible font-load substitution in final captures. |
| Spacing / layout rhythm | The two-column hero, assurance strip, alternating pearl/graphite card rhythm, fine rules, generous section spacing and oxblood closing band remain recognizable. Ten cards use complete contained images; equal rows align the product text and actions. Angular commerce controls and restrained borders avoid unrelated rounded-card styling or heavy shadows. The normalized new page is 403 px longer because of larger factual product margins and the real ordering/guide content. This is an expected scoped adaptation, not an exact-height match. |
| Colors / tokens | Graphite, pearl, antique gold and oxblood preserve the reference's balance. Muted text on pearl was darkened to `#59564f`; final automated contrast checks pass. Photographic background colors are retained/blended around each image rather than applying filters that change product color. |
| Image quality / fidelity | The existing watch/pedestal campaign remains the dominant hero and is labelled “Styled campaign.” Six GPT candidates passed visual comparison; four were rejected in favor of original-product reframing. Full silhouettes, heels, toes and bracelets are visible at tested widths. Original detail photographs remain in every gallery. Images use responsive WebP exports, without observed stretch, cut edges, placeholder art or broken loads. Small inscriptions are not claimed to be pixel-identical in generated images. |
| Copy / content | The reference's fictional crypto prices and guarantees are replaced with supplier USD snapshot prices, real product SKUs, clear reseller identity, size guidance and truthful request states. The new identity is intentionally typeset text, not a code-drawn imitation of DesignerMall's logo. No fake payment confirmation, authentication guarantee, newsletter signup or unsupported delivery promise remains in the active journey. |

## Comparison and repair history

The initial implementation review was not passed while the issues below remained. After repair, the production bundle was recaptured and compared again using the final full-view and focused evidence above.

| Severity | Earlier issue / impact | Repair and post-fix evidence |
| --- | --- | --- |
| P1 | Some AI outputs changed monogram, dial, sole or bracelet detail, making them unsuitable factual primaries. | Rejected SKUs 6411, 7388, 7129 and 7918; published safely reframed originals. Six accepted source/candidate comparisons and all ten final cards were visually inspected. See image notes and curated capture. |
| P1 | Gallery navigation could leave the displayed image unchanged. | Image stage is keyed by product/source; browser test verifies changed image URLs, thumbnail restoration and zoom open/close. |
| P1 | Shoe size was not represented reliably as a separate bag variant. | Bag identity includes SKU and size. Two Avery sizes survive reload as separate lines and both appear in the email body. Bag/request captures and journey tests pass. |
| P1 | Earlier prototype checkout and promotional controls suggested capabilities that were not connected. | Replaced simulated crypto checkout with an explicitly unsent email draft, real client-care routes and real guide pages. The bag is not silently cleared when an email draft opens. |
| P1 | Product notes on pearl had insufficient contrast. | Darkened `.detail-notes p` and `.product-story .muted-copy`; product detail screenshot and final Axe run pass. |
| P2 | Client-care icon link lost its accessible name at tablet width when its text was hidden. | Added an explicit accessible label; the 768 px home audit passes. |
| P2 | Photo padding, background treatment and filters produced inset-box artifacts. | Removed redundant CSS image padding/filter treatment; manifest background colors fill the containment area. Final curated and product captures show clean full silhouettes. |
| P2 | Mobile navigation could flash an incorrect transitional layout during resizing. | Removed that opacity transition; all five viewport sizes and mobile navigation pass. |
| P2 | Background content was not inert while the bag dialog was open. | Marked page content inert while the sibling drawer is open; focus trapping, Escape restoration and bag Axe audit pass. |

Earlier build/prerender troubleshooting is not counted as a visual iteration. Current renders come from the successful production build, not from an older development screenshot.

## Core interactions verified

1. Home and collection links lead to all ten real product pages.
2. Search supports no-match and clear states; price sorting changes product order.
3. Gallery arrows and thumbnails change the actual image; larger-image dialog opens and closes with Escape.
4. Shoes require a selected supplier size. Different sizes create different bag lines with quantity caps.
5. SKU, size and quantity persist after reload; contact email does not appear in stored bag data.
6. Empty request submission shows linked validation errors.
7. A synthetic customer's valid form produces a full review with two sizes and the correct $929.02 USD subtotal.
8. The email draft targets `alinojoumi8@gmail.com`. Copy/download fallbacks remain available; long drafts are not silently truncated.
9. The review explicitly states that it has not been sent and that no payment or reservation has occurred.
10. Bag clear/empty state, keyboard focus trapping/restoration, mobile navigation and reduced-motion styles work.

No real email was sent. No payment, account creation or public deployment was attempted.

## Responsive and accessibility verification

| CSS width | Audited layouts | Horizontal overflow |
| --- | --- | --- |
| 1440 px | Home, shoes, product 7726, client care | None |
| 1024 px | Home, shoes, product 7726, client care | None |
| 768 px | Home, shoes, product 7726, client care | None |
| 390 px | Home, shoes, product 7726, client care | None |
| 320 px | Home, shoes, product 7726, client care | None |

Desktop/tablet capture height was 900 CSS px; mobile capture height was 844 CSS px. The final mobile product and request pages were also visually inspected. The thumbnail strip intentionally scrolls within its own area rather than overflowing the page.

Axe covered WCAG 2 A/AA and WCAG 2.1 AA tags on five home widths, collection, product, care, both guides, bag and desktop/mobile request review: **13 checks, zero violations**. This is not a claim of exhaustive accessibility certification or assistive-technology testing.

Final automated evidence: [browser-report.json](qa/reseller/browser-report.json), captured at 2026-09-05 19:18:38 UTC against the production preview.

## Build and regression gates

- `npm run lint`: passed.
- `npm test`: 6 files, 25 tests passed.
- `npm run build`: passed, 19 routes prerendered.
- `npm run test:sites`: 4/4 passed; required Sites output files present.
- `npm run test:browser`: passed.
- `git diff --check`: no whitespace errors; existing Windows line-ending warnings are informational.
- No captured browser console errors, page errors or HTTP 4xx/5xx responses during the successful suite.

## Open questions and verification limits

There are no unresolved choices blocking this local handoff. Public hosting, a final domain, business inbox, operating/return terms and payment arrangements remain owner launch steps. The current `publicUrl` is intentionally empty and search indexing is disabled.

The supplier catalogue is a dated snapshot, not a live inventory reservation. The six image retouches were visually reviewed, not authenticated or proven pixel-identical. Actual email delivery depends on the customer's email application and has not been tested by sending a message. No production performance score or full screen-reader certification is claimed.

## Follow-up polish

P3: After real enquiries, consider a shorter optional mobile footer and fresh original lifestyle photography. Neither is required for this ten-product request workflow.

## Implementation checklist

- [x] Preserve the selected Future Atelier direction.
- [x] Build the approved independent watch-and-shoe reseller journey.
- [x] Preserve originals and reject materially changed AI candidates.
- [x] Correct image containment, contrast and responsive controls.
- [x] Verify production routes, sizes, bag, request preview and keyboard behavior.
- [x] Recompare source and revised implementation and save evidence.
- [x] Keep the verified local preview open for the owner.
- [ ] Publish only when explicitly requested, following the [launch checklist](docs/launch-checklist.md).
