"use client";
import { useState } from "react";

const HOLES = [32, 33, 34, 35, 36]; // traditional belt: 5 holes, 1" apart
const MIN = 30;
const MAX = 38;

export default function FitComparison() {
  const [waist, setWaist] = useState(34.4);

  // Traditional: must buckle on the nearest hole that is not tighter than comfortable (round up)
  const hole = HOLES.find((h) => h >= waist) ?? HOLES[HOLES.length - 1];
  const holeGap = Math.abs(hole - waist);
  // Track: 1/4" increments
  const notch = Math.ceil(waist * 4) / 4;
  const notchGap = notch - waist;

  const pct = (v: number) => ((v - MIN) / (MAX - MIN)) * 100;
  const ticks = Array.from({ length: (MAX - MIN) * 4 + 1 }, (_, i) => MIN + i / 4);

  return (
    <div className="fit">
      <label className="fit-control">
        <span className="eyebrow">Your waist</span>
        <strong className="fit-value">{waist.toFixed(1)}&Prime;</strong>
        <input
          type="range"
          min={MIN + 0.5}
          max={MAX - 2}
          step={0.1}
          value={waist}
          onChange={(e) => setWaist(parseFloat(e.target.value))}
          aria-label="Waist size in inches"
        />
      </label>

      <div className="fit-row">
        <div className="fit-head">
          <h4>Traditional belt</h4>
          <span className="fit-meta">5 holes · 1&Prime; apart</span>
        </div>
        <div className="strap">
          {HOLES.map((h) => (
            <span key={h} className={`hole ${h === hole ? "on" : ""}`} style={{ left: `${pct(h)}%` }} />
          ))}
          <span className="waist-mark" style={{ left: `${pct(waist)}%` }} />
        </div>
        <p className={`fit-verdict ${holeGap > 0.4 ? "bad" : ""}`}>
          {holeGap < 0.05 ? "Lucky — right on a hole." : `Off by ${holeGap.toFixed(2)}″ — too loose or too tight.`}
        </p>
      </div>

      <div className="fit-row">
        <div className="fit-head">
          <h4>Emerald track belt</h4>
          <span className="fit-meta">No holes · &frac14;&Prime; apart</span>
        </div>
        <div className="strap track">
          {ticks.map((t) => (
            <span key={t} className={`tick ${t === notch ? "on" : ""}`} style={{ left: `${pct(t)}%` }} />
          ))}
          <span className="waist-mark" style={{ left: `${pct(waist)}%` }} />
        </div>
        <p className="fit-verdict good">Within {notchGap.toFixed(2)}″ — a fit you stop noticing.</p>
      </div>
    </div>
  );
}
