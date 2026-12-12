import { MagnifyingGlass, Sparkle, X } from "@phosphor-icons/react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { departments } from "../data/departments";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { ProductCard, SilhouetteCard } from "../components/ProductElements";
import { UnavailablePage } from "./UnavailablePage";

export function ShopPage() {
  const { filterProducts, groupBySilhouette } = useCatalogue();
  const { department: routeDepartment } = useParams();
  const [params, setParams] = useSearchParams();

  const department = routeDepartment ?? params.get("department") ?? "all";
  const query = params.get("q") ?? "";
  const sort = params.get("sort") ?? "curated";
  const movement = params.get("movement") ?? "all";
  const sizeBand = params.get("size") ?? "all";
  const view = params.get("view") ?? "models";

  if (department !== "all" && !departments.some((d) => d.slug === department)) {
    return <UnavailablePage title="This watch collection is not part of the current edit." />;
  }

  const results = [...filterProducts({ query, department, movement, sizeBand })];
  if (sort === "price-asc") results.sort((a, b) => a.usdCents - b.usdCents);
  if (sort === "price-desc") results.sort((a, b) => b.usdCents - a.usdCents);
  if (sort === "size-asc") results.sort((a, b) => (a.specs.caseMm ?? 99) - (b.specs.caseMm ?? 99));
  if (sort === "size-desc") results.sort((a, b) => (b.specs.caseMm ?? 0) - (a.specs.caseMm ?? 0));

  const groups = groupBySilhouette(results);
  if (sort === "price-asc") groups.sort((a, b) => a.minUsdCents - b.minUsdCents);
  if (sort === "price-desc") groups.sort((a, b) => b.maxUsdCents - a.maxUsdCents);
  if (sort === "size-asc") groups.sort((a, b) => (a.lead.specs.caseMm ?? 99) - (b.lead.specs.caseMm ?? 99));
  if (sort === "size-desc") groups.sort((a, b) => (b.lead.specs.caseMm ?? 0) - (a.lead.specs.caseMm ?? 0));

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || (key !== "view" && value === "all") || value === "curated" || (key === "view" && value === "models")) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const hasFilters = Boolean(query || movement !== "all" || sizeBand !== "all" || sort !== "curated");

  const headingCopy = {
    feri: {
      title: (
        <>
          FERI Collector
          <br />
          <em>Timepieces.</em>
        </>
      ),
      text: "23 in-hand Swiss and Japanese automatic collector watches ($2,219–$3,858 USD) with sapphire crystals and 10 ATM construction.",
    },
    posh: {
      title: (
        <>
          POSH Signature
          <br />
          <em>Watches.</em>
        </>
      ),
      text: "26 everyday luxury and jewelry watches ($270–$616 USD) spanning petite 32 mm profiles to Art-Deco mesh and coordinated bracelet sets.",
    },
    sets: {
      title: (
        <>
          Watch &amp; Bracelet
          <br />
          <em>Gift Sets.</em>
        </>
      ),
      text: "Seven curated Isabel and Adina gift sets pairing a stone-set dress watch with coordinated bracelets.",
    },
    all: {
      title: (
        <>
          13 Silhouettes.
          <br />
          <em>49 Timepieces.</em>
        </>
      ),
      text: "Switch finishes right on each silhouette card, or expand all 49 individual references. Exact USD pricing, in-hand stock.",
    },
  }[department];

  return (
    <main id="main-content" className="shop-page" tabIndex="-1">
      <header className="page-hero page-hero--shop">
        <p className="eyebrow eyebrow--gold">The Watch Collection · Wave 01</p>
        <h1>{headingCopy.title}</h1>
        <p>{headingCopy.text}</p>
        <div className="shop-hero-actions">
          <Link className="text-link" to="/matcher">
            <Sparkle aria-hidden="true" /> Not sure where to start? Try the Guided Watch Matcher
          </Link>
        </div>
      </header>

      <section className="shop-controls" aria-label="Filter the watch collection">
        <label className="shop-search">
          <span className="sr-only">Search watches by name, SKU, brand, colour, or movement</span>
          <MagnifyingGlass aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => update("q", e.target.value)}
            placeholder="Model, colour, movement or SKU"
          />
        </label>

        <nav className="filter-list" aria-label="Collection filters">
          {[{ slug: "all", short: "All 49" }, ...departments].map((d) => (
            <Link
              key={d.slug}
              to={d.slug === "all" ? "/shop" : "/shop/" + d.slug}
              className={department === d.slug ? "is-active" : ""}
              aria-current={department === d.slug ? "page" : undefined}
            >
              {d.short}
            </Link>
          ))}
        </nav>

        <label className="sort-control">
          <span className="sr-only">Sort watches</span>
          <select value={sort} onChange={(e) => update("sort", e.target.value)}>
            <option value="curated">Curated order</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="size-asc">Case size: petite to bold</option>
            <option value="size-desc">Case size: bold to petite</option>
          </select>
        </label>

        <div className="shop-filter-secondary">
          <label className="sort-control">
            <span>Movement</span>
            <select aria-label="Filter by movement" value={movement} onChange={(e) => update("movement", e.target.value)}>
              <option value="all">All movements</option>
              <option value="Automatic">Automatic</option>
              <option value="Swiss">Swiss</option>
              <option value="Quartz">Japanese Quartz</option>
            </select>
          </label>

          <label className="sort-control">
            <span>Case size</span>
            <select aria-label="Filter by case size" value={sizeBand} onChange={(e) => update("size", e.target.value)}>
              <option value="all">All sizes (32–55 mm)</option>
              <option value="petite">Petite (≤ 36 mm)</option>
              <option value="mid">Classic (37–44 mm)</option>
              <option value="statement">Statement (45+ mm)</option>
            </select>
          </label>

          <div className="view-toggle" role="group" aria-label="Display mode">
            <button
              type="button"
              className={view === "models" ? "pill-btn is-active" : "pill-btn"}
              aria-pressed={view === "models"}
              onClick={() => update("view", "models")}
            >
              By silhouette ({groups.length})
            </button>
            <button
              type="button"
              className={view === "all" ? "pill-btn is-active" : "pill-btn"}
              aria-pressed={view === "all"}
              onClick={() => update("view", "all")}
            >
              All SKUs ({results.length})
            </button>
          </div>

          <p aria-live="polite">
            {results.length} {results.length === 1 ? "reference" : "references"} shown
          </p>

          {hasFilters && (
            <button className="text-button" onClick={() => setParams({}, { replace: true })}>
              Clear filters <X aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {!results.length ? (
        <section className="empty-state">
          <p className="eyebrow">A fresh start</p>
          <h2>No timepieces match those filters.</h2>
          <button className="button button--gold" onClick={() => setParams({})}>
            Clear filters
          </button>
          <Link className="text-link" to="/shop">
            See all 49 watches
          </Link>
        </section>
      ) : view === "models" ? (
        <section className="shop-grid silhouette-grid" aria-labelledby="shop-results-heading">
          <h2 id="shop-results-heading" className="sr-only">Watch silhouettes</h2>
          {groups.map((group, i) => (
            <SilhouetteCard key={group.slug} group={group} tone={i % 2 === 0 ? "dark" : "pearl"} />
          ))}
        </section>
      ) : (
        <section className="shop-grid" aria-labelledby="shop-results-heading">
          <h2 id="shop-results-heading" className="sr-only">Individual watch references</h2>
          {results.map((p, i) => (
            <ProductCard key={p.sku} product={p} tone={i % 3 === 1 ? "dark" : "pearl"} editorial />
          ))}
        </section>
      )}
    </main>
  );
}
