import { useState } from "react";
import { ArrowRight, Plus, Scales, X } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { useCompare } from "../horology/CompareProvider";
import { useCart } from "../cart/CartProvider";
import { formatUsd } from "../catalogue/catalogue";
import { REFERENCE_WATCHES, scaleWatchPx } from "../horology/sizing";
import { ProductStage } from "../components/ProductElements";

const DEFAULT_COMPARE_SKUS = ["6161", "6143", "7918"];

function inkForHex(hex = "#16181c") {
  const clean = String(hex).replace("#", "");
  if (clean.length !== 6) return "#fffefa";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma > 150 ? "#111214" : "#fffefa";
}

export function ComparePage() {
  const { products, getProduct } = useCatalogue();
  const { skus, toggleCompare, removeCompare, clearCompare } = useCompare();
  const cart = useCart();
  const [showRefId, setShowRefId] = useState("classic-40");
  const [pickerSku, setPickerSku] = useState("");

  const activeSkus = skus.length ? skus : DEFAULT_COMPARE_SKUS;
  const usingDefaults = skus.length === 0;
  const items = activeSkus.map((sku) => getProduct(sku)).filter(Boolean);
  const reference = REFERENCE_WATCHES.find((r) => r.id === showRefId) || null;
  const refPx = reference ? scaleWatchPx(reference.caseMm) : 0;

  function addFromPicker() {
    if (!pickerSku) return;
    if (usingDefaults) {
      for (const s of DEFAULT_COMPARE_SKUS.slice(0, 2)) toggleCompare(s);
    }
    toggleCompare(pickerSku);
    setPickerSku("");
  }

  return (
    <main id="main-content" className="compare-page" tabIndex="-1">
      <header className="page-hero">
        <p className="eyebrow eyebrow--gold">
          <Scales aria-hidden="true" /> True 1:1 Scale Comparer
        </p>
        <h1>
          Side-by-side at
          <br />
          <em>actual millimeter scale.</em>
        </h1>
        <p>
          Typical watch grids make a 32 mm petite watch and a 55 mm automatic look identical. Line up any three
          references here to see real-world scale, movement, and value side-by-side.
        </p>
      </header>

      <section className="compare-toolbar" aria-label="Comparison controls">
        <div className="compare-picker">
          <label className="sort-control">
            <span className="sr-only">Add a watch to compare</span>
            <select value={pickerSku} onChange={(e) => setPickerSku(e.target.value)} aria-label="Choose a watch to add">
              <option value="">Add or swap a watch…</option>
              {products.map((p) => (
                <option key={p.sku} value={p.sku} disabled={skus.includes(p.sku)}>
                  {p.brand} · {p.name} ({p.specs.caseDisplay}) · {formatUsd(p.usdCents)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="button button--gold" disabled={!pickerSku} onClick={addFromPicker}>
            <Plus aria-hidden="true" /> Add to compare
          </button>
        </div>

        <div className="compare-refs" role="group" aria-label="Reference diameter ring">
          <span className="eyebrow">Benchmark ring:</span>
          <button type="button" className={showRefId === "none" ? "pill-btn is-active" : "pill-btn"} onClick={() => setShowRefId("none")}>
            Off
          </button>
          {REFERENCE_WATCHES.map((r) => (
            <button
              key={r.id}
              type="button"
              className={showRefId === r.id ? "pill-btn is-active" : "pill-btn"}
              onClick={() => setShowRefId(r.id)}
            >
              {r.caseMm} mm
            </button>
          ))}
          {!usingDefaults && (
            <button type="button" className="text-button" onClick={clearCompare}>
              Reset to defaults
            </button>
          )}
        </div>
      </section>

      {usingDefaults && (
        <p className="compare-hint">
          Showing an example scale spread (55 mm Conquest vs. 49×57 mm Helios vs. 36 mm Adina). Tap <strong>Compare 1:1</strong> on any watch or pick above to build your own trio.
        </p>
      )}

      {/* 1:1 Proportional Scale Visual Stage */}
      <section className="compare-scale-stage" aria-label="1:1 proportional case scale comparison">
        {items.map((watch) => {
          const wPx = scaleWatchPx(watch.specs.caseMm);
          const hPx = scaleWatchPx(watch.specs.caseHeightMm || watch.specs.caseMm);
          return (
            <article className="compare-scale-card" key={watch.sku}>
              {!usingDefaults && (
                <button
                  type="button"
                  className="icon-button compare-scale-card__remove"
                  onClick={() => removeCompare(watch.sku)}
                  aria-label={`Remove ${watch.name} from comparison`}
                >
                  <X aria-hidden="true" />
                </button>
              )}
              <div className="compare-scale-card__diagram">
                <svg viewBox="0 0 210 210" role="img" aria-label={`${watch.name} scaled to ${watch.specs.caseDisplay}`}>
                  {reference && (
                    <circle
                      cx="105"
                      cy="105"
                      r={refPx / 2}
                      fill="none"
                      stroke="rgba(255,254,250,0.36)"
                      strokeDasharray="4 4"
                    />
                  )}
                  {watch.caseShape === "rectangular" || watch.caseShape === "tonneau" ? (
                    <rect
                      x={105 - wPx / 2}
                      y={105 - hPx / 2}
                      width={wPx}
                      height={hPx}
                      rx={watch.caseShape === "tonneau" ? Math.round(wPx * 0.24) : 10}
                      fill={watch.swatchHex}
                      stroke="#d0ad6b"
                      strokeWidth="2.2"
                    />
                  ) : (
                    <circle cx="105" cy="105" r={wPx / 2} fill={watch.swatchHex} stroke="#d0ad6b" strokeWidth="2.2" />
                  )}
                  <text x="105" y="109" textAnchor="middle" fill={inkForHex(watch.swatchHex)} fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
                    {watch.specs.caseMm ? `${watch.specs.caseMm} mm` : "?"}
                  </text>
                </svg>
              </div>
              <Link className="compare-scale-card__thumb" to={`/product/${watch.sku}`}>
                <ProductStage product={watch} tone="dark" />
              </Link>
              <p className="eyebrow eyebrow--gold">
                {watch.brand} · SKU {watch.sku}
              </p>
              <h2>
                <Link to={`/product/${watch.sku}`}>{watch.silhouetteName}</Link>
              </h2>
              <p className="compare-scale-card__variant">{watch.variantLabel}</p>
              <p className="compare-scale-card__price">{formatUsd(watch.usdCents)} USD</p>
              <div className="compare-scale-card__btns">
                <button
                  type="button"
                  className="button button--gold"
                  disabled={watch.stock <= 0}
                  onClick={() => cart.add(watch.sku)}
                >
                  {watch.stock > 0 ? "Add to bag" : "Reserved"}
                </button>
                <Link className="text-link" to={`/product/${watch.sku}`}>
                  Details <ArrowRight aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </section>

      {/* Structured Spec Diff Table */}
      <section className="compare-table-section" aria-labelledby="compare-table-title">
        <h2 id="compare-table-title">Specification breakdown</h2>
        <div className="comparison-wrap" tabIndex="0" role="region" aria-label="Side-by-side watch specifications">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col">Specification</th>
                {items.map((w) => (
                  <th scope="col" key={w.sku}>
                    {w.silhouetteName} ({w.sku})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Price (USD)", (w) => formatUsd(w.usdCents)],
                ["Availability", (w) => (w.stock > 0 ? `In hand (${w.stock})` : "Reserved")],
                ["Case dimensions", (w) => w.specs.caseDisplay],
                ["Case thickness", (w) => w.specs.depthDisplay],
                ["Band width", (w) => w.specs.bandDisplay],
                ["Movement", (w) => w.specs.movement],
                ["Water resistance", (w) => w.specs.atmPlain],
                ["Crystal", (w) => w.specs.crystal],
                ["Strap / Bracelet", (w) => w.specs.strapMaterial],
                ["Warranty", (w) => w.specs.warranty],
              ].map(([label, getter]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {items.map((w) => (
                    <td key={w.sku}>{getter(w)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
