import {
  Bag,
  ChatCircleText,
  CurrencyDollar,
  Eye,
  ListChecks,
  Ruler,
  SealCheck,
} from "@phosphor-icons/react";

const trust = [
  [SealCheck, "In-hand authentic stock", "Every watch is physically held and ready to ship direct"],
  [CurrencyDollar, "Exact USD catalogue pricing", "Zero product markup — no EXIT crypto conversion guesswork"],
  [Ruler, "True-to-wrist sizing", "Interactive mm visualizer & 1:1 scale comparer on every reference"],
  [Eye, "Campaign ad + raw macro", "Toggle between styled studio ads and untouched detail photos"],
];

export function TrustRail() {
  return (
    <section className="trust-rail" aria-label="Buying with Future Atelier">
      {trust.map(([Icon, title, text]) => (
        <article className="trust-rail__item" key={title}>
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

export function OrderSteps() {
  const steps = [
    [
      Bag,
      "Size, compare & select",
      "Preview real millimeter wrist coverage, switch finishes live, and add your timepiece with zero account creation.",
    ],
    [
      ListChecks,
      "Reserve & hold stock instantly",
      "Submitting your reservation atomically holds the in-hand piece in our inventory so nobody else can claim it.",
    ],
    [
      ChatCircleText,
      "Confirm & ship direct",
      "We confirm insured delivery, optional live box/wrist macro video on $2k+ pieces, and payment terms before you pay.",
    ],
  ];
  return (
    <section className="crypto-section" id="how-to-order" aria-labelledby="order-title">
      <header className="section-heading section-heading--center">
        <p className="eyebrow">Direct from private inventory</p>
        <h2 id="order-title">High-trust watch buying, without the friction.</h2>
      </header>
      <div className="crypto-steps">
        {steps.map(([Icon, title, text], i) => (
          <article key={title} className="crypto-step">
            <p className="crypto-step__number">0{i + 1}</p>
            <Icon aria-hidden="true" weight="light" />
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="crypto-section__disclaimer">
        No card details collected on this site. Submitting a reservation holds on-hand inventory while we finalize insured delivery and payment with you personally.
      </p>
    </section>
  );
}
