import Link from "next/link";
import { CartButton } from "@/components/cart";

/** Compact header for inner pages (checkout, admin). */
export default function SimpleHeader({ cart = true, children }: { cart?: boolean; children?: React.ReactNode }) {
  return (
    <header className="header simple-header">
      <Link href="/" className="back-link">← Shop</Link>
      <Link href="/" className="logo" aria-label="Calder & Pine home">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M12 2 L5 12 H9 L4 19 H20 L15 12 H19 Z" fill="currentColor" />
          <rect x="11" y="19" width="2" height="3" fill="currentColor" />
        </svg>
        <span>CALDER &amp; PINE</span>
      </Link>
      <div className="nav-right">{children}{cart && <CartButton />}</div>
      <span className="header-line" aria-hidden="true" />
    </header>
  );
}
