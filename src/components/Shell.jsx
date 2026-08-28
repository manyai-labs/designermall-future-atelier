import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bag,
  Heart,
  List,
  LockKey,
  MagnifyingGlass,
  SealCheck,
  Truck,
  User,
  X,
  Minus,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { departments } from "../data/departments";
import { useCart } from "../cart/CartProvider";
import { PriceDisplay, ProductStage } from "./ProductElements";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function useDialogFocus(dialogRef, onClose, active = true) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return undefined;

    const previouslyFocused = document.activeElement;
    const dialog = dialogRef.current;
    const focusableElements = () => [...(dialog?.querySelectorAll(FOCUSABLE_SELECTOR) ?? [])];
    focusableElements()[0]?.focus();

    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const elements = focusableElements();
      if (!elements.length) {
        event.preventDefault();
        return;
      }

      const first = elements[0];
      const last = elements.at(-1);
      if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      previouslyFocused?.focus?.();
    };
  }, [active, dialogRef]);
}

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="DesignerMall Future Atelier home">
      <img src="/brand/designermall-wordmark.svg" alt="" width="177" height="78" />
    </Link>
  );
}

function ServiceBar() {
  return (
    <section className="service-bar" aria-label="Service highlights">
      <span><Truck aria-hidden="true" /> Insured worldwide delivery</span>
      <span><LockKey aria-hidden="true" /> Secure crypto checkout</span>
      <span><SealCheck aria-hidden="true" /> Expert authenticated</span>
    </section>
  );
}

