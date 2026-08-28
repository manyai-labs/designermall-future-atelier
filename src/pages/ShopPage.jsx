import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useSearchParams } from "react-router-dom";
import { filterProducts } from "../catalogue/catalogue";
import { departments } from "../data/departments";
import { ProductCard } from "../components/ProductElements";

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const department = params.get("department") ?? "all";
  const results = filterProducts({ query, department });

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }

  function clear() {
    setParams({}, { replace: true });
  }

  return (
    <main id="main-content" className="shop-page" tabIndex="-1">
      <header className="page-hero page-hero--shop">
        <p className="eyebrow eyebrow--gold">The private collection</p>
        <h1>Ten pieces.<br />No distractions.</h1>
        <p>Every object in the prototype, staged with its complete silhouette and archive-backed imagery.</p>
      </header>
      <section className="shop-controls" aria-label="Filter the collection">
        <label className="shop-search">
          <span className="sr-only">Search by name, SKU, brand, or department</span>
          <MagnifyingGlass aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => update("q", event.target.value)}
            placeholder="Search by name, SKU, brand, or department"
          />
        </label>
        <div className="filter-list" aria-label="Department filters">
          <button
            type="button"
            className={department === "all" ? "is-active" : ""}
            aria-pressed={department === "all"}
            onClick={() => update("department", "all")}
          >
            All ten
          </button>
          {departments.map((item) => (
            <button
              key={item.slug}
              type="button"
              className={department === item.slug ? "is-active" : ""}
              aria-pressed={department === item.slug}
              onClick={() => update("department", item.slug)}
            >
              {item.short}
            </button>
          ))}
        </div>
        <div className="shop-controls__meta">
          <p aria-live="polite">{results.length} {results.length === 1 ? "piece" : "pieces"} shown</p>
          {(query || department !== "all") && (
            <button className="text-button" type="button" onClick={clear}>
              Clear filters <X aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
      {results.length ? (
        <section className="shop-grid" aria-label="Products">
          {results.map((product, index) => (
            <ProductCard key={product.sku} product={product} tone={index % 3 === 1 ? "dark" : "pearl"} editorial />
          ))}
        </section>
      ) : (
        <section className="empty-state">
          <p className="eyebrow">No match in this edit</p>
          <h2>Try another name, SKU, or department.</h2>
          <button className="button button--gold" type="button" onClick={clear}>Return to all ten</button>
        </section>
      )}
    </main>
  );
}
