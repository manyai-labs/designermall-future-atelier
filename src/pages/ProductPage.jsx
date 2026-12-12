import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  EnvelopeSimple,
  MagnifyingGlassPlus,
  Scales,
  SealCheck,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { Link, useParams } from "react-router-dom";
import { formatSnapshotDate, formatUsd } from "../catalogue/catalogue";
import { mediaUrl } from "../catalogue/media";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { useCart } from "../cart/CartProvider";
import { useCompare } from "../horology/CompareProvider";
import { availableQuantity } from "../cart/cart";
import { PriceDisplay, ProductCard, ProductStage } from "../components/ProductElements";
import { WristFitVisualizer } from "../components/WristFitVisualizer";
import { UnavailablePage } from "./UnavailablePage";
import store from "../data/store.json";

export function ProductPage() {
  const { getProduct } = useCatalogue();
  const { sku } = useParams();
  const product = getProduct(sku);
  return product ? <ProductDetail key={sku} product={product} /> : <UnavailablePage title="This timepiece is outside the current edit." />;
}

function ProductDetail({ product }) {
  const { products, capturedAt, getProduct, getSilhouetteVariants } = useCatalogue();
  const [imageIndex, setImageIndex] = useState(0);
  const cart = useCart();
  const compare = useCompare();
  const zoom = useRef(null);

  const siblings = getSilhouetteVariants(product.silhouetteSlug);
  const pairedProduct = product.pairedSku ? getProduct(product.pairedSku) : null;
  const related = products
    .filter((p) => p.brand === product.brand && p.silhouetteSlug !== product.silhouetteSlug)
    .filter((p, i, arr) => arr.findIndex((x) => x.silhouetteSlug === p.silhouetteSlug) === i)
    .slice(0, 2);

  const move = (direction) => setImageIndex((i) => (i + direction + product.images.length) % product.images.length);
  const activeUrl = product.images[imageIndex];
  const isCampaign = Boolean(product.campaignAd && activeUrl === product.campaignAd);
  const canAdd = availableQuantity(product) > 0;
  const compared = compare.isCompared(product.sku);

  const specRows = [
    ["Movement", product.specs.movement],
    ["Case dimensions", product.specs.caseDisplay],
    ["Case thickness", product.specs.depthDisplay],
    ["Band width", product.specs.bandDisplay],
    ...(product.specs.braceletLength ? [["Max bracelet length", product.specs.braceletLength]] : []),
    ["Water resistance", product.specs.atmPlain],
    ["Crystal", product.specs.crystal],
    ["Strap / Bracelet", product.specs.strapMaterial],
    ["Warranty", product.specs.warranty],
  ];

  return (
    <main id="main-content" className="product-page" tabIndex="-1">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/shop">
          <ArrowLeft aria-hidden="true" /> Watch Collection
        </Link>
        <span>/</span>
        <Link to={"/shop/" + product.departmentSlug}>{product.department}</Link>
        <span>/</span>
        <span>
          {product.silhouetteName} · SKU {product.sku}
        </span>
      </nav>

      <section className="product-detail" aria-labelledby="product-title">
        <div className="product-gallery">
          {product.campaignAd && (
            <div className="photo-mode-toggle" role="group" aria-label="Photography view mode">
              <button
                type="button"
                className={isCampaign ? "pill-btn is-active" : "pill-btn"}
                aria-pressed={isCampaign}
                onClick={() => setImageIndex(0)}
              >
                <Sparkle aria-hidden="true" size={14} /> Styled Campaign Ad
              </button>
              <button
                type="button"
                className={!isCampaign ? "pill-btn is-active" : "pill-btn"}
                aria-pressed={!isCampaign}
                onClick={() => setImageIndex(1)}
              >
                <Camera aria-hidden="true" size={14} /> Unedited Macro ({product.originalImages.length})
              </button>
            </div>
          )}

          <div
            className="product-gallery__main"
            tabIndex="0"
            role="group"
            aria-label={`Product image ${imageIndex + 1} of ${product.images.length}. Use left and right arrow keys to browse.`}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                move(-1);
              }
              if (e.key === "ArrowRight") {
                e.preventDefault();
                move(1);
              }
            }}
          >
            <ProductStage product={product} imageIndex={imageIndex} priority />
            <button
              className="gallery-zoom icon-button"
              type="button"
              aria-label="View larger product image"
              onClick={() => zoom.current.showModal()}
            >
              <MagnifyingGlassPlus aria-hidden="true" />
            </button>
            <div className="product-gallery__arrows">
              <button onClick={() => move(-1)} aria-label="Previous product image">
                <ArrowLeft aria-hidden="true" />
              </button>
              <span>
                {String(imageIndex + 1).padStart(2, "0")} / {String(product.images.length).padStart(2, "0")}
              </span>
              <button onClick={() => move(1)} aria-label="Next product image">
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="gallery-caption">
            {isCampaign
              ? "Antigravity styled studio campaign · dial & details preserved verbatim; switch to Unedited Macro for raw studio views."
              : "Unedited studio original · exact reference view for fine dial and finishing inspection."}
          </p>

          <div className="product-gallery__thumbs" role="group" aria-label="Choose product image">
            {product.images.map((image, i) => (
              <button
                key={image}
                className={i === imageIndex ? "is-active" : ""}
                aria-pressed={i === imageIndex}
                onClick={() => setImageIndex(i)}
                aria-label={image.includes("campaign-ad") ? "Show styled campaign ad" : `Show original photo ${i + (product.campaignAd ? 0 : 1)}`}
              >
                <img src={mediaUrl(image.replace("-1200.webp", "-480.webp"))} alt="" loading="eager" decoding="sync" width="100" height="100" />
              </button>
            ))}
          </div>

          <dialog ref={zoom} className="image-lightbox" aria-label={"Larger image of " + product.name}>
            <form method="dialog">
              <button className="icon-button" aria-label="Close larger image">
                <X aria-hidden="true" />
              </button>
            </form>
            <ProductStage product={product} imageIndex={imageIndex} priority />
            <p>
              {isCampaign ? "Styled Campaign Ad" : "Unedited Original"} · {product.name}
            </p>
          </dialog>
        </div>

        <div className="product-info">
          <p className="eyebrow eyebrow--gold">
            {product.brand} · {product.edit}
          </p>
          <h1 id="product-title">{product.name}</h1>
          <p className="product-info__editorial">{product.editorial}</p>
          <PriceDisplay product={product} />

          <div className="product-info__availability">
            <span className={canAdd ? "status-in-stock" : "status-reserved"}>
              {canAdd
                ? `In hand · ${product.stock} ${product.stock === 1 ? "piece" : "pieces"} available`
                : "Reserved / currently out of stock"}
            </span>
            <span>SKU {product.sku}</span>
          </div>

          {/* Live Finish / Colourway Switcher */}
          {siblings.length > 1 && (
            <div className="pdp-swatches">
              <p className="eyebrow">
                Finish: <strong>{product.variantLabel}</strong>
              </p>
              <div className="pdp-swatches__list" role="navigation" aria-label={`Other ${product.silhouetteName} finishes`}>
                {siblings.map((sibling) => (
                  <Link
                    key={sibling.sku}
                    to={`/product/${sibling.sku}`}
                    className={`pdp-swatch-chip ${sibling.sku === product.sku ? "is-active" : ""}`}
                    aria-current={sibling.sku === product.sku ? "page" : undefined}
                  >
                    <span
                      className="swatch-dot swatch-dot--mini"
                      style={{
                        background: `linear-gradient(135deg, ${sibling.swatchHex} 52%, ${sibling.swatchAccent} 52%)`,
                      }}
                      aria-hidden="true"
                    />
                    <span>
                      {sibling.isSet ? "Set · " : ""}
                      {sibling.variantLabel}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Watch vs. Bracelet-Set Quick Switch */}
          {pairedProduct && (
            <div className="set-upgrade-callout">
              <div>
                <p className="eyebrow eyebrow--gold">
                  {product.isSet ? "Prefer the watch on its own?" : "Available as a coordinated gift set"}
                </p>
                <p>
                  {pairedProduct.name} · <strong>{formatUsd(pairedProduct.usdCents)} USD</strong>
                </p>
              </div>
              <Link className="text-link" to={`/product/${pairedProduct.sku}`}>
                {product.isSet ? "View watch only" : "Upgrade to set"} <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="pdp-cta-row">
            <button
              className="button button--gold button--wide"
              disabled={!canAdd}
              onClick={() => cart.add(product.sku)}
            >
              {canAdd ? "Add to bag & hold" : "Reserved / Out of stock"}
            </button>
            <button
              className={`button button--outline pdp-compare-btn ${compared ? "is-active" : ""}`}
              type="button"
              onClick={() => compare.toggleCompare(product.sku)}
              aria-pressed={compared}
            >
              {compared ? <Check aria-hidden="true" /> : <Scales aria-hidden="true" />}
              {compared ? "In Compare" : "Compare 1:1"}
            </button>
          </div>

          <p className="product-info__demo">
            <SealCheck aria-hidden="true" /> Submitting your reservation holds this in-hand watch automatically. No payment taken online.
          </p>

          {/* Plain-English Provenance & Specification Dossier */}
          <dl className="product-specs">
            {specRows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <div className="product-assurances">
            <article>
              <EnvelopeSimple aria-hidden="true" />
              <div>
                <h2>
                  {product.usdCents >= 200000
                    ? "Request a live box & macro wrist video"
                    : "Direct from private inventory"}
                </h2>
                <p>
                  {product.usdCents >= 200000
                    ? "Buying a collector timepiece? Ask us for a fresh real-time photo or short wrist video of this exact watch in hand before paying."
                    : "Brand-new authentic stock held physically by Future Atelier and shipped directly once we confirm delivery and payment with you."}
                </p>
                {product.usdCents >= 200000 && (
                  <a
                    className="text-link"
                    href={`mailto:${store.email}?subject=${encodeURIComponent(
                      `Live macro / box video request — ${product.name} (SKU ${product.sku})`,
                    )}`}
                  >
                    Request live video <ArrowRight aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          </div>

          <Link className="text-link product-care-link" to="/client-care#delivery">
            Authenticity, shipping &amp; direct reservation terms <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Interactive True-to-Wrist Proportion Visualizer */}
      <WristFitVisualizer product={product} />

      <section className="product-story">
        <header>
          <p className="eyebrow">Reference dossier</p>
          <h2>What sets this piece apart.</h2>
          <p className="muted-copy">
            Verified specifications · Catalogue audited {formatSnapshotDate(capturedAt)}.
          </p>
        </header>
        <div className="detail-notes">
          {product.highlights.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </section>

      <section className="related-piece" aria-labelledby="related-title">
        <header className="section-heading">
          <p className="eyebrow">Another perspective</p>
          <h2 id="related-title">Explore neighbouring silhouettes.</h2>
        </header>
        <div className="related-grid">
          {related.map((p, i) => (
            <ProductCard key={p.sku} product={p} tone={i ? "pearl" : "dark"} editorial />
          ))}
        </div>
      </section>
    </main>
  );
}
