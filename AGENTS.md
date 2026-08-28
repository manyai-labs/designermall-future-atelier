# Prototype Instructions

## Durable Future Atelier decisions

- `../design-references/future-atelier-approved.png` is the visual source of truth. Preserve its cinematic watch hero, graphite/pearl editorial rhythm, oxblood newsletter band, disciplined antique-gold accents, and long-form pacing.
- The experience hierarchy is: first impression “private fashion house,” second “trustworthy commerce,” third “crypto capable.” Crypto language must support the luxury story rather than lead it.
- Use Cormorant Garamond for editorial display typography and Manrope for precise interface copy. Keep product silhouettes complete at every breakpoint and never crop catalogue photography to manufacture drama.
- The first prototype is the exact approved ten-product edit, with SKU 6161 as the hero and the full homepage → product → bag → simulated checkout journey functional.
- Account, wishlist, payment, and order creation remain transparent prototype states. Never imply a connected wallet, transferred funds, or a live order.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.
