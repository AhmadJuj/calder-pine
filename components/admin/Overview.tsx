"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { useSettings } from "@/components/settings";
import { ORDER_SELECT, STATUS_LABEL, counts, fmtDate, toOrder, type Order } from "./shared";

type Tab = "orders" | "products";
type Prod = { id: number; name: string; active: boolean; stock: number | null };

const day = (d: Date) => d.toLocaleDateString("en-CA"); // local YYYY-MM-DD

export default function Overview({ onOpen }: { onOpen: (t: Tab) => void }) {
  const { low_stock_at } = useSettings();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [products, setProducts] = useState<Prod[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - 90 * 864e5).toISOString();
      const sb = supabase();
      const [o, p] = await Promise.all([
        sb.from("orders").select(ORDER_SELECT).gte("created_at", since).order("created_at", { ascending: false }),
        sb.from("products").select("*").order("sort_order"),
      ]);
      if (o.error || p.error) return setErr((o.error || p.error)!.message);
      setOrders((o.data as Order[]).map(toOrder));
      setProducts(((p.data ?? []) as Prod[]).map((r) => ({ id: r.id, name: r.name, active: r.active, stock: r.stock ?? null })));
    })();
  }, []);

  if (err) return <p className="form-error">{err}</p>;
  if (!orders) return <div className="admin-loading"><span className="spinner" /> Loading…</div>;

  const now = Date.now();
  const valid = orders.filter(counts);
  const within = (days: number) => valid.filter((o) => now - new Date(o.created_at).getTime() < days * 864e5);
  const sum = (list: Order[]) => list.reduce((s, o) => s + o.total, 0);
  const today = valid.filter((o) => day(new Date(o.created_at)) === day(new Date()));
  const last30 = within(30);
  const toConfirm = orders.filter((o) => o.status === "new").length;
  const toShip = orders.filter((o) => o.status === "confirmed").length;
  const codOut = orders.filter((o) => o.status === "shipped" && o.payment_method === "cod" && o.payment_status === "unpaid");
  const awaitingTransfer = orders.filter((o) => o.payment_method === "transfer" && o.payment_status === "unpaid" && counts(o) && o.status !== "delivered").length;

  // Revenue per day for the last 14 days
  const bars = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now - (13 - i) * 864e5);
    const key = day(d);
    const list = valid.filter((o) => day(new Date(o.created_at)) === key);
    return { key, label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), total: sum(list), n: list.length };
  });
  const maxBar = Math.max(1, ...bars.map((b) => b.total));

  // Best sellers over 30 days
  const sold = new Map<string, { qty: number; revenue: number }>();
  for (const o of last30) for (const i of o.order_items) {
    const r = sold.get(i.name) ?? { qty: 0, revenue: 0 };
    r.qty += i.qty; r.revenue += i.qty * i.unit_price;
    sold.set(i.name, r);
  }
  const top = [...sold.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
  const low = products.filter((p) => p.active && p.stock != null && p.stock <= low_stock_at);

  return (
    <>
      <h1 className="admin-title">Dashboard</h1>

      {(toConfirm > 0 || toShip > 0 || awaitingTransfer > 0 || low.length > 0) && (
        <div className="todo-row">
          {toConfirm > 0 && <button className="todo" onClick={() => onOpen("orders")}><strong>{toConfirm}</strong> new order{toConfirm > 1 ? "s" : ""} to confirm</button>}
          {toShip > 0 && <button className="todo" onClick={() => onOpen("orders")}><strong>{toShip}</strong> to ship</button>}
          {awaitingTransfer > 0 && <button className="todo" onClick={() => onOpen("orders")}><strong>{awaitingTransfer}</strong> awaiting transfer</button>}
          {low.length > 0 && <button className="todo warn" onClick={() => onOpen("products")}><strong>{low.length}</strong> low on stock</button>}
        </div>
      )}

      <div className="stat-grid four">
        <div className="stat"><span>Today</span><strong>{formatPrice(sum(today))}</strong><em>{today.length} order{today.length === 1 ? "" : "s"}</em></div>
        <div className="stat"><span>Last 7 days</span><strong>{formatPrice(sum(within(7)))}</strong><em>{within(7).length} orders</em></div>
        <div className="stat"><span>Last 30 days</span><strong>{formatPrice(sum(last30))}</strong><em>avg {formatPrice(last30.length ? sum(last30) / last30.length : 0)} / order</em></div>
        <div className="stat"><span>Cash with couriers</span><strong>{formatPrice(sum(codOut))}</strong><em>{codOut.length} COD out for delivery</em></div>
      </div>

      <div className="admin-card">
        <h2>Sales, last 14 days</h2>
        <div className="bars" role="img" aria-label="Daily sales for the last 14 days">
          {bars.map((b) => (
            <div key={b.key} className="bar" title={`${b.label}: ${formatPrice(b.total)} · ${b.n} orders`}>
              <i style={{ height: `${Math.max(2, (b.total / maxBar) * 100)}%` }} />
              <span>{b.label.split(" ")[0]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="dash-grid">
        <div className="admin-card">
          <div className="card-row"><h2>Recent orders</h2><button className="link-btn" onClick={() => onOpen("orders")}>All orders →</button></div>
          {orders.length === 0 ? (
            <p className="muted">No orders yet. They&rsquo;ll appear here as soon as a customer checks out.</p>
          ) : (
            <table className="admin-table compact">
              <tbody>
                {orders.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <td>#{r.number}</td><td>{r.customer_name}<br /><span className="muted small">{fmtDate(r.created_at)}</span></td>
                    <td><span className={`pill s-${r.status}`}>{STATUS_LABEL[r.status]}</span></td><td className="num">{formatPrice(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="admin-card">
          <h2>Best sellers · 30 days</h2>
          {top.length === 0 ? <p className="muted">Nothing sold yet.</p> : (
            <ol className="top-list">
              {top.map(([name, r]) => <li key={name}><span>{name}</span><em>{r.qty} sold · {formatPrice(r.revenue)}</em></li>)}
            </ol>
          )}
          {low.length > 0 && (
            <>
              <h2 className="mt">Low stock</h2>
              <ul className="top-list">
                {low.map((p) => <li key={p.id}><span>{p.name}</span><em className={p.stock! <= 0 ? "danger" : ""}>{p.stock! <= 0 ? "Sold out" : `${p.stock} left`}</em></li>)}
              </ul>
            </>
          )}
        </div>
      </div>
    </>
  );
}
