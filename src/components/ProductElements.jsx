import { useState } from "react";
import { ArrowRight, Check, Plus, Scales } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { formatSnapshotDate, formatUsd } from "../catalogue/catalogue";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { useCart } from "../cart/CartProvider";
import { useCompare } from "../horology/CompareProvider";
import { availableQuantity } from "../cart/cart";
import { mediaSrcSet, mediaUrl } from "../catalogue/media";

function StageImage({ product, images, imageIndex, priority }) {
  const [failed, setFailed] = useState([]);
  const candidates = [...images.slice(imageIndex), ...images.slice(0, imageIndex)];
  const source = candidates.find((url) => !failed.includes(url));
  if (!source) {
    return (
      <p className="product-stage__unavailable" role="status">
        Image temporarily unavailable
      </p>
    );
  }
  const isCampaign = source.includes("campaign-ad");
  return (
    <img
      src={mediaUrl(source)}
      srcSet={mediaSrcSet(product.imageVariants?.[source])}
      className={isCampaign ? "is-campaign" : "is-original"}
      style={{
        padding: 0,
        mixBlendMode: "normal",
        backgroundColor: isCampaign ? undefined : product.imageBackgrounds?.[source],
      }}
      sizes="(max-width: 600px) 90vw, (max-width: 1000px) 50vw, 40vw"
      width="1200"
      height="1200"
      alt={product.name}
      loading="eager"
      decoding="sync"
      fetchPriority={priority ? "high" : "auto"}
      onError={() => setFailed((current) => [...current, source])}
    />
  );
}

export function ProductStage({
  product,
  images = product.images,
  imageIndex = 0,
  tone = "pearl",
  className = "",
  priority = false,
}) {
  const index = Math.max(0, Math.min(imageIndex, images.length - 1));
  const isCampaign = images[index]?.includes("campaign-ad");
  return (
    <div className={`product-stage product-stage--${isCampaign ? "dark product-stage--campaign" : tone} ${className}`.trim()}>
      <StageImage key={product.sku + ":" + images[index]} product={product} images={images} imageIndex={index} priority={priority} />
    </div>
  );
}

export function PriceDisplay({ product, compact = false, totals = null }) {
  const { capturedAt } = useCatalogue();
  return (
    <div className={compact ? "price price--compact" : "price"}>
      <p className="price__primary">
        <span>{formatUsd(totals?.usdCents ?? product.usdCents)}</span> <small>USD</small>
      </p>
      {!compact && (
        <>
          <p className="price__secondary">Exact catalogue USD price · zero markup. Insured shipping confirmed before payment.</p>
          <p className="price__timestamp">Verified {formatSnapshotDate(capturedAt)}.</p>
        </>
      )}
    </div>
  );
}

