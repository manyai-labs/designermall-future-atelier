import { useEffect, useRef, useState } from "react";
import { api } from "../commerce/api";
import { createCustomerDraft, draftMailto } from "../commerce/customerDrafts";

export function CustomerDraftEditor({ order, onDirtyChange }) {
  const [drafts, setDrafts] = useState(null);
  const [kind, setKind] = useState("quote");
  const kindRef = useRef("quote");
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api(`/api/admin/orders/${order.id}/drafts`, { signal: controller.signal }).then(result => {
      const activeKind = kindRef.current;
      setDrafts(result.drafts);
      setDraft(result.drafts.find(item => item.kind === activeKind) || createCustomerDraft(order, activeKind));
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [order]);
  useEffect(() => { onDirtyChange(dirty || busy); }, [dirty, busy, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function choose(next) {
    kindRef.current = next;
    setKind(next); setDraft(drafts.find(item => item.kind === next) || createCustomerDraft(order, next));
    setReviewed(false); setError(""); setNotice("");
  }
  function edit(key, value) {
    setDraft(current => ({ ...current, [key]: value })); setDirty(true); setReviewed(false); setNotice("");
  }
  async function save(event) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api(`/api/admin/orders/${order.id}/drafts`, { method: "POST", body: { ...draft, orderRevision: order.revision } });
      setDrafts(result.drafts); setDraft(result.drafts.find(item => item.kind === kind)); setDirty(false);
      setNotice("Draft saved privately. No customer email has been sent.");
    } catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(`To: ${order.customer.email}\nSubject: ${draft.subject}\n\n${draft.body}`); setNotice("Draft copied. Review it in your email app before sending."); }
    catch { setError("Copy is unavailable. Select and copy the subject and message below."); }
  }
  const missing = draft && /\[[^\]]+\]/.test(draft.body);
  const stale = draft && draft.orderRevision !== order.revision;
  return <section className="customer-drafts" aria-label="Customer email drafts">
    <p className="eyebrow">Customer correspondence</p><h3>Prepare the next message.</h3>
    <p>Save a quote or shipping update here, then review it in your email app. Sending remains your choice.</p>
    {error && <p className="form-errors" role="alert">{error}</p>}
    {notice && <p className="atelier-notice" role="status">{notice}</p>}
    {!draft ? <p role="status">{error ? "Drafts could not be loaded. Close and reopen this request to retry." : "Loading drafts…"}</p> : <form onSubmit={save}>
      <label className="request-field"><span>Message type</span><select value={kind} disabled={dirty || busy} onChange={e => choose(e.target.value)}><option value="quote">Final quote</option><option value="shipping">Shipping update</option></select></label>
      {dirty && <p className="atelier-caption">Save your changes before switching message types or closing this request.</p>}
      <p>To: {order.customer.email}</p>
      {stale && <p className="atelier-notice">The order has changed since this draft was saved. Check its total, products and tracking against the current request, then save the reviewed draft.</p>}
      <label className="request-field"><span>Email subject</span><input disabled={busy} required maxLength={200} value={draft.subject} onChange={e => edit("subject", e.target.value)} /></label>
      <label className="request-field"><span>Customer message</span><textarea disabled={busy} required rows={18} maxLength={12000} value={draft.body} onChange={e => edit("body", e.target.value)} /></label>
      {missing && <p className="atelier-caption">Complete the bracketed details before opening the email draft.</p>}
      <div className="atelier-actions"><button className="button button--gold" disabled={busy}>Save draft</button><button type="button" className="button button--outline" onClick={copy}>Copy draft</button></div>
      <label className="atelier-checkbox"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> I have checked the customer, total, delivery and applicable terms.</label>
      {reviewed && !missing && !dirty && !stale && draft.revision > 0 && <a className="button button--outline" href={draftMailto(order.customer.email, draft)}>Open in email app</a>}
      <p className="atelier-caption">Internal notes and commission are excluded from generated drafts. Saving or opening a draft does not mark the order paid or shipped.</p>
    </form>}
  </section>;
}