function PrototypeModal({ title, children, onClose }) {
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, onClose);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="prototype-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="icon-button modal__close" type="button" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
        <p className="eyebrow">Prototype phase</p>
        <h2 id="prototype-modal-title">{title}</h2>
        <p>{children}</p>
        <button className="button button--gold" type="button" onClick={onClose}>Return to the atelier</button>
      </section>
    </div>
  );
}

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [prototypeState, setPrototypeState] = useState(null);
  const navigate = useNavigate();
  const cart = useCart();

  function submitSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/shop?q=${encodeURIComponent(query)}` : "/shop");
    setMobileOpen(false);
  }

  return (
    <>
      <ServiceBar />
      <header className="site-header">
        <div className="site-header__inner">
          <button
            className="icon-button site-header__menu"
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close collection menu" : "Open collection menu"}
          >
            {mobileOpen ? <X aria-hidden="true" /> : <List aria-hidden="true" />}
          </button>
          <Brand />
          <nav id="primary-navigation" className={`primary-nav ${mobileOpen ? "is-open" : ""}`} aria-label="Primary navigation">
            {departments.map((department) => (
              <NavLink
                key={department.slug}
                to={`/shop?department=${department.slug}`}
                onClick={() => setMobileOpen(false)}
              >
                {department.short}
              </NavLink>
            ))}
          </nav>
          <form className="header-search" role="search" onSubmit={submitSearch}>
            <MagnifyingGlass aria-hidden="true" />
            <label className="sr-only" htmlFor="header-search">Search the collection</label>
            <input
              id="header-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search rare finds"
            />
          </form>
          <div className="header-actions">
            <button className="header-action" type="button" onClick={() => setPrototypeState("account")}>
              <User aria-hidden="true" />
              <span>Account</span>
            </button>
            <button className="header-action" type="button" onClick={() => setPrototypeState("wishlist")}>
              <Heart aria-hidden="true" />
              <span>Wishlist</span>
            </button>
            <button className="header-action header-action--bag" type="button" onClick={cart.open} aria-label={`Open bag, ${cart.count} items`}>
              <Bag aria-hidden="true" />
              <span>Bag</span>
              {cart.count > 0 && <strong>{cart.count}</strong>}
            </button>
          </div>
        </div>
      </header>
      {prototypeState && (
        <PrototypeModal
          title={prototypeState === "account" ? "Private client accounts arrive next." : "Your private edit, in a later chapter."}
          onClose={() => setPrototypeState(null)}
        >
          {prototypeState === "account"
            ? "This local prototype does not create or persist customer accounts."
            : "Wishlist choices are intentionally not persisted in this prototype."}
        </PrototypeModal>
      )}
    </>
  );
}

function CartDrawer() {
  const cart = useCart();
  const drawerRef = useRef(null);
  useDialogFocus(drawerRef, cart.close, cart.isOpen);

  if (!cart.isOpen) return null;
  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={cart.close}>
      <aside
        ref={drawerRef}
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="cart-drawer__header">
          <div>
            <p className="eyebrow">Private selection</p>
            <h2 id="bag-title">Your bag <span>{cart.count}</span></h2>
          </div>
          <button className="icon-button" type="button" onClick={cart.close} aria-label="Close bag">
            <X aria-hidden="true" />
          </button>
        </header>
        {cart.lines.length === 0 ? (
          <div className="cart-empty">
            <Bag aria-hidden="true" weight="light" />
            <h3>Your edit awaits.</h3>
            <p>Choose a rare piece from the Curated Ten.</p>
            <Link className="button button--gold" to="/shop" onClick={cart.close}>Enter the collection</Link>
          </div>
        ) : (
          <>
            <div className="cart-lines">
              {cart.lines.map(({ product, quantity }) => (
                <article className="cart-line" key={product.sku}>
                  <Link to={`/product/${product.sku}`} onClick={cart.close}>
                    <ProductStage product={product} tone="pearl" />
                  </Link>
                  <div className="cart-line__details">
                    <p className="eyebrow">{product.brand} · {product.sku}</p>
                    <h3>{product.name}</h3>
                    <PriceDisplay product={product} compact />
                    <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
                      <button type="button" onClick={() => cart.setQuantity(product.sku, quantity - 1)} aria-label="Decrease quantity">
                        <Minus aria-hidden="true" />
                      </button>
                      <span aria-live="polite">{quantity}</span>
                      <button type="button" onClick={() => cart.setQuantity(product.sku, quantity + 1)} aria-label="Increase quantity">
                        <Plus aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <button className="icon-button cart-line__remove" type="button" onClick={() => cart.remove(product.sku)} aria-label={`Remove ${product.name}`}>
                    <Trash aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
            <footer className="cart-drawer__footer">
              <div className="cart-drawer__subtotal">
                <span>Subtotal</span>
                <PriceDisplay product={cart.lines[0].product} totals={cart.totals} compact />
              </div>
              <p>Insured delivery calculated after your address is reviewed.</p>
              <Link className="button button--gold button--wide" to="/checkout" onClick={cart.close}>
                Continue to demo checkout <ArrowRight aria-hidden="true" />
              </Link>
              <button className="text-button" type="button" onClick={cart.clear}>Clear bag</button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function Footer() {
  const columns = [
    { title: "Shop", links: departments.map((department) => [department.short, `/shop?department=${department.slug}`]) },
    { title: "Client care", links: [["Help centre", "/unavailable"], ["Shipping & delivery", "/unavailable"], ["Returns & refunds", "/unavailable"], ["Authenticity", "/unavailable"]] },
    { title: "Company", links: [["About DesignerMall", "/unavailable"], ["Our assurance", "/unavailable"], ["Journal", "/unavailable"], ["Concierge", "/unavailable"]] },
    { title: "Legal", links: [["Terms & conditions", "/unavailable"], ["Privacy policy", "/unavailable"], ["Cookie policy", "/unavailable"], ["AML policy", "/unavailable"]] },
  ];
  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div className="site-footer__intro">
          <Brand />
          <p>Future atelier for rare design. Authenticated luxury. Borderless ownership.</p>
          <p className="site-footer__note">Prototype experience · No funds transferred</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            {column.links.map(([label, href]) => <Link key={label} to={href}>{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="site-footer__base">
        <span>© 2026 DesignerMall. Prototype only.</span>
        <span>Made for connoisseurs. Built for the future.</span>
      </div>
    </footer>
  );
}

function RouteReset() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector("main#main-content")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

export function AppShell() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      <RouteReset />
      <Outlet />
      <Footer />
      <CartDrawer />
    </div>
  );
}
