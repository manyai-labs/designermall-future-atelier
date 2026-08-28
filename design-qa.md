# Future Atelier design QA

Audit date: 2026-08-24

final result: passed

## Release verdict

- Open P0 findings: 0
- Open P1 findings: 0
- Open P2 findings: 0
- Independent visual-critic verdict: **wow factor: PASS**
- Verified local preview: `http://127.0.0.1:4173/` returned HTTP 200 with
  title `Future Atelier | DesignerMall`.

The prototype is approved as a local, non-transactional luxury-commerce concept.
It matches the approved reference's visual hierarchy while keeping the requested
homepage, SKU 6161 product journey, cart, and simulated checkout functional.

## Reference comparison and critique loop

The required source-versus-implementation comparison was completed at desktop
width and repeated after each repair:

1. Round 1 corrected weak hierarchy, generic identity treatment, duplicated
   cleaner imagery, and over-dominant crypto messaging.
2. Round 2 introduced the official exported DesignerMall wordmark, a deeper
   campaign hero, a true concierge presentation scene, differentiated cleaner
   editorials, stronger editorial crops, a single-line Curated Ten heading, and
   a materially shorter page.
3. Round 3 measured a 4,397 px implementation against a 3,962 px normalized
   reference height (about 11% longer). The critic found the remaining variation
   editorially coherent and reported zero actionable P0/P1/P2 issues.

Final evidence:

- [Approved reference versus final homepage](qa/reference-vs-home-1440-round3.png)
- [Final desktop homepage](qa/home-1440-round3.png)
- [Final tablet homepage](qa/home-768-final.png)
- [Final mobile homepage](qa/home-390-final.png)
- [Final mobile hero](qa/hero-390-round4.png)

## Core journey

The rendered browser journey passed:

1. Open the homepage and enter the collection.
2. Open SKU 6161, change gallery state, and add the watch to the bag.
3. Open the cart drawer, adjust quantity, and continue to checkout.
4. Submit an empty delivery form and receive seven real validation messages,
   with focus moved to the error summary.
5. Complete delivery details, select the simulated USDT option, review the
   details, and confirm the demo.
6. Reach the explicit local confirmation state. No order is created, no wallet
   is contacted, no funds move, and the local cart resets.

Modal and bag focus trapping, Escape handling, focus restoration, route focus,
mobile navigation, search, filters, quantity controls, newsletter feedback, and
unavailable-product handling were also exercised.

- [Journey contact sheet](qa/journey-contact-sheet.png)
- [Product 6161](qa/product-6161-1440.png)
- [Cart state](qa/cart-6161-1440.png)
- [Delivery state](qa/checkout-delivery-1440.png)
- [Review state](qa/checkout-review-1440.png)
- [Demo confirmation](qa/checkout-confirmation-1440.png)

## Responsive and asset integrity

| Viewport | Horizontal overflow | Images | Visible targets below 44 px |
| --- | ---: | ---: | ---: |
| 1440 x 1000 | 0 px | 20/20 loaded | desktop pointer layout |
| 768 x 1024 | 0 px | 20/20 loaded | 0 |
| 390 x 844 | 0 px | 20/20 loaded | 0 |

The final mobile crop preserves the campaign watch, official wordmark, headline,
supporting copy, both calls to action, and assurance line without clipping.

## Accessibility and browser integrity

- Axe WCAG 2 A/AA scans reported zero violations on `/`,
  `/product/6161`, and `/checkout`.
- Axe reported zero unresolved `aria-prohibited-attr` results on those routes.
- Keyboard focus is visible, dialog focus is contained and restored, the mobile
  menu moves focus to main content on navigation, and form errors are associated
  with their fields.
- Fresh route loads reported zero console errors and zero console warnings.
- The final network inspection found no API, GraphQL, wallet, or RPC requests.
- All catalogue images are local; failed image count was zero at every audited
  viewport.

## Verification boundary

This is a local prototype with realistic mock catalogue data. Checkout is
deliberately simulated: there is no order backend, payment processor, wallet
connection, blockchain RPC, or funds transfer. The generated cleaner and
campaign images are concept presentation assets; the identity-preserving cleaner
repairs remain available as factual fallbacks.

