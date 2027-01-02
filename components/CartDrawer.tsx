"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCart } from "@/components/cart";
import { BLUR_LIGHT, canOptimize } from "@/lib/images";
import { useSettings } from "@/components/settings";
import { formatPrice } from "@/lib/format";

/** Slide-out cart. Rendered once in the root layout, outside the header. */
export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove, subtotal, count } = useCart();
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  const { free_shipping_at: FREE_SHIPPING_AT } = useSettings();
  const toFree = Math.max(0, FREE_SHIPPING_AT - subtotal);
  const pct = FREE_SHIPPING_AT > 0 ? Math.min(100, (subtotal / FREE_SHIPPING_AT) * 100) : 100;

  useEffect(() => {
    document.documentElement.classList.toggle("cart-open", open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <div className={`cart-layer ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="cart-scrim" onClick={() => setOpen(false)} />
      <aside className="cart-panel" role="dialog" aria-modal="true" aria-label="Your cart" tabIndex={-1} ref={panel}>
        <header className="cart-head">
          <h2>Your cart <span>({count})</span></h2>
          <button type="button" className="icon-btn" aria-label="Close cart" onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>

        <div className="ship-meter">
          <p>{toFree > 0 ? <>You&rsquo;re <strong>{formatPrice(toFree)}</strong> away from free shipping</> : <>You&rsquo;ve unlocked <strong>free shipping</strong></>}</p>
          <div className="ship-bar"><span style={{ width: `${pct}%` }} /></div>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <p>Your cart is empty.</p>
            <button type="button" className="btn btn-gold" onClick={() => { setOpen(false); const shop = document.querySelector("#shop"); if (shop) shop.scrollIntoView({ behavior: "smooth" }); else router.push("/#shop"); }}>
              Shop belts
            </button>
          </div>
        ) : (
          <ul className="cart-lines">
            {items.map((i) => (
              <li key={i.id} className="cart-line">
                <div className="cart-thumb">
                  {i.image ? (
                    <Image src={i.image} alt="" width={76} height={76} loading="eager" placeholder="blur" blurDataURL={BLUR_LIGHT} unoptimized={!canOptimize(i.image)} />
                  ) : (
                    <span aria-hidden="true">◆</span>
                  )}
                </div>
                <div className="cart-info">
                  <p className="cart-name">{i.name}</p>
                  <p className="muted">{formatPrice(i.price)}</p>
                  <div className="qty">
                    <button type="button" aria-label={`Decrease ${i.name}`} onClick={() => setQty(i.id, i.qty - 1)}>−</button>
                    <span aria-live="polite">{i.qty}</span>
                    <button type="button" aria-label={`Increase ${i.name}`} onClick={() => setQty(i.id, i.qty + 1)} disabled={i.qty >= 20}>+</button>
                  </div>
                </div>
                <div className="cart-right">
                  <p className="cart-line-total">{formatPrice(i.price * i.qty)}</p>
                  <button type="button" className="link-btn" onClick={() => remove(i.id)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {items.length > 0 && (
          <footer className="cart-foot">
            <div className="cart-sub"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
            <p className="muted small">Shipping is calculated at checkout.</p>
            <Link href="/checkout" className="btn btn-gold btn-shine btn-block" onClick={() => setOpen(false)}>Checkout</Link>
          </footer>
        )}
      </aside>
    </div>
  );
}