export function ProductCard({ product, tone = "pearl", editorial = false }) {
  const cart = useCart();
  const compare = useCompare();
  const canAdd = availableQuantity(product) > 0;
  const compared = compare.isCompared(product.sku);

  return (
    <article className={`product-card product-card--${tone} ${editorial ? "product-card--editorial" : ""}`}>
      <div className="product-card__media-wrap">
        <Link className="product-card__image-link" to={`/product/${product.sku}`} aria-label={`View ${product.name}`}>
          <ProductStage product={product} tone={tone} />
        </Link>
        <div className="product-card__badges">
          <span className="spec-pill">{product.specs.caseMm ? `${product.specs.caseMm} mm` : product.type}</span>
          {product.campaignAd && <span className="spec-pill spec-pill--ad">Campaign Ad</span>}
          {product.isSet && <span className="spec-pill spec-pill--set">Gift Set</span>}
          {!canAdd && <span className="spec-pill spec-pill--sold">Reserved</span>}
        </div>
      </div>

      <div className="product-card__body">
        <div>
          <p className="eyebrow">
            {product.brand} · {product.specs.movement}
          </p>
          <h3>
            <Link to={`/product/${product.sku}`}>{product.name}</Link>
          </h3>
          {editorial && <p className="product-card__editorial">{product.editorial}</p>}
        </div>
        <div className="product-card__commerce">
          <PriceDisplay product={product} compact />
          <div className="product-card__actions">
            <button
              className={`round-action round-action--subtle ${compared ? "is-active" : ""}`}
              type="button"
              onClick={() => compare.toggleCompare(product.sku)}
              aria-pressed={compared}
              aria-label={compared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
              title="Compare 1:1"
            >
              {compared ? <Check aria-hidden="true" /> : <Scales aria-hidden="true" />}
            </button>
            <button
              className="round-action"
              type="button"
              disabled={!canAdd}
              onClick={() => cart.add(product.sku)}
              aria-label={canAdd ? `Add ${product.name} to bag` : `${product.name} is reserved`}
            >
              <Plus aria-hidden="true" weight="light" />
            </button>
          </div>
        </div>
        <Link className="text-link" to={`/product/${product.sku}`}>
          Inspect details &amp; wrist fit <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

/**
 * Model-first silhouette card with live colourway / set swatch switching right on the card.
 */
export function SilhouetteCard({ group, tone = "dark" }) {
  const [activeSku, setActiveSku] = useState(group.lead.sku);
  const cart = useCart();
  const compare = useCompare();

  const active = group.variants.find((v) => v.sku === activeSku) || group.lead;
  const canAdd = availableQuantity(active) > 0;
  const compared = compare.isCompared(active.sku);

  return (
    <article className={`product-card silhouette-card product-card--${tone}`}>
      <div className="product-card__media-wrap">
        <Link className="product-card__image-link" to={`/product/${active.sku}`} aria-label={`View ${active.name}`}>
          <ProductStage product={active} tone={tone} priority={active.sku !== group.lead.sku} />
        </Link>
        <div className="product-card__badges">
          <span className="spec-pill">{active.specs.caseDisplay}</span>
          {active.campaignAd && <span className="spec-pill spec-pill--ad">Campaign Ad</span>}
          {active.isSet && <span className="spec-pill spec-pill--set">Watch + Bracelets</span>}
          {!canAdd && <span className="spec-pill spec-pill--sold">Reserved</span>}
        </div>
      </div>

      <div className="product-card__body">
        <div>
          <p className="eyebrow">
            {group.brand} · {active.specs.movement} · {group.variants.length}{" "}
            {group.variants.length === 1 ? "finish" : "finishes"}
          </p>
          <h3>
            <Link to={`/product/${active.sku}`}>{group.name}</Link>
          </h3>
          <p className="silhouette-card__variant">
            {active.isSet ? "Set: " : ""}
            {active.variantLabel}
          </p>
          <p className="product-card__editorial">{group.editorial}</p>
        </div>

        <div className="swatch-row" role="group" aria-label={`Select finish for ${group.name}`}>
          {group.variants.map((variant) => {
            const isSelected = variant.sku === active.sku;
            return (
              <button
                key={variant.sku}
                type="button"
                className={`swatch-dot ${isSelected ? "is-selected" : ""} ${variant.isSet ? "is-set" : ""}`}
                onClick={() => setActiveSku(variant.sku)}
                aria-pressed={isSelected}
                aria-label={`${variant.isSet ? "Bracelet Set — " : ""}${variant.variantLabel} (${formatUsd(variant.usdCents)})`}
                title={`${variant.isSet ? "Set: " : ""}${variant.variantLabel}`}
                style={{
                  background: `linear-gradient(135deg, ${variant.swatchHex} 52%, ${variant.swatchAccent} 52%)`,
                }}
              />
            );
          })}
        </div>

        <div className="product-card__commerce">
          <PriceDisplay product={active} compact />
          <div className="product-card__actions">
            <button
              className={`round-action round-action--subtle ${compared ? "is-active" : ""}`}
              type="button"
              onClick={() => compare.toggleCompare(active.sku)}
              aria-pressed={compared}
              aria-label={compared ? `Remove ${active.name} from compare` : `Compare ${active.name}`}
              title="Compare 1:1"
            >
              {compared ? <Check aria-hidden="true" /> : <Scales aria-hidden="true" />}
            </button>
            <button
              className="round-action"
              type="button"
              disabled={!canAdd}
              onClick={() => cart.add(active.sku)}
              aria-label={canAdd ? `Add ${active.name} to bag` : `${active.name} is reserved`}
            >
              <Plus aria-hidden="true" weight="light" />
            </button>
          </div>
        </div>

        <Link className="text-link" to={`/product/${active.sku}`}>
          Open wrist fit &amp; macro photos <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
