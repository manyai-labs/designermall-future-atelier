import { ArrowRight, EnvelopeSimple, Ruler, Scales, SealCheck, Sparkle } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { formatUsd } from "../catalogue/catalogue";
import { mediaSrcSet, mediaUrl } from "../catalogue/media";
import { ProductStage, SilhouetteCard } from "../components/ProductElements";
import { OrderSteps, TrustRail } from "../components/TrustSections";
import store from "../data/store.json";

export function HomePage() {
  const { getProduct, products, groupBySilhouette } = useCatalogue();
  const heroProduct = getProduct("6161");
  const allGroups = groupBySilhouette(products);
  const feriGroups = allGroups.filter((g) => g.brand === "FERI");
  const poshGroups = allGroups.filter((g) => g.brand === "POSH");
  const adShowcase = products.filter((p) => Boolean(p.campaignAd));

  return (
    <main id="main-content" tabIndex="-1">
      <section className="hero" aria-labelledby="hero-title">
        <img
          className="hero__art"
          src="/api/media/campaign/hero-1440.webp"
          srcSet="/api/media/campaign/hero-800.webp 800w, /api/media/campaign/hero-1440.webp 1440w, /api/media/campaign/hero-1920.webp 1920w"
          sizes="100vw"
          alt=""
          fetchPriority="high"
          width="1920"
          height="1080"
        />
        <div className="hero__shade" aria-hidden="true" />
        <div className="hero__copy">
          <p className="eyebrow eyebrow--gold">Private Horology · Wave 01 · 49 References</p>
          <h1 id="hero-title">
            Sculptural time.
            <br />
            Direct from
            <br />
            <em>our vault.</em>
          </h1>
          <p className="hero__lede">
            13 distinct FERI &amp; POSH watch silhouettes held physically in hand—priced in clear USD with true-to-wrist
            sizing and untouched macro proof.
          </p>
          <div className="hero__actions">
            <Link className="button button--gold" to="/shop">
              Explore all 49 watches
            </Link>
            <Link className="button button--ghost" to="/matcher">
              <Sparkle aria-hidden="true" /> Match my wrist
            </Link>
          </div>
          <div className="hero__assurance">
            <SealCheck aria-hidden="true" weight="light" />
            <span>Authentic in-hand stock · Exact USD pricing · Instant hold on reservation</span>
          </div>
        </div>
        <Link className="hero__product-label" to="/product/6161">
          <span>Styled campaign · SKU 6161</span>
          <strong>
            {heroProduct.brand} Conquest Automatic · 55 mm · {formatUsd(heroProduct.usdCents)}
          </strong>
        </Link>
      </section>

      <TrustRail />

      {/* Antigravity Campaign Gallery Showcase */}
      <section className="campaign-showcase" aria-labelledby="campaign-title">
        <header className="section-heading">
          <div>
            <p className="eyebrow eyebrow--gold">Atelier Campaign Studio · 10 Flagship Editions</p>
            <h2 id="campaign-title">
              Every silhouette, lit like
              <br />
              <em>a collector’s monograph.</em>
            </h2>
          </div>
          <p className="campaign-showcase__note">
            Styled dark-stone editorial ads grounded verbatim in our real watch photographs—every product page toggles
            instantly to untouched original macro shots.
          </p>
        </header>
        <div className="campaign-grid">
          {adShowcase.map((watch) => (
            <Link className="campaign-tile" to={`/product/${watch.sku}`} key={watch.sku}>
              <div className="campaign-tile__media">
                <img
                  src={mediaUrl(watch.campaignAd)}
                  srcSet={mediaSrcSet(watch.imageVariants?.[watch.campaignAd])}
                  sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 20vw"
                  alt={`${watch.name} editorial campaign`}
                  loading="eager"
                  decoding="sync"
                  width="800"
                  height="800"
                />
              </div>
              <div className="campaign-tile__meta">
                <span>
                  {watch.brand} · {watch.specs.caseMm} mm
                </span>
                <strong>{watch.silhouetteName}</strong>
                <small>{formatUsd(watch.usdCents)} USD</small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FERI Collector Tier */}
      <section className="curated" aria-labelledby="feri-title">
        <header className="section-heading section-heading--center section-heading--ruled">
          <p className="eyebrow eyebrow--gold">Collector &amp; Statement Tier · $2,219 – $3,858 USD</p>
          <h2 id="feri-title">FERI Collector Silhouettes</h2>
          <p>
            Six architectural silhouettes across 23 references—Swiss movements, Japanese automatics, sapphire crystals,
            and 10 ATM construction. Tap any finish swatch to preview live.
          </p>
        </header>
        <div className="silhouette-grid">
          {feriGroups.map((group) => (
            <SilhouetteCard key={group.slug} group={group} tone="dark" />
          ))}
        </div>
        <Link className="button button--outline curated__all" to="/shop/feri">
          View all 23 FERI references <ArrowRight aria-hidden="true" />
        </Link>
      </section>

      {/* Horology Superpowers Callout Banner */}
      <section className="tools-banner" aria-labelledby="tools-title">
        <div className="tools-banner__card">
          <p className="eyebrow eyebrow--gold">
            <Ruler aria-hidden="true" /> End the 32 mm vs. 55 mm illusion
          </p>
          <h2 id="tools-title">
            Stop guessing how a watch
            <br />
            <em>actually fits your wrist.</em>
          </h2>
          <p>
            Every watch page includes a calibrated True-to-Wrist millimeter visualizer, and our 1:1 Scale Comparer lets
            you line up any three references side-by-side against a 40 mm dress watch or 44 mm smartwatch.
          </p>
          <div className="tools-banner__actions">
            <Link className="button button--gold" to="/compare">
              <Scales aria-hidden="true" /> Open 1:1 Scale Comparer
            </Link>
            <Link className="button button--outline" to="/matcher">
              <Sparkle aria-hidden="true" /> Take the 20-Second Matcher
            </Link>
          </div>
        </div>
        <div className="tools-banner__scale" aria-hidden="true">
          <div className="scale-demo">
            <div className="scale-demo__ring" style={{ width: 64, height: 64 }}>
              <span>32 mm</span>
              <small>Quinn</small>
            </div>
            <div className="scale-demo__ring scale-demo__ring--ref" style={{ width: 80, height: 80 }}>
              <span>40 mm</span>
              <small>Benchmark</small>
            </div>
            <div className="scale-demo__ring scale-demo__ring--hero" style={{ width: 110, height: 110 }}>
              <span>55 mm</span>
              <small>Conquest</small>
            </div>
          </div>
        </div>
      </section>

      {/* POSH Signature & Gift Sets Tier */}
      <section className="curated curated--pearl" aria-labelledby="posh-title">
        <header className="section-heading section-heading--center section-heading--ruled">
          <p className="eyebrow">Signature Dress &amp; Coordinated Gift Sets · $270 – $616 USD</p>
          <h2 id="posh-title">POSH Signature Silhouettes</h2>
          <p>
            Seven everyday and jewelry-inspired silhouettes across 26 references, including coordinated Isabel and Adina
            watch-and-bracelet gift sets.
          </p>
        </header>
        <div className="silhouette-grid">
          {poshGroups.map((group) => (
            <SilhouetteCard key={group.slug} group={group} tone="pearl" />
          ))}
        </div>
        <div className="curated__duo-actions">
          <Link className="button button--gold" to="/shop/posh">
            Explore all 26 POSH watches <ArrowRight aria-hidden="true" />
          </Link>
          <Link className="button button--outline" to="/shop/sets">
            Shop Watch &amp; Bracelet Sets <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <OrderSteps />

      <section className="journal-preview" aria-labelledby="journal-title">
        <header className="section-heading">
          <div>
            <p className="eyebrow eyebrow--gold">Notes from the atelier</p>
            <h2 id="journal-title">
              Good choices begin
              <br />
              with clear numbers.
            </h2>
          </div>
          <Link className="text-link" to="/journal">
            Read the journal <ArrowRight aria-hidden="true" />
          </Link>
        </header>
        <div className="guide-grid">
          {[
            {
              sku: "6161",
              slug: "choosing-your-watch",
              title: "Comparing 32 mm to 55 mm across our 13 silhouettes.",
              text: "How case diameter, tonneau vs. round geometry, and ceramic vs. leather straps change wrist presence.",
            },
            {
              sku: "6150",
              slug: "wrist-sizing-and-care",
              title: "Water ratings, sapphire crystals, and everyday care.",
              text: "What 3 ATM vs. 10 ATM actually means in daily life, plus how to request a live macro video on $2k+ pieces.",
            },
          ].map((p) => (
            <Link to={"/journal/" + p.slug} className="guide-card" key={p.sku}>
              <ProductStage product={getProduct(p.sku)} />
              <div>
                <p className="eyebrow">Horology guide · 3 min read</p>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <span className="text-link">
                  Read the guide <ArrowRight aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="newsletter contact-band">
        <EnvelopeSimple aria-hidden="true" weight="light" />
        <div>
          <p className="eyebrow">Direct from the owner</p>
          <h2>Want a live wrist video or box inspection?</h2>
          <p>Email us any reference SKU and we’ll send a fresh real-time photo or short video before you reserve.</p>
        </div>
        <a className="button button--pearl" href={"mailto:" + store.email + "?subject=Future%20Atelier%20watch%20enquiry"}>
          Email the atelier <ArrowRight aria-hidden="true" />
        </a>
      </section>
    </main>
  );
}
