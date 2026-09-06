import { SealCheck, CurrencyDollar, NotePencil, EnvelopeSimple, Bag, ListChecks, ChatCircleText } from "@phosphor-icons/react";
const trust = [
  [SealCheck, "Independent reseller", "An approved DesignerMall partner"],
  [CurrencyDollar, "Considered pricing", "Supplier catalogue prices in USD"],
  [NotePencil, "Confirmed before payment", "Stock, delivery and final total"],
  [EnvelopeSimple, "A human conversation", "Personal assistance by email"],
];
export function TrustRail() {
  return <section className="trust-rail" aria-label="Shopping with Future Atelier">{trust.map(([Icon,title,text]) => <article className="trust-rail__item" key={title}><Icon aria-hidden="true" weight="light" /><div><h2>{title}</h2><p>{text}</p></div></article>)}</section>;
}
export function OrderSteps() {
  const steps = [[Bag,"Make your edit","Choose your pieces and sizes. Your bag stays on this device."],[ListChecks,"Send your request","Review your selection and submit it here. We receive your request automatically."],[ChatCircleText,"Confirm together","We confirm stock, delivery, taxes and payment details before you decide."]];
  return <section className="crypto-section" id="how-to-order" aria-labelledby="order-title"><header className="section-heading section-heading--center"><p className="eyebrow">Thoughtful from the first step</p><h2 id="order-title">A more personal way to shop.</h2></header><div className="crypto-steps">{steps.map(([Icon,title,text],i) => <article key={title} className="crypto-step"><p className="crypto-step__number">0{i+1}</p><Icon aria-hidden="true" weight="light" /><div><h3>{title}</h3><p>{text}</p></div></article>)}</div><p className="crypto-section__disclaimer">An order request is not a purchase or reservation. No payment is collected on this website.</p></section>;
}
