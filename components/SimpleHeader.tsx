import Link from "next/link";
import { CartButton } from "@/components/cart";

/** Compact header for inner pages (checkout, admin). */
export default function SimpleHeader({ cart = true, children }: { cart?: boolean; children?: React.ReactNode }) {
  return (
    <header className="header simple-header">
      <Link href="/" className="back-link">← Shop</Link>
      <Link href="/" className="logo" aria-label="Emerald Belts home">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M7 3h10l4.5 5.5L12 21 2.5 8.5Z" fill="currentColor" />
          <path d="M2.5 8.5h19M7 3l2.2 5.5L12 21l2.8-12.5L17 3M9.2 8.5h5.6" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="0.9" strokeLinejoin="round" />
        </svg>
        <span>EMERALD BELTS</span>
      </Link>
      <div className="nav-right">{children}{cart && <CartButton />}</div>
      <span className="header-line" aria-hidden="true" />
    </header>
  );
}
