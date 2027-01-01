"use client";
import { Fragment, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/settings";
import { ORDER_SELECT, STATUS_LABEL, counts, downloadCsv, fmtDate, toOrder, type Order } from "./shared";

type Customer = { key: string; name: string; email: string; phone: string | null; city: string; orders: Order[]; spent: number; last: string };

/** Customers are built from orders (grouped by email), so there's nothing extra to maintain. */
export default function CustomersPanel() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"last" | "spent" | "orders">("last");
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    supabase().from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(5000)
      .then(({ data, error }) => (error ? setErr(error.message) : setOrders((data as Order[]).map(toOrder))));
  }, []);

  const customers = useMemo(() => {
    const map = new Map<string, Customer>();
    for (const o of orders ?? []) {
      const key = o.email.toLowerCase();
      const c = map.get(key) ?? { key, name: o.customer_name, email: o.email, phone: o.phone, city: o.city, orders: [], spent: 0, last: o.created_at };
      c.orders.push(o);
      if (counts(o)) c.spent += o.total;
      map.set(key, c); // orders come newest first, so name/phone/city are the latest ones
    }
    const needle = q.trim().toLowerCase();
    const list = [...map.values()].filter((c) => !needle || c.name.toLowerCase().includes(needle) || c.email.includes(needle) || c.city.toLowerCase().includes(needle) || (c.phone ?? "").includes(needle));
    return list.sort((a, b) => (sort === "spent" ? b.spent - a.spent : sort === "orders" ? b.orders.length - a.orders.length : b.last.localeCompare(a.last)));
  }, [orders, q, sort]);

  if (err) return <p className="form-error">{err}</p>;
  if (!orders) return <div className="admin-loading"><span className="spinner" /> Loading customers…</div>;

  return (
    <>
      <div className="card-row">
        <h1 className="admin-title">Customers</h1>
        <button className="btn btn-ghost btn-sm" disabled={!customers.length}
          onClick={() => downloadCsv(`customers-${new Date().toISOString().slice(0, 10)}.csv`, ["Name", "Email", "Phone", "City", "Orders", "Total spent", "Last order"],
            customers.map((c) => [c.name, c.email, c.phone, c.city, c.orders.length, c.spent, fmtDate(c.last)]))}>
          Export CSV
        </button>
      </div>
      <div className="filters">
        <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone, city…" aria-label="Search customers" />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort customers">
          <option value="last">Most recent</option>
          <option value="spent">Top spenders</option>
          <option value="orders">Most orders</option>
        </select>
      </div>
      <div className="admin-card flush">
        {customers.length === 0 ? (
          <p className="muted pad">{orders.length ? "No customers match." : "No customers yet."}</p>
        ) : (
          <table className="admin-table">
            <thead><tr><th>Customer</th><th className="hide-sm">City</th><th>Orders</th><th className="hide-sm">Last order</th><th className="num">Spent</th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <Fragment key={c.key}>
                  <tr className="row-click" onClick={() => setOpenKey(openKey === c.key ? null : c.key)} aria-expanded={openKey === c.key}>
                    <td><strong>{c.name}</strong><br /><span className="muted small">{c.email}{c.phone ? ` · ${c.phone}` : ""}</span></td>
                    <td className="hide-sm">{c.city}</td>
                    <td>{c.orders.length}{c.orders.length > 1 && <span className="pill p-paid repeat">Repeat</span>}</td>
                    <td className="hide-sm nowrap">{fmtDate(c.last)}</td>
                    <td className="num">{formatPrice(c.spent)}</td>
                  </tr>
                  {openKey === c.key && (
                    <tr className="row-detail">
                      <td colSpan={5}>
                        <div className="od-contact">
                          {c.phone && <a className="btn btn-ghost btn-sm" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>Call</a>}
                          {whatsappLink(c.phone) && <a className="btn btn-ghost btn-sm" href={whatsappLink(c.phone)!} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                          <a className="btn btn-ghost btn-sm" href={`mailto:${c.email}`}>Email</a>
                        </div>
                        <ul className="cust-orders">
                          {c.orders.map((o) => (
                            <li key={o.id}>
                              <span>#{o.number} · {fmtDate(o.created_at)}</span>
                              <span className={`pill s-${o.status}`}>{STATUS_LABEL[o.status]}</span>
                              <span>{o.order_items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</span>
                              <strong>{formatPrice(o.total)}</strong>
                            </li>
                          ))}
                        </ul>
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
