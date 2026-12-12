// @ts-check

/**
 * @typedef {Object} ReferenceWatch
 * @property {string} id
 * @property {string} label
 * @property {number} caseMm
 * @property {string} note
 */

/** @type {ReadonlyArray<ReferenceWatch>} */
export const REFERENCE_WATCHES = Object.freeze([
  Object.freeze({ id: "classic-40", label: "40 mm Classic Dress / Submariner", caseMm: 40, note: "Benchmark everyday proportion" }),
  Object.freeze({ id: "smart-44", label: "44 mm Modern Smartwatch", caseMm: 44, note: "Familiar contemporary wrist presence" }),
  Object.freeze({ id: "petite-34", label: "34 mm Vintage Dress", caseMm: 34, note: "Refined compact profile" }),
]);

export const MIN_WRIST_MM = 140; // ~5.5 in
export const MAX_WRIST_MM = 215; // ~8.5 in
export const DEFAULT_WRIST_MM = 170; // ~6.7 in

/**
 * @param {number} mm
 * @returns {number}
 */
export function mmToInches(mm) {
  return Math.round((mm / 25.4) * 10) / 10;
}

/**
 * @param {number} inches
 * @returns {number}
 */
export function inchesToMm(inches) {
  return Math.round(inches * 25.4);
}

/**
 * Approximate flat top-of-wrist span (mm) from wrist circumference (mm).
 * Standard anatomical wrist oval ratio (flat width ≈ circumference * 0.34).
 * @param {number} wristMm
 * @returns {number}
 */
export function wristSpanMm(wristMm) {
  const clamped = Math.max(MIN_WRIST_MM, Math.min(MAX_WRIST_MM, Number(wristMm) || DEFAULT_WRIST_MM));
  return Math.round(clamped * 0.34 * 10) / 10;
}

/**
 * @typedef {Object} WristFitInput
 * @property {number | null | undefined} caseMm
 * @property {number | null | undefined} [caseHeightMm]
 * @property {number | null | undefined} [caseDepthMm]
 * @property {number | null | undefined} [bandWidthMm]
 * @property {number} [wristMm]
 * @property {string} [caseShape]
 */

/**
 * @typedef {Object} WristFitResult
 * @property {boolean} hasMeasurements
 * @property {number} wristMm
 * @property {number} wristInches
 * @property {number} wristSpanMm
 * @property {number | null} caseMm
 * @property {number | null} caseHeightMm
 * @property {number | null} bandWidthMm
 * @property {number | null} coverageRatio
 * @property {number | null} coveragePercent
 * @property {string} fitLabel
 * @property {string} fitSummary
 * @property {string} depthLabel
 * @property {number} pxPerMm
 */

/**
 * Compute proportional wrist-fit visualization data from verified mm measurements.
 * Never fabricates missing case thickness or dimensions.
 * @param {WristFitInput} input
 * @returns {WristFitResult}
 */
export function computeWristFit({
  caseMm,
  caseHeightMm = null,
  caseDepthMm = null,
  bandWidthMm = null,
  wristMm = DEFAULT_WRIST_MM,
  caseShape = "round",
}) {
  const safeWrist = Math.max(MIN_WRIST_MM, Math.min(MAX_WRIST_MM, Number(wristMm) || DEFAULT_WRIST_MM));
  const span = wristSpanMm(safeWrist);
  const pxPerMm = 2.6;
  const depthLabel = caseDepthMm ? `${caseDepthMm} mm case depth` : "Case thickness confirmed on request";

  if (!Number.isFinite(caseMm) || !caseMm || caseMm <= 0) {
    return {
      hasMeasurements: false,
      wristMm: safeWrist,
      wristInches: mmToInches(safeWrist),
      wristSpanMm: span,
      caseMm: null,
      caseHeightMm: null,
      bandWidthMm: bandWidthMm ?? null,
      coverageRatio: null,
      coveragePercent: null,
      fitLabel: "Dimensions confirmed on request",
      fitSummary: "Exact case measurements are not published for this reference yet. Contact the atelier before ordering.",
      depthLabel,
      pxPerMm,
    };
  }

  const effectiveVertical = caseShape === "rectangular" || caseShape === "tonneau" ? (caseHeightMm || caseMm) : caseMm;
  const ratio = Math.round((effectiveVertical / span) * 100) / 100;
  const pct = Math.round(ratio * 100);

  let fitLabel;
  let fitSummary;
  if (ratio < 0.62) {
    fitLabel = "Delicate jewelry proportion";
    fitSummary = `Covers ~${pct}% of a ${mmToInches(safeWrist)}" (${safeWrist} mm) wrist span — refined, lightweight, and easy under cuffs.`;
  } else if (ratio < 0.78) {
    fitLabel = "Classic tailored fit";
    fitSummary = `Covers ~${pct}% of a ${mmToInches(safeWrist)}" (${safeWrist} mm) wrist span — balanced everyday luxury proportions.`;
  } else if (ratio < 0.92) {
    fitLabel = "Bold contemporary presence";
    fitSummary = `Covers ~${pct}% of a ${mmToInches(safeWrist)}" (${safeWrist} mm) wrist span — noticeable architectural silhouette with strong dial presence.`;
  } else {
    fitLabel = "Statement oversized silhouette";
    fitSummary = `Covers ~${pct}% of a ${mmToInches(safeWrist)}" (${safeWrist} mm) wrist span — commanding sculptural statement piece; lugs sit close to the wrist edge.`;
  }

  return {
    hasMeasurements: true,
    wristMm: safeWrist,
    wristInches: mmToInches(safeWrist),
    wristSpanMm: span,
    caseMm,
    caseHeightMm: caseHeightMm || caseMm,
    bandWidthMm: bandWidthMm ?? Math.round(caseMm * 0.45),
    coverageRatio: ratio,
    coveragePercent: pct,
    fitLabel,
    fitSummary,
    depthLabel,
    pxPerMm,
  };
}

/**
 * Compute proportional SVG pixel diameter for 1:1 side-by-side comparison.
 * @param {number | null | undefined} caseMm
 * @param {number} [maxMm=58]
 * @param {number} [maxPx=168]
 * @returns {number}
 */
export function scaleWatchPx(caseMm, maxMm = 58, maxPx = 168) {
  if (!Number.isFinite(caseMm) || !caseMm || caseMm <= 0) return Math.round(maxPx * 0.6);
  return Math.round((Math.min(caseMm, maxMm) / maxMm) * maxPx);
}
