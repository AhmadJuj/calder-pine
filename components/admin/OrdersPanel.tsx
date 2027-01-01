"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { useSettings } from "@/components/settings";
import OrderDrawer from "./OrderDrawer";
import PrintOrders from "./Invoice";
import {
  METHOD_LABEL, ORDER_SELECT, PAYMENT_STATUSES, STATUSES, STATUS_LABEL, downloadCsv, fmtDate, fmtDateTime, itemCount, toOrder,
  type Order, type PaymentStatus, type Status,
} from "./shared";

const PAGE = 100;

export default function OrdersPanel({ onChanged }: { onChanged?: () => void }) {
  const settings = useSettings();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [more, setMore] = useState(false);
  const [status, setStatus] = useState<Status | "all" | "open">("open");
  const [pay, setPay] = useState<PaymentStatus | "all">("all");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [printing, setPrinting] = useState<Order[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const loaded = useRef(PAGE); // how many orders are currently loaded
  const donePrinting = useCallback(() => setPrinting(null), []);

  const load = useCallback(async (limit = loaded.current) => {
    const { data, error } = await supabase().from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).range(0, limit - 1);
    if (error) return setErr(error.message);
    loaded.current = limit;
    setErr(null);
    setOrders((data as Order[]).map(toOrder));
    setMore((data?.length ?? 0) === limit);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 60_000); // pick up new orders
    return () => clearInterval(t);
  }, [load]);

  const patch = useCallback(async (o: Order, p: Partial<Order>) => {
    setOrders((prev) => prev?.map((x) => (x.id === o.id ? { ...x, ...p } : x)) ?? null); // optimistic
    const { error } = await supabase().from("orders").update(p).eq("id", o.id);
    if (error) { setErr(error.message); load(); return false; }
    onChanged?.();
    return true;
  }, [load, onChanged]);

  async function bulk(p: Partial<Order>) {
    const ids = [...picked];
    if (!ids.length) return;
    setOrders((prev) => prev?.map((x) => (picked.has(x.id) ? { ...x, ...p } : x)) ?? null);
    const { error } = await supabase().from("orders").update(p).in("id", ids);
    if (error) setErr(error.message);
    setPicked(new Set());
    load();
    onChanged?.();
  }

  async function remove(o: Order) {
    if (!window.confirm(`Delete order #${o.number} permanently? This can't be undone. Items are NOT returned to stock — cancel the order first if you want that.`)) return;
    const { error } = await supabase().from("orders").delete().eq("id", o.id);
    if (error) return setErr(error.message);
    if (o.receipt_at) { // don't keep a customer's payment receipt after the order is gone
      const box = supabase().storage.from("payment-receipts");
      const { data: files } = await box.list(o.id);
      if (files?.length) await box.remove(files.map((f) => `${o.id}/${f.name}`));
    }
    setOpenId(null);
    setOrders((prev) => prev?.filter((x) => x.id !== o.id) ?? null);
    onChanged?.();
  }

  const shown = useMemo(() => {
    if (!orders) return [];
    const needle = q.trim().toLowerCase().replace(/^#/, "");
    const digits = needle.replace(/\D/g, "");
    return orders.filter((o) => {
      if (status === "open" ? !(o.status === "new" || o.status === "confirmed") : status !== "all" && o.status !== status) return false;
      if (pay !== "all" && o.payment_status !== pay) return false;
      const d = new Date(o.created_at).toLocaleDateString("en-CA"); // local YYYY-MM-DD
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (!needle) return true;
      return (
        String(o.number) === needle ||
        o.customer_name.toLowerCase().includes(needle) ||
        o.email.includes(needle) ||
        o.city.toLowerCase().includes(needle) ||
        (o.tracking_number ?? "").toLowerCase().includes(needle) ||
        (digits.length >= 4 && (o.phone ?? "").replace(/\D/g, "").includes(digits))
      );
    });
  }, [orders, q, status, pay, from, to]);

  function exportCsv() {
    downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Order", "Date", "Status", "Payment method", "Payment", "Customer", "Phone", "Email", "Address", "City", "Postal code", "Country", "Items", "Subtotal", "Shipping", "Total", "Courier", "Tracking", "Customer note", "Private note"],
      shown.map((o) => [o.number, fmtDateTime(o.created_at), STATUS_LABEL[o.status], METHOD_LABEL[o.payment_method], o.payment_status, o.customer_name, o.phone, o.email, o.address, o.city, o.postal_code, o.country,
        o.order_items.map((i) => `${i.qty} x ${i.name}`).join("; "), o.subtotal, o.shipping, o.total, o.courier, o.tracking_number, o.notes, o.admin_note]));
  }

  if (err && !orders) return <p className="form-error">{err}</p>;
  if (!orders) return <div className="admin-loading"><span className="spinner" /> Loading orders…</div>;

  const open = orders.find((o) => o.id === openId) ?? null;
  const allPicked = shown.length > 0 && shown.every((o) => picked.has(o.id));
  const count = (s: Status | "all" | "open") =>
    s === "all" ? orders.length : s === "open" ? orders.filter((o) => o.status === "new" || o.status === "confirmed").length : orders.filter((o) => o.status === s).length;

  return (
    <>
      <div className="card-row">
        <h1 className="admin-title">Orders</h1>
        <div className="row-actions">
          <button className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!shown.length}>Export CSV</button>
          <button className="btn btn-ghost btn-sm" onClick={() => load()}>Refresh</button>
        </div>
      </div>
      {err && <p className="form-error">{err}</p>}

      <div className="chips">
        {(["open", "all", ...STATUSES] as const).map((s) => (
          <button key={s} className={status === s ? "is-active" : ""} onClick={() => setStatus(s)}>
            {s === "open" ? "To do" : s === "all" ? "All" : STATUS_LABEL[s]} <span>{count(s)}</span>
          </button>
        ))}
      </div>

      <div className="filters">
        <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order #, name, phone, email, city, tracking…" aria-label="Search orders" />
        <select value={pay} onChange={(e) => setPay(e.target.value as PaymentStatus | "all")} aria-label="Payment status">
          <option value="all">Any payment</option>
          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
        <label className="date-f"><span>From</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="date-f"><span>To</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        {(q || pay !== "all" || from || to) && <button className="link-btn" onClick={() => { setQ(""); setPay("all"); setFrom(""); setTo(""); }}>Clear</button>}
      </div>

      {picked.size > 0 && (
        <div className="bulk-bar">
          <strong>{picked.size} selected</strong>
          <button className="btn btn-ghost btn-sm" onClick={() => bulk({ status: "confirmed" })}>Confirm</button>
          <button className="btn btn-ghost btn-sm" onClick={() => bulk({ status: "shipped" })}>Mark shipped</button>
          <button className="btn btn-ghost btn-sm" onClick={() => bulk({ status: "delivered" })}>Mark delivered</button>
          <button className="btn btn-ghost btn-sm" onClick={() => bulk({ payment_status: "paid" })}>Mark paid</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setPrinting(orders.filter((o) => picked.has(o.id)))}>Print invoices</button>
          <button className="link-btn" onClick={() => setPicked(new Set())}>Clear</button>
        </div>
      )}

      <div className="admin-card flush">
        {shown.length === 0 ? (
          <p className="muted pad">{orders.length === 0 ? "No orders yet. They’ll appear here as soon as a customer checks out." : "No orders match these filters."}</p>
        ) : (
          <table className="admin-table orders-table">
            <thead>
              <tr>
                <th className="chk"><input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(shown.map((o) => o.id)))} aria-label="Select all" /></th>
                <th>#</th><th>Date</th><th>Customer</th><th className="hide-sm">Items</th><th>Payment</th><th>Status</th><th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.id} className="row-click" onClick={() => setOpenId(o.id)}>
                  <td className="chk" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={picked.has(o.id)} aria-label={`Select order ${o.number}`}
                      onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(o.id)) n.delete(o.id); else n.add(o.id); return n; })} />
                  </td>
                  <td><strong>{o.number}</strong></td>
                  <td className="nowrap">{fmtDate(o.created_at)}</td>
                  <td>{o.customer_name}<br /><span className="muted small">{o.city}{o.phone ? ` · ${o.phone}` : ""}</span></td>
                  <td className="hide-sm">{itemCount(o)}</td>
                  <td><span className={`pill p-${o.payment_status}`}>{o.payment_status}</span><br /><span className="muted small">{o.payment_method === "cod" ? "COD" : o.receipt_at ? "Transfer · receipt ✓" : "Transfer"}</span></td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select className={`pill-select s-${o.status}`} value={o.status} onChange={(e) => patch(o, { status: e.target.value as Status })} aria-label={`Status of order ${o.number}`}>
                      {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                  </td>
                  <td className="num">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {more && <button className="btn btn-ghost btn-sm load-more" onClick={() => load(loaded.current + PAGE)}>Load older orders</button>}

      {open && <OrderDrawer order={open} onClose={() => setOpenId(null)} onPatch={patch} onDelete={remove} onPrint={(o) => setPrinting([o])} />}
      {printing && <PrintOrders orders={printing} settings={settings} onDone={donePrinting} />}
    </>
  );
}
