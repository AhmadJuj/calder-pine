"use client";
import { useState } from "react";

/** Account details from the admin settings. Lines like "IBAN: PK00…" get a copy button. */
export default function PaymentDetails({ text }: { text: string }) {
  const [copied, setCopied] = useState<number | null>(null);
  async function copy(value: string, i: number) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(i);
      setTimeout(() => setCopied(null), 1800);
    } catch {}
  }
  return (
    <div className="pay-details">
      {text.split(/\r?\n/).map((line, i) => {
        const m = line.match(/^([^:]+):\s*([A-Z0-9]{10,34})$/i);
        if (!m) return line.trim() ? <p key={i}>{line}</p> : <hr key={i} />;
        return (
          <div key={i} className="pay-line">
            <span><em>{m[1]}</em><strong>{m[2]}</strong></span>
            <button type="button" className="copy-btn" onClick={() => copy(m[2], i)} aria-label={`Copy ${m[1]}`}>{copied === i ? "Copied ✓" : "Copy"}</button>
          </div>
        );
      })}
    </div>
  );
}
