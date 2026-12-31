"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";

const STATUSES = ["new", "paid", "shipped", "delivered", "cancelled"] as const;
type Status = (typeof STATUSES)[number];
type Item = { name: string; unit_price: number; qty: number };
type Order = {
  id: string; number: number; created_at: string; status: Status; customer_name: string; email: string; phone: string | null;
  address: string; city: string; postal_code: string | null; country: string; notes: string | null;
  subtotal: number; shipping: number; total: number; order_items: Item[];
};

export default function OrdersPanel() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase()
      .from("orders")
      .select("*, order_items(name, unit_price, qty)")
      .order("created_at", { ascending: false });
    if (error) return setErr(error.message);
    setOrders(data as Order[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function setStatus(o: Order, status: Status) {
    setOrders((prev) => prev?.map((x) => (x.id === o.id ? { ...x, status } : x)) ?? null); // optimistic
    const { error } = await supabase().from("orders").update({ status }).eq("id", o.id);
    if (error) { setErr(error.message); load(); }
  }

  if (err) return <p className="form-error">{err}</p>;
  if (!orders) return <div className="admin-loading"><span className="spinner" /> Loading orders…</div>;
  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <>
      <div className="card-row">
        <h1 className="admin-title">Orders</h1>
        <button className="btn btn-ghost btn-sm" onClick={load}>Refresh</button>
      </div>
      <div className="chips">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} className={filter === s ? "is-active" : ""} onClick={() => setFilter(s)}>
            {s} <span>{s === "all" ? orders.length : orders.filter((o) => o.status === s).length}</span>
          </button>
        ))}
      </div>
      <div className="admin-card flush">
        {shown.length === 0 ? (
          <p className="muted pad">No orders here yet.</p>
        ) : (
          <table className="admin-table">
            <thead><tr><th>#</th><th>Date</th><th>Customer</th><th>Items</th><th>Status</th><th className="num">Total</th></tr></thead>
            <tbody>
              {shown.map((o) => (
                <Fragment key={o.id}>
                  <tr className="row-click" onClick={() => setOpenId(openId === o.id ? null : o.id)} aria-expanded={openId === o.id}>
                    <td>{o.number}</td>
                    <td>{new Date(o.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{o.customer_name}<br /><span className="muted small">{o.email}</span></td>
                    <td>{o.order_items.reduce((n, i) => n + i.qty, 0)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select className={`pill-select s-${o.status}`} value={o.status} onChange={(e) => setStatus(o, e.target.value as Status)} aria-label={`Status of order ${o.number}`}>
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="num">{formatPrice(Number(o.total))}</td>
                  </tr>
                  {openId === o.id && (
                    <tr className="row-detail">
                      <td colSpan={6}>
                        <div className="detail-grid">
                          <div>
                            <h3>Items</h3>
                            <ul>{o.order_items.map((i, k) => <li key={k}>{i.qty} × {i.name} <span className="muted">@ {formatPrice(Number(i.unit_price))}</span></li>)}</ul>
                            <p className="muted small">Subtotal {formatPrice(Number(o.subtotal))} · Shipping {Number(o.shipping) === 0 ? "free" : formatPrice(Number(o.shipping))}</p>
                          </div>
                          <div>
                            <h3>Ship to</h3>
                            <p>{o.customer_name}<br />{o.address}<br />{o.city}{o.postal_code ? `, ${o.postal_code}` : ""}<br />{o.country}</p>
                            <p className="small"><a href={`mailto:${o.email}`}>{o.email}</a>{o.phone ? ` · ${o.phone}` : ""}</p>
                          </div>
                          {o.notes && <div><h3>Notes</h3><p>{o.notes}</p></div>}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
