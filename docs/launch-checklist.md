# Future Atelier — lean launch checklist

The storefront now supports a durable on-site request flow and private order management. Complete and verify the email connection and hosted access before treating launch as finished.

## Before sharing publicly

1. Confirm the independent store name and the DesignerMall reseller permission to use these product descriptions and photographs. The site must not imply it is DesignerMall's official storefront.
2. Verify the configured Sites address, canonical URLs, product metadata, sitemap and robots settings on the actual host. The hosting manifest records the selected site.
3. Confirm that `alinojoumi8@gmail.com` is monitored. This is the only configured recipient; replace it with the business email in the same file when ready.
4. Verify your receiving email in Formspree and connect its form endpoint in the private tracker. Submit one controlled shopping-cart request on the actual site. Check the saved receipt, private order record, Formspree acceptance and email inbox. No customer email app should be needed.
5. Verify payment arrangements, supplier purchase cost, available reseller margin, delivery coverage, duties/taxes, cancellation and return handling before accepting an actual sale. These operating terms are not yet an integrated checkout service.
6. Refresh the ten-product catalogue, review price/size changes, and check every selected SKU on the supplier site. Stock is not live-reserved by this storefront.

## Process each request

1. Read the emailed product SKUs, sizes, quantities and destination.
2. Reconfirm the exact product and supplier stock. Do not substitute a variant without customer approval.
3. Give the customer a written final total, expected delivery, applicable terms and available payment method before requesting money.
4. Obtain their agreement, arrange the order through your reseller process, and retain the order and customer communication records securely.
5. Confirm fulfilment and tracking personally. The website does not do this automatically.

## Start promotion without a new paid stack

- Share the two buying guides and a small selection of product detail pages.
- Use the reviewed product photographs; do not promote rejected AI variants.
- Share short product comparisons and fit guidance, with the independent-reseller identity clear.
- Start with these ten pieces. Expand after learning which products generate genuine enquiries.
- Keep a simple private record of enquiries, completed sales and common questions. Do not add tracking scripts or paid tools before they solve a demonstrated need.

## Later, after real demand

- Business email, a chosen domain and finalized customer-service terms.
- Extend the existing order inbox only when real operational needs appear.
- Hosted payment checkout and reliable stock/order integration only when the operating process is confirmed.

No paid upgrades, payment collection or promotional messages are part of this release. Local commerce QA uses synthetic records and archives them after verification. Track provider notification limits separately from durable stored requests.

## September 8, 2026 implementation verification

- Added explicit owner-alert resends with attempt-count replay protection and audit history. Provider-accepted alerts are labelled inbox unverified.
- Added private, revision-protected quote and shipping drafts. Copy/open-email actions prepare correspondence only; no customer message is sent by the application.
- Added bounded media routes; all 168 referenced image variants returned image/webp and decoded successfully in the production preview.
- Refreshed all ten products at 2026-09-09 00:05:05 UTC. Prices, sizes and stock were unchanged from the committed snapshot.
- Passed 31 UI/unit tests, 22 commerce tests, four Sites tests, lint and production build. Browser check confirmed draft save and reload persistence.
- Live baseline: health and storage ready, anonymous admin requests denied, signed-in owner tracker accessible. The known September 6 spam-classified test alert was corrected individually in Formspree and verified in the owner's Gmail inbox. Global spam filters remain enabled.
- The owner chose to keep the current live version. The implementation is saved for later publication; the deployed storefront does not yet include the new resends, drafts or media routes.
- The owner submitted hosted verification request FA-260909-3E398D3E4D. Its record persisted and its Formspree alert was accepted but classified as spam. Correcting that individual classification delivered the alert to the Gmail inbox at 2026-09-09 00:21:23 UTC. The hosted test request is cancelled and archived, with zero active test requests remaining.
- Automatic inbox routing remains unresolved. Shorter alert content and trusted source-header checks did not establish automatic inbox delivery. Three additional delivery probes used isolated in-memory storage and created no hosted orders. Existing Formshield protections remain enabled, and the project domain restriction was observed empty. Do not equate manual recovery with a spam-filter fix.
- The source now supplies the configured storefront Origin and checkout Referer to Formspree without accepting a caller-supplied value. This preserves source context but is not evidence that filtering is resolved.
- The image route is explicitly allowed in robots.txt while other API routes and the owner tracker remain disallowed. The application media route passed locally; hosted media verification awaits publication.
