# DesignerMall — Future Atelier

A responsive luxury-commerce prototype for DesignerMall, built around the **Future Atelier** direction: cinematic product presentation, a tightly curated ten-piece catalogue, private-client service, and an explicitly simulated crypto checkout.

**Live demo:** https://starry-breeze-cteq.here.now/

![Future Atelier homepage](qa/home-1440-round3.png)

## Highlights

- Responsive homepage, product, bag, and checkout journeys
- Ten-product local catalogue across five departments
- Detailed gallery and add-to-bag flow for SKU 6161
- Search, category filtering, wishlist and account prototype states
- Accessible keyboard, focus, form-validation, and dialog behaviour
- Local-only demo checkout: no wallet connection, payment, order creation, or funds transfer
- Static hosting worker and OpenAI Sites packaging support

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Vite prints the local preview URL after startup.

## Verify

```bash
npm run lint
npm test
npm run build
npm run test:sites
```

The detailed visual, responsive, accessibility, and journey evidence is documented in [design-qa.md](design-qa.md).

## Project boundary

This repository is a presentation prototype using realistic mock catalogue data and local concept imagery. It does not contain a commerce backend, connected wallet, blockchain RPC integration, payment processor, or live order system.
