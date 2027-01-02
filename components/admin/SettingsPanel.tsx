"use client";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { SETTINGS_FIELDS, normalizeSettings, type StoreSettings } from "@/lib/settings";

type Admin = { user_id: string; email: string | null; created_at: string };

export default function SettingsPanel({ session }: { session: Session }) {
  const [s, setS] = useState<StoreSettings | null>(null);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [newAdmin, setNewAdmin] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const flash = (m: string) => { setNote(m); setTimeout(() => setNote(null), 2500); };

  const loadAdmins = useCallback(async () => {
    const { data } = await supabase().from("admins").select("user_id, email, created_at").order("created_at");
    setAdmins((data as Admin[]) ?? []);
  }, []);

  useEffect(() => {
    supabase().from("store_settings").select(SETTINGS_FIELDS).eq("id", 1).maybeSingle()
      .then(({ data, error }) => (error ? setErr(error.message) : setS(normalizeSettings((data ?? {}) as Partial<StoreSettings>))));
    loadAdmins();
  }, [loadAdmins]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!s) return;
    if (!s.cod_enabled && !s.transfer_enabled) return setErr("Keep at least one payment method switched on.");
    setBusy(true);
    setErr(null);
    const clean = (v: string | null) => (v && v.trim() ? v.trim() : null);
    const { error } = await supabase().from("store_settings").update({
      store_name: s.store_name.trim() || "Emerald Belts", announcement: s.announcement.trim(),
      shipping_fee: Number(s.shipping_fee) || 0, free_shipping_at: Number(s.free_shipping_at) || 0,
      cod_enabled: s.cod_enabled, transfer_enabled: s.transfer_enabled, transfer_details: s.transfer_details.trim(),
      contact_email: clean(s.contact_email), contact_phone: clean(s.contact_phone), whatsapp: clean(s.whatsapp),
      low_stock_at: Math.max(0, Number(s.low_stock_at) || 0), updated_at: new Date().toISOString(),
    }).eq("id", 1);
    if (!error) await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => {});
    setBusy(false);
    if (error) return setErr(error.message);
    flash("Settings saved — the shop is updated.");
  }

  async function addAdmin(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const { error } = await supabase().rpc("add_admin", { p_email: newAdmin });
    if (error) return setErr(error.message);
    setNewAdmin("");
    loadAdmins();
    flash("Admin added.");
  }

  async function removeAdmin(a: Admin) {
    if (!window.confirm(`Remove admin access for ${a.email ?? a.user_id}? Their account stays, but they can no longer open the admin panel.`)) return;
    const { error } = await supabase().rpc("remove_admin", { p_user: a.user_id });
    if (error) return setErr(error.message);
    loadAdmins();
  }

  if (!s) return err ? <p className="form-error">{err}</p> : <div className="admin-loading"><span className="spinner" /> Loading settings…</div>;
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS({ ...s, [k]: v });

  return (
    <>
      <h1 className="admin-title">Settings</h1>
      {note && <p className="form-info">{note}</p>}
      {err && <p className="form-error">{err}</p>}

      <form className="admin-card settings-form" onSubmit={save}>
        <h2>Store</h2>
        <div className="field-grid">
          <label className="field"><span>Store name</span><input value={s.store_name} onChange={(e) => set("store_name", e.target.value)} maxLength={60} /></label>
          <label className="field"><span>Low-stock warning at</span><input type="number" min={0} value={s.low_stock_at} onChange={(e) => set("low_stock_at", Number(e.target.value))} /></label>
          <label className="field wide"><span>Announcement bar</span><input value={s.announcement} onChange={(e) => set("announcement", e.target.value)} maxLength={140} /></label>
        </div>

        <h2>Shipping</h2>
        <div className="field-grid">
          <label className="field"><span>Shipping fee (Rs)</span><input type="number" min={0} step={1} value={s.shipping_fee} onChange={(e) => set("shipping_fee", Number(e.target.value))} /></label>
          <label className="field"><span>Free shipping from (Rs)</span><input type="number" min={0} step={1} value={s.free_shipping_at} onChange={(e) => set("free_shipping_at", Number(e.target.value))} /></label>
        </div>

        <h2>Payment methods</h2>
        <label className="field check"><input type="checkbox" checked={s.cod_enabled} onChange={(e) => set("cod_enabled", e.target.checked)} /><span>Cash on delivery</span></label>
        <label className="field check"><input type="checkbox" checked={s.transfer_enabled} onChange={(e) => set("transfer_enabled", e.target.checked)} /><span>Bank / JazzCash / Easypaisa transfer</span></label>
        <label className="field"><span>Transfer instructions shown after checkout</span>
          <textarea rows={4} value={s.transfer_details} onChange={(e) => set("transfer_details", e.target.value)} maxLength={1000}
            placeholder={"JazzCash: 0300 0000000 (Account name)\nEasypaisa: 0300 0000000\nBank: Meezan Bank, IBAN PK00…"} />
        </label>

        <h2>Contact</h2>
        <div className="field-grid">
          <label className="field"><span>WhatsApp number</span><input value={s.whatsapp ?? ""} onChange={(e) => set("whatsapp", e.target.value)} placeholder="0300 1234567" maxLength={30} /></label>
          <label className="field"><span>Phone</span><input value={s.contact_phone ?? ""} onChange={(e) => set("contact_phone", e.target.value)} maxLength={30} /></label>
          <label className="field wide"><span>Email</span><input type="email" value={s.contact_email ?? ""} onChange={(e) => set("contact_email", e.target.value)} maxLength={120} /></label>
        </div>
        <div className="modal-actions"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button></div>
      </form>

      <div className="admin-card">
        <h2>Admins</h2>
        <ul className="admin-list">
          {admins.map((a) => (
            <li key={a.user_id}>
              <span>{a.email ?? a.user_id}{a.user_id === session.user.id && <em className="muted small"> (you)</em>}</span>
              {a.user_id !== session.user.id && <button className="link-btn danger" onClick={() => removeAdmin(a)}>Remove</button>}
            </li>
          ))}
        </ul>
        <form className="inline-form" onSubmit={addAdmin}>
          <input type="email" required value={newAdmin} onChange={(e) => setNewAdmin(e.target.value)} placeholder="Their email" aria-label="New admin's email" />
          <button className="btn btn-ghost btn-sm">Add admin</button>
        </form>
        <p className="muted small">They need to create an account at /admin first, then you can add them here.</p>
      </div>
    </>
  );
}
