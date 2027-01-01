"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { formatPrice } from "@/lib/format";
import type { StoreSettings } from "@/lib/settings";
import { METHOD_LABEL, fmtDate, type Order } from "./shared";

/** Printable invoice / packing slip: one page per order. Hidden on screen, the only thing shown when printing. */
export default function PrintOrders({ orders, settings, onDone }: { orders: Order[]; settings: StoreSettings; onDone: () => void }) {
  useEffect(() => {
    const after = () => onDone();
    window.addEventListener("afterprint", after);
    const t = setTimeout(() => window.print(), 50); // let the portal render first
    return () => { clearTimeout(t); window.removeEventListener("afterprint", after); };
  }, [onDone]);

  return createPortal(
    <div className="print-root">
      {orders.map((o) => (
        <article key={o.id} className="invoice">
          <header>
            <div>
              <h1>{settings.store_name}</h1>
              <p>{[settings.contact_phone, settings.contact_email].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="inv-meta">
              <h2>Invoice #{o.number}</h2>
              <p>{fmtDate(o.created_at)}</p>
              <p>{METHOD_LABEL[o.payment_method]} · {o.payment_status}</p>
            </div>
          </header>
          <section className="inv-to">
            <h3>Deliver to</h3>
            <p><strong>{o.customer_name}</strong><br />{o.address}<br />{o.city}{o.postal_code ? ` ${o.postal_code}` : ""}, {o.country}<br />{o.phone}{o.phone && o.email ? " · " : ""}{o.email}</p>
            {o.courier || o.tracking_number ? <p>Courier: {[o.courier, o.tracking_number].filter(Boolean).join(" · ")}</p> : null}
          </section>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
            <tbody>
              {o.order_items.map((i, k) => (
                <tr key={k}><td>{i.name}</td><td>{i.qty}</td><td>{formatPrice(i.unit_price)}</td><td>{formatPrice(i.unit_price * i.qty)}</td></tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td colSpan={3}>Subtotal</td><td>{formatPrice(o.subtotal)}</td></tr>
              <tr><td colSpan={3}>Shipping</td><td>{o.shipping === 0 ? "Free" : formatPrice(o.shipping)}</td></tr>
              <tr className="inv-total"><td colSpan={3}>{o.payment_method === "cod" && o.payment_status !== "paid" ? "Amount to collect" : "Total"}</td><td>{formatPrice(o.total)}</td></tr>
            </tfoot>
          </table>
          {o.notes && <p className="inv-note"><strong>Customer note:</strong> {o.notes}</p>}
          <p className="inv-thanks">Thank you for shopping with {settings.store_name}.</p>
        </article>
      ))}
    </div>,
    document.body
  );
}
