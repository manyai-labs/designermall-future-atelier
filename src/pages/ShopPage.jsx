import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { departments } from "../data/departments";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { ProductCard } from "../components/ProductElements";
import { UnavailablePage } from "./UnavailablePage";
export function ShopPage() {
  const {filterProducts} = useCatalogue();
  const {department: routeDepartment} = useParams();
  const [params,setParams] = useSearchParams();
  const department = routeDepartment ?? params.get("department") ?? "all";
  const query = params.get("q") ?? "", sort = params.get("sort") ?? "curated", type = params.get("type") ?? "all";
  if (department !== "all" && !departments.some((d)=>d.slug===department)) return <UnavailablePage title="This collection is not part of the current edit." />;
  const candidates = filterProducts({query,department});
  const results = candidates.filter((p)=>type==="all"||p.type===type);
  if(sort==="price-asc") results.sort((a,b)=>a.usdCents-b.usdCents);
  if(sort==="price-desc") results.sort((a,b)=>b.usdCents-a.usdCents);
  const types = [...new Set(filterProducts({department}).map((p)=>p.type))];
  const update = (key,value) => { const next = new URLSearchParams(params); if(!value || value==="all" || value==="curated") next.delete(key); else next.set(key,value); setParams(next,{replace:true}); };
  return <main id="main-content" className="shop-page" tabIndex="-1"><header className="page-hero page-hero--shop"><p className="eyebrow eyebrow--gold">The collection · Edit No. 01</p><h1>{department==="watches" ? <>Make time<br /><em>yours.</em></> : department==="shoes" ? <>Find your<br /><em>signature step.</em></> : <>Ten pieces.<br /><em>All personality.</em></>}</h1><p>{department==="watches" ? "Five perspectives on time. Compare dimensions, movement and detail to find your own." : department==="shoes" ? "Five distinctive silhouettes. Explore the details, choose your size, and ask us about the fit." : "A focused edit of FERI and POSH watches and FERI shoes. Catalogue prices in USD; personal order assistance."}</p></header>
    <section className="shop-controls" aria-label="Filter the collection"><label className="shop-search"><span className="sr-only">Search by name, SKU, brand, or department</span><MagnifyingGlass aria-hidden="true" /><input value={query} onChange={(e)=>update("q",e.target.value)} placeholder="Name, style, brand or SKU" /></label>
      <nav className="filter-list" aria-label="Department filters">{[{slug:"all",short:"All ten"},...departments].map((d)=><Link key={d.slug} to={d.slug==="all"?"/shop":"/shop/"+d.slug} className={department===d.slug?"is-active":""} aria-current={department===d.slug?"page":undefined}>{d.short}</Link>)}</nav>
      <label className="sort-control"><span className="sr-only">Sort products</span><select value={sort} onChange={(e)=>update("sort",e.target.value)}><option value="curated">Curated order</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
      <div className="shop-filter-secondary"><label className="sort-control"><span>Style</span><select value={type} onChange={(e)=>update("type",e.target.value)}><option value="all">All styles</option>{types.map((t)=><option key={t}>{t}</option>)}</select></label><p aria-live="polite">{results.length} {results.length===1?"piece":"pieces"} shown</p>{(query||type!=="all"||sort!=="curated")&&<button className="text-button" onClick={()=>setParams({}, {replace:true})}>Clear filters <X aria-hidden="true" /></button>}</div>
    </section>
    {results.length ? <section className="shop-grid" aria-label="Products">{results.map((p,i)=><ProductCard key={p.sku} product={p} tone={i%3===1?"dark":"pearl"} editorial />)}</section> : <section className="empty-state"><p className="eyebrow">A fresh start</p><h2>No pieces match those filters.</h2><button className="button button--gold" onClick={()=>setParams({})}>Clear filters</button><Link className="text-link" to="/shop">See the complete edit</Link></section>}
  </main>;
}
