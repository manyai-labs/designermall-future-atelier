import { useState } from "react";
import {
  ArrowRight,
  EnvelopeSimple,
  SealCheck,
  Sparkle,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { groupedProducts, getProduct } from "../catalogue/catalogue";
import { ProductCard } from "../components/ProductElements";
import { CryptoSteps, TrustRail } from "../components/TrustSections";

const editorialPanels = [
  {
    kicker: "Bags & wallets",
    title: "Modern heirlooms.",
    text: "Timeless silhouettes crafted to endure.",
    image: "/campaign/editorial-bag.png",
    href: "/shop?department=bags-wallets",
  },
  {
    kicker: "Shoes",
    title: "Step into statement.",
    text: "Iconic design. Unmistakable presence.",
    image: "/campaign/editorial-shoe.png",
    href: "/shop?department=shoes",
  },
  {
    kicker: "Accessories",
    title: "The art of detail.",
    text: "Finishing touches that define you.",
    image: "/campaign/editorial-scarf.png",
    href: "/shop?department=accessories",
  },
];

const journal = [
  {
    date: "May 10, 2026",
    title: "The new language of luxury",
    image: "/products/7915/04.jpg",
  },
  {
    date: "April 26, 2026",
    title: "Why provenance matters",
    image: "/products/6161/04.jpg",
  },
  {
    date: "April 12, 2026",
    title: "Beyond trends: timeless design",
    image: "/products/7855/03.jpg",
  },
];

function Newsletter() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submit(event) {
    event.preventDefault();
    if (!event.currentTarget.checkValidity()) return;
    setSubmitted(true);
  }

  return (
    <section className="newsletter" aria-labelledby="newsletter-title">
      <EnvelopeSimple aria-hidden="true" weight="light" />
      <div>
        <p className="eyebrow">Stay exclusive</p>
        <h2 id="newsletter-title">Curated drops. Private access.</h2>
      </div>
      {submitted ? (
        <p className="newsletter__success" role="status">
          You’re on the private list. Watch your inbox for the next edit.
        </p>
      ) : (
        <form onSubmit={submit}>
          <label className="sr-only" htmlFor="newsletter-email">Email address</label>
          <input
            id="newsletter-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email address"
          />
          <button className="button button--pearl" type="submit">Subscribe</button>
        </form>
      )}
    </section>
  );
}

export function HomePage() {
  const heroProduct = getProduct("6161");
  return (
    <main id="main-content" tabIndex="-1">
      <section className="hero" aria-labelledby="hero-title">
        <img className="hero__art" src="/campaign/hero-campaign-wow.png" alt="" />
        <div className="hero__shade" aria-hidden="true" />
        <div className="hero__copy">
          <p className="eyebrow eyebrow--gold">Future Atelier</p>
          <h1 id="hero-title">Rare design.<br />Borderless<br />ownership.</h1>
          <p className="hero__lede">Authenticated luxury. Insured worldwide delivery. Seamless crypto checkout.</p>
          <div className="hero__actions">
            <Link className="button button--gold" to="/shop">Enter the collection</Link>
            <Link className="button button--ghost" to={`/product/${heroProduct.sku}`}>Discover the timepiece</Link>
          </div>
          <div className="hero__assurance">
            <SealCheck aria-hidden="true" weight="light" />
            <span>Expert verified · archive-backed imagery</span>
          </div>
        </div>
        <div className="hero__product-label">
          <span>Campaign piece · SKU {heroProduct.sku}</span>
          <strong>{heroProduct.name}</strong>
        </div>
      </section>

      <TrustRail />

      <section className="curated" aria-labelledby="curated-title">
        <header className="section-heading section-heading--center section-heading--ruled">
          <p className="eyebrow">Ten exceptional pieces · five departments</p>
          <h2 id="curated-title">The Curated Ten</h2>
          <p>Considered for collectors who value provenance, proportion, and presence.</p>
        </header>
        <div className="curated__groups">
          {groupedProducts.map((group, groupIndex) => (
            <section className="collection-group" key={group.slug} aria-labelledby={`group-${group.slug}`}>
              <h3 id={`group-${group.slug}`}>{group.name}</h3>
              <div className="collection-group__pair">
                {group.products.map((product, productIndex) => {
                  const dark = (groupIndex + productIndex) % 2 === 0;
                  return <ProductCard key={product.sku} product={product} tone={dark ? "dark" : "pearl"} editorial />;
                })}
              </div>
            </section>
          ))}
        </div>
        <Link className="button button--outline curated__all" to="/shop">
          View the complete edit <ArrowRight aria-hidden="true" />
        </Link>
      </section>

      <section className="editorial-panels" aria-label="Explore departments">
        {editorialPanels.map((panel) => (
          <Link className="editorial-panel" to={panel.href} key={panel.title}>
            <img src={panel.image} alt="" loading="lazy" />
            <span className="editorial-panel__veil" aria-hidden="true" />
            <div>
              <p className="eyebrow">{panel.kicker}</p>
              <h2>{panel.title}</h2>
              <p>{panel.text}</p>
              <span className="text-link">Explore <ArrowRight aria-hidden="true" /></span>
            </div>
          </Link>
        ))}
      </section>

      <CryptoSteps />

      <section className="private-client" aria-label="Private client and journal">
        <article className="concierge">
          <img src="/campaign/concierge-presentation.png" alt="" loading="lazy" />
          <span className="concierge__veil" aria-hidden="true" />
          <div className="concierge__copy">
            <p className="eyebrow eyebrow--gold">Private client concierge</p>
            <h2>Personalized acquisition.<br />Discreetly delivered.</h2>
            <p>Our specialists curate, source, and secure rare pieces tailored to you.</p>
            <button className="button button--ghost" type="button" onClick={() => document.getElementById("newsletter-email")?.focus()}>
              Connect with concierge
            </button>
          </div>
        </article>
        <section className="journal" aria-labelledby="journal-title">
          <header>
            <div>
              <p className="eyebrow">Journal</p>
              <h2 id="journal-title">Insights. Stories. Craft.</h2>
            </div>
            <Link className="text-link" to="/unavailable">View all articles <ArrowRight aria-hidden="true" /></Link>
          </header>
          <div className="journal__grid">
            {journal.map((story) => (
              <article key={story.title}>
                <img src={story.image} alt="" loading="lazy" />
                <p className="eyebrow">{story.date}</p>
                <h3>{story.title}</h3>
                <Link className="text-link" to="/unavailable">Read more <ArrowRight aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </section>
      </section>

      <section className="atelier-signature" aria-label="Atelier signature">
        <Sparkle aria-hidden="true" weight="light" />
        <span>Authenticated objects. Considered rituals. A borderless private collection.</span>
      </section>
      <Newsletter />
    </main>
  );
}
