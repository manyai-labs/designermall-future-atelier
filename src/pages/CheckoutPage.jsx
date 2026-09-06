import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bag, DownloadSimple, CheckCircle, EnvelopeSimple } from "@phosphor-icons/react";
import { useCart } from "../cart/CartProvider";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { formatUsd } from "../catalogue/catalogue";
import { ProductStage } from "../components/ProductElements";
import { buildOrderRequest, requestEmailLink, validateRequest } from "../order";
import { api, requestKey, clearRequestKey } from "../commerce/api";
import store from "../data/store.json";

export function CheckoutPage() {
  const cart = useCart(), catalogue = useCatalogue();
  const [values,setValues] = useState({name:"",email:"",country:"",city:"",postal:"",notes:""});
  const [errors,setErrors] = useState({}), [review,setReview] = useState(false);
  const [pending,setPending] = useState(false), [failure,setFailure] = useState(""), [receipt,setReceipt] = useState(null);
  const errorRef = useRef(null), reviewRef = useRef(null), submitting = useRef(false), honeypot = useRef(null);
  const hasStockIssue = cart.lines.some(line => line.availabilityIssue);
  const request = buildOrderRequest(cart.lines, values, catalogue.capturedAt), email = requestEmailLink(request);
  function submit(event) {
    event.preventDefault(); const next=validateRequest(values); setErrors(next);
    if(Object.keys(next).length) queueMicrotask(()=>errorRef.current?.focus());
    else { setReview(true); setFailure(""); queueMicrotask(()=>reviewRef.current?.focus()); }
  }
  async function send() {
    if(submitting.current || hasStockIssue) return;
    submitting.current=true; setPending(true); setFailure("");
    try {
      const payload = {customer: values, website: honeypot.current?.value || "", items: cart.lines.map(line => ({sku:line.sku,size:line.size,quantity:line.quantity,unitPriceCents:line.product.usdCents}))};
      const saved = await api("/api/orders", {method:"POST", headers:{"Idempotency-Key":await requestKey(payload)}, body:payload});
      if(saved.status !== "received" || !saved.reference) throw new Error("We could not verify your receipt. Please retry; the same request will not be duplicated.");
      setReceipt(saved); clearRequestKey(); cart.clear();
      queueMicrotask(()=>reviewRef.current?.focus());
    } catch(error) {
      if(error.code === "catalogue_changed") catalogue.acceptCatalogue(error.details.catalogue);
      setFailure(error.message + (error.details?.issues?.length ? " " + error.details.issues.join(" ") : ""));
      queueMicrotask(()=>errorRef.current?.focus());
    } finally { submitting.current=false; setPending(false); }
  }
  function download(text, name) {
    const url=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a"); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(receipt) return <main id="main-content" className="checkout-empty request-receipt" tabIndex="-1">
    <div ref={reviewRef} tabIndex="-1"><CheckCircle className="receipt-icon" aria-hidden="true" weight="light" /><p className="eyebrow eyebrow--gold">Safely received</p><h1>Your edit.<br /><em>Our next conversation.</em></h1>
    <p>Your request has been saved. We’ll contact you to confirm stock, delivery, final costs and payment details.</p><p className="receipt-reference">Request {receipt.reference}</p>
    <p>Item subtotal: <strong>{formatUsd(receipt.subtotalCents)} USD</strong><br />No payment taken. Stock is not reserved.</p>
    <button className="button button--outline" onClick={()=>download("FUTURE ATELIER — REQUEST RECEIPT\n"+receipt.reference+"\nReceived: "+receipt.receivedAt+"\nItem subtotal: "+formatUsd(receipt.subtotalCents)+" USD\nAwaiting stock, delivery and payment confirmation.\nContact: "+store.email,"future-atelier-"+receipt.reference+".txt")}><DownloadSimple aria-hidden="true" /> Save receipt</button>
    <Link className="button button--gold" to="/shop">Back to the collection</Link><p className="muted-copy">Questions? Email <a href={"mailto:"+store.email}>{store.email}</a> with your request number.</p></div></main>;
  if(!cart.lines.length) return <main id="main-content" className="checkout-empty" tabIndex="-1"><Bag aria-hidden="true" /><h1>Your edit awaits.</h1><p>Add a piece to your bag before requesting an order.</p><Link className="button button--gold" to="/shop">Explore the collection</Link></main>;
  return <main id="main-content" className="checkout-page" tabIndex="-1"><header className="checkout-header"><p className="eyebrow eyebrow--gold">Your selection, personally handled</p><h1>Make it <em>yours.</em></h1><p>Request first. Confirm together. Pay only when you’re ready.</p></header>
    <div className="request-layout"><section className="request-panel">
      {!review ? <><p className="eyebrow">01 / Your details</p><h2>Where would you like it to go?</h2><p>Tell us your delivery area so we can confirm the options. No account or card details required.</p>
        <form onSubmit={submit} noValidate>{Object.keys(errors).length>0&&<div className="form-errors" role="alert" ref={errorRef} tabIndex="-1"><strong>Check your details before continuing.</strong><ul>{Object.entries(errors).map(([key,message])=><li key={key}><a href={"#request-"+key}>{message}</a></li>)}</ul></div>}
          <div className="request-fields">{[{key:"name",label:"Your name",auto:"name",max:120},{key:"email",label:"Email address",type:"email",auto:"email",max:254},{key:"country",label:"Delivery country",auto:"country-name",max:120},{key:"city",label:"City or region",auto:"address-level2",max:120},{key:"postal",label:"Postal code (optional)",auto:"postal-code",max:32}].map(field=><label className="request-field" key={field.key}><span id={"label-"+field.key}>{field.label}</span><input aria-labelledby={"label-"+field.key} id={"request-"+field.key} name={field.key} type={field.type??"text"} autoComplete={field.auto} maxLength={field.max} required={field.key!=="postal"} value={values[field.key]} aria-invalid={!!errors[field.key]} aria-describedby={errors[field.key]?"error-"+field.key:undefined} onChange={e=>{setValues({...values,[field.key]:e.target.value});setErrors(current=>{const next={...current};delete next[field.key];return next;});}} />{errors[field.key]&&<small id={"error-"+field.key}>{errors[field.key]}</small>}</label>)}
          <label className="request-field request-field--wide"><span>Fit questions or special requests (optional)</span><textarea name="notes" rows="3" maxLength={800} value={values.notes} onChange={e=>setValues({...values,notes:e.target.value})} placeholder="Ask about sizing, delivery or a product detail. Please do not include payment information." /></label></div>
          <p className="request-privacy">Submitting shares these details with Future Atelier to handle your request. They are saved securely and sent to our inbox through Formspree. <Link to="/client-care#privacy">Privacy details</Link>.</p><button className="button button--gold button--wide" type="submit">Review order request <ArrowRight aria-hidden="true" /></button>
        </form></> : <div ref={reviewRef} tabIndex="-1" aria-busy={pending}><p className="eyebrow">02 / Review & submit</p><h2>A considered choice.<br /><em>Ready when you are.</em></h2><p>Submit here—no email app needed. We’ll confirm availability, the full cost, delivery and payment options with you.</p>
          <dl className="request-contact"><div><dt>Contact</dt><dd>{values.name}<br />{values.email}</dd></div><div><dt>Delivery area</dt><dd>{values.city}, {values.country}{values.postal ? " · "+values.postal : ""}</dd></div>{values.notes&&<div><dt>Your notes</dt><dd>{values.notes}</dd></div>}</dl>
          <div className="bot-field" aria-hidden="true"><label>Leave this field empty<input ref={honeypot} name="website" tabIndex="-1" autoComplete="off" /></label></div>
          {failure&&<div className="form-errors" role="alert" ref={errorRef} tabIndex="-1"><strong>Your bag and details are still here.</strong><p>{failure}</p><p>If a connection failed, retrying this unchanged request is safe.</p></div>}
          {hasStockIssue&&<p className="form-errors" role="alert">Availability has changed. Open your bag and reduce or remove the affected items before submitting.</p>}
          <button className="button button--gold button--wide" disabled={pending||hasStockIssue} onClick={send}>{pending ? "Saving your request…" : failure ? "Retry order request" : "Submit order request"} <ArrowRight aria-hidden="true" /></button>
          <p className="muted-copy">A receipt number appears only after your request is saved. This is not a payment or stock reservation.</p>
          <button className="text-button" disabled={pending} onClick={()=>setReview(false)}><ArrowLeft aria-hidden="true" /> Edit my details</button>
          {failure&&<details className="request-fallback"><summary>Prefer to contact us by email?</summary><p>Include your request details below. If you retried after a connection issue, mention that so we can check for an existing request.</p><textarea aria-label="Email fallback request" readOnly rows="8" value={request} /><a className="text-link" href={email.href}><EnvelopeSimple aria-hidden="true" /> {email.requiresPaste?"Copy the details, then open email":"Open email fallback"}</a></details>}
        </div>}
    </section><aside className="request-summary" aria-labelledby="summary-title"><p className="eyebrow">The details matter</p><h2 id="summary-title">Your selection</h2>{cart.lines.map(({key,product,size,quantity,availabilityIssue})=><article className="request-summary__line" key={key}><ProductStage product={product} /><div><h3>{product.name}</h3><p>{size ? "Size "+size+" · " : ""}Qty {quantity}</p><p>{formatUsd(product.usdCents*quantity)} USD</p>{availabilityIssue&&<p className="stock-warning">Availability changed—please review.</p>}</div></article>)}<div className="request-subtotal"><span>Item subtotal</span><strong>{formatUsd(cart.totals.usdCents)} USD</strong></div><p>Delivery, taxes and any duties are not included. Final costs, stock and return terms are confirmed before payment.</p><button className="text-button" disabled={pending} onClick={cart.open}>Edit your bag</button><div className="request-notice"><strong>No payment is collected here.</strong><p>This request does not reserve stock or create a confirmed order.</p></div></aside></div>
  </main>;
}
