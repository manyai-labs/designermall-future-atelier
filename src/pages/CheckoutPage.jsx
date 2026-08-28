import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Coins,
  CurrencyCircleDollar,
  Diamond,
  LockKey,
  Package,
  ShieldCheck,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useCart } from "../cart/CartProvider";
import { PriceDisplay, ProductStage } from "../components/ProductElements";

const initialValues = {
  email: "",
  firstName: "",
  lastName: "",
  address: "",
  city: "",
  province: "",
  postal: "",
  country: "Canada",
};

export function validateDelivery(values) {
  const errors = {};
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (!values.firstName.trim()) errors.firstName = "Enter a first name.";
  if (!values.lastName.trim()) errors.lastName = "Enter a last name.";
  if (!values.address.trim()) errors.address = "Enter a delivery address.";
  if (!values.city.trim()) errors.city = "Enter a city.";
  if (!values.province.trim()) errors.province = "Enter a province or state.";
  if (!values.postal.trim()) errors.postal = "Enter a postal or ZIP code.";
  if (!values.country.trim()) errors.country = "Enter a country.";
  return errors;
}

function Field({ id, label, value, onChange, error, type = "text", autoComplete }) {
  return (
    <div className={`form-field ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <small id={`${id}-error`}>{error}</small>}
    </div>
  );
}

const paymentOptions = [
  { id: "EXIT", icon: Coins, label: "EXIT", note: "Primary atelier currency" },
  { id: "USDT", icon: CurrencyCircleDollar, label: "USDT", note: "Stable-value demo option" },
  { id: "ETH", icon: Diamond, label: "ETH", note: "Network quote simulated" },
];

export function CheckoutPage() {
  const cart = useCart();
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [currency, setCurrency] = useState("EXIT");
  const [confirmation, setConfirmation] = useState(null);
  const errorSummary = useRef(null);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!(name in current)) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function submitDelivery(event) {
    event.preventDefault();
    const nextErrors = validateDelivery(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      queueMicrotask(() => errorSummary.current?.focus());
      return;
    }
    setStep(2);
  }

  function confirmOrder() {
    setConfirmation({
      id: "DM-DEMO-0824",
      lines: cart.lines,
      totals: cart.totals,
      currency,
      name: values.firstName,
    });
    cart.clear();
    setStep(4);
  }

  if (step !== 4 && cart.lines.length === 0) {
    return (
      <main id="main-content" className="checkout-empty" tabIndex="-1">
        <Package aria-hidden="true" weight="light" />
        <p className="eyebrow eyebrow--gold">Demo checkout</p>
        <h1>Your private bag is empty.</h1>
        <p>Choose a piece before entering the secure review flow.</p>
        <Link className="button button--gold" to="/shop">Enter the collection</Link>
      </main>
    );
  }

  if (step === 4 && confirmation) {
    return (
      <main id="main-content" className="confirmation-page" tabIndex="-1">
        <CheckCircle aria-hidden="true" weight="thin" />
        <p className="eyebrow eyebrow--gold">Local confirmation</p>
        <h1>Your private edit is reserved, {confirmation.name}.</h1>
        <p>No order was created and no funds were transferred. This confirmation exists only in this browser session.</p>
        <div className="confirmation-card">
          <div><span>Demo reference</span><strong>{confirmation.id}</strong></div>
          <div><span>Selected currency</span><strong>{confirmation.currency}</strong></div>
          <div>
            <span>Prototype total</span>
            <PriceDisplay product={confirmation.lines[0].product} totals={confirmation.totals} compact />
          </div>
        </div>
        <Link className="button button--gold" to="/">Return to Future Atelier</Link>
      </main>
    );
  }

  return (
    <main id="main-content" className="checkout-page" tabIndex="-1">
      <header className="checkout-header">
        <p className="eyebrow eyebrow--gold">Secure review</p>
        <h1>Demo checkout</h1>
        <p><LockKey aria-hidden="true" /> No wallet connection. No funds transferred. No order created.</p>
        <ol className="checkout-steps" aria-label="Checkout progress">
          {["Delivery", "Currency", "Review"].map((label, index) => (
            <li key={label} className={step >= index + 1 ? "is-active" : ""} aria-current={step === index + 1 ? "step" : undefined}>
              <span>0{index + 1}</span>{label}
            </li>
          ))}
        </ol>
      </header>
      <div className="checkout-layout">
        <section className="checkout-panel" aria-live="polite">
          {step === 1 && (
            <form onSubmit={submitDelivery} noValidate>
              <header className="checkout-panel__heading">
                <p className="eyebrow">Step 01</p>
                <h2>Where should the atelier deliver?</h2>
                <p>Your details stay in memory and disappear when this prototype closes.</p>
              </header>
              {Object.keys(errors).length > 0 && (
                <div className="error-summary" role="alert" tabIndex="-1" ref={errorSummary}>
                  <h3>Review the highlighted details.</h3>
                  <ul>
                    {Object.entries(errors).map(([field, message]) => (
                      <li key={field}><a href={`#${field}`}>{message}</a></li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="checkout-form">
                <Field id="email" label="Email address" type="email" autoComplete="email" value={values.email} onChange={updateField} error={errors.email} />
                <div className="form-row">
                  <Field id="firstName" label="First name" autoComplete="given-name" value={values.firstName} onChange={updateField} error={errors.firstName} />
                  <Field id="lastName" label="Last name" autoComplete="family-name" value={values.lastName} onChange={updateField} error={errors.lastName} />
                </div>
                <Field id="address" label="Address" autoComplete="street-address" value={values.address} onChange={updateField} error={errors.address} />
                <div className="form-row form-row--three">
                  <Field id="city" label="City" autoComplete="address-level2" value={values.city} onChange={updateField} error={errors.city} />
                  <Field id="province" label="Province / State" autoComplete="address-level1" value={values.province} onChange={updateField} error={errors.province} />
                  <Field id="postal" label="Postal / ZIP" autoComplete="postal-code" value={values.postal} onChange={updateField} error={errors.postal} />
                </div>
                <Field id="country" label="Country" autoComplete="country-name" value={values.country} onChange={updateField} error={errors.country} />
              </div>
              <button className="button button--gold button--wide" type="submit">
                Continue to currency <ArrowRight aria-hidden="true" />
              </button>
            </form>
          )}

          {step === 2 && (
            <section>
              <header className="checkout-panel__heading">
                <p className="eyebrow">Step 02</p>
                <h2>Choose a demo currency.</h2>
                <p>Selection changes the review language only; no rate or wallet is requested.</p>
              </header>
              <fieldset className="payment-options">
                <legend className="sr-only">Payment currency</legend>
                {paymentOptions.map(({ id, icon: Icon, label, note }) => (
                  <label key={id} className={currency === id ? "is-selected" : ""}>
                    <input type="radio" name="currency" value={id} checked={currency === id} onChange={() => setCurrency(id)} />
                    <Icon aria-hidden="true" weight="light" />
                    <span><strong>{label}</strong><small>{note}</small></span>
                    <i aria-hidden="true" />
                  </label>
                ))}
              </fieldset>
              <div className="checkout-actions">
                <button className="button button--outline" type="button" onClick={() => setStep(1)}><ArrowLeft aria-hidden="true" /> Back</button>
                <button className="button button--gold" type="button" onClick={() => setStep(3)}>Review selection <ArrowRight aria-hidden="true" /></button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section>
              <header className="checkout-panel__heading">
                <p className="eyebrow">Step 03</p>
                <h2>Review before the demo confirmation.</h2>
                <p>This is the final local step. It will clear the bag but create nothing externally.</p>
              </header>
              <dl className="review-details">
                <div><dt>Private client</dt><dd>{values.firstName} {values.lastName}<br />{values.email}</dd></div>
                <div><dt>Delivery</dt><dd>{values.address}<br />{values.city}, {values.province} {values.postal}<br />{values.country}</dd></div>
                <div><dt>Demo currency</dt><dd>{currency}</dd></div>
              </dl>
              <div className="review-assurance">
                <ShieldCheck aria-hidden="true" weight="light" />
                <p><strong>Nothing leaves this prototype.</strong><br />No blockchain request, inventory hold, email, or production order will be made.</p>
              </div>
              <div className="checkout-actions">
                <button className="button button--outline" type="button" onClick={() => setStep(2)}><ArrowLeft aria-hidden="true" /> Back</button>
                <button className="button button--gold" type="button" onClick={confirmOrder}>Place demo order <CheckCircle aria-hidden="true" /></button>
              </div>
            </section>
          )}
        </section>

        <aside className="order-summary" aria-labelledby="order-summary-title">
          <header>
            <p className="eyebrow">Your edit</p>
            <h2 id="order-summary-title">{cart.count} {cart.count === 1 ? "piece" : "pieces"}</h2>
          </header>
          <div className="order-summary__lines">
            {cart.lines.map(({ product, quantity }) => (
              <article key={product.sku}>
                <ProductStage product={product} tone="pearl" />
                <div>
                  <p className="eyebrow">{product.brand} · {product.sku}</p>
                  <h3>{product.name}</h3>
                  <span>Quantity {quantity}</span>
                  <PriceDisplay
                    product={product}
                    totals={{
                      exitTenThousandths: product.exitTenThousandths * quantity,
                      usdCents: product.usdCents * quantity,
                    }}
                    compact
                  />
                </div>
              </article>
            ))}
          </div>
          <footer>
            <span>Prototype subtotal</span>
            <PriceDisplay product={cart.lines[0].product} totals={cart.totals} compact />
            <p>Approximate USD values use the captured prototype snapshot, not a live rate.</p>
          </footer>
        </aside>
      </div>
    </main>
  );
}
