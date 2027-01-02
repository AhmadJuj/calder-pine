"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = { id: number | string; name: string; price: number; image: string | null; qty: number };
type AddInput = Omit<CartItem, "qty">;

type Cart = {
  items: CartItem[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (item: AddInput, qty?: number) => void;
  setQty: (id: CartItem["id"], qty: number) => void;
  remove: (id: CartItem["id"]) => void;
  clear: () => void;
};

const KEY = "cp-cart-v1";
const MAX_QTY = 20;
const Ctx = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Restore the cart saved in this browser
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setItems(saved);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);
  // Keep tabs in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setItems(JSON.parse(e.newValue || "[]"));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((item: AddInput, qty = 1) => {
    setItems((prev) => {
      const hit = prev.find((i) => i.id === item.id);
      if (hit) return prev.map((i) => (i.id === item.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i));
      return [...prev, { ...item, qty }];
    });
  }, []);
  const setQty = useCallback((id: CartItem["id"], qty: number) => {
    setItems((prev) => (qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty: Math.min(MAX_QTY, qty) } : i))));
  }, []);
  const remove = useCallback((id: CartItem["id"]) => setItems((prev) => prev.filter((i) => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<Cart>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = Math.round(items.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100;
    return { items, count, subtotal, open, setOpen, add, setQty, remove, clear };
  }, [items, open, add, setQty, remove, clear]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}

/** Header cart icon: shows the count and opens the drawer. */
export function CartButton() {
  const { count, setOpen } = useCart();
  return (
    <button type="button" className="cart-link icon-btn" aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`} onClick={() => setOpen(true)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 4h2.3l2.6 11.200h10.800L20.500 7.500H5.700" />
        <circle cx="8.800" cy="19.200" r="1.500" />
        <circle cx="16.800" cy="19.200" r="1.500" />
      </svg>
      {count > 0 && <span key={count} className="cart-badge">{count}</span>}
    </button>
  );
}

/** Product card button: adds the item, briefly confirms, then opens the drawer. */
export function AddToCart({ product, className = "btn btn-ghost btn-sm" }: { product: AddInput; className?: string }) {
  const { add, setOpen } = useCart();
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      className={`${className} add-btn ${added ? "is-added" : ""}`}
      onClick={() => {
        add(product);
        setAdded(true);
        setTimeout(() => setOpen(true), 350);
        setTimeout(() => setAdded(false), 1500);
      }}
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}
