export type Product = {
  id: number | string;
  name: string;
  subtitle: string | null;
  price: number;
  image_url: string | null;
  tag: string | null;
  strap_color: string | null;
  buckle_color: string | null;
  accent_color: string | null;
};

/** Shown until the Supabase table exists or if it can't be reached. */
export const fallbackProducts: Product[] = [
  { id: "f1", name: "Verde Gilt Buckle", subtitle: "Brushed brass · fits 1.5″ straps", price: 58, image_url: null, tag: null, strap_color: "#123c33", buckle_color: "#c9a24a", accent_color: "#f6e3a4" },
  { id: "f2", name: "Obsidian Track Belt", subtitle: "Full-grain leather · matte black", price: 74, image_url: null, tag: null, strap_color: "#191919", buckle_color: "#3a3a3a", accent_color: "#9b9b9b" },
  { id: "f3", name: "Tidewater Canvas", subtitle: "Woven strap · casual weekends", price: 49, image_url: null, tag: null, strap_color: "#1f5f57", buckle_color: "#a8a8a8", accent_color: "#f2f2f2" },
  { id: "f4", name: "Saddle & Gold Set", subtitle: "Strap + buckle gift box", price: 96, image_url: null, tag: "Gift set", strap_color: "#6b3a1f", buckle_color: "#c9a24a", accent_color: "#fbe9b4" },
];

export async function getProducts(): Promise<{ products: Product[]; source: "supabase" | "fallback" }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { products: fallbackProducts, source: "fallback" };

  try {
    const res = await fetch(
      `${url}/rest/v1/products?select=id,name,subtitle,price,image_url,tag,strap_color,buckle_color,accent_color&active=eq.true&order=sort_order.asc,id.asc`,
      { headers: { apikey: key }, next: { revalidate: 60 } } // re-reads the table at most once a minute
    );
    if (!res.ok) {
      console.warn(`[products] Supabase returned ${res.status}; showing fallback products.`);
      return { products: fallbackProducts, source: "fallback" };
    }
    const rows = (await res.json()) as Product[];
    if (!rows.length) return { products: fallbackProducts, source: "fallback" };
    return { products: rows.map((r) => ({ ...r, price: Number(r.price) })), source: "supabase" };
  } catch (e) {
    console.warn("[products] Could not reach Supabase; showing fallback products.", e);
    return { products: fallbackProducts, source: "fallback" };
  }
}

export const formatPrice = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
