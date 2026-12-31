"use client";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import AuthForm from "./AuthForm";
import Overview from "./Overview";
import OrdersPanel from "./OrdersPanel";
import ProductsPanel from "./ProductsPanel";

type Tab = "overview" | "orders" | "products";

export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");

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
        {(["overview", "orders", "products"] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? "is-active" : ""} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
        <div className="admin-user">
          <span className="muted small">{session.user.email}</span>
          <button className="link-btn" onClick={() => supabase().auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <section className="admin-main">
        {tab === "overview" && <Overview onOpen={setTab} />}
        {tab === "orders" && <OrdersPanel />}
        {tab === "products" && <ProductsPanel session={session} />}
      </section>
    </div>
  );
}
