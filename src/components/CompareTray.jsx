import { ArrowRight, Scales, X } from "@phosphor-icons/react";
import { Link, useLocation } from "react-router-dom";
import { useCompare } from "../horology/CompareProvider";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { mediaUrl } from "../catalogue/media";

export function CompareTray() {
  const { skus, removeCompare, clearCompare } = useCompare();
  const { getProduct } = useCatalogue();
  const location = useLocation();

  const items = skus.map((sku) => getProduct(sku)).filter(Boolean);
  if (!items.length || location.pathname === "/compare" || location.pathname.startsWith("/atelier")) return null;

  return (
    <aside className="compare-tray" aria-label="Watch comparison tray">
      <div className="compare-tray__items">
        <span className="compare-tray__label">
          <Scales aria-hidden="true" /> Compare ({items.length}/3)
        </span>
        {items.map((p) => (
          <div className="compare-tray__chip" key={p.sku}>
            <img src={mediaUrl(p.images[0].replace("-1200.webp", "-480.webp"))} alt="" width="34" height="34" />
            <span>
              {p.silhouetteName} · {p.specs.caseMm ? `${p.specs.caseMm} mm` : p.sku}
            </span>
            <button
              type="button"
              onClick={() => removeCompare(p.sku)}
              aria-label={`Remove ${p.name} from compare`}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <div className="compare-tray__actions">
        <button type="button" className="text-button" onClick={clearCompare}>
          Clear
        </button>
        <Link className="button button--gold compare-tray__cta" to="/compare">
          Compare 1:1 <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
