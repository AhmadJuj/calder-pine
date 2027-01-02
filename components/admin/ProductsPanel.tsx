"use client";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { useSettings } from "@/components/settings";

type Product = {
  id: number; name: string; subtitle: string | null; price: number; image_url: string | null; tag: string | null;
  sort_order: number; active: boolean; stock: number | null;
};
type Draft = Omit<Product, "id"> & { id?: number };

const EMPTY: Draft = { name: "", subtitle: "", price: 0, image_url: "", tag: "", sort_order: 0, active: true, stock: null };

export default function ProductsPanel({ session }: { session: Session }) {
  const { low_stock_at } = useSettings();
  const [rows, setRows] = useState<Product[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("products").select("id, name, subtitle, price, image_url, tag, sort_order, active, stock").order("sort_order").order("id");
    if (error) return setErr(error.message);
    setRows((data ?? []).map((r) => ({ ...r, price: Number(r.price) })) as Product[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  // Ask the shop to rebuild its product list now rather than within the minute
  const refreshShop = useCallback(async () => {
    await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => {});
    setNote("Saved — the shop is updated.");
    setTimeout(() => setNote(null), 2500);
  }, [session.access_token]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setErr(null);
    const row = {
      name: draft.name.trim(), subtitle: draft.subtitle?.trim() || null, price: Number(draft.price),
      image_url: draft.image_url?.trim() || null, tag: draft.tag?.trim() || null, sort_order: Number(draft.sort_order) || 0, active: draft.active,
      stock: draft.stock == null || String(draft.stock) === "" ? null : Math.max(0, Math.round(Number(draft.stock))),
    };
    const q = draft.id ? supabase().from("products").update(row).eq("id", draft.id) : supabase().from("products").insert(row);
    const { error } = await q;
    setBusy(false);
    if (error) return setErr(error.message);
    setDraft(null);
    await load();
    refreshShop();
  }

  async function toggle(p: Product) {
    setRows((prev) => prev?.map((r) => (r.id === p.id ? { ...r, active: !p.active } : r)) ?? null);
    const { error } = await supabase().from("products").update({ active: !p.active }).eq("id", p.id);
    if (error) { setErr(error.message); load(); } else refreshShop();
  }

  async function setStock(p: Product, value: string) {
    const stock = value.trim() === "" ? null : Math.max(0, Math.round(Number(value)));
    if (stock === p.stock || Number.isNaN(stock)) return;
    setRows((prev) => prev?.map((r) => (r.id === p.id ? { ...r, stock } : r)) ?? null);
    const { error } = await supabase().from("products").update({ stock }).eq("id", p.id);
    if (error) { setErr(error.message); load(); } else refreshShop();
  }

  async function remove(p: Product) {
    if (!window.confirm(`Delete “${p.name}” permanently? Past orders keep their line items. To only hide it from the shop, use the Visible switch instead.`)) return;
    const { error } = await supabase().from("products").delete().eq("id", p.id);
    if (error) return setErr(error.message);
    await load();
    refreshShop();
  }

  async function upload(file: File) {
    if (!draft) return;
    if (file.size > 5 * 1024 * 1024) return setErr("Please choose an image under 5 MB.");
    setBusy(true);
    setErr(null);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const sb = supabase();
    const { error } = await sb.storage.from("product-images").upload(path, file, { cacheControl: "31536000", contentType: file.type });
    setBusy(false);
    if (error) return setErr(error.message);
    const { data } = sb.storage.from("product-images").getPublicUrl(path);
    setDraft({ ...draft, image_url: data.publicUrl });
  }

  if (!rows) return err ? <p className="form-error">{err}</p> : <div className="admin-loading"><span className="spinner" /> Loading products…</div>;

  return (
    <>
      <div className="card-row">
        <h1 className="admin-title">Products</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setDraft({ ...EMPTY, sort_order: (rows.at(-1)?.sort_order ?? 0) + 1 })}>+ Add product</button>
      </div>
      {note && <p className="form-info">{note}</p>}
      {err && !draft && <p className="form-error">{err}</p>}

      <div className="product-list">
        {rows.map((p) => (
          <div key={p.id} className={`product-row ${p.active ? "" : "is-hidden"}`}>
            <div className="p-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.image_url ? <img src={p.image_url} alt="" loading="lazy" /> : <span>◆</span>}
            </div>
            <div className="p-info">
              <strong>{p.name}</strong> {p.tag && <span className="pill s-paid">{p.tag}</span>}
              <span className="muted small">{p.subtitle}</span>
            </div>
            <span className="p-price">{formatPrice(p.price)}</span>
            <label className={`p-stock ${p.stock != null && p.stock <= 0 ? "out" : p.stock != null && p.stock <= low_stock_at ? "low" : ""}`} title="Stock — leave empty for unlimited">
              <span>Stock</span>
              <input key={`${p.id}-${p.stock}`} type="number" min={0} defaultValue={p.stock ?? ""} placeholder="∞"
                onBlur={(e) => setStock(p, e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} aria-label={`Stock for ${p.name}`} />
            </label>
            <label className="switch" title={p.active ? "Visible in shop" : "Hidden from shop"}>
              <input type="checkbox" checked={p.active} onChange={() => toggle(p)} aria-label={`Show ${p.name} in shop`} />
              <span />
            </label>
            <div className="p-actions">
              <button className="link-btn" onClick={() => setDraft({ ...p, subtitle: p.subtitle ?? "", image_url: p.image_url ?? "", tag: p.tag ?? "" })}>Edit</button>
              <button className="link-btn danger" onClick={() => remove(p)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      {draft && (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label={draft.id ? "Edit product" : "Add product"}>
          <div className="modal-scrim" onClick={() => !busy && setDraft(null)} />
          <form className="modal admin-scroll" onSubmit={save}>
            <h2>{draft.id ? "Edit product" : "Add product"}</h2>
            <div className="field-grid">
              <label className="field wide"><span>Name</span><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required maxLength={120} /></label>
              <label className="field wide"><span>Short description</span><input value={draft.subtitle ?? ""} onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} maxLength={160} /></label>
              <label className="field"><span>Price (Rs)</span><input type="number" step="1" min="0" value={draft.price} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} required /></label>
              <label className="field"><span>Badge (optional)</span><input value={draft.tag ?? ""} onChange={(e) => setDraft({ ...draft, tag: e.target.value })} placeholder="New, Gift set…" maxLength={24} /></label>
              <label className="field"><span>Stock (empty = unlimited)</span><input type="number" min="0" step="1" value={draft.stock ?? ""} onChange={(e) => setDraft({ ...draft, stock: e.target.value === "" ? null : Number(e.target.value) })} /></label>
              <label className="field"><span>Display order</span><input type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} /></label>
              <label className="field check"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /><span>Visible in shop</span></label>
              <div className="field wide">
                <span>Photo</span>
                <div className="photo-pick">
                  <div className="p-thumb big">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {draft.image_url ? <img src={draft.image_url} alt="" /> : <span>◆</span>}
                  </div>
                  <div className="photo-controls">
                    <label className="btn btn-ghost btn-sm file-btn">
                      Upload photo
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                    </label>
                    <input value={draft.image_url ?? ""} onChange={(e) => setDraft({ ...draft, image_url: e.target.value })} placeholder="…or paste an image link" />
                  </div>
                </div>
              </div>
            </div>
            {err && <p className="form-error">{err}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)} disabled={busy}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
