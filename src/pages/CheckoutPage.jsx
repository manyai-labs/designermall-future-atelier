import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bag, CheckCircle, DownloadSimple, EnvelopeSimple } from "@phosphor-icons/react";
import { useCart } from "../cart/CartProvider";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { formatUsd } from "../catalogue/catalogue";
import { ProductStage } from "../components/ProductElements";
import { buildOrderRequest, requestEmailLink, validateRequest } from "../order";
import { api, clearRequestKey, requestKey } from "../commerce/api";
import store from "../data/store.json";

export function CheckoutPage() {
  const cart = useCart();
  const catalogue = useCatalogue();
  const [values, setValues] = useState({ name: "", email: "", country: "", city: "", postal: "", notes: "" });
  const [errors, setErrors] = useState({});
  const [review, setReview] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const [uncertainPayload, setUncertainPayload] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const errorRef = useRef(null);
  const reviewRef = useRef(null);
  const submitting = useRef(false);
  const honeypot = useRef(null);

  const hasStockIssue = cart.lines.some((line) => line.availabilityIssue);
  const currentCustomer = values;
  const currentItems = cart.lines.map((line) => ({
    sku: line.sku,
    size: line.size,
    quantity: line.quantity,
    unitPriceCents: line.product.usdCents,
  }));
  const canRecoverUncertain = Boolean(
    uncertainPayload &&
      JSON.stringify(uncertainPayload.customer) === JSON.stringify(currentCustomer) &&
      JSON.stringify(uncertainPayload.items) === JSON.stringify(currentItems),
  );
  const blockSubmit = hasStockIssue && !canRecoverUncertain;
  const request = buildOrderRequest(cart.lines, values, catalogue.capturedAt);
  const email = requestEmailLink(request);

  function submit(event) {
    event.preventDefault();
    const next = validateRequest(values);
    setErrors(next);
    if (Object.keys(next).length) queueMicrotask(() => errorRef.current?.focus());
    else {
      setReview(true);
      setFailure("");
      setUncertainPayload(null);
      queueMicrotask(() => reviewRef.current?.focus());
    }
  }

  async function send() {
    if (submitting.current || blockSubmit) return;
    submitting.current = true;
    setPending(true);
    setFailure("");
    const payload = canRecoverUncertain
      ? uncertainPayload
      : {
          customer: currentCustomer,
          website: honeypot.current?.value || "",
          items: currentItems,
        };
    try {
      const saved = await api("/api/orders", {
        method: "POST",
        headers: { "Idempotency-Key": await requestKey(payload) },
        body: payload,
      });
      if (saved.status !== "received" || !saved.reference) {
        throw new Error("We could not verify your reservation receipt. Please retry; the same reservation will not be duplicated.");
      }
      setReceipt(saved);
      setUncertainPayload(null);
      clearRequestKey();
      cart.clear();
      catalogue.refresh();
      queueMicrotask(() => reviewRef.current?.focus());
    } catch (error) {
      if (error.code === "catalogue_changed" && error.details?.catalogue) {
        setUncertainPayload(null);
        catalogue.acceptCatalogue(error.details.catalogue);
      } else if (!error.status || error.status >= 500) {
        setUncertainPayload(payload);
      }
      setFailure(error.message + (error.details?.issues?.length ? " " + error.details.issues.join(" ") : ""));
      queueMicrotask(() => errorRef.current?.focus());
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  function download(text, name) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (receipt) {
    return (
      <main id="main-content" className="checkout-empty request-receipt" tabIndex="-1">
        <div ref={reviewRef} tabIndex="-1">
          <CheckCircle className="receipt-icon" aria-hidden="true" weight="light" />
          <p className="eyebrow eyebrow--gold">Timepiece reserved</p>
          <h1>
            Held in our vault.
            <br />
            <em>Ready for confirmation.</em>
          </h1>
          <p>
            Your reservation has been saved and your selected on-hand timepiece has been held so no one else can claim
            it. We’ll contact you directly with insured delivery options, final total, and payment details.
          </p>
          <p className="receipt-reference">Request {receipt.reference}</p>
          <p>
            Timepiece subtotal: <strong>{formatUsd(receipt.subtotalCents)} USD</strong>
            <br />
            No payment collected yet · In-hand stock held pending confirmation.
          </p>
          <button
            className="button button--outline"
            onClick={() =>
              download(
                "FUTURE ATELIER — WATCH RESERVATION RECEIPT\n" +
                  receipt.reference +
                  "\nReceived: " +
                  receipt.receivedAt +
                  "\nTimepiece subtotal: " +
                  formatUsd(receipt.subtotalCents) +
                  " USD\nOn-hand stock held pending delivery & payment confirmation.\nContact: " +
                  store.email,
                "future-atelier-" + receipt.reference + ".txt",
              )
            }
          >
            <DownloadSimple aria-hidden="true" /> Save receipt
          </button>
          <Link className="button button--gold" to="/shop">
            Back to the watch collection
          </Link>
          <p className="muted-copy">
            Questions or want a quick wrist video? Email <a href={"mailto:" + store.email}>{store.email}</a> with your
            reservation number.
          </p>
        </div>
      </main>
    );
  }

  if (!cart.lines.length) {
    return (
      <main id="main-content" className="checkout-empty" tabIndex="-1">
        <Bag aria-hidden="true" />
        <h1>Your edit awaits.</h1>
        <p>Add a timepiece to your bag before submitting a reservation.</p>
        <Link className="button button--gold" to="/shop">
          Explore all 49 watches
        </Link>
      </main>
    );
  }

  return (
    <main id="main-content" className="checkout-page" tabIndex="-1">
      <header className="checkout-header">
        <p className="eyebrow eyebrow--gold">Direct reservation · Zero account required</p>
        <h1>
          Reserve your <em>timepiece.</em>
        </h1>
        <p>Hold your in-hand watch now. Confirm delivery, macro photos, and payment together before paying a cent.</p>
      </header>
      <div className="request-layout">
        <section className="request-panel">
          {!review ? (
            <>
              <p className="eyebrow">01 / Your details</p>
              <h2>Where should we ship your timepiece?</h2>
              <p>Tell us your delivery area so we can confirm insured shipping options. No account or card details required.</p>
              <form onSubmit={submit} noValidate>
                {Object.keys(errors).length > 0 && (
                  <div className="form-errors" role="alert" ref={errorRef} tabIndex="-1">
                    <strong>Check your details before continuing.</strong>
                    <ul>
                      {Object.entries(errors).map(([key, message]) => (
                        <li key={key}>
                          <a href={"#request-" + key}>{message}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="request-fields">
                  {[
                    { key: "name", label: "Your name", auto: "name", max: 120 },
                    { key: "email", label: "Email address", type: "email", auto: "email", max: 254 },
                    { key: "country", label: "Delivery country", auto: "country-name", max: 120 },
                    { key: "city", label: "City or region", auto: "address-level2", max: 120 },
                    { key: "postal", label: "Postal code (optional)", auto: "postal-code", max: 32 },
                  ].map((field) => (
                    <label className="request-field" key={field.key}>
                      <span id={"label-" + field.key}>{field.label}</span>
                      <input
                        aria-labelledby={"label-" + field.key}
                        id={"request-" + field.key}
                        name={field.key}
                        type={field.type ?? "text"}
                        autoComplete={field.auto}
                        maxLength={field.max}
                        required={field.key !== "postal"}
                        value={values[field.key]}
                        aria-invalid={!!errors[field.key]}
                        aria-describedby={errors[field.key] ? "error-" + field.key : undefined}
                        onChange={(e) => {
                          setValues({ ...values, [field.key]: e.target.value });
                          setErrors((current) => {
                            const next = { ...current };
                            delete next[field.key];
                            return next;
                          });
                        }}
                      />
                      {errors[field.key] && <small id={"error-" + field.key}>{errors[field.key]}</small>}
                    </label>
                  ))}
                  <label className="request-field request-field--wide">
                    <span>Wrist sizing, live video request, or notes (optional)</span>
                    <textarea
                      name="notes"
                      rows="3"
                      maxLength={800}
                      value={values.notes}
                      onChange={(e) => setValues({ ...values, notes: e.target.value })}
                      placeholder="Ask for a quick wrist video, box photo, bracelet link check, or delivery timing. Never include card details."
                    />
                  </label>
                </div>
                <p className="request-privacy">
                  Submitting shares these details with Future Atelier to hold your watch and arrange delivery. Saved securely
                  and emailed via Formspree. <Link to="/client-care#privacy">Privacy details</Link>.
                </p>
                <button className="button button--gold button--wide" type="submit">
                  Review reservation <ArrowRight aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <div ref={reviewRef} tabIndex="-1" aria-busy={pending}>
              <p className="eyebrow">02 / Review &amp; hold</p>
              <h2>
                A considered timepiece.
                <br />
                <em>Ready to hold.</em>
              </h2>
              <p>
                Submit here—no email app needed. Your watch will be held in our inventory immediately while we confirm
                insured shipping and payment options with you.
              </p>
              <dl className="request-contact">
                <div>
                  <dt>Contact</dt>
                  <dd>
                    {values.name}
                    <br />
                    {values.email}
                  </dd>
                </div>
                <div>
                  <dt>Delivery area</dt>
                  <dd>
                    {values.city}, {values.country}
                    {values.postal ? " · " + values.postal : ""}
                  </dd>
                </div>
                {values.notes && (
                  <div>
                    <dt>Your notes</dt>
                    <dd>{values.notes}</dd>
                  </div>
                )}
              </dl>
              <div className="bot-field" aria-hidden="true">
                <label>
                  Leave this field empty
                  <input ref={honeypot} name="website" tabIndex="-1" autoComplete="off" />
                </label>
              </div>
              {failure && (
                <div className="form-errors" role="alert" ref={errorRef} tabIndex="-1">
                  <strong>Your bag and details are still here.</strong>
                  <p>{failure}</p>
                  <p>If a connection failed, retrying this unchanged reservation is safe.</p>
                </div>
              )}
              {blockSubmit && (
                <p className="form-errors" role="alert">
                  Availability changed—open your bag and adjust or remove the reserved item before submitting.
                </p>
              )}
              <button className="button button--gold button--wide" disabled={pending || blockSubmit} onClick={send}>
                {pending ? "Holding your timepiece…" : failure ? "Retry reservation" : "Confirm & hold timepiece"}{" "}
                <ArrowRight aria-hidden="true" />
              </button>
              <p className="muted-copy">
                A reservation number appears only after your timepiece is saved and held in inventory. No payment is taken here.
              </p>
              <button className="text-button" disabled={pending} onClick={() => { setReview(false); setUncertainPayload(null); }}>
                <ArrowLeft aria-hidden="true" /> Edit my details
              </button>
              {failure && (
                <details className="request-fallback">
                  <summary>Prefer to contact us by email?</summary>
                  <p>Include your reservation details below so we can check your timepiece directly.</p>
                  <textarea aria-label="Email fallback request" readOnly rows="8" value={request} />
                  <a className="text-link" href={email.href}>
                    <EnvelopeSimple aria-hidden="true" />{" "}
                    {email.requiresPaste ? "Copy the details, then open email" : "Open email fallback"}
                  </a>
                </details>
              )}
            </div>
          )}
        </section>

        <aside className="request-summary" aria-labelledby="summary-title">
          <p className="eyebrow">The details matter</p>
          <h2 id="summary-title">Your selection</h2>
          {cart.lines.map(({ key, product, quantity, availabilityIssue }) => (
            <article className="request-summary__line" key={key}>
              <ProductStage product={product} />
              <div>
                <h3>{product.name}</h3>
                <p>
                  SKU {product.sku} · {product.specs.caseDisplay} · Qty {quantity}
                </p>
                <p>{formatUsd(product.usdCents * quantity)} USD</p>
                {availabilityIssue && <p className="stock-warning">Availability changed—please review.</p>}
              </div>
            </article>
          ))}
          <div className="request-subtotal">
            <span>Timepiece subtotal</span>
            <strong>{formatUsd(cart.totals.usdCents)} USD</strong>
          </div>
          <p>Insured shipping, taxes and any duties are confirmed separately before you pay.</p>
          <button className="text-button" disabled={pending} onClick={cart.open}>
            Edit your bag
          </button>
          <div className="request-notice">
            <strong>No card required today.</strong>
            <p>Submitting holds your on-hand watch while we confirm shipping, macro inspection, and payment with you.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
