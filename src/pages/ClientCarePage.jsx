import { Link } from "react-router-dom";
import { ArrowRight, EnvelopeSimple } from "@phosphor-icons/react";
import store from "../data/store.json";
import { formatSnapshotDate } from "../catalogue/catalogue";
import { useCatalogue } from "../catalogue/LiveCatalogue";

export function ClientCarePage() {
  const { capturedAt } = useCatalogue();
  return (
    <main id="main-content" className="care-page" tabIndex="-1">
      <header className="page-hero">
        <p className="eyebrow eyebrow--gold">Private watch boutique · Direct from owner</p>
        <h1>
          Consider it
          <br />
          <em>personal.</em>
        </h1>
        <p>Authentic in-hand timepieces, transparent pricing, real millimeter sizing, and direct human confirmation.</p>
      </header>
      <div className="care-layout">
        <nav className="care-nav" aria-label="Client care topics">
          {[
            ["about", "Authenticity & stock"],
            ["ordering", "How reservation works"],
            ["pricing", "Pricing & transparency"],
            ["delivery", "Delivery, video & returns"],
            ["terms", "Reservation terms"],
            ["privacy", "Privacy"],
            ["contact", "Contact"],
          ].map(([id, label]) => (
            <a href={"#" + id} key={id}>
              {label}
            </a>
          ))}
        </nav>

        <div className="care-content">
          <section id="about">
            <p className="eyebrow">01 / Authenticity &amp; Inventory</p>
            <h2>Physically held. Never dropshipped.</h2>
            <p>
              tenpast is an independent private watch boutique named after the 10:10 horological standard—selling
              authentic, brand-new FERI and POSH timepieces purchased from DesignerMall/Opulence and held directly in
              our own vault. We are not DesignerMall’s official website and operate our own independent direct sales
              desk.
            </p>
            <p>
              Ten flagship silhouettes feature styled dark-stone editorial ads generated from our real watch photographs.
              Every product page clearly distinguishes styled campaign imagery from unedited original studio views so you
              always have factual macro truth one tap away.
            </p>
            <figure className="care-packaging">
              <img
                src="/api/media/brand/packaging-1200.webp"
                srcSet="/api/media/brand/packaging-800.webp 800w, /api/media/brand/packaging-1200.webp 1200w"
                sizes="(max-width: 780px) 100vw, 760px"
                alt="tenpast matte-obsidian collector watch box, embossed pearl authenticity card, and leather travel roll"
                width="1200"
                height="675"
                loading="lazy"
              />
              <figcaption>
                The tenpast presentation direction — matte obsidian vault box, archival pearl inspection card, and 10:10 emblem.
              </figcaption>
            </figure>
          </section>

          <section id="ordering">
            <p className="eyebrow">02 / How reservation works</p>
            <h2>Hold first. Inspect &amp; confirm together.</h2>
            <ol>
              <li>Use our True-to-Wrist Visualizer, 1:1 Comparer, or Watch Matcher to find the right reference and add it to your bag.</li>
              <li>Enter your contact details and delivery area—no account creation or payment card required.</li>
              <li>
                Submit your reservation. Our inventory system atomically holds that on-hand piece so nobody else can
                claim it while we finalize your order, and issues an immediate reservation receipt number.
              </li>
              <li>
                We follow up directly by email with insured shipping options, any requested box/wrist macro video, final
                total, payment instructions, and written return terms. You pay only once everything is confirmed.
              </li>
            </ol>
            <Link className="text-link" to="/shop">
              Explore all 49 watches <ArrowRight aria-hidden="true" />
            </Link>
          </section>

          <section id="pricing">
            <p className="eyebrow">03 / Pricing &amp; transparency</p>
            <h2>Exact catalogue USD prices. Zero markup.</h2>
            <p>
              Every watch is priced in US dollars matching DesignerMall’s live USD catalogue price verified on{" "}
              {formatSnapshotDate(capturedAt)}, with zero added product markup and no cryptocurrency (`EXIT`) conversion
              friction.
            </p>
            <p>
              Insured shipping, applicable taxes, and any international customs duties are quoted transparently in your
              final confirmation email before you pay.
            </p>
          </section>

          <section id="delivery">
            <p className="eyebrow">04 / Before it ships</p>
            <h2>Insured delivery, live inspection &amp; returns.</h2>
            <p>
              Share your country and city when reserving so we can quote insured courier delivery and transit timing. For
              collector FERI pieces ($2,000+), you are welcome to request a quick live photo or wrist video of the exact
              boxed timepiece before payment.
            </p>
            <p>
              Exact return eligibility, return window, return address, and refund process are provided in writing with
              your final order confirmation before payment. Please do not ship items back without prior arrangement.
              Manufacturer warranty terms noted on individual listings (such as FERI’s 3-year limited manufacturer
              warranty) follow manufacturer documentation.
            </p>
          </section>

          <section id="terms">
            <p className="eyebrow">05 / Reservation terms</p>
            <h2>Clear holds, zero surprise charges.</h2>
            <p>
              Submitting a reservation holds on-hand stock temporarily while we contact you to confirm shipping, final
              total, and payment. No card or payment obligation is created on this site. Unconfirmed reservations may be
              cancelled and released back into available inventory if we cannot reach you.
            </p>
            <p>Never send payment card numbers, banking passwords, or identity documents inside the reservation notes field.</p>
          </section>

          <section id="privacy">
            <p className="eyebrow">06 / Your information</p>
            <h2>Zero trackers. Strictly order-handling data.</h2>
            <p>
              Your bag and comparison tray live locally in this browser—no accounts, ad trackers, or newsletter spam.
              When you submit a reservation, your contact and delivery details are stored in our private order database
              and forwarded via Formspree to our owner inbox strictly to confirm and fulfil your watch order.
            </p>
          </section>

          <section id="contact" className="care-contact">
            <p className="eyebrow">07 / Let’s talk</p>
            <h2>Ask about any reference or wrist fit.</h2>
            <p>Send us the SKU, your wrist measurement, or ask for a live photo of any watch in the vault.</p>
            <a className="button button--gold" href={"mailto:" + store.email + "?subject=tenpast%20watch%20enquiry"}>
              <EnvelopeSimple aria-hidden="true" /> Email tenpast
            </a>
            <a className="care-email" href={"mailto:" + store.email}>
              {store.email}
            </a>
          </section>
        </div>
      </div>
    </main>
  );
}
