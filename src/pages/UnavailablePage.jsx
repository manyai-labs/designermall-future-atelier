import { Link } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
export function UnavailablePage({title="This page is outside the current edit."}) {
  return <main id="main-content" className="unavailable-page" tabIndex="-1"><p className="eyebrow">A different direction</p><h1>{title}</h1><p>Explore the current watches and shoes collection, or contact us if you need a hand finding something.</p><Link className="button button--gold" to="/shop"><ArrowLeft aria-hidden="true" /> Back to the collection</Link><Link className="text-link" to="/client-care">Contact the atelier</Link></main>;
}
