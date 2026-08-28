import {
  ArrowCounterClockwise,
  GlobeHemisphereWest,
  LockKey,
  Package,
  SealCheck,
  Truck,
  Wallet,
} from "@phosphor-icons/react";

const trustItems = [
  {
    icon: SealCheck,
    title: "Expert authenticated",
    text: "Multi-point verification",
  },
  {
    icon: Truck,
    title: "Insured delivery",
    text: "Worldwide, door-to-door",
  },
  {
    icon: LockKey,
    title: "Encrypted payment",
    text: "Secure crypto checkout",
  },
  {
    icon: ArrowCounterClockwise,
    title: "Returns accepted",
    text: "14-day returns window",
  },
];

export function TrustRail() {
  return (
    <section className="trust-rail" aria-label="DesignerMall service promises">
      {trustItems.map(({ icon: Icon, title, text }) => (
        <article key={title} className="trust-rail__item">
          <Icon aria-hidden="true" weight="light" />
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

const steps = [
  {
    number: "01",
    icon: GlobeHemisphereWest,
    title: "Select",
    text: "Discover authenticated pieces from our private collection.",
  },
  {
    number: "02",
    icon: Wallet,
    title: "Pay securely",
    text: "Choose your preferred currency and review every detail.",
  },
  {
    number: "03",
    icon: Package,
    title: "Receive & enjoy",
    text: "Insured delivery, handled with confidence from atelier to door.",
  },
];

export function CryptoSteps() {
  return (
    <section className="crypto-section" aria-labelledby="crypto-title">
      <header className="section-heading section-heading--center">
        <p className="eyebrow">Private. Secure. Borderless.</p>
        <h2 id="crypto-title">Acquire with crypto</h2>
      </header>
      <div className="crypto-steps">
        {steps.map(({ number, icon: Icon, title, text }) => (
          <article key={number} className="crypto-step">
            <p className="crypto-step__number">{number}</p>
            <Icon aria-hidden="true" weight="light" />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="crypto-section__disclaimer">Demo checkout — no funds will be transferred.</p>
    </section>
  );
}
