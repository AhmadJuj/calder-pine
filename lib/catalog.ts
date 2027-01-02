import type { Product } from "@/lib/products";

export type Kind = "belt" | "buckle" | "strap";
export type StrapKey = "onyx" | "storm";
export type BuckleKey = "halo" | "meridian";
export type Part<K extends string> = { key: K; name: string; note: string; image: string; product: Product | null };
export type Combo = { key: string; image: string; product: Product | null };
export type BuilderData = { straps: Part<StrapKey>[]; buckles: Part<BuckleKey>[]; combos: Record<string, Combo>; pair: Product | null };

/** Products are grouped by name, so new ones added in the admin panel land in the right section. */
export function kindOf(p: Product): Kind {
  if (/\bbelt\b/i.test(p.name)) return "belt";
  if (/\bbuckle\b/i.test(p.name)) return "buckle";
  if (/\bstrap\b/i.test(p.name)) return "strap";
  return "belt"; // bundles and anything else
}

export const slugOf = (p: Product) => p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const productHref = (p: Product) => `/shop/${slugOf(p)}`;
export const isSoldOut = (p: Product) => p.stock != null && p.stock <= 0;

const STRAPS: { key: StrapKey; name: string; find: RegExp; note: string }[] = [
  { key: "onyx", name: "Onyx Stitched", find: /\bonyx\b.*\bstrap\b/i, note: "Raised centre, stitched edges" },
  { key: "storm", name: "Storm Grain", find: /\bstorm\b.*\bstrap\b/i, note: "Bold crinkle, no stitching" },
];
const BUCKLES: { key: BuckleKey; name: string; find: RegExp; note: string; image: string }[] = [
  { key: "halo", name: "Halo", find: /\bhalo buckle\b/i, note: "A border of bronze dots", image: "/products/halo-buckle-black.webp" },
  { key: "meridian", name: "Meridian", find: /\bmeridian buckle\b/i, note: "Slim bronze clock hands", image: "/products/meridian-buckle-black.webp" },
];

export const comboKey = (buckle: string, strap: string) => `${buckle}-${strap}`;

/** Everything the belt builder needs. To sell a new strap or buckle, add it above with its images in /public/builder. */
export function getBuilder(products: Product[]): BuilderData {
  const find = (re: RegExp) => products.find((p) => re.test(p.name)) ?? null;
  const combos: Record<string, Combo> = {};
  for (const b of BUCKLES) for (const s of STRAPS) {
    const key = comboKey(b.key, s.key);
    combos[key] = { key, image: `/builder/${key}.webp`, product: find(new RegExp(`\\b${b.key} belt in ${s.key}\\b`, "i")) };
  }
  return {
    straps: STRAPS.map((s) => ({ key: s.key, name: s.name, note: s.note, image: `/builder/strap-${s.key}.webp`, product: find(s.find) })),
    buckles: BUCKLES.map((b) => ({ key: b.key, name: b.name, note: b.note, image: b.image, product: find(b.find) })),
    combos,
    pair: find(/\bblack pair\b/i),
  };
}

/** For a strap or buckle: what it looks like on finished belts. Empty for everything else. */
export function onBelt(p: Product, b: BuilderData): { image: string; label: string; href: string }[] {
  const buckle = b.buckles.find((x) => x.product?.id === p.id);
  if (buckle) return b.straps.map((s) => ({ image: b.combos[comboKey(buckle.key, s.key)].image, label: `On the ${s.name} strap`, href: `/build?buckle=${buckle.key}&strap=${s.key}` }));
  const strap = b.straps.find((x) => x.product?.id === p.id);
  if (strap) return b.buckles.map((k) => ({ image: b.combos[comboKey(k.key, strap.key)].image, label: `With the ${k.name} buckle`, href: `/build?buckle=${k.key}&strap=${strap.key}` }));
  return [];
}

/** The square photo shown when a shopper hovers a buckle card. */
export function buckleHoverImage(p: Product, products: Product[], b: BuilderData): string | null {
  const buckle = b.buckles.find((x) => x.product?.id === p.id);
  if (!buckle) return null;
  const strap = buckle.key === "halo" ? "onyx" : "storm";
  return b.combos[comboKey(buckle.key, strap)].product?.image_url ?? `/products/${buckle.key}-belt-${strap}.webp`;
}
