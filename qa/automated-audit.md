# Future Atelier automated QA evidence

Audit date: 2026-08-24

Final result: passed

## Automated gates

- `npm run lint`: passed with zero errors.
- `npm run test -- --run`: 5 files passed, 14 tests passed.
  - ten unique SKUs and exactly two products in each of five departments;
  - local image existence for every catalogue image;
  - differentiated editorial primaries and factual cleaner fallbacks for SKUs
    4642 and 4643;
  - search and integer-backed price formatting;
  - cart arithmetic and quantity behavior;
  - checkout validation and the complete local confirmation journey;
  - structural accessibility checks for `/`, `/product/6161`, and
    `/checkout`;
  - modal and bag focus trapping, Escape handling, and focus restoration.
- `npm run build`: passed; Vite produced `dist/client`, and the Sites
  preparation step produced `dist/server/index.js` and
  `dist/.openai/hosting.json`.
- `npm run test:sites`: 4 tests passed.
- Local preview: HTTP 200 at port 4173 with title
  `Future Atelier | DesignerMall`.

## Rendered browser gates

- Desktop reference comparison completed at 1440 x 1000:
  `reference-vs-home-1440-round3.png`.
- Responsive captures completed at 1440, 768, and 390 px widths.
- Horizontal overflow: 0 px at all three audited widths.
- Image loading: 20/20 loaded and 0 failed at all three widths.
- Touch-target audit: 0 visible controls below 44 px at 768 and 390 px.
- Core smoke journey completed from homepage through SKU 6161, cart, delivery,
  simulated USDT review, and explicit demo confirmation.
- Fresh console inspection: 0 errors and 0 warnings on the homepage, product,
  and checkout routes.
- Final network inspection: no API, GraphQL, wallet, or RPC requests.
- Axe WCAG 2 A/AA: 0 violations on `/`, `/product/6161`, and
  `/checkout`; 0 unresolved `aria-prohibited-attr` findings.
- Independent design critic: 0 open P0/P1/P2 findings and **wow factor: PASS**.

## Contrast evidence

| Pair | Ratio |
| --- | ---: |
| Body on ink | 19.64:1 |
| Muted text on charcoal | 7.51:1 |
| Gold on ink | 9.32:1 |
| Ink on gold action | 8.89:1 |
| Ink-muted on pearl | 5.04:1 |
| Oxblood on pearl | 12.40:1 |
| Search placeholder on dark field | 5.15:1 |
| Error text on error surface | 11.58:1 |

The complete design certificate is [design-qa.md](../design-qa.md).

