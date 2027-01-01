"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fmtDateTime } from "./shared";

type Receipt = { url: string; at: string };

/** Payment receipts the customer uploaded for a transfer order (private; the links expire after an hour). */
export default function OrderReceipts({ orderId, receiptAt }: { orderId: string; receiptAt: string | null }) {
  const [files, setFiles] = useState<Receipt[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const box = supabase().storage.from("payment-receipts");
      const { data, error } = await box.list(orderId, { sortBy: { column: "created_at", order: "desc" } });
      if (error) return live && setErr(error.message);
      if (!data.length) return live && setFiles([]);
      const signed = await box.createSignedUrls(data.map((f) => `${orderId}/${f.name}`), 3600);
      if (signed.error) return live && setErr(signed.error.message);
      if (live) setFiles(signed.data.map((s, i) => ({ url: s.signedUrl ?? "", at: data[i].created_at ?? "" })).filter((r) => r.url));
    })();
    return () => { live = false; };
  }, [orderId, receiptAt]);

  return (
    <section className="od-sec">
      <h3>Payment receipt</h3>
      {err ? <p className="form-error">{err}</p> : !files ? <p className="muted small">Loading…</p> : files.length === 0 ? <p className="muted small">The customer hasn&rsquo;t uploaded a receipt yet.</p> : (
        <div className="od-contact">
          {files.map((f, i) => (
            <a key={f.url} className="btn btn-ghost btn-sm" href={f.url} target="_blank" rel="noopener noreferrer">View receipt{files.length > 1 ? ` ${files.length - i}` : ""}{f.at ? ` · ${fmtDateTime(f.at)}` : ""}</a>
          ))}
        </div>
      )}
      <p className="muted small">Check that the money is in your account before marking the order as paid.</p>
    </section>
  );
}
