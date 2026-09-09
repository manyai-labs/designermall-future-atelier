import { ArrowRight, EnvelopeSimple, SealCheck } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { ProductCard, ProductStage } from "../components/ProductElements";
import { OrderSteps, TrustRail } from "../components/TrustSections";
import store from "../data/store.json";
export function HomePage() {
  const {getProduct,products} = useCatalogue();
  const heroProduct = getProduct("6161");
  return <main id="main-content" tabIndex="-1">
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero__art" src="/api/media/campaign/hero-1440.webp" srcSet="/api/media/campaign/hero-800.webp 800w, /api/media/campaign/hero-1440.webp 1440w, /api/media/campaign/hero-1920.webp 1920w" sizes="100vw" alt="" fetchPriority="high" width="1920" height="1080" />
      <div className="hero__shade" aria-hidden="true" /><div className="hero__copy"><p className="eyebrow eyebrow--gold">The watch & shoe edit · No. 01</p>
      <h1 id="hero-title">Rare design.<br />Everyday<br /><em>expression.</em></h1>
      <p className="hero__lede">Watches with presence. Shoes with personality.<br />Ten distinctive pieces, thoughtfully brought together.</p>
      <div className="hero__actions"><Link className="button button--gold" to="/shop">Explore the collection</Link><Link className="button button--ghost" to="/product/6161">Discover the timepiece</Link></div>
      <div className="hero__assurance"><SealCheck aria-hidden="true" weight="light" /><span>Independent, approved DesignerMall reseller</span></div></div>
      <div className="hero__product-label"><span>Styled campaign · The Conquest</span><strong>{heroProduct.brand} · Automatic · Black & gunmetal</strong></div>
    </section><TrustRail />
    <section className="curated" aria-labelledby="curated-title"><header className="section-heading section-heading--center section-heading--ruled"><p className="eyebrow">Five watches. Five pairs. Your point of view.</p><h2 id="curated-title">The Curated Ten</h2><p>A little less searching. A little more finding yourself.</p></header>
    <div className="curated__groups">{Array.from({length:5},(_,i) => <section className="collection-group" key={i} aria-label={["The signatures","Colour & character","Everyday expression","After-dark details","Finishing touches"][i]}><h3>{["The signatures","Colour & character","Everyday expression","After-dark details","Finishing touches"][i]}</h3><div className="collection-group__pair"><ProductCard product={products[i]} tone={i%2 ? "pearl":"dark"} editorial /><ProductCard product={products[i+5]} tone={i%2 ? "dark":"pearl"} editorial /></div></section>)}</div>
    <Link className="button button--outline curated__all" to="/shop">Find your next piece <ArrowRight aria-hidden="true" /></Link></section>
    <section className="edit-duo" aria-label="Explore the edits">{[{sku:"7918",slug:"watches",kicker:"The watch edit",title:"Make time yours.",text:"From quiet quartz to a sculptural automatic."},{sku:"7726",slug:"shoes",kicker:"The shoe edit",title:"A signature step.",text:"Loafers, sneakers and a little after-dark red."}].map((p) => <Link className="edit-feature" to={"/shop/"+p.slug} key={p.sku}><div><p className="eyebrow eyebrow--gold">{p.kicker}</p><h2>{p.title}</h2><p>{p.text}</p><span className="text-link">Explore {p.slug} <ArrowRight aria-hidden="true" /></span></div><ProductStage product={getProduct(p.sku)} /></Link>)}</section>
    <OrderSteps />
    <section className="journal-preview" aria-labelledby="journal-title"><header className="section-heading"><div><p className="eyebrow eyebrow--gold">Notes from the atelier</p><h2 id="journal-title">Good choices begin<br />with a closer look.</h2></div><Link className="text-link" to="/journal">Read the journal <ArrowRight aria-hidden="true" /></Link></header><div className="guide-grid">{[{sku:"6161",slug:"choosing-your-watch",title:"A watch that feels like you.",text:"Compare case sizes, movements and straps across our five-watch edit."},{sku:"6411",slug:"choosing-your-fit",title:"The right pair. The right fit.",text:"A practical checklist before you choose your next pair."}].map((p) => <Link to={"/journal/"+p.slug} className="guide-card" key={p.sku}><ProductStage product={getProduct(p.sku)} /><div><p className="eyebrow">The buying notes · 3 min read</p><h3>{p.title}</h3><p>{p.text}</p><span className="text-link">Read the guide <ArrowRight aria-hidden="true" /></span></div></Link>)}</div></section>
    <section className="newsletter contact-band"><EnvelopeSimple aria-hidden="true" weight="light" /><div><p className="eyebrow">Personal, from the start</p><h2>Let’s find your next signature.</h2><p>A question about a piece, your size, or placing an order?</p></div><a className="button button--pearl" href={"mailto:"+store.email+"?subject=Future%20Atelier%20enquiry"}>Email the atelier <ArrowRight aria-hidden="true" /></a></section>
  </main>;
}
