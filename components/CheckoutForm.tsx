"use client";
import Icon from "@/components/Icon";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart";
import { BLUR_LIGHT, canOptimize } from "@/lib/images";
import { supabase } from "@/lib/supabase";
import { useSettings } from "@/components/settings";
import { whatsappLink } from "@/lib/settings";
import { formatPrice } from "@/lib/format";
import { INSTAGRAM_DM_URL } from "@/lib/social";
import PaymentDetails from "@/components/PaymentDetails";
import ReceiptUpload from "@/components/ReceiptUpload";

type Placed = { id: string; number: number; total: number; email?: string; method: "cod" | "transfer" };

// A transfer order waiting for its receipt is remembered in this browser, so the customer can
// leave to pay in their banking app and still find the account details and upload box afterwards.
const PENDING_KEY = "eb-pending-transfer";
const PENDING_DAYS = 14;

function readPending(): Placed | null {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
    if (p?.id && Date.now() - p.at < PENDING_DAYS * 864e5) return { id: p.id, number: p.number, total: p.total, method: "transfer" };
    localStorage.removeItem(PENDING_KEY);
  } catch {}
  return null;
}
function savePending(p: Placed | null) {
  try {
    if (p) localStorage.setItem(PENDING_KEY, JSON.stringify({ id: p.id, number: p.number, total: p.total, at: Date.now() }));
    else localStorage.removeItem(PENDING_KEY);
  } catch {}
}

function AskOnInstagram() {
  return (
    <p className="ask-ig">Questions about your order? <a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer">Message us on Instagram</a> <span>(optional)</span></p>
  );
}

const FIELDS: { name: string; label: string; type?: string; autoComplete: string; required?: boolean; wide?: boolean; value?: string }[] = [
  { name: "name", label: "Full name", autoComplete: "name", required: true, wide: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "phone", label: "Phone / WhatsApp", type: "tel", autoComplete: "tel", required: true },
  { name: "address", label: "Street address", autoComplete: "street-address", required: true, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", required: true },
  { name: "postal_code", label: "Postal code", autoComplete: "postal-code" },
  { name: "country", label: "Country", autoComplete: "country-name", required: true, wide: true, value: "Pakistan" },
];

export default function CheckoutForm() {
  const { items, subtotal, clear } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [pending, setPending] = useState<Placed | null>(null);
  useEffect(() => setPending(readPending()), []);

  const settings = useSettings();
  const methods = [
    settings.cod_enabled && { id: "cod" as const, label: "Cash on delivery", hint: "Pay the rider when your order arrives." },
    settings.transfer_enabled && { id: "transfer" as const, label: "JazzCash / bank transfer", hint: "We'll show the account details next. Pay, then upload your receipt there." },
  ].filter(Boolean) as { id: "cod" | "transfer"; label: string; hint: string }[];
  const [method, setMethod] = useState<"cod" | "transfer">(methods[0]?.id ?? "cod");
  const shipping = subtotal >= settings.free_shipping_at || subtotal === 0 ? 0 : settings.shipping_fee;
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
    const r = res as { id: string; number: number; total: number };
    const order: Placed = { id: r.id, number: r.number, total: Number(r.total), email: data.email, method: data.payment_method === "transfer" ? "transfer" : "cod" };
    setPlaced(order);
    if (order.method === "transfer") savePending(order);
    clear();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (placed) {
    return (
      <section className="checkout-done">
        <div className="done-mark" aria-hidden="true"><Icon name="check" size={34} /></div>
        <p className="eyebrow gold">Order #{placed.number}</p>
        <h1>Thank you — your order is in.</h1>
        {placed.method === "cod" ? (
          <p className="lede">Your total is <strong>{formatPrice(placed.total)}</strong>, paid in cash on delivery. We&rsquo;ll call or WhatsApp you to confirm, and email updates to <strong>{placed.email}</strong>.</p>
        ) : (
          <>
            <p className="lede">Please send <strong>{formatPrice(placed.total)}</strong> and include order <strong>#{placed.number}</strong> as the reference. We ship as soon as the payment arrives.</p>
            <PaymentDetails text={settings.transfer_details} />
            <ReceiptUpload orderId={placed.id} onSent={() => { savePending(null); setPending(null); }} />
          </>
        )}
        <div className="done-actions">
          {whatsappLink(settings.whatsapp) && (
            <a className="btn btn-ghost" href={whatsappLink(settings.whatsapp, `Hi, I just placed order #${placed.number} (${formatPrice(placed.total)}).`)!} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
          )}
          <Link href="/" className="btn btn-outline">Back to the shop</Link>
        </div>
        <AskOnInstagram />
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="checkout-done">
        <h1>Your cart is empty</h1>
        <p className="lede">Add a belt or buckle, then come back here to check out.</p>
        {pending && <button type="button" className="btn btn-outline" onClick={() => setPlaced(pending)}>Pay or upload receipt for order #{pending.number}</button>}
        <Link href="/#shop" className="btn btn-primary">Shop belts</Link>
      </section>
    );
  }

  return (
    <div className="checkout-grid">
      <form className="checkout-form" onSubmit={onSubmit} noValidate={false}>
        <p className="eyebrow gold">Checkout</p>
        <h1>Delivery details</h1>
        {pending && <p className="pay-note">Order #{pending.number} is waiting for payment. <button type="button" className="link-btn" onClick={() => setPlaced(pending)}>Pay or upload your receipt</button></p>}
        <div className="field-grid">
          {FIELDS.map((f) => (
            <label key={f.name} className={`field ${f.wide ? "wide" : ""}`}>
              <span>{f.label}</span>
              <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required={f.required} defaultValue={f.value} maxLength={f.name === "address" ? 300 : 120} />
            </label>
          ))}
          <label className="field wide">
            <span>Order notes (optional)</span>
            <textarea name="notes" rows={3} maxLength={500} placeholder="Gift message, delivery instructions…" />
          </label>
        </div>
        <fieldset className="pay-methods">
          <legend>Payment</legend>
          {methods.map((m) => (
            <label key={m.id} className={`pay-option ${method === m.id ? "is-on" : ""}`}>
              <input type="radio" name="payment_method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} />
              <span><strong>{m.label}</strong><em>{m.hint}</em></span>
            </label>
          ))}
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
        {hasDemoItems && <p className="form-error" role="alert">Your cart has sample items from an older version of the shop. Remove them and add products again.</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy || hasDemoItems}>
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
        <AskOnInstagram />
      </aside>
    </div>
  );
}
