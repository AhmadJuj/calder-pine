import Link from "next/link";
import { CartButton } from "@/components/cart";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";

/** Compact header for inner pages (checkout, admin). */
export default function SimpleHeader({ cart = true, children }: { cart?: boolean; children?: React.ReactNode }) {
  return (
    <header className="header simple-header">
      <Link href="/" className="back-link"><Icon name="back" size={18} /> Shop</Link>
      <Logo />
      <div className="nav-right">{children}{cart && <CartButton />}</div>
      <span className="header-line" aria-hidden="true" />
    </header>
  );
}
