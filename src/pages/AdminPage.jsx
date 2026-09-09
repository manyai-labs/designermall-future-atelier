import { mediaUrl } from "../catalogue/media";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowClockwise, ArrowRight, DownloadSimple, LockKey, X } from "@phosphor-icons/react";
import { api } from "../commerce/api";
import { formatUsd } from "../catalogue/catalogue";
import { CustomerDraftEditor } from "../components/CustomerDraftEditor";
import { useCatalogue } from "../catalogue/LiveCatalogue";

const statuses = ["requested","quoted","confirmed","paid","shipped","delivered","cancelled","refunded"];
const label = value => value.replaceAll("_"," ").replace(/^./, c=>c.toUpperCase());
const date = value => value ? new Date(value).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}) : "—";
const amount = cents => cents === null ? "" : (cents/100).toFixed(2);
const cents = value => value === "" ? null : Math.round(Number(value)*100);
export function AdminPage() {
  const [session,setSession]=useState(null), [failure,setFailure]=useState(""), [notice,setNotice]=useState("");
  const [data,setData]=useState(null), [settings,setSettings]=useState(null), [endpoint,setEndpoint]=useState("");
  const [filters,setFilters]=useState({status:"all",q:"",archived:false,offset:0});
  const [selected,setSelected]=useState(null), [busy,setBusy]=useState(false);
  const [draftDirty,setDraftDirty]=useState(false);
  const catalogue=useCatalogue(), latestLoad=useRef(0), detailVersion=useRef(0);
  const refresh=useCallback(async()=>{
    const version=++latestLoad.current;
    const next=await api("/api/admin/orders?"+new URLSearchParams({...filters,archived:String(filters.archived)}));
    if(version===latestLoad.current) setData(next);
  },[filters]);
  useEffect(()=>{
    const controller=new AbortController();
    api("/api/session",{signal:controller.signal}).then(setSession).catch(error=>{if(!controller.signal.aborted)setFailure(error.message);});
    return()=>controller.abort();
  },[]);
  useEffect(()=>{
    if(!session?.isAdmin) return;
    let active=true;
    api("/api/admin/settings").then(value=>{if(active){setSettings(value);setEndpoint(value.formspreeEndpoint);}}).catch(error=>{if(active)setFailure(error.message);});
    return()=>{active=false;};
  },[session?.isAdmin]);
  useEffect(()=>{
    if(!session?.isAdmin) return;
    refresh().catch(error=>setFailure(error.message));
    const id=setInterval(()=>{if(!document.hidden)refresh().catch(()=>{});},60000);
    return()=>{clearInterval(id);};
  },[session?.isAdmin,refresh]);
  async function action(fn, message) {
    if(busy) return;
    setBusy(true);setFailure("");setNotice("");
    try { await fn(); if(message)setNotice(message); } catch(error){setFailure(error.message);}
    finally{setBusy(false);}
  }
  async function choose(id){
    if(draftDirty){setFailure("Save your customer draft before opening another request.");return;}
    const version=++detailVersion.current;
    await action(async()=>{const order=await api("/api/admin/orders/"+id);if(version===detailVersion.current)setSelected(order);});
  }
  async function saveSettings(event){
    event.preventDefault();
    await action(async()=>{setSettings(await api("/api/admin/settings",{method:"POST",body:{formspreeEndpoint:endpoint.trim()}}));},"Email notification connection saved.");
  }
  const changeFilter=(key,value)=>setFilters(current=>({...current,[key]:value,offset:0}));
  return <main id="main-content" className="atelier-page" tabIndex="-1">
    <header className="atelier-heading"><div><p className="eyebrow eyebrow--gold"><LockKey aria-hidden="true" /> Private atelier</p><h1>Behind the <em>edit.</em></h1><p>Requests, conversations and the details that follow.</p></div><Link className="text-link" to="/shop">View storefront <ArrowRight aria-hidden="true" /></Link></header>
    {failure&&<div className="form-errors" role="alert">{failure}</div>}{notice&&<p className="atelier-notice" role="status">{notice}</p>}
    {!session ? <p role="status">Checking your access…</p> : !session.isAdmin ? <section className="atelier-signin"><LockKey size={36} aria-hidden="true" /><h2>For the store owner.</h2><p>{session.authenticated?"You are signed in, but this account does not own the atelier. Use the ChatGPT account that published this site.":"Customer details stay private. Sign in with the ChatGPT account that owns this site to manage requests."}</p><a className="button button--gold" href={session.signInUrl} target="_top">Sign in with ChatGPT <ArrowRight aria-hidden="true" /></a></section> : <>
      {session.development&&<p className="atelier-notice">Local preview · requests saved here stay on this computer. The published store has its own order inbox.</p>}
      <section className="atelier-metrics" aria-label="Order overview">{[["New requests",data?.totals.new_requests??0],["Active requests",data?.totals.total??0],["Expected commission · 30%",formatUsd(data?.totals.expected_commission_cents??0)],["Commission recorded as received",formatUsd(data?.totals.received_commission_cents??0)]].map(([title,value])=><article key={title}><p>{title}</p><strong>{value}</strong></article>)}</section>
      <p className="atelier-caption">Commission is an estimate on merchandise only, not profit or cash collected. Cancelled and refunded requests are excluded from the estimate. Record actual receipts after settlement.</p>
      <section className="atelier-inbox"><header><div><p className="eyebrow">The conversation starts here</p><h2>Order requests</h2></div><div className="atelier-actions"><button className="button button--outline" disabled={busy} onClick={()=>action(refresh,"Inbox refreshed.")}><ArrowClockwise aria-hidden="true" /> Refresh</button><a className="button button--outline" href="/api/admin/export" download><DownloadSimple aria-hidden="true" /> Export CSV</a></div></header>
        <div className="atelier-filters"><label className="request-field"><span>Find a request</span><input type="search" value={filters.q} onChange={e=>changeFilter("q",e.target.value)} placeholder="Name, email or request number" /></label><label className="request-field"><span>Status</span><select aria-label="Filter requests by status" value={filters.status} onChange={e=>changeFilter("status",e.target.value)}><option value="all">All statuses</option>{statuses.map(status=><option key={status} value={status}>{label(status)}</option>)}</select></label><label className="atelier-checkbox"><input type="checkbox" checked={filters.archived} onChange={e=>changeFilter("archived",e.target.checked)} /> Show archived requests</label></div>
        {!data ? <p role="status">Loading requests…</p> : !data.orders.length ? <div className="atelier-empty"><h3>{filters.q||filters.status!=="all"?"No matching requests.":filters.archived?"Nothing archived.":"Ready for the first conversation."}</h3><p>Submitted shopping carts will appear here with products, sizes and customer details.</p></div> : <div className="atelier-table-wrap" role="region" aria-label="Order requests table" tabIndex="0"><table className="atelier-table"><thead><tr><th>Request / customer</th><th>Status</th><th>Item subtotal</th><th>Email alert</th><th><span className="sr-only">Open request</span></th></tr></thead><tbody>{data.orders.map(order=><tr key={order.id}><th scope="row"><button className="text-button" disabled={busy} onClick={()=>choose(order.id)}>{order.reference}</button><span>{order.customer.name}</span><small>{date(order.createdAt)}</small></th><td><span className={"order-status order-status--"+order.status}>{label(order.status)}</span></td><td>{formatUsd(order.subtotalCents)}<small>30%: {formatUsd(order.expectedCommissionCents)}</small></td><td>{order.notification.status==="sent"?"Provider accepted · inbox unverified":label(order.notification.status)}</td><td><button className="round-action" disabled={busy} onClick={()=>choose(order.id)} aria-label={"Open request "+order.reference}><ArrowRight aria-hidden="true" /></button></td></tr>)}</tbody></table></div>}
        <div className="atelier-pagination"><button className="text-button" disabled={!filters.offset||busy} onClick={()=>setFilters({...filters,offset:Math.max(0,filters.offset-50)})}>Previous page</button><span>Page {Math.floor(filters.offset/50)+1}</span><button className="text-button" disabled={!data?.hasMore||busy} onClick={()=>setFilters({...filters,offset:filters.offset+50})}>Next page</button></div>
      </section>
      {selected&&<OrderEditor key={selected.id+":"+selected.revision} order={selected} busy={busy} draftDirty={draftDirty} onDirtyChange={setDraftDirty} close={()=>{detailVersion.current++;setSelected(null);}} save={async body=>action(async()=>{setSelected(await api("/api/admin/orders/"+selected.id,{method:"PATCH",body}));await refresh();},"Request updated.")} retry={()=>action(async()=>{const result=await api("/api/admin/orders/"+selected.id+"/notify",{method:"POST",body:{resendAccepted:selected.notification.status==="sent",expectedAttempts:selected.notification.attempts}});setSelected(await api("/api/admin/orders/"+selected.id));await refresh();if(!result.sent)throw new Error(!result.configured?"Connect Formspree below before retrying.":"No new alert was sent. The request may have changed, another attempt may be running, or the provider may be unavailable. Refresh and check its status.");},"Email accepted by the notification provider.")} />}
      <section className="atelier-settings"><div><p className="eyebrow">Store connections</p><h2>The essentials.</h2><p>Your catalogue checks for updates every 15 minutes while in use. Every submitted cart is checked against the latest cached supplier data.</p><p>Latest supplier check: {date(catalogue.capturedAt)}</p><button className="button button--outline" disabled={busy} onClick={()=>action(async()=>{const next=await api("/api/admin/catalogue/refresh",{method:"POST",body:{}});catalogue.acceptCatalogue(next);if(next.live?.freshness!=="current")throw new Error("The supplier is unavailable; the last catalogue is still visible.");},"Supplier catalogue refreshed.")}><ArrowClockwise aria-hidden="true" /> Refresh supplier data</button></div><form onSubmit={saveSettings}><h3>Automatic order emails</h3><p className="connection-status">{settings?.notificationConfigured?"Connected to Formspree":"Not connected yet"}</p><p>Destination: {settings?.recipient??"alinojoumi8@gmail.com"}. Changes to the receiving email must also be made in your Formspree account.</p><label className="request-field"><span>Formspree form endpoint</span><input type="url" value={endpoint} onChange={e=>setEndpoint(e.target.value)} placeholder="https://formspree.io/f/yourform" /></label><button className="button button--gold" disabled={busy||!settings}>Save connection</button><p className="atelier-caption">Requests remain saved if an email fails. Pending alerts retry during site activity, or use Retry email on the request. Check <a className="inline-link" href="https://formspree.io/forms" target="_blank" rel="noreferrer">Formspree’s inbox, spam folder and allowance</a>. Provider acceptance does not guarantee inbox delivery.</p></form></section>
    </>}
  </main>;
}
function OrderEditor({order,busy,close,save,retry,draftDirty,onDirtyChange}) {
  const [form,setForm]=useState({status:order.status,notes:order.notes,tracking:order.tracking,quote:amount(order.quotedTotalCents),commission:amount(order.commissionReceivedCents),archived:order.archived});
  const [error,setError]=useState("");
  const [resendConfirmed,setResendConfirmed]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{ref.current?.focus();ref.current?.scrollIntoView?.({behavior:"smooth",block:"start"});},[]);
  function submit(event){
    event.preventDefault();
    if([form.quote,form.commission].some(value=>value!==""&&(!/^\d+(\.\d{1,2})?$/.test(value)||Number(value)>10000000))){setError("Enter non-negative USD amounts with at most two decimal places.");return;}
    setError("");save({revision:order.revision,status:form.status,notes:form.notes,tracking:form.tracking,archived:form.archived,quotedTotalCents:cents(form.quote),commissionReceivedCents:cents(form.commission)});
  }
  const field=(key,value)=>setForm(current=>({...current,[key]:value}));
  return <section className="atelier-order" ref={ref} tabIndex="-1" aria-label={"Manage "+order.reference}><header><div><p className="eyebrow">Request details</p><h2>{order.reference}</h2><p>{date(order.createdAt)} · revision {order.revision}</p></div><button className="icon-button" disabled={draftDirty} onClick={close} aria-label="Close order details"><X aria-hidden="true" /></button></header><div className="atelier-order-grid"><div><h3>{order.customer.name}</h3><a className="inline-link" href={"mailto:"+order.customer.email+"?subject="+encodeURIComponent("Your Future Atelier request "+order.reference)}>{order.customer.email}</a><p>{order.customer.city}, {order.customer.country} {order.customer.postal}</p><p className="pre-wrap">{order.customer.notes||"No customer notes."}</p><ul className="atelier-items">{order.lines.map(line=><li key={line.sku+":"+line.size}><img src={mediaUrl(line.image)} alt="" width="80" height="80" /><div><strong>{line.name}</strong><p>SKU {line.sku}{line.size?" · Size "+line.size:""} · Qty {line.quantity}</p><p>{formatUsd(line.unitPriceCents)} USD each</p></div></li>)}</ul><p>Item subtotal: <strong>{formatUsd(order.subtotalCents)} USD</strong><br />Expected commission (30%): {formatUsd(order.expectedCommissionCents)} USD</p><div className="atelier-email"><p>Email notification: <strong>{order.notification.status==="sent"?"Provider accepted · inbox unverified":label(order.notification.status)}</strong><br />{order.notification.sentAt?date(order.notification.sentAt):"No provider confirmation yet."}</p><p className="atelier-caption">Attempts: {order.notification.attempts}. Provider acceptance does not confirm inbox delivery.</p>{order.notification.status==="sent"&&<label className="atelier-checkbox"><input type="checkbox" checked={resendConfirmed} onChange={e=>setResendConfirmed(e.target.checked)} /> Send another owner alert even though the provider accepted the last one; a duplicate email may arrive.</label>}<button className="button button--outline" disabled={busy||draftDirty||order.archived||["cancelled","refunded"].includes(order.status)||(order.notification.status==="sent"&&!resendConfirmed)} onClick={()=>{setResendConfirmed(false);retry();}}>{order.notification.status==="sent"?"Resend owner alert":"Retry email notification"}</button></div></div><form onSubmit={submit}>{error&&<p className="form-errors" role="alert">{error}</p>}<div className="request-fields"><label className="request-field"><span>Order status</span><select aria-label="Order status" value={form.status} onChange={e=>field("status",e.target.value)}>{statuses.map(status=><option key={status} value={status}>{label(status)}</option>)}</select></label><label className="request-field"><span>Final quote total · USD</span><input inputMode="decimal" value={form.quote} onChange={e=>field("quote",e.target.value)} placeholder="Not quoted yet" /></label><label className="request-field"><span>Commission actually received · USD</span><input inputMode="decimal" value={form.commission} onChange={e=>field("commission",e.target.value)} placeholder="Not received yet" /></label><label className="request-field"><span>Carrier / tracking reference</span><input maxLength={240} value={form.tracking} onChange={e=>field("tracking",e.target.value)} /></label><label className="request-field request-field--wide"><span>Private fulfilment notes</span><textarea rows="5" maxLength={4000} value={form.notes} onChange={e=>field("notes",e.target.value)} placeholder="Supplier confirmation, delivery details and the next action. Never store payment credentials." /></label></div><label className="atelier-checkbox"><input type="checkbox" checked={form.archived} onChange={e=>field("archived",e.target.checked)} /> Archive this request (can be restored)</label><button className="button button--gold" disabled={busy||draftDirty}>Save request</button><p className="atelier-caption">Status changes are internal records. They do not collect payment, place a supplier order or send a customer email.</p><details><summary>Request history</summary><ol className="atelier-history">{order.history.map((event,index)=><li key={index}><small>{date(event.createdAt)}</small><p>{event.detail}</p></li>)}</ol></details></form></div><CustomerDraftEditor order={order} onDirtyChange={onDirtyChange} /></section>;
}
