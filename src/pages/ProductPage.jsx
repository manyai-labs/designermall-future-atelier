import { mediaUrl } from "../catalogue/media";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MagnifyingGlassPlus, X, EnvelopeSimple, NotePencil } from "@phosphor-icons/react";
import { Link, useParams } from "react-router-dom";
import { formatSnapshotDate } from "../catalogue/catalogue";
import { useCart } from "../cart/CartProvider";
import { availableQuantity } from "../cart/cart";
import { ProductCard, ProductStage, PriceDisplay } from "../components/ProductElements";
import { UnavailablePage } from "./UnavailablePage";
import { useCatalogue } from "../catalogue/LiveCatalogue";
export function ProductPage() {
  const {getProduct} = useCatalogue();
  const {sku} = useParams();
  const product = getProduct(sku);
  return product ? <ProductDetail key={sku} product={product} /> : <UnavailablePage title="This piece is outside the current edit." />;
}
function ProductDetail({product}) {
  const {products,capturedAt} = useCatalogue();
  const [imageIndex, setImageIndex] = useState(0), [size, setSize] = useState("");
  const cart = useCart(), zoom = useRef(null);
  const related = products.filter((p) => p.departmentSlug === product.departmentSlug && p.sku !== product.sku).slice(0,2);
  const move = (direction) => setImageIndex((i) => (i + direction + product.images.length) % product.images.length);
  const retouched = product.retouchedImages?.includes(product.images[imageIndex]);
  const hasSizes = product.sizes.length > 0;
  const canAdd = availableQuantity(product, size) > 0;
  return <main id="main-content" className="product-page" tabIndex="-1">
    <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/shop"><ArrowLeft aria-hidden="true" /> Collection</Link><span>/</span><Link to={"/shop/"+product.departmentSlug}>{product.department}</Link><span>/</span><span>SKU {product.sku}</span></nav>
    <section className="product-detail" aria-labelledby="product-title"><div className="product-gallery">
      <div className="product-gallery__main" tabIndex="0" role="group" aria-label={`Product image ${imageIndex+1} of ${product.images.length}. Use left and right arrow keys to browse.`} onKeyDown={(e) => {if(e.key==="ArrowLeft"){e.preventDefault();move(-1);}if(e.key==="ArrowRight"){e.preventDefault();move(1);}}}>
        <ProductStage product={product} imageIndex={imageIndex} priority />
        <button className="gallery-zoom icon-button" type="button" aria-label="View larger product image" onClick={() => zoom.current.showModal()}><MagnifyingGlassPlus aria-hidden="true" /></button>
        <div className="product-gallery__arrows"><button onClick={() => move(-1)} aria-label="Previous product image"><ArrowLeft aria-hidden="true" /></button><span>{String(imageIndex+1).padStart(2,"0")} / {String(product.images.length).padStart(2,"0")}</span><button onClick={() => move(1)} aria-label="Next product image"><ArrowRight aria-hidden="true" /></button></div>
      </div>
      <p className="gallery-caption">{retouched ? "Studio-retouched view · original detail photos follow." : "Supplier original · colour may vary by screen."}</p>
      <div className="product-gallery__thumbs" role="group" aria-label="Choose product image">{product.images.map((image,i) => <button key={image} className={i===imageIndex?"is-active":""} aria-pressed={i===imageIndex} onClick={()=>setImageIndex(i)} aria-label={`Show image ${i+1}`}><img src={mediaUrl(image.replace("-1200.webp","-480.webp"))} alt="" loading="lazy" width="100" height="100" /></button>)}</div>
      <dialog ref={zoom} className="image-lightbox" aria-label={"Larger image of "+product.name}><form method="dialog"><button className="icon-button" aria-label="Close larger image"><X aria-hidden="true" /></button></form><ProductStage product={product} imageIndex={imageIndex} priority /><p>{retouched ? "Studio-retouched view" : "Supplier original"} · {product.name}</p></dialog>
    </div><div className="product-info"><p className="eyebrow eyebrow--gold">{product.brand} · {product.edit}</p><h1 id="product-title">{product.name}</h1><p className="product-info__editorial">{product.editorial}</p><PriceDisplay product={product} />
      <div className="product-info__availability"><span>{product.stock > 0 ? "Available to request" : "Currently unavailable"}</span><span>SKU {product.sku}</span></div>
      <dl className="product-specs">{Object.entries(product.specs).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {hasSizes && <><label className="select-field"><span>Select size · supplier sizing</span><select value={size} onChange={(e)=>setSize(e.target.value)}><option value="">Choose a size</option>{product.sizes.map((s)=><option key={s.label} value={s.label} disabled={s.quantity <= 0}>{s.label}{s.quantity <= 0 ? " — unavailable":""}</option>)}</select></label><p className="fit-note">{product.fitNote ?? "Size labels follow the supplier catalogue. We’ll confirm the sizing system and fit with you before payment."} <Link to="/journal/choosing-your-fit">Read our fit notes</Link>.</p></>}
      <button className="button button--gold button--wide" disabled={!canAdd} onClick={()=>cart.add(product.sku,size)}>{hasSizes && !size ? "Select a size to continue" : !canAdd ? "Currently unavailable" : "Add to bag"}</button>
      <p className="product-info__demo"><NotePencil aria-hidden="true" /> No payment now. Stock is confirmed after your request.</p>
      <div className="product-assurances"><article><EnvelopeSimple aria-hidden="true" /><div><h2>A personal point of contact</h2><p>Your order is handled by Future Atelier, an independent reseller.</p></div></article></div>
      <Link className="text-link product-care-link" to="/client-care#delivery">Delivery, returns & how it works <ArrowRight aria-hidden="true" /></Link>
    </div></section>
    <section className="product-story"><header><p className="eyebrow">The details</p><h2>A closer look.</h2><p className="muted-copy">Specifications supplied by DesignerMall.<br />Catalogue checked {formatSnapshotDate(capturedAt)}.</p></header><div className="detail-notes">{product.description.split("\n").map((line)=>line.replace(/^\s*-\s*/,"").trim()).filter((line)=>line && !line.startsWith("FERI -") && !line.startsWith("POSH -") && !line.includes("Anti-Tarnish")).map((line,i)=><p key={i}>{line}</p>)}</div></section>
    <section className="related-piece" aria-labelledby="related-title"><header className="section-heading"><p className="eyebrow">Keep exploring</p><h2 id="related-title">A different point of view.</h2></header><div className="related-grid">{related.map((p,i)=><ProductCard key={p.sku} product={p} tone={i?"pearl":"dark"} editorial />)}</div></section>
  </main>;
}
