import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  LockKey,
  SealCheck,
  ShieldCheck,
  Truck,
} from "@phosphor-icons/react";
import { Link, useParams } from "react-router-dom";
import { getProduct, products } from "../catalogue/catalogue";
import { useCart } from "../cart/CartProvider";
import { PriceDisplay, ProductCard, ProductStage } from "../components/ProductElements";
import { UnavailablePage } from "./UnavailablePage";

export function ProductPage() {
  const { sku } = useParams();
  const product = getProduct(sku);
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState("");
  const cart = useCart();

  const detailLines = useMemo(
    () =>
      product?.description
        .split("\n")
        .map((line) => line.replace(/^\s*-\s*/, "").trim())
        .filter(Boolean)
        .slice(0, 8) ?? [],
    [product],
  );

  if (!product) return <UnavailablePage title={`SKU ${sku} is outside this private edit.`} />;

  const related = products.find(
    (candidate) => candidate.departmentSlug === product.departmentSlug && candidate.sku !== product.sku,
  );

  function moveGallery(direction) {
    setImageIndex((current) => (current + direction + product.images.length) % product.images.length);
  }

  return (
    <main id="main-content" className="product-page" tabIndex="-1">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/shop"><ArrowLeft aria-hidden="true" /> Collection</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/shop?department=${product.departmentSlug}`}>{product.department}</Link>
        <span aria-hidden="true">/</span>
        <span>{product.sku}</span>
      </nav>
      <section className="product-detail" aria-labelledby="product-title">
        <div className="product-gallery">
          <div
            className="product-gallery__main"
            tabIndex="0"
            role="group"
            aria-label={`Product image ${imageIndex + 1} of ${product.images.length}. Use left and right arrow keys to browse.`}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") moveGallery(-1);
              if (event.key === "ArrowRight") moveGallery(1);
            }}
          >
            <ProductStage product={product} imageIndex={imageIndex} tone="pearl" priority />
            {product.images.length > 1 && (
              <div className="product-gallery__arrows">
                <button type="button" onClick={() => moveGallery(-1)} aria-label="Previous product image">
                  <ArrowLeft aria-hidden="true" />
                </button>
                <span>{String(imageIndex + 1).padStart(2, "0")} / {String(product.images.length).padStart(2, "0")}</span>
                <button type="button" onClick={() => moveGallery(1)} aria-label="Next product image">
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          {product.images.length > 1 && (
          <div className="product-gallery__thumbs" role="group" aria-label="Choose product image">
              {product.images.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  className={index === imageIndex ? "is-active" : ""}
                  aria-pressed={index === imageIndex}
                  onClick={() => setImageIndex(index)}
                  aria-label={`Show image ${index + 1}`}
                >
                  <img src={image} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-info">
          <p className="eyebrow eyebrow--gold">{product.brand} · {product.department}</p>
          <h1 id="product-title">{product.name}</h1>
          <p className="product-info__editorial">{product.editorial}</p>
          <PriceDisplay product={product} />
          <div className="product-info__availability">
            <span><i aria-hidden="true" /> {product.stockState}</span>
            <span>SKU {product.sku}</span>
          </div>
          {product.sizes.length > 0 && (
            <label className="select-field">
              <span>Select size</span>
              <select value={size} onChange={(event) => setSize(event.target.value)}>
                <option value="">Choose a size</option>
                {product.sizes.map((option) => (
                  <option value={option.label} key={option.label}>{option.label}</option>
                ))}
              </select>
            </label>
          )}
          <button
            className="button button--gold button--wide"
            type="button"
            onClick={() => cart.add(product.sku)}
            disabled={product.sizes.length > 0 && !size}
          >
            {product.sizes.length > 0 && !size ? "Select a size to continue" : "Add to private bag"}
          </button>
          <p className="product-info__demo"><LockKey aria-hidden="true" /> Demo checkout — no funds will be transferred.</p>
          <div className="product-assurances">
            <article><SealCheck aria-hidden="true" /><div><h2>Authenticity assured</h2><p>Archive-backed imagery and expert verification.</p></div></article>
            <article><Truck aria-hidden="true" /><div><h2>Insured delivery</h2><p>Worldwide handling from atelier to door.</p></div></article>
            <article><ShieldCheck aria-hidden="true" /><div><h2>Private by design</h2><p>No account or wallet is connected in this phase.</p></div></article>
          </div>
        </div>
      </section>
      <section className="product-story">
        <header>
          <p className="eyebrow">Object notes</p>
          <h2>Details, without the noise.</h2>
        </header>
        <ul>
          {detailLines.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </section>
      {related && (
        <section className="related-piece" aria-labelledby="related-title">
          <header className="section-heading">
            <p className="eyebrow">Continue the edit</p>
            <h2 id="related-title">Another piece from {product.department}</h2>
          </header>
          <ProductCard product={related} tone="dark" editorial />
        </section>
      )}
    </main>
  );
}
