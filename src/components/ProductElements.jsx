import { useState } from "react";
import { ArrowRight, Plus } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { formatExit, formatSnapshotDate, formatUsd } from "../catalogue/catalogue";
import { useCart } from "../cart/CartProvider";

export function ProductStage({
  product,
  images = product.images,
  imageIndex = 0,
  tone = "pearl",
  className = "",
  priority = false,
}) {
  const [fallbackIndex, setFallbackIndex] = useState(imageIndex);
  const image = images[Math.min(fallbackIndex, images.length - 1)];
  const unavailable = !image || fallbackIndex >= images.length;

  return (
    <div className={`product-stage product-stage--${tone} ${className}`.trim()}>
      {unavailable ? (
        <p className="product-stage__unavailable" role="status">
          Image temporarily unavailable
        </p>
      ) : (
        <img
          src={image}
          alt={product.name}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          onError={() => setFallbackIndex((current) => current + 1)}
        />
      )}
    </div>
  );
}

export function PriceDisplay({ product, compact = false, totals = null }) {
  const exitValue = totals?.exitTenThousandths ?? product.exitTenThousandths;
  const usdValue = totals?.usdCents ?? product.usdCents;
  return (
    <div className={compact ? "price price--compact" : "price"}>
      <p className="price__primary">
        <span>{formatExit(exitValue)}</span> EXIT
      </p>
      <p className="price__secondary">Approx. {formatUsd(usdValue)} USD</p>
      {!compact && (
        <p className="price__timestamp">Snapshot {formatSnapshotDate()}</p>
      )}
    </div>
  );
}

export function ProductCard({ product, tone = "pearl", editorial = false }) {
  const cart = useCart();
  return (
    <article className={`product-card product-card--${tone} ${editorial ? "product-card--editorial" : ""}`}>
      <Link className="product-card__image-link" to={`/product/${product.sku}`} aria-label={`View ${product.name}`}>
        <ProductStage product={product} tone={tone} />
      </Link>
      <div className="product-card__body">
        <div>
          <p className="eyebrow">{product.brand} · SKU {product.sku}</p>
          <h3>
            <Link to={`/product/${product.sku}`}>{product.name}</Link>
          </h3>
          {editorial && <p className="product-card__editorial">{product.editorial}</p>}
        </div>
        <div className="product-card__commerce">
          <PriceDisplay product={product} compact />
          <button
            className="round-action"
            type="button"
            onClick={() => cart.add(product.sku)}
            aria-label={`Add ${product.name} to bag`}
          >
            <Plus aria-hidden="true" weight="light" />
          </button>
        </div>
        <Link className="text-link" to={`/product/${product.sku}`}>
          View piece <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
