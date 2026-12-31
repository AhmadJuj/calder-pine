"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";

type Stats = { orders: number; open: number; revenue: number; products: number; activeProducts: number; recent: { number: number; customer_name: string; total: number; status: string; created_at: string }[] };

export default function Overview({ onOpen }: { onOpen: (t: "orders" | "products") => void }) {
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const sb = supabase();
      const [o, p] = await Promise.all([
        sb.from("orders").select("number, customer_name, total, status, created_at").order("created_at", { ascending: false }),
        sb.from("products").select("id, active"),
      ]);
      if (o.error || p.error) return setErr((o.error || p.error)!.message);
      const orders = o.data ?? [];
      setS({
        orders: orders.length,
        open: orders.filter((x) => x.status === "new" || x.status === "paid").length,
        revenue: orders.filter((x) => x.status !== "cancelled").reduce((sum, x) => sum + Number(x.total), 0),
        products: p.data?.length ?? 0,
        activeProducts: p.data?.filter((x) => x.active).length ?? 0,
        recent: orders.slice(0, 5).map((x) => ({ ...x, total: Number(x.total) })),
      });
    })();
  }, []);

  if (err) return <p className="form-error">{err}</p>;
  if (!s) return <div className="admin-loading"><span className="spinner" /> Loading…</div>;

  return (
    <>
      <h1 className="admin-title">Overview</h1>
      <div className="stat-grid">
        <div className="stat"><span>Revenue</span><strong>{formatPrice(s.revenue)}</strong><em>excl. cancelled</em></div>
        <div className="stat"><span>Orders</span><strong>{s.orders}</strong><em>{s.open} to fulfil</em></div>
        <div className="stat"><span>Products</span><strong>{s.activeProducts}</strong><em>{s.products - s.activeProducts} hidden</em></div>
      </div>
      <div className="admin-card">
        <div className="card-row"><h2>Recent orders</h2><button className="link-btn" onClick={() => onOpen("orders")}>All orders →</button></div>
        {s.recent.length === 0 ? (
          <p className="muted">No orders yet. They&rsquo;ll appear here as soon as a customer checks out.</p>
        ) : (
          <table className="admin-table">
            <thead><tr><th>#</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Total</th></tr></thead>
            <tbody>
              {s.recent.map((r) => (
                <tr key={r.number}>
                  <td>{r.number}</td><td>{r.customer_name}</td><td>{new Date(r.created_at).toLocaleDateString()}</td>
                  <td><span className={`pill s-${r.status}`}>{r.status}</span></td><td className="num">{formatPrice(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
