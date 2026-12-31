"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart";
import { BLUR_LIGHT, canOptimize } from "@/lib/images";
import { supabase, FREE_SHIPPING_AT, SHIPPING_FEE } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";

type Placed = { number: number; total: number; email: string };

const FIELDS: { name: string; label: string; type?: string; autoComplete: string; required?: boolean; wide?: boolean }[] = [
  { name: "name", label: "Full name", autoComplete: "name", required: true, wide: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "phone", label: "Phone (optional)", type: "tel", autoComplete: "tel" },
  { name: "address", label: "Street address", autoComplete: "street-address", required: true, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", required: true },
  { name: "postal_code", label: "Postal code", autoComplete: "postal-code" },
  { name: "country", label: "Country", autoComplete: "country-name", required: true, wide: true },
];

export default function CheckoutForm() {
  const { items, subtotal, clear } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);

  const shipping = subtotal >= FREE_SHIPPING_AT || subtotal === 0 ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const hasDemoItems = items.some((i) => typeof i.id !== "number");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    const { data: res, error: err } = await supabase().rpc("place_order", {
      p_items: items.map((i) => ({ id: i.id, qty: i.qty })),
      p_customer: data,
    });
    setBusy(false);
    if (err) {
      setError(err.message || "Something went wrong. Please try again.");
      return;
    }
    const r = res as { number: number; total: number };
    setPlaced({ number: r.number, total: Number(r.total), email: data.email });
    clear();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (placed) {
    return (
      <section className="checkout-done">
        <div className="done-mark" aria-hidden="true">✓</div>
        <p className="eyebrow gold">Order #{placed.number}</p>
        <h1>Thank you — your order is in.</h1>
        <p className="lede">We&rsquo;ve recorded your order for {formatPrice(placed.total)}. We&rsquo;ll be in touch at <strong>{placed.email}</strong> about payment and delivery.</p>
        <Link href="/" className="btn btn-gold">Back to the shop</Link>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="checkout-done">
        <h1>Your cart is empty</h1>
        <p className="lede">Add a belt or buckle, then come back here to check out.</p>
        <Link href="/#shop" className="btn btn-gold">Shop best sellers</Link>
      </section>
    );
  }

  return (
    <div className="checkout-grid">
      <form className="checkout-form" onSubmit={onSubmit} noValidate={false}>
        <p className="eyebrow gold">Checkout</p>
        <h1>Delivery details</h1>
        <div className="field-grid">
          {FIELDS.map((f) => (
            <label key={f.name} className={`field ${f.wide ? "wide" : ""}`}>
              <span>{f.label}</span>
              <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required={f.required} maxLength={f.name === "address" ? 300 : 120} />
            </label>
          ))}
          <label className="field wide">
            <span>Order notes (optional)</span>
            <textarea name="notes" rows={3} maxLength={500} placeholder="Gift message, delivery instructions…" />
          </label>
        </div>
        <p className="pay-note">No payment is taken online yet. Placing the order reserves your items, and we&rsquo;ll email you to arrange payment and delivery.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        {hasDemoItems && <p className="form-error" role="alert">Your cart has sample items from an older version of the shop. Remove them and add products again.</p>}
        <button type="submit" className="btn btn-gold btn-shine btn-block" disabled={busy || hasDemoItems}>
          {busy ? "Placing order…" : `Place order · ${formatPrice(total)}`}
        </button>
      </form>

      <aside className="checkout-summary">
        <h2>Order summary</h2>
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <div className="cart-thumb">
                {i.image && <Image src={i.image} alt="" width={60} height={60} loading="eager" placeholder="blur" blurDataURL={BLUR_LIGHT} unoptimized={!canOptimize(i.image)} />}
                <span className="thumb-qty">{i.qty}</span>
              </div>
              <span className="sum-name">{i.name}</span>
              <span>{formatPrice(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
          <div><dt>Shipping</dt><dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd></div>
          <div className="sum-total"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
        </dl>
        <p className="muted small">Prices are confirmed by our system when you place the order.</p>
      </aside>
    </div>
  );
}
