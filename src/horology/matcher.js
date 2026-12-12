// @ts-check

/**
 * @typedef {Object} MatcherPreferences
 * @property {"petite" | "average" | "large"} wristSize
 * @property {"everyday" | "dress" | "statement" | "gift-set"} occasion
 * @property {"any" | "gold" | "silver" | "rose" | "dark" | "two-tone"} tone
 * @property {"any" | "under-400" | "400-700" | "2000-plus"} budget
 */

/**
 * @typedef {Object} WatchMatchResult
 * @property {any} product
 * @property {number} score
 * @property {string[]} reasons
 */

/**
 * Deterministic Watch Matcher scoring engine over verified watch metadata.
 * Diversifies recommendations across distinct silhouettes so buyers see three genuinely distinct choices.
 * @param {ReadonlyArray<any>} products
 * @param {MatcherPreferences} prefs
 * @param {number} [limit=3]
 * @returns {WatchMatchResult[]}
 */
export function matchWatches(products, prefs, limit = 3) {
  const { wristSize = "average", occasion = "everyday", tone = "any", budget = "any" } = prefs || {};

  /** @type {WatchMatchResult[]} */
  const scored = products.map((product) => {
    let score = 0;
    /** @type {string[]} */
    const reasons = [];
    const caseMm = product.specs?.caseMm ?? 38;
    const usd = product.usdCents / 100;

    // 1. Budget fit (strongest filter weight)
    if (budget === "any") {
      score += 18;
    } else if (budget === "under-400" && usd < 400) {
      score += 36;
      reasons.push(`Priced at $${usd.toFixed(2)} USD within your under-$400 range`);
    } else if (budget === "400-700" && usd >= 400 && usd <= 700) {
      score += 36;
      reasons.push(`Sits neatly in the $400–$700 signature tier`);
    } else if (budget === "2000-plus" && usd >= 2000) {
      score += 36;
      reasons.push(`${product.brand} collector timepiece with ${product.specs?.movement || "precision"} craftsmanship`);
    } else {
      score -= 22;
    }

    // 2. Wrist-size proportion fit
    if (wristSize === "petite") {
      if (caseMm <= 36) {
        score += 30;
        reasons.push(`${caseMm} mm case fits petite wrists cleanly without lug overhang`);
      } else if (caseMm <= 38) {
        score += 18;
        reasons.push(`${caseMm} mm case wears gracefully with a slightly modern presence`);
      } else if (caseMm >= 48) {
        score -= 14;
      }
    } else if (wristSize === "average") {
      if (caseMm >= 35 && caseMm <= 48) {
        score += 26;
        reasons.push(`Balanced ${product.specs?.caseDisplay || caseMm + " mm"} proportions for an average wrist`);
      } else if (caseMm > 48) {
        score += 12;
        reasons.push(`Architectural ${product.specs?.caseDisplay} silhouette for bold presence`);
      } else {
        score += 14;
      }
    } else if (wristSize === "large") {
      if (caseMm >= 44) {
        score += 30;
        reasons.push(`Substantial ${product.specs?.caseDisplay || caseMm + " mm"} case balances a larger wrist effortlessly`);
      } else if (caseMm >= 38) {
        score += 14;
      } else {
        score -= 12;
      }
    }

    // 3. Occasion / style match
    if (occasion === "gift-set") {
      if (product.isSet) {
        score += 32;
        reasons.push("Complete watch & matching bracelet gift set ready for presentation");
      } else if (product.pairedSku) {
        score += 12;
      } else {
        score -= 8;
      }
    } else if (occasion === "statement") {
      if (product.style === "statement" || product.brand === "FERI") {
        score += 26;
        reasons.push(product.edit ? `${product.edit} — unmistakable visual signature` : "High-impact statement silhouette");
      } else if (product.style === "jewelry") {
        score += 14;
      }
    } else if (occasion === "dress") {
      if (product.style === "dress" || product.style === "jewelry") {
        score += 26;
        reasons.push(`${product.specs?.strapMaterial || "Refined finish"} tailored for evening and formal wear`);
      } else {
        score += 10;
      }
    } else if (occasion === "everyday") {
      if (product.style === "everyday" || product.specs?.atm === 10) {
        score += 24;
        reasons.push(
          product.specs?.atm === 10
            ? "10 ATM water resistance and durable construction built for daily wear"
            : "Versatile everyday silhouette with comfortable proportions",
        );
      } else {
        score += 10;
      }
    }

    // 4. Metal / colourway tone match
    if (tone === "any") {
      score += 8;
    } else if (product.metalTone === tone) {
      score += 22;
      reasons.push(`${product.variantLabel} matches your preferred finish`);
    } else if (tone === "gold" && product.metalTone === "two-tone") {
      score += 10;
    }

    // Slight tie-breaker for flagship campaign models and in-stock availability
    if (product.stock > 0) score += 6;
    if (product.campaignAd) score += 4;

    if (!reasons.length) {
      reasons.push(`${product.specs?.caseDisplay} · ${product.specs?.movement}`);
    }

    return { product, score, reasons: reasons.slice(0, 3) };
  });

  scored.sort((a, b) => b.score - a.score || b.product.usdCents - a.product.usdCents || a.product.sku.localeCompare(b.product.sku));

  // Pick top matches across distinct silhouettes first
  /** @type {WatchMatchResult[]} */
  const picked = [];
  const seenSilhouettes = new Set();
  for (const item of scored) {
    if (seenSilhouettes.has(item.product.silhouetteSlug)) continue;
    seenSilhouettes.add(item.product.silhouetteSlug);
    picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
}
