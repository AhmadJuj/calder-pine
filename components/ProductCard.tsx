import Image from "next/image";
import Link from "next/link";
import BeltArt from "@/components/BeltArt";
import BuckleMedia from "@/components/BuckleMedia";
import { AddToCart } from "@/components/cart";
import { isSoldOut, productHref } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { BLUR_LIGHT, canOptimize } from "@/lib/images";
import type { Product } from "@/lib/products";

const SIZES = "(max-width: 520px) 92vw, (max-width: 1000px) 46vw, 400px";

/** One product in the shop. With hoverImage, pointing at the photo shows a second one (buckle on a belt, strap grain). */
export default function ProductCard({ p, delay = 0, hoverImage = null, hoverLabels }: { p: Product; delay?: number; hoverImage?: string | null; hoverLabels?: [string, string] }) {
  const soldOut = isSoldOut(p);
  return (
    <article className={`card ${soldOut ? "is-sold-out" : ""}`} data-reveal style={{ "--d": `${delay * 90}ms` } as React.CSSProperties}>
      <div className={`card-media ${p.image_url ? "has-photo" : ""}`}>
        {soldOut ? <span className="tag">Sold out</span> : p.tag && <span className="tag">{p.tag}</span>}
        {p.image_url && hoverImage ? (
          <BuckleMedia name={p.name} href={productHref(p)} image={p.image_url} onBelt={hoverImage} sizes={SIZES} labels={hoverLabels} />
        ) : (
          <Link href={productHref(p)} className="card-link" aria-label={p.name}>
            {p.image_url ? (
              <Image src={p.image_url} alt="" fill className="card-photo" sizes={SIZES} placeholder="blur" blurDataURL={BLUR_LIGHT} quality={75} unoptimized={!canOptimize(p.image_url)} />
            ) : (
              <BeltArt id={String(p.id)} strap={p.strap_color ?? "#123c33"} buckle={p.buckle_color ?? "#c9a24a"} accent={p.accent_color ?? "#f6e3a4"} />
            )}
          </Link>
        )}
      </div>
      <div className="card-body">
        <h3><Link href={productHref(p)}>{p.name}</Link></h3>
        {p.subtitle && <p className="muted">{p.subtitle}</p>}
        <div className="card-foot">
          <span className="price">{formatPrice(p.price)}</span>
          {soldOut ? (
            <button type="button" className="btn btn-ghost btn-sm add-btn" disabled>Sold out</button>
          ) : (
            <AddToCart product={{ id: p.id, name: p.name, price: p.price, image: p.image_url }} />
          )}
        </div>
      </div>
    </article>
  );
}
