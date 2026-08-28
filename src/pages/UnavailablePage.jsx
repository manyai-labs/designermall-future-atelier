import { ArrowLeft, Compass } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

export function UnavailablePage({ title = "This room is not open yet." }) {
  return (
    <main id="main-content" className="unavailable-page" tabIndex="-1">
      <Compass aria-hidden="true" weight="light" />
      <p className="eyebrow eyebrow--gold">Future Atelier</p>
      <h1>{title}</h1>
      <p>The collection remains intact. This destination belongs to a later prototype phase.</p>
      <Link className="button button--gold" to="/shop">
        <ArrowLeft aria-hidden="true" /> Return to the collection
      </Link>
    </main>
  );
}
