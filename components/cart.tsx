"use client";
import { createContext, useContext, useState } from "react";

type Cart = { count: number; add: () => void; last: string | null; setLast: (s: string) => void };
const Ctx = createContext<Cart>({ count: 0, add: () => {}, last: null, setLast: () => {} });

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  const [last, setLast] = useState<string | null>(null);
  return <Ctx.Provider value={{ count, add: () => setCount((c) => c + 1), last, setLast }}>{children}</Ctx.Provider>;
}

export const useCart = () => useContext(Ctx);

export function CartCount() {
  const { count } = useCart();
  return count > 0 ? <span key={count} className="cart-badge">{count}</span> : null;
}

export function AddToCart({ name }: { name: string }) {
  const { add, setLast } = useCart();
  const [added, setAdded] = useState(false);
  return (
    <button
      className="btn btn-ghost btn-sm"
      onClick={() => {
        add();
        setLast(name);
        setAdded(true);
        setTimeout(() => setAdded(false), 1400);
      }}
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}
