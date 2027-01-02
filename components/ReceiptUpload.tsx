"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
const MAX_MB = 10;

/** Sends a payment screenshot or PDF to the private receipts folder of one order. */
export default function ReceiptUpload({ orderId, onSent }: { orderId: string; onSent: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pick(f: File | null) {
    setError(null);
    setFile(null);
    if (!f) return;
    if (!EXT[f.type]) return setError("Please choose a JPG, PNG, WebP or PDF file.");
    if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is over ${MAX_MB} MB. Please choose a smaller one.`);
    setFile(f);
  }

  async function send() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const path = `${orderId}/${crypto.randomUUID()}.${EXT[file.type]}`;
      const up = await supabase().storage.from("payment-receipts").upload(path, file, { contentType: file.type });
      if (up.error) throw up.error;
      const { data, error: err } = await supabase().rpc("receipt_sent", { p_order: orderId });
      if (err || !data) throw err ?? new Error("not recorded");
      setSent(true);
      onSent();
    } catch {
      setError("We couldn't upload your receipt. Please try again, or send it to us on Instagram.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p className="receipt-box receipt-ok" role="status"><strong>Receipt received ✓</strong> We&rsquo;ll check your payment and confirm your order.</p>;

  return (
    <div className="receipt-box">
      <h2>Upload your payment receipt</h2>
      <p>Paid already? Add a screenshot or PDF so we can confirm your order faster.</p>
      <label className="receipt-pick">
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={busy} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        <span>{file ? file.name : "Choose a file"}</span>
        <em>JPG, PNG, WebP or PDF, up to {MAX_MB} MB</em>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="button" className="btn btn-primary btn-block" disabled={!file || busy} onClick={send}>{busy ? "Uploading…" : "Send receipt"}</button>
    </div>
  );
}
