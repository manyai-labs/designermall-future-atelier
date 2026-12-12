import { useState } from "react";
import { ArrowRight, CheckCircle, Scales, Sparkle } from "@phosphor-icons/react";
import { Link, useNavigate } from "react-router-dom";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { useCompare } from "../horology/CompareProvider";
import { matchWatches } from "../horology/matcher";
import { formatUsd } from "../catalogue/catalogue";
import { ProductStage } from "../components/ProductElements";

const QUESTIONS = [
  {
    key: "wristSize",
    step: "01",
    label: "What best describes your wrist?",
    options: [
      { value: "petite", title: "Petite", sub: 'Under 6.2" · best with 32–36 mm' },
      { value: "average", title: "Average", sub: '6.2"–7.2" · versatile 35–48 mm' },
      { value: "large", title: "Larger / Bold", sub: 'Over 7.2" · wears 44–55 mm effortlessly' },
    ],
  },
  {
    key: "occasion",
    step: "02",
    label: "How will you wear it most?",
    options: [
      { value: "everyday", title: "Everyday Signature", sub: "Clean durability for daily wear" },
      { value: "dress", title: "Dress & Evening", sub: "Refined leather, mesh & sunburst dials" },
      { value: "statement", title: "Collector Statement", sub: "Open-heart, tonneau & faceted cases" },
      { value: "gift-set", title: "Coordinated Gift Set", sub: "Watch paired with matching bracelets" },
    ],
  },
  {
    key: "tone",
    step: "03",
    label: "Which finish draws your eye?",
    options: [
      { value: "any", title: "Open to any", sub: "Show the best matches overall" },
      { value: "gold", title: "Warm Gold", sub: "Yellow gold & champagne tones" },
      { value: "dark", title: "Gunmetal / Black", sub: "Stealth dark ceramic & mesh" },
      { value: "two-tone", title: "Two-Tone / Ceramic", sub: "Gold, silver & white ceramic" },
      { value: "rose", title: "Rose Gold", sub: "Warm rose-tone accents" },
      { value: "silver", title: "Cool Silver", sub: "Crisp steel & silver tones" },
    ],
  },
  {
    key: "budget",
    step: "04",
    label: "What price tier are you shopping in?",
    options: [
      { value: "any", title: "All tiers", sub: "$270 – $3,858 USD" },
      { value: "under-400", title: "Under $400", sub: "POSH signature watches" },
      { value: "400-700", title: "$400 – $700", sub: "POSH mesh & bracelet gift sets" },
      { value: "2000-plus", title: "$2,000+", sub: "FERI Swiss & Automatic collectors" },
    ],
  },
];

export function MatcherPage() {
  const { products } = useCatalogue();
  const { clearCompare, toggleCompare } = useCompare();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    wristSize: "average",
    occasion: "statement",
    tone: "any",
    budget: "any",
  });

  const matches = matchWatches(products, prefs, 3);

  function compareAllMatches() {
    clearCompare();
    for (const m of matches) toggleCompare(m.product.sku);
    navigate("/compare");
  }

  return (
    <main id="main-content" className="matcher-page" tabIndex="-1">
      <header className="page-hero">
        <p className="eyebrow eyebrow--gold">
          <Sparkle aria-hidden="true" /> Guided Watch Matcher
        </p>
        <h1>
          Three tailored timepieces,
          <br />
          <em>in twenty seconds.</em>
        </h1>
        <p>
          Skip scrolling through 49 references. Pick your wrist feel, occasion, finish, and tier—we’ll surface the
          three best-fitting silhouettes from our in-hand collection with transparent reasons why.
        </p>
      </header>

      <section className="matcher-form" aria-label="Watch preferences">
        {QUESTIONS.map((q) => (
          <fieldset className="matcher-step" key={q.key}>
            <legend>
              <span className="eyebrow eyebrow--gold">{q.step}</span> {q.label}
            </legend>
            <div className="matcher-options">
              {q.options.map((opt) => {
                const active = prefs[q.key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`matcher-option ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setPrefs((cur) => ({ ...cur, [q.key]: opt.value }))}
                  >
                    <strong>{opt.title}</strong>
                    <span>{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </section>

      <section className="matcher-results" aria-labelledby="matcher-results-title">
        <header className="section-heading">
          <div>
            <p className="eyebrow eyebrow--gold">Your tailored trio</p>
            <h2 id="matcher-results-title">Best matches from our in-hand vault</h2>
          </div>
          <button type="button" className="button button--outline" onClick={compareAllMatches}>
            <Scales aria-hidden="true" /> Compare all 3 side-by-side
          </button>
        </header>

        <div className="matcher-grid">
          {matches.map(({ product, reasons }, idx) => (
            <article className="matcher-card" key={product.sku}>
              <p className="eyebrow eyebrow--gold">Match 0{idx + 1} · {product.brand} · {product.specs.caseDisplay}</p>
              <Link to={`/product/${product.sku}`} className="matcher-card__media">
                <ProductStage product={product} tone="dark" />
              </Link>
              <h3>
                <Link to={`/product/${product.sku}`}>{product.name}</Link>
              </h3>
              <p className="matcher-card__price">{formatUsd(product.usdCents)} USD</p>
              <ul className="matcher-reasons">
                {reasons.map((r, i) => (
                  <li key={i}>
                    <CheckCircle aria-hidden="true" size={16} />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              <Link className="button button--gold button--wide" to={`/product/${product.sku}`}>
                Inspect &amp; size on wrist <ArrowRight aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
