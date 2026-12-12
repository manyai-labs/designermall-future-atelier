import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bag,
  CurrencyDollar,
  EnvelopeSimple,
  List,
  MagnifyingGlass,
  Minus,
  Plus,
  Ruler,
  Scales,
  SealCheck,
  Sparkle,
  Trash,
  X,
} from "@phosphor-icons/react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { departments } from "../data/departments";
import store from "../data/store.json";
import { useCart } from "../cart/CartProvider";
import { useCompare } from "../horology/CompareProvider";
import { availableQuantity } from "../cart/cart";
import { PriceDisplay, ProductStage } from "./ProductElements";
import { CompareTray } from "./CompareTray";

const FOCUSABLE =
  "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])";

function useDialogFocus(ref, close, active) {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);
  useEffect(() => {
    if (!active) return;
    const previous = document.activeElement;
    const dialog = ref.current;
    const elements = () => [...dialog.querySelectorAll(FOCUSABLE)];
    elements()[0]?.focus();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handler = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== "Tab") return;
      const all = elements();
      const first = all[0];
      const last = all.at(-1);
      if (!all.length) {
        event.preventDefault();
        return;
      }
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = oldOverflow;
      previous?.focus?.();
    };
  }, [active, ref]);
}

function TenpastMark() {
  return (
    <svg className="tenpast-mark" viewBox="0 0 64 64" fill="none" aria-hidden="true" width="32" height="32">
      <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="2.4" />
      <line x1="32" y1="8.5" x2="32" y2="14.5" stroke="currentColor" strokeWidth="2.2" />
      <line x1="55.5" y1="32" x2="49.5" y2="32" stroke="currentColor" strokeWidth="2.2" />
      <line x1="32" y1="55.5" x2="32" y2="49.5" stroke="currentColor" strokeWidth="2.2" />
      <line x1="8.5" y1="32" x2="14.5" y2="32" stroke="currentColor" strokeWidth="2.2" />
      <polygon points="30.2,30.7 19.2,23.2 28.4,32.7" fill="currentColor" />
      <polygon points="33.8,30.7 49.4,20.8 35.4,32.9" fill="currentColor" />
      <circle cx="32" cy="32" r="3.4" fill="#090A0A" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

function Brand() {
  return (
    <Link className="brand atelier-brand tenpast-brand" to="/" aria-label="tenpast home">
      <TenpastMark />
      <span className="tenpast-brand__text">
        <span>tenpast</span>
        <small>PRIVATE WATCH VAULT</small>
      </span>
    </Link>
  );
}

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const cart = useCart();
  const compare = useCompare();

  function submitSearch(event) {
    event.preventDefault();
    navigate(search.trim() ? "/shop?q=" + encodeURIComponent(search.trim()) : "/shop");
    setMobileOpen(false);
  }

  return (
    <>
      <section className="service-bar" aria-label="Service highlights">
        <span>
          <SealCheck aria-hidden="true" /> Authentic in-hand watch collection
        </span>
        <span>
          <CurrencyDollar aria-hidden="true" /> Exact catalogue pricing · USD
        </span>
        <span>
          <Ruler aria-hidden="true" /> True-to-wrist sizing &amp; direct reservation
        </span>
      </section>
      <header className="site-header">
        <div className="site-header__inner">
          <button
            className="icon-button site-header__menu"
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close collection menu" : "Open collection menu"}
          >
            {mobileOpen ? <X aria-hidden="true" /> : <List aria-hidden="true" />}
          </button>
          <Brand />
          <nav
            id="primary-navigation"
            className={"primary-nav " + (mobileOpen ? "is-open" : "")}
            aria-label="Primary navigation"
            onKeyDown={(e) => {
              if (e.key === "Escape") setMobileOpen(false);
            }}
          >
            <Link
              to="/shop"
              className={location.pathname === "/shop" ? "active" : ""}
              onClick={() => setMobileOpen(false)}
            >
              Collection
            </Link>
            {departments.map((d) => (
              <Link
                key={d.slug}
                to={"/shop/" + d.slug}
                className={location.pathname === "/shop/" + d.slug ? "active" : ""}
                onClick={() => setMobileOpen(false)}
              >
                {d.short}
              </Link>
            ))}
            <Link
              to="/matcher"
              className={location.pathname === "/matcher" ? "active" : ""}
              onClick={() => setMobileOpen(false)}
            >
              <Sparkle aria-hidden="true" size={14} /> Matcher
            </Link>
            <Link
              to="/compare"
              className={location.pathname === "/compare" ? "active" : ""}
              onClick={() => setMobileOpen(false)}
            >
              <Scales aria-hidden="true" size={14} /> Compare{compare.skus.length > 0 ? ` (${compare.skus.length})` : ""}
            </Link>
            <Link
              to="/journal"
              className={location.pathname.startsWith("/journal") ? "active" : ""}
              onClick={() => setMobileOpen(false)}
            >
              Journal
            </Link>
            <Link className="mobile-care-link" to="/client-care" onClick={() => setMobileOpen(false)}>
              Client care
            </Link>
          </nav>
          <form className="header-search" role="search" onSubmit={submitSearch}>
            <MagnifyingGlass aria-hidden="true" />
            <label className="sr-only" htmlFor="header-search">
              Search watches by model, brand, colour, or SKU
            </label>
            <input
              id="header-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Model, brand or SKU"
            />
          </form>
          <div className="header-actions">
            <Link className="header-action" to="/client-care" aria-label="Client care">
              <EnvelopeSimple aria-hidden="true" />
              <span>Care</span>
            </Link>
            <button
              className="header-action header-action--bag"
              type="button"
              onClick={cart.open}
              aria-label={`Open bag, ${cart.count} items`}
            >
              <Bag aria-hidden="true" />
              <span>Bag</span>
              {cart.count > 0 && <strong>{cart.count}</strong>}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

function CartDrawer() {
  const cart = useCart();
  const ref = useRef(null);
  useDialogFocus(ref, cart.close, cart.isOpen);
  if (!cart.isOpen) return null;

  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={cart.close}>
      <aside
        ref={ref}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="cart-drawer__header">
          <div>
            <p className="eyebrow">A considered selection</p>
            <h2 id="bag-title">
              Your bag <span>{cart.count}</span>
            </h2>
          </div>
          <button className="icon-button" onClick={cart.close} aria-label="Close bag">
            <X aria-hidden="true" />
          </button>
        </header>
        {!cart.lines.length ? (
          <div className="cart-empty">
            <Bag aria-hidden="true" weight="light" />
            <h3>Your edit awaits.</h3>
            <p>Explore 13 silhouettes across FERI collector pieces and POSH signature watches.</p>
            <Link className="button button--gold" to="/shop" onClick={cart.close}>
              Explore the collection
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-lines">
              {cart.lines.map(({ key, product, size, quantity }) => (
                <article className="cart-line" key={key}>
                  <Link to={"/product/" + product.sku} onClick={cart.close} aria-label={"View " + product.name}>
                    <ProductStage product={product} />
                  </Link>
                  <div className="cart-line__details">
                    <p className="eyebrow">
                      {product.brand} · {product.sku} · {product.specs.caseDisplay}
                    </p>
                    <h3>{product.name}</h3>
                    <PriceDisplay product={product} compact />
                    <div className="quantity-control" role="group" aria-label={`Quantity for ${product.name}`}>
                      <button onClick={() => cart.setQuantity(key, quantity - 1)} aria-label="Decrease quantity">
                        <Minus aria-hidden="true" />
                      </button>
                      <span aria-live="polite">{quantity}</span>
                      <button
                        onClick={() => cart.setQuantity(key, quantity + 1)}
                        disabled={quantity >= availableQuantity(product, size)}
                        aria-label="Increase quantity"
                      >
                        <Plus aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <button
                    className="icon-button cart-line__remove"
                    onClick={() => cart.remove(key)}
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
            <footer className="cart-drawer__footer">
              <div className="cart-drawer__subtotal">
                <span>Timepiece subtotal</span>
                <PriceDisplay totals={cart.totals} compact />
              </div>
              <p>Submitting your reservation holds on-hand stock automatically. No payment taken online.</p>
              <Link className="button button--gold button--wide" to="/checkout" onClick={cart.close}>
                Reserve your timepiece <ArrowRight aria-hidden="true" />
              </Link>
              <button className="text-button" onClick={cart.clear}>
                Clear bag
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function Footer() {
  const columns = [
    {
      title: "Explore",
      links: [
        ["All 49 timepieces", "/shop"],
        ["FERI Collector", "/shop/feri"],
        ["POSH Signature", "/shop/posh"],
        ["Watch & Bracelet Sets", "/shop/sets"],
      ],
    },
    {
      title: "Sizing & Tools",
      links: [
        ["Guided Watch Matcher", "/matcher"],
        ["1:1 Scale Comparer", "/compare"],
        ["Choosing Your Watch", "/journal/choosing-your-watch"],
        ["Wrist Sizing & Care", "/journal/wrist-sizing-and-care"],
      ],
    },
    {
      title: "Client Care",
      links: [
        ["How reservation works", "/client-care#ordering"],
        ["Authenticity & stock", "/client-care#about"],
        ["Shipping & returns", "/client-care#delivery"],
        ["Privacy & contact", "/client-care#contact"],
      ],
    },
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div className="site-footer__intro">
          <Brand />
          <p>
            A private watch boutique offering 49 authentic in-hand FERI and POSH timepieces across 13 architectural
            silhouettes—sold direct at exact USD catalogue pricing.
          </p>
          <p className="site-footer__note">{store.relationship}. Independent direct seller; not DesignerMall’s official website.</p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2>{c.title}</h2>
            {c.links.map(([label, href]) => (
              <Link key={label} to={href}>
                {label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="site-footer__base">
        <span>© {new Date().getFullYear()} {store.name}</span>
        <span>The 10:10 standard · Authentic in-hand timepieces</span>
        <a href={"mailto:" + store.email}>{store.email}</a>
      </div>
    </footer>
  );
}

function RouteReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.querySelector("main#main-content")?.focus({ preventScroll: true });
    }
  }, [pathname, hash]);
  return null;
}

export function AppShell() {
  const cart = useCart();
  return (
    <div className="app-shell">
      <div inert={cart.isOpen}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Header />
        <RouteReset />
        <Outlet />
        <Footer />
        <CompareTray />
      </div>
      <CartDrawer />
    </div>
  );
}
