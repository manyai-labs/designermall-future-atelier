import { useState } from "react";
import { ArrowRight, Plus } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { formatSnapshotDate, formatUsd } from "../catalogue/catalogue";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { useCart } from "../cart/CartProvider";
import { availableQuantity } from "../cart/cart";
import { mediaUrl, mediaSrcSet } from "../catalogue/media";
function StageImage({ product, images, imageIndex, priority }) {
  const [failed, setFailed] = useState([]);
  const candidates = [...images.slice(imageIndex), ...images.slice(0, imageIndex)];
  const source = candidates.find((url) => !failed.includes(url));
  if (!source) return <p className="product-stage__unavailable" role="status">Image temporarily unavailable</p>;
  return <img src={mediaUrl(source)} srcSet={mediaSrcSet(product.imageVariants?.[source])} style={{padding:0,mixBlendMode:"normal",backgroundColor:product.imageBackgrounds?.[source]}} sizes="(max-width: 600px) 90vw, (max-width: 1000px) 50vw, 40vw"
    width="1200" height="1200" alt={product.name} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
    onError={() => setFailed((current) => [...current, source])} />;
}
export function ProductStage({ product, images = product.images, imageIndex = 0, tone = "pearl", className = "", priority = false }) {
  const index = Math.max(0, Math.min(imageIndex, images.length - 1));
  return <div className={`product-stage product-stage--${tone} ${className}`.trim()}>
    <StageImage key={product.sku + ":" + images[index]} product={product} images={images} imageIndex={index} priority={priority} />
  </div>;
}
export function PriceDisplay({ product, compact = false, totals = null }) {
  const {capturedAt} = useCatalogue();
  return <div className={compact ? "price price--compact" : "price"}>
    <p className="price__primary"><span>{formatUsd(totals?.usdCents ?? product.usdCents)}</span> <small>USD</small></p>
    {!compact && <><p className="price__secondary">Delivery and taxes quoted separately.</p><p className="price__timestamp">Catalogue price checked {formatSnapshotDate(capturedAt)}.</p></>}
  </div>;
}
export function ProductCard({ product, tone = "pearl", editorial = false }) {
  const cart = useCart();
  const needsSize = product.sizes.length > 0;
  const canAdd = availableQuantity(product) > 0;
  return <article className={`product-card product-card--${tone} ${editorial ? "product-card--editorial" : ""}`}>
    <Link className="product-card__image-link" to={`/product/${product.sku}`} aria-label={`View ${product.name}`}><ProductStage product={product} tone={tone} /></Link>
    <div className="product-card__body">
      <div><p className="eyebrow">{product.brand} · {product.type}</p><h3><Link to={`/product/${product.sku}`}>{product.name}</Link></h3>
      {editorial && <p className="product-card__editorial">{product.editorial}</p>}</div>
      <div className="product-card__commerce"><PriceDisplay product={product} compact />
        {needsSize ? <Link className="round-action" to={`/product/${product.sku}`} aria-label={`Choose size for ${product.name}`}><ArrowRight aria-hidden="true" /></Link>
        : <button className="round-action" type="button" disabled={!canAdd} onClick={() => cart.add(product.sku)} aria-label={`Add ${product.name} to bag`}><Plus aria-hidden="true" weight="light" /></button>}
      </div>
      <Link className="text-link" to={`/product/${product.sku}`}>{needsSize ? "Choose your size" : "Discover the details"} <ArrowRight aria-hidden="true" /></Link>
    </div>
  </article>;
}
