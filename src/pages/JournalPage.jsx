import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Ruler, Scales } from "@phosphor-icons/react";
import { formatUsd } from "../catalogue/catalogue";
import { useCatalogue } from "../catalogue/LiveCatalogue";
import { ProductStage } from "../components/ProductElements";
import { UnavailablePage } from "./UnavailablePage";

export const stories = [
  {
    slug: "choosing-your-watch",
    title: "Choosing a watch that fits your wrist and life.",
    subtitle: "Comparing all 13 silhouettes from petite 32 mm jewelry cases to the 55 mm Conquest Automatic.",
    sku: "6161",
  },
  {
    slug: "wrist-sizing-and-care",
    title: "Wrist proportions, water ratings & everyday care.",
    subtitle: "What 3 ATM vs. 10 ATM actually means in real life, how case shape alters wear, and how to inspect before buying.",
    sku: "6150",
  },
];

export function JournalPage() {
  const { getProduct, silhouettes } = useCatalogue();
  const { slug } = useParams();
  const story = stories.find((s) => s.slug === slug);
  if (slug && !story) return <UnavailablePage title="We couldn’t find that journal entry." />;

  if (!slug) {
    return (
      <main id="main-content" tabIndex="-1">
        <header className="page-hero">
          <p className="eyebrow eyebrow--gold">Notes from the atelier</p>
          <h1>
            Clear horology
            <br />
            <em>buying notes.</em>
          </h1>
          <p>Plain-English sizing, water-resistance, and silhouette guides built around the exact 49 watches in our vault.</p>
        </header>
        <section className="journal-index guide-grid">
          {stories.map((s) => (
            <Link key={s.slug} className="guide-card" to={"/journal/" + s.slug}>
              <ProductStage product={getProduct(s.sku)} />
              <div>
                <p className="eyebrow">Horology guide · 3 min read</p>
                <h2>{s.title}</h2>
                <p>{s.subtitle}</p>
                <span className="text-link">
                  Read the guide <ArrowRight aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </section>
      </main>
    );
  }

  return (
    <main id="main-content" className="article-page" tabIndex="-1">
      <header>
        <Link className="text-link" to="/journal">
          <ArrowLeft aria-hidden="true" /> The journal
        </Link>
        <p className="eyebrow eyebrow--gold">Horology notes · Wave 01</p>
        <h1>{story.title}</h1>
        <p>{story.subtitle}</p>
      </header>

      <div className="article-lead">
        <ProductStage product={getProduct(story.sku)} priority />
        <div>
          <p className="eyebrow">{slug === "choosing-your-watch" ? "Find your proportions" : "Specs in plain English"}</p>
          <h2>{slug === "choosing-your-watch" ? "A photograph alone hides scale." : "Know what every rating means."}</h2>
          <p>
            {slug === "choosing-your-watch"
              ? "Our collection spans from the delicate 32 mm POSH Quinn to the sculptural 55 mm × 14 mm FERI Conquest Automatic. That is a 72% jump in diameter—invisible on an ordinary watch grid until you put them side-by-side."
              : "Most watch sites drop jargon like '3 ATM' or '10 ATM' without telling you whether you can wear the piece in the shower, pool, or rain. Here is what matters before you choose."}
          </p>
        </div>
      </div>

      <article className="article-body">
        {slug === "choosing-your-watch" ? (
          <>
            <h2>Compare all 13 silhouettes at a glance.</h2>
            <p>
              Every row below links directly to its lead reference where you can switch colourways, toggle styled ads vs.
              unedited macro photos, and test the watch on your own wrist circumference.
            </p>
            <div className="comparison-wrap" tabIndex="0" role="region" aria-label="13 watch silhouettes table">
              <table>
                <caption>Wave 01 — 13 Silhouettes (49 references) · USD</caption>
                <thead>
                  <tr>
                    <th scope="col">Silhouette</th>
                    <th scope="col">Brand</th>
                    <th scope="col">Case</th>
                    <th scope="col">Movement</th>
                    <th scope="col">Price (USD)</th>
                  </tr>
                </thead>
                <tbody>
                  {silhouettes.map((sil) => {
                    const lead = getProduct(sil.heroSku);
                    return (
                      <tr key={sil.slug}>
                        <th scope="row">
                          <Link to={"/product/" + lead.sku}>{sil.name}</Link>
                        </th>
                        <td>{sil.brand}</td>
                        <td>{lead.specs.caseDisplay}</td>
                        <td>{lead.specs.movement}</td>
                        <td>
                          {sil.minUsdCents === sil.maxUsdCents
                            ? formatUsd(sil.minUsdCents)
                            : `${formatUsd(sil.minUsdCents)} – ${formatUsd(sil.maxUsdCents)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <h2>Use our interactive sizing tools before reserving.</h2>
            <p>
              If you already own a 40 mm dress watch or 44 mm smartwatch, toggle our dashed benchmark ring inside the
              True-to-Wrist Visualizer on any watch page, or line up three references at 1:1 scale in the Comparer.
            </p>
            <div className="curated__duo-actions">
              <Link className="button button--gold" to="/compare">
                <Scales aria-hidden="true" /> Open 1:1 Scale Comparer
              </Link>
              <Link className="button button--outline" to="/matcher">
                <Ruler aria-hidden="true" /> Take the Watch Matcher
              </Link>
            </div>
          </>
        ) : (
          <>
            <h2>Water resistance translated into everyday life.</h2>
            <ul>
              <li>
                <strong>10 ATM (100 meters) — FERI Collector line:</strong> Built for handwashing, rain, showering, and
                recreational swimming (always ensure the crown is pushed/secured fully and rinse after saltwater).
              </li>
              <li>
                <strong>3 ATM (30 meters) — POSH Signature line:</strong> Splash and rain resistant for everyday dress
                wear—remove before showering, bathing, or swimming.
              </li>
              <li>
                <strong>Leather straps:</strong> Even on 10 ATM leather-strap pieces like Helios and Perces, keeping
                genuine leather out of water preserves stitching and grain far longer.
              </li>
            </ul>
            <h2>How case shape changes perceived size.</h2>
            <p>
              A rectangular or tonneau case (such as the 48 mm Mika or 49 × 57 mm Helios) wears taller along the forearm
              than a round case of the same width, while a dark dial (like the Black &amp; Gunmetal Conquest) reads
              visually more compact than a bright white mother-of-pearl dial.
            </p>
            <h2>Inspecting before paying on $2,000+ watches.</h2>
            <p>
              Because every watch is physically held in our inventory, you never have to gamble on stock renders. Ask us
              for a quick real-time box photo or wrist video of any FERI piece before completing payment.
            </p>
            <Link className="button button--gold" to="/shop">
              Explore all 49 watches
            </Link>
          </>
        )}
        <p className="article-source">
          Specifications reflect verified catalogue records. Where thickness or water rating is not published by the
          manufacturer, we state “Confirmed on request” rather than guessing.{" "}
          <Link to="/client-care#contact">Contact the atelier</Link>.
        </p>
      </article>
    </main>
  );
}
