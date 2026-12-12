import { getProduct } from "./catalogue/catalogue";
import store from "./data/store.json";

export function getMetadata(pathname) {
  pathname = pathname.replace(/\/+$/, "") || "/";
  const product = pathname.startsWith("/product/") ? getProduct(pathname.split("/")[2]) : null;
  const titles = {
    "/": "Luxury Watches · Direct From Private Inventory",
    "/shop": "The Watch Collection — 13 Silhouettes, 49 References",
    "/shop/feri": "FERI Collector Watches",
    "/shop/posh": "POSH Signature Watches",
    "/shop/sets": "Watch & Bracelet Gift Sets",
    "/compare": "1:1 Scale & Specification Watch Comparer",
    "/matcher": "Guided Watch Matcher",
    "/journal": "Horology Notes & Buying Guides",
    "/journal/choosing-your-watch": "Choosing a Watch That Fits Your Wrist & Life",
    "/journal/wrist-sizing-and-care": "Wrist Proportions, Water Ratings & Care",
    "/client-care": "Client Care, Authenticity & Direct Reservation",
    "/checkout": "Reserve Your Timepiece",
    "/atelier": "Private Atelier Inventory & Order Desk",
  };

  const description = product
    ? `${product.editorial} ${product.specs.caseDisplay}, ${product.specs.movement}. Direct in-hand sale at exact catalogue USD pricing.`
    : "Explore 49 authentic in-hand FERI and POSH timepieces across 13 distinct silhouettes. Compare true-to-wrist millimeter proportions, inspect unedited macro photos alongside styled campaign ads, and reserve directly at USD catalogue pricing.";

  const canonical = store.publicUrl ? store.publicUrl.replace(/\/$/, "") + pathname : null;

  return {
    title: (product?.name ?? titles[pathname] ?? "Page not found") + " | Future Atelier",
    description,
    canonical,
    image: product?.images[0] ?? "/campaign/hero-1440.webp",
    noindex: !store.publicUrl || pathname === "/checkout" || pathname === "/atelier" || (!product && !titles[pathname]),
    schema:
      product && canonical
        ? {
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            sku: product.sku,
            brand: { "@type": "Brand", name: product.brand },
            description: product.editorial,
            image: product.images.map((i) => store.publicUrl.replace(/\/$/, "") + i),
            url: canonical,
            offers: {
              "@type": "Offer",
              priceCurrency: "USD",
              price: (product.usdCents / 100).toFixed(2),
              availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            },
          }
        : null,
  };
}
