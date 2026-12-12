import { useState } from "react";
import { Ruler } from "@phosphor-icons/react";
import {
  computeWristFit,
  DEFAULT_WRIST_MM,
  MAX_WRIST_MM,
  MIN_WRIST_MM,
  mmToInches,
  REFERENCE_WATCHES,
} from "../horology/sizing";

const PRESETS = [
  { label: 'Petite · 5.9"', mm: 150 },
  { label: 'Average · 6.7"', mm: 170 },
  { label: 'Large · 7.7"', mm: 196 },
];

function handInkForHex(hex = "#23252a") {
  const clean = String(hex).replace("#", "");
  if (clean.length !== 6) return "#fffefa";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? "#111214" : "#fffefa";
}

export function WristFitVisualizer({ product }) {
  const [wristMm, setWristMm] = useState(DEFAULT_WRIST_MM);
  const [refId, setRefId] = useState("classic-40");

  const fit = computeWristFit({
    caseMm: product.specs.caseMm,
    caseHeightMm: product.specs.caseHeightMm,
    caseDepthMm: product.specs.caseDepthMm,
    bandWidthMm: product.specs.bandWidthMm,
    wristMm,
    caseShape: product.caseShape,
  });

  const reference = REFERENCE_WATCHES.find((r) => r.id === refId) || null;
  const cx = 160;
  const cy = 110;
  const px = fit.pxPerMm;
  const wristHeightPx = Math.round(fit.wristSpanMm * px);
  const caseW = Math.round((fit.caseMm || 38) * px);
  const caseH = Math.round((fit.caseHeightMm || fit.caseMm || 38) * px);
  const bandW = Math.round((fit.bandWidthMm || 18) * px);
  const refPx = reference ? Math.round(reference.caseMm * px) : 0;

  return (
    <section className="wrist-fit" aria-labelledby="wrist-fit-heading">
      <header className="wrist-fit__header">
        <div>
          <p className="eyebrow eyebrow--gold">
            <Ruler aria-hidden="true" /> True-to-wrist proportion
          </p>
          <h2 id="wrist-fit-heading">See how {product.specs.caseDisplay} wears on your wrist.</h2>
        </div>
        <span className="wrist-fit__badge">{fit.fitLabel}</span>
      </header>

      {!fit.hasMeasurements ? (
        <p className="wrist-fit__summary">{fit.fitSummary}</p>
      ) : (
        <div className="wrist-fit__grid">
          <div className="wrist-fit__stage">
            <svg
              viewBox="0 0 320 220"
              role="img"
              aria-label={`Proportional wrist diagram comparing ${product.name} (${product.specs.caseDisplay}) on a ${fit.wristInches}-inch wrist`}
              className="wrist-fit__svg"
            >
              {/* Calibrated wrist silhouette */}
              <rect
                x="14"
                y={cy - wristHeightPx / 2}
                width="292"
                height={wristHeightPx}
                rx={wristHeightPx / 2.2}
                fill="#1f2124"
                stroke="rgba(208,173,107,0.3)"
                strokeWidth="1.2"
              />
              {/* Subtle wrist measurement guide lines */}
              <line x1="28" y1={cy - wristHeightPx / 2} x2="28" y2={cy + wristHeightPx / 2} stroke="rgba(208,173,107,0.55)" strokeDasharray="3 3" />
              <text x="36" y={cy - wristHeightPx / 2 + 14} fill="#a9a49a" fontSize="9.5" fontFamily="Manrope, sans-serif">
                ~{fit.wristSpanMm} mm top span
              </text>

              {/* Watch strap / bracelet */}
              <rect
                x={cx - bandW / 2}
                y={Math.max(8, cy - wristHeightPx / 2 - 4)}
                width={bandW}
                height={Math.min(204, wristHeightPx + 8)}
                rx="4"
                fill="#2b2e33"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1"
              />

              {/* Watch case silhouette scaled 1:1 */}
              {product.caseShape === "rectangular" || product.caseShape === "tonneau" ? (
                <rect
                  x={cx - caseW / 2}
                  y={cy - caseH / 2}
                  width={caseW}
                  height={caseH}
                  rx={product.caseShape === "tonneau" ? Math.round(caseW * 0.24) : 10}
                  fill={product.swatchHex || "#23252a"}
                  stroke="#d0ad6b"
                  strokeWidth="2.2"
                />
              ) : (
                <circle
                  cx={cx}
                  cy={cy}
                  r={caseW / 2}
                  fill={product.swatchHex || "#23252a"}
                  stroke="#d0ad6b"
                  strokeWidth="2.2"
                />
              )}
              {/* Optional dashed reference ring drawn above the case so smaller 40/44 mm benchmarks remain visible over 55 mm dials */}
              {reference && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={refPx / 2}
                  fill="none"
                  stroke="rgba(255,254,250,0.68)"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
              )}
              <circle cx={cx} cy={cy} r="2.5" fill="#d0ad6b" />
              <line x1={cx} y1={cy} x2={cx - caseW * 0.18} y2={cy - caseH * 0.16} stroke={handInkForHex(product.swatchHex)} strokeWidth="1.8" strokeLinecap="round" />
              <line x1={cx} y1={cy} x2={cx + caseW * 0.24} y2={cy - caseH * 0.14} stroke={handInkForHex(product.swatchHex)} strokeWidth="1.5" strokeLinecap="round" />

              {/* Case label */}
              <text x={cx} y="208" textAnchor="middle" fill="#d0ad6b" fontSize="10.5" fontWeight="600" fontFamily="Manrope, sans-serif">
                {product.specs.caseDisplay} ({fit.coveragePercent}% wrist coverage)
              </text>
            </svg>
          </div>

          <div className="wrist-fit__controls">
            <label className="wrist-fit__slider-label" htmlFor="wrist-size-slider">
              <span>Your wrist circumference</span>
              <strong>
                {mmToInches(wristMm)}&quot; ({wristMm} mm)
              </strong>
            </label>
            <input
              id="wrist-size-slider"
              className="wrist-fit__slider"
              type="range"
              min={MIN_WRIST_MM}
              max={MAX_WRIST_MM}
              step="1"
              value={wristMm}
              onChange={(e) => setWristMm(Number(e.target.value))}
            />

            <div className="wrist-fit__presets" role="group" aria-label="Wrist size presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.mm}
                  type="button"
                  className={wristMm === preset.mm ? "pill-btn is-active" : "pill-btn"}
                  onClick={() => setWristMm(preset.mm)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="wrist-fit__refs">
              <span className="eyebrow">Reference overlay (dashed ring)</span>
              <div className="wrist-fit__presets" role="group" aria-label="Reference watch comparison">
                <button
                  type="button"
                  className={refId === "none" ? "pill-btn is-active" : "pill-btn"}
                  onClick={() => setRefId("none")}
                >
                  Off
                </button>
                {REFERENCE_WATCHES.map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    className={refId === ref.id ? "pill-btn is-active" : "pill-btn"}
                    onClick={() => setRefId(ref.id)}
                  >
                    {ref.caseMm} mm
                  </button>
                ))}
              </div>
            </div>

            <p className="wrist-fit__summary">{fit.fitSummary}</p>
            <p className="wrist-fit__meta">
              <strong>Depth:</strong> {fit.depthLabel} · <strong>Strap width:</strong> {product.specs.bandDisplay}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
