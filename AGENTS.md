# Prototype Instructions

## Durable Future Atelier decisions

- `../design-references/future-atelier-approved.png` is the visual source of truth. Preserve its cinematic watch hero, graphite/pearl editorial rhythm, oxblood contact band, disciplined antique-gold accents, and long-form pacing.
- The experience hierarchy is: first impression “private fashion house,” then “trustworthy, personally assisted commerce.” The current direct-request storefront replaces the former simulated crypto checkout; do not imply a payment integration.
- Use Cormorant Garamond for editorial display typography and Manrope for precise interface copy. Keep product silhouettes complete at every breakpoint and never crop catalogue photography to manufacture drama.
- The current approved scope is an independent Future Atelier reseller storefront focused on five watches and five shoes, with SKU 6161 as the hero. Keep the selected visual direction, but replace the old five-department and crypto-demo content.
- The owner sells directly, at the DesignerMall catalogue USD prices with no added product markup. Do not use referral checkout. Order requests go to alinojoumi8@gmail.com for now; keep this in one public store configuration setting.
- The buying journey is product → size-aware persistent bag → reviewed on-site submission → durable receipt and automatic owner email. Confirm stock, delivery, taxes, payment method and final terms manually before taking payment. Show receipt success only after D1 persistence; notifications are a retryable outbox, not the source of truth. Keep owner management at /atelier private via trusted Sites identity. No public customer lookup. Use server-authoritative supplier prices, per-variant and aggregate stock validation, same-origin writes and idempotent submissions. Commission is a private 30% estimate, not net profit or a payment record. Never fabricate a confirmation or a live integration. Supplier refresh is traffic-driven every 15 minutes, not an unattended scheduler; failed refreshes retain the true last successful timestamp.
- Use GPT Image for non-destructive retouch candidates; preserve originals and exact product identity. Reject altered logos, watch faces, monograms or silhouettes. Distinguish styled imagery from original detail photography and publish only verified assets.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.
