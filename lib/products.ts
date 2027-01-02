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
  stock?: number | null; // empty = unlimited
};

/** Shown until the Supabase table exists or if it can't be reached. */
export const fallbackProducts: Product[] = [
  { id: "f1", name: "The Halo Belt in Onyx", subtitle: "A ring of bronze dots on a gloss black face. No holes anywhere.", price: 2499, image_url: "/products/halo-belt-onyx.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f2", name: "The Meridian Belt in Storm", subtitle: "Bronze hands on a black face. The buckle people ask about.", price: 2499, image_url: "/products/meridian-belt-storm.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f8", name: "The Halo Belt in Storm", subtitle: "Bronze dots on gloss black, with a bold grain strap.", price: 2499, image_url: "/products/halo-belt-storm.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f9", name: "The Meridian Belt in Onyx", subtitle: "Bronze clock hands, with a smart stitched strap.", price: 2499, image_url: "/products/meridian-belt-onyx.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f3", name: "The Black Pair", subtitle: "Two straps. Two buckles. Four belts.", price: 4499, image_url: "/products/black-pair.webp", tag: "Bundle", strap_color: null, buckle_color: null, accent_color: null },
  { id: "f4", name: "Halo Buckle in Black", subtitle: "A fine border of bronze dots on gloss black.", price: 1299, image_url: "/products/halo-buckle-black.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f5", name: "Meridian Buckle in Black", subtitle: "Slim bronze hands on a deep black face.", price: 1299, image_url: "/products/meridian-buckle-black.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f6", name: "Onyx Stitched Strap in Black", subtitle: "The smart one: raised centre, stitched edges.", price: 1499, image_url: "/products/onyx-stitched-strap.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
  { id: "f7", name: "Storm Grain Strap in Black", subtitle: "The rugged one: bold crinkle, no stitching.", price: 1499, image_url: "/products/storm-grain-strap.webp", tag: null, strap_color: null, buckle_color: null, accent_color: null },
];

export async function getProducts(): Promise<{ products: Product[]; source: "supabase" | "fallback" }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { products: fallbackProducts, source: "fallback" };

  try {
    const res = await fetch(
      `${url}/rest/v1/products?select=*&active=eq.true&order=sort_order.asc,id.asc`,
      { headers: { apikey: key }, next: { revalidate: 60 } } // re-reads the table at most once a minute
    );
    if (!res.ok) {
      console.warn(`[products] Supabase returned ${res.status}; showing fallback products.`);
      return { products: fallbackProducts, source: "fallback" };
    }
    const rows = (await res.json()) as Product[];
    if (!rows.length) return { products: fallbackProducts, source: "fallback" };
    return {
      products: rows.map((r) => ({ id: r.id, name: r.name, subtitle: r.subtitle, price: Number(r.price), image_url: r.image_url, tag: r.tag, strap_color: r.strap_color, buckle_color: r.buckle_color, accent_color: r.accent_color, stock: r.stock ?? null })),
      source: "supabase",
    };
  } catch (e) {
    console.warn("[products] Could not reach Supabase; showing fallback products.", e);
    return { products: fallbackProducts, source: "fallback" };
  }
}

export { formatPrice } from "@/lib/format";
