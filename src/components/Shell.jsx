import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bag, EnvelopeSimple, List, MagnifyingGlass, SealCheck, X, Minus, Plus, Trash, NotePencil, CurrencyDollar } from "@phosphor-icons/react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { departments } from "../data/departments";
import store from "../data/store.json";
import { useCart } from "../cart/CartProvider";
import { availableQuantity } from "../cart/cart";
import { PriceDisplay, ProductStage } from "./ProductElements";
const FOCUSABLE = "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])";
function useDialogFocus(ref, close, active) {
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; }, [close]);
  useEffect(() => {
    if (!active) return;
    const previous = document.activeElement;
    const dialog = ref.current;
    const elements = () => [...dialog.querySelectorAll(FOCUSABLE)];
    elements()[0]?.focus();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handler = (event) => {
      if (event.key === "Escape") { event.preventDefault(); closeRef.current(); }
      if (event.key !== "Tab") return;
      const all = elements(), first = all[0], last = all.at(-1);
      if (!all.length) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", handler);
    return () => { window.removeEventListener("keydown", handler); document.body.style.overflow = oldOverflow; previous?.focus?.(); };
  }, [active, ref]);
}
function Brand() {
  return <Link className="brand atelier-brand" to="/" aria-label="Future Atelier home"><span>Future Atelier</span><small>THE WATCH & SHOE EDIT</small></Link>;
}
function Header() {
  const [mobileOpen, setMobileOpen] = useState(false), [search, setSearch] = useState("");
  const navigate = useNavigate(), location = useLocation(), cart = useCart();
  function submitSearch(event) { event.preventDefault(); navigate(search.trim() ? "/shop?q=" + encodeURIComponent(search.trim()) : "/shop"); setMobileOpen(false); }
  return <>
    <section className="service-bar" aria-label="Service highlights">
      <span><SealCheck aria-hidden="true" /> Independent DesignerMall reseller</span>
      <span><CurrencyDollar aria-hidden="true" /> Catalogue pricing · USD</span>
      <span><NotePencil aria-hidden="true" /> Personal order assistance</span>
    </section>
    <header className="site-header"><div className="site-header__inner">
      <button className="icon-button site-header__menu" type="button" aria-expanded={mobileOpen} aria-controls="primary-navigation" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? "Close collection menu" : "Open collection menu"}>{mobileOpen ? <X aria-hidden="true" /> : <List aria-hidden="true" />}</button>
      <Brand />
      <nav id="primary-navigation" className={"primary-nav " + (mobileOpen ? "is-open" : "")} aria-label="Primary navigation" onKeyDown={(e) => { if(e.key === "Escape") setMobileOpen(false); }}>
        {departments.map((d) => <Link key={d.slug} to={"/shop/" + d.slug} className={location.pathname === "/shop/" + d.slug ? "active" : ""} onClick={() => setMobileOpen(false)}>{d.short}</Link>)}
        <Link to="/journal" onClick={() => setMobileOpen(false)}>The journal</Link>
        <Link className="mobile-care-link" to="/client-care" onClick={() => setMobileOpen(false)}>Client care</Link>
      </nav>
      <form className="header-search" role="search" onSubmit={submitSearch}><MagnifyingGlass aria-hidden="true" /><label className="sr-only" htmlFor="header-search">Search the collection</label><input id="header-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find your next piece" /></form>
      <div className="header-actions">
        <Link className="header-action" to="/client-care" aria-label="Client care"><EnvelopeSimple aria-hidden="true" /><span>Client care</span></Link>
        <button className="header-action header-action--bag" type="button" onClick={cart.open} aria-label={`Open bag, ${cart.count} items`}><Bag aria-hidden="true" /><span>Bag</span>{cart.count > 0 && <strong>{cart.count}</strong>}</button>
      </div>
    </div></header>
  </>;
}
function CartDrawer() {
  const cart = useCart(), ref = useRef(null);
  useDialogFocus(ref, cart.close, cart.isOpen);
  if (!cart.isOpen) return null;
  return <div className="drawer-backdrop" role="presentation" onMouseDown={cart.close}>
    <aside ref={ref} className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title" onMouseDown={(e) => e.stopPropagation()}>
      <header className="cart-drawer__header"><div><p className="eyebrow">A considered selection</p><h2 id="bag-title">Your bag <span>{cart.count}</span></h2></div><button className="icon-button" onClick={cart.close} aria-label="Close bag"><X aria-hidden="true" /></button></header>
      {!cart.lines.length ? <div className="cart-empty"><Bag aria-hidden="true" weight="light" /><h3>Your edit awaits.</h3><p>Discover a timepiece or your next favourite pair.</p><Link className="button button--gold" to="/shop" onClick={cart.close}>Explore the collection</Link></div> : <>
        <div className="cart-lines">{cart.lines.map(({key, product, size, quantity}) => <article className="cart-line" key={key}>
          <Link to={"/product/" + product.sku} onClick={cart.close} aria-label={"View " + product.name}><ProductStage product={product} /></Link>
          <div className="cart-line__details"><p className="eyebrow">{product.brand} · {product.sku}{size && " · Size " + size}</p><h3>{product.name}</h3><PriceDisplay product={product} compact />
            <div className="quantity-control" role="group" aria-label={`Quantity for ${product.name}${size ? ", size " + size : ""}`}>
              <button onClick={() => cart.setQuantity(key, quantity - 1)} aria-label="Decrease quantity"><Minus aria-hidden="true" /></button>
              <span aria-live="polite">{quantity}</span><button onClick={() => cart.setQuantity(key, quantity + 1)} disabled={quantity >= availableQuantity(product, size)} aria-label="Increase quantity"><Plus aria-hidden="true" /></button>
            </div>
          </div><button className="icon-button cart-line__remove" onClick={() => cart.remove(key)} aria-label={`Remove ${product.name}${size ? ", size " + size : ""}`}><Trash aria-hidden="true" /></button>
        </article>)}</div>
        <footer className="cart-drawer__footer"><div className="cart-drawer__subtotal"><span>Item subtotal</span><PriceDisplay totals={cart.totals} compact /></div>
          <p>Delivery and taxes quoted separately. Items are not reserved.</p>
          <Link className="button button--gold button--wide" to="/checkout" onClick={cart.close}>Request your order <ArrowRight aria-hidden="true" /></Link>
          <button className="text-button" onClick={cart.clear}>Clear bag</button>
        </footer>
      </>}
    </aside>
  </div>;
}
function Footer() {
  const columns = [
    {title:"Explore", links:[["Watches","/shop/watches"],["Shoes","/shop/shoes"],["All ten pieces","/shop"],["The journal","/journal"]]},
    {title:"Client care", links:[["How to order","/client-care#ordering"],["Delivery & returns","/client-care#delivery"],["Size guidance","/journal/choosing-your-fit"],["Contact","/client-care#contact"]]},
    {title:"The atelier", links:[["Our story","/client-care#about"],["Pricing & availability","/client-care#pricing"],["Request terms","/client-care#terms"],["Privacy","/client-care#privacy"]]},
  ];
  return <footer className="site-footer"><div className="site-footer__grid"><div className="site-footer__intro"><Brand /><p>A considered edit of watches and shoes. Distinctive design, with a personal point of contact.</p><p className="site-footer__note">{store.relationship}. This is not DesignerMall’s official website.</p></div>
    {columns.map((c) => <nav key={c.title} aria-label={c.title}><h2>{c.title}</h2>{c.links.map(([label, href]) => <Link key={label} to={href}>{label}</Link>)}</nav>)}
    </div><div className="site-footer__base"><span>© {new Date().getFullYear()} {store.name}</span><span>Curated with intention. Chosen by you.</span><a href={"mailto:" + store.email}>{store.email}</a></div></footer>;
}
function RouteReset() {
  const {pathname, hash} = useLocation();
  useEffect(() => {
    if (hash) { document.getElementById(hash.slice(1))?.scrollIntoView(); }
    else { window.scrollTo({top:0, behavior:"instant"}); document.querySelector("main#main-content")?.focus({preventScroll:true}); }
  }, [pathname, hash]);
  return null;
}
export function AppShell() {
  const cart = useCart();
  return <div className="app-shell"><div inert={cart.isOpen}><a className="skip-link" href="#main-content">Skip to content</a><Header /><RouteReset /><Outlet /><Footer /></div><CartDrawer /></div>;
}
