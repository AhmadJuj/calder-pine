"use client";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import AuthForm from "./AuthForm";
import Overview from "./Overview";
import OrdersPanel from "./OrdersPanel";
import ProductsPanel from "./ProductsPanel";
import CustomersPanel from "./CustomersPanel";
import SettingsPanel from "./SettingsPanel";

type Tab = "overview" | "orders" | "products" | "customers" | "settings";
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Dashboard" },
  { id: "orders", label: "Orders" },
  { id: "products", label: "Products" },
  { id: "customers", label: "Customers" },
  { id: "settings", label: "Settings" },
];

export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [newCount, setNewCount] = useState(0);

  const countNew = useCallback(async () => {
    const { count } = await supabase().from("orders").select("id", { count: "exact", head: true }).eq("status", "new");
    setNewCount(count ?? 0);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    countNew();
    const t = setInterval(() => document.visibilityState === "visible" && countNew(), 60_000);
    return () => clearInterval(t);
  }, [isAdmin, countNew]);

  useEffect(() => {
    document.title = newCount > 0 ? `(${newCount}) Admin — Emerald Belts` : "Admin — Emerald Belts";
  }, [newCount]);

  const checkAdmin = useCallback(async (s: Session | null) => {
    if (!s) return setIsAdmin(null);
    const { data } = await supabase().rpc("is_admin");
    setIsAdmin(Boolean(data));
  }, []);

  useEffect(() => {
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      checkAdmin(data.session).finally(() => setReady(true));
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      checkAdmin(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [checkAdmin]);

  if (!ready) return <div className="admin-loading"><span className="spinner" /> Loading…</div>;
  if (!session) return <AuthForm />;

  if (isAdmin === false) {
    return (
      <section className="admin-card narrow">
        <h1>No admin access</h1>
        <p>You&rsquo;re signed in as <strong>{session.user.email}</strong>, but this account isn&rsquo;t an admin.</p>
        <p className="muted small">The first account created on this shop is the admin. To add another admin, insert this account&rsquo;s ID into the <code>admins</code> table in Supabase: <code>{session.user.id}</code></p>
        <button className="btn btn-ghost" onClick={() => supabase().auth.signOut()}>Sign out</button>
      </section>
    );
  }
  if (isAdmin === null) return <div className="admin-loading"><span className="spinner" /> Checking access…</div>;

  return (
    <div className="admin-shell">
      <aside className="admin-nav">
        <p className="eyebrow">Admin</p>
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "is-active" : ""} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === "orders" && newCount > 0 && <span className="nav-badge" aria-label={`${newCount} new`}>{newCount}</span>}
          </button>
        ))}
        <div className="admin-user">
          <span className="muted small">{session.user.email}</span>
          <button className="link-btn" onClick={() => supabase().auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <section className="admin-main">
        {tab === "overview" && <Overview onOpen={setTab} />}
        {tab === "orders" && <OrdersPanel onChanged={countNew} />}
        {tab === "products" && <ProductsPanel session={session} />}
        {tab === "customers" && <CustomersPanel />}
        {tab === "settings" && <SettingsPanel session={session} />}
      </section>
    </div>
  );
}
