"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/settings";
import OrderReceipts from "./OrderReceipts";
import {
  METHOD_LABEL, PAYMENT_STATUSES, STATUSES, STATUS_LABEL, fmtDateTime,
  type Order, type OrderEvent, type PaymentStatus, type Status,
} from "./shared";

type Patch = Partial<Pick<Order, "status" | "payment_status" | "courier" | "tracking_number" | "admin_note">>;

/** Side panel with everything about one order: status, payment, courier, private notes, contact, history. */
export default function OrderDrawer({
  order, onClose, onPatch, onDelete, onPrint,
}: {
  order: Order;
  onClose: () => void;
  onPatch: (o: Order, patch: Patch) => Promise<boolean>;
  onDelete: (o: Order) => void;
  onPrint: (o: Order) => void;
}) {
  const [events, setEvents] = useState<OrderEvent[] | null>(null);
  const [courier, setCourier] = useState(order.courier ?? "");
  const [tracking, setTracking] = useState(order.tracking_number ?? "");
  const [note, setNote] = useState(order.admin_note ?? "");
  const [saved, setSaved] = useState<string | null>(null);
  const [tick, setTick] = useState(0); // bumps after each save so History reloads once the change is stored

  useEffect(() => {
    setCourier(order.courier ?? "");
    setTracking(order.tracking_number ?? "");
    setNote(order.admin_note ?? "");
  }, [order.id, order.courier, order.tracking_number, order.admin_note]);

  useEffect(() => {
    let live = true;
    supabase().from("order_events").select("id, created_at, actor, message").eq("order_id", order.id).order("created_at", { ascending: false })
      .then(({ data }) => live && setEvents((data as OrderEvent[]) ?? []));
    return () => { live = false; };
  }, [order.id, tick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(null), 2000); };
  async function save(patch: Patch, msg: string) {
    if (await onPatch(order, patch)) { flash(msg); setTick((t) => t + 1); }
  }

  const wa = whatsappLink(order.phone, `Assalam o Alaikum ${order.customer_name.split(" ")[0]}, this is about your order #${order.number} (${formatPrice(order.total)}).`);
  const fullAddress = `${order.customer_name}\n${order.address}\n${order.city}${order.postal_code ? ` ${order.postal_code}` : ""}, ${order.country}\n${order.phone ?? ""}`;

  return (
    <div className="drawer-layer" role="dialog" aria-modal="true" aria-label={`Order ${order.number}`}>
      <div className="modal-scrim" onClick={onClose} />
      <aside className="order-drawer admin-scroll">
        <header className="od-head">
          <div>
            <p className="eyebrow">Order</p>
            <h2>#{order.number}</h2>
            <p className="muted small">{fmtDateTime(order.created_at)}</p>
          </div>
          <button className="icon-x" onClick={onClose} aria-label="Close">×</button>
        </header>

        {saved && <p className="form-info">{saved}</p>}

        <div className="od-controls">
          <label className="field"><span>Order status</span>
            <select className={`pill-select big s-${order.status}`} value={order.status} onChange={(e) => save({ status: e.target.value as Status }, "Status updated")}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label className="field"><span>Payment · {METHOD_LABEL[order.payment_method]}</span>
            <select className={`pill-select big p-${order.payment_status}`} value={order.payment_status} onChange={(e) => save({ payment_status: e.target.value as PaymentStatus }, "Payment updated")}>
              {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <div className="od-quick">
          {order.status === "new" && <button className="btn btn-primary btn-sm" onClick={() => save({ status: "confirmed" }, "Order confirmed")}>Confirm order</button>}
          {order.status === "confirmed" && <button className="btn btn-primary btn-sm" onClick={() => save({ status: "shipped" }, "Marked as shipped")}>Mark shipped</button>}
          {order.status === "shipped" && (
            <button className="btn btn-primary btn-sm" onClick={() => save(order.payment_method === "cod" ? { status: "delivered", payment_status: "paid" } : { status: "delivered" }, "Marked as delivered")}>
              Mark delivered{order.payment_method === "cod" ? " & paid" : ""}
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => onPrint(order)}>Print invoice</button>
        </div>

        <section className="od-sec">
          <h3>Items</h3>
          <ul className="od-items">
            {order.order_items.map((i, k) => (
              <li key={k}><span>{i.qty} × {i.name}</span><span>{formatPrice(i.unit_price * i.qty)}</span></li>
            ))}
          </ul>
          <dl className="od-sum">
            <div><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div><dt>Shipping</dt><dd>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd></div>
            <div className="tot"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </section>

        {order.payment_method === "transfer" && <OrderReceipts orderId={order.id} receiptAt={order.receipt_at ?? null} />}

        <section className="od-sec">
          <h3>Customer</h3>
          <p className="od-addr">{fullAddress}</p>
          <div className="od-contact">
            {order.phone && <a className="btn btn-ghost btn-sm" href={`tel:${order.phone.replace(/[^\d+]/g, "")}`}>Call</a>}
            {wa && <a className="btn btn-ghost btn-sm" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            <a className="btn btn-ghost btn-sm" href={`mailto:${order.email}?subject=${encodeURIComponent(`Your order #${order.number}`)}`}>Email</a>
            <button className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(fullAddress).then(() => flash("Address copied"))}>Copy address</button>
          </div>
          <p className="muted small">{order.email}</p>
          {order.notes && <p className="od-note"><strong>Customer note:</strong> {order.notes}</p>}
        </section>

        <section className="od-sec">
          <h3>Shipping</h3>
          <div className="field-grid">
            <label className="field"><span>Courier</span>
              <input list="couriers" value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="TCS, Leopards…" maxLength={60} />
            </label>
            <label className="field"><span>Tracking number</span>
              <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={80} />
            </label>
          </div>
          <datalist id="couriers">{["TCS", "Leopards", "M&P", "PostEx", "Trax", "Call Courier", "Pakistan Post", "Rider"].map((c) => <option key={c} value={c} />)}</datalist>
          <button className="btn btn-ghost btn-sm" disabled={courier === (order.courier ?? "") && tracking === (order.tracking_number ?? "")}
            onClick={() => save({ courier: courier.trim() || null, tracking_number: tracking.trim() || null, ...(order.status === "confirmed" || order.status === "new" ? { status: "shipped" as const } : {}) }, "Tracking saved")}>
            Save tracking{order.status === "confirmed" || order.status === "new" ? " & mark shipped" : ""}
          </button>
        </section>

        <section className="od-sec">
          <h3>Private note</h3>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only admins see this" maxLength={1000} />
          <button className="btn btn-ghost btn-sm" disabled={note === (order.admin_note ?? "")} onClick={() => save({ admin_note: note.trim() || null }, "Note saved")}>Save note</button>
        </section>

        <section className="od-sec">
          <h3>History</h3>
          {!events ? <p className="muted small">Loading…</p> : events.length === 0 ? <p className="muted small">No changes yet.</p> : (
            <ol className="timeline">
              {events.map((e) => (
                <li key={e.id}><span>{e.message}</span><em>{fmtDateTime(e.created_at)}{e.actor ? ` · ${e.actor}` : ""}</em></li>
              ))}
            </ol>
          )}
        </section>

        <footer className="od-danger">
          {order.status !== "cancelled" && <button className="link-btn danger" onClick={() => window.confirm(`Cancel order #${order.number}? Its items go back into stock.`) && save({ status: "cancelled" }, "Order cancelled")}>Cancel order</button>}
          <button className="link-btn danger" onClick={() => onDelete(order)}>Delete order</button>
        </footer>
      </aside>
    </div>
  );
}
