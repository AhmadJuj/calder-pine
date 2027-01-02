import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BeltArt from "@/components/BeltArt";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Motion from "@/components/Motion";
import ProductGallery from "@/components/ProductGallery";
import SimpleHeader from "@/components/SimpleHeader";
import { AddToCart } from "@/components/cart";
import { getBuilder, isSoldOut, onBelt, slugOf, strapPhotos } from "@/lib/catalog";
import { getProducts, formatPrice } from "@/lib/products";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProducts()).products.map((p) => ({ slug: slugOf(p) }));
}

async function load(params: Props["params"]) {
  const { slug } = await params;
  const { products } = await getProducts();
  return { products, p: products.find((x) => slugOf(x) === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { p } = await load(params);
  return p ? { title: `${p.name} | Emerald Belts`, description: p.subtitle ?? undefined } : {};
}

export default async function ProductPage({ params }: Props) {
  const [{ products, p }, settings] = await Promise.all([load(params), getSettings()]);
  if (!p) notFound();
  const builder = getBuilder(products);
  const worn = onBelt(p, builder);
  const detail = strapPhotos(p, builder);
  const combo = Object.values(builder.combos).find((c) => c.product?.id === p.id);
  return (
    <>
      <Motion />
      <SimpleHeader />
      <main className="inner">
        <div className="b-grid p-grid">
          {p.image_url ? <ProductGallery shots={[...(detail.length ? detail : [{ image: p.image_url, label: combo ? "Full belt" : p.name }]), ...(combo ? [{ image: combo.closeup, label: "Buckle close-up" }] : []), ...worn]} /> : (
            <div className="b-stage"><BeltArt id={String(p.id)} strap={p.strap_color ?? "#123c33"} buckle={p.buckle_color ?? "#c9a24a"} accent={p.accent_color ?? "#f6e3a4"} /></div>
          )}
          <div className="b-panel">
            <h1>{p.name}</h1>
            {p.subtitle && <p className="muted">{p.subtitle}</p>}
            <p className="b-price"><strong>{formatPrice(p.price)}</strong></p>
            {isSoldOut(p) ? <button type="button" className="btn btn-primary btn-block" disabled>Sold out</button> : (
              <div className="b-buy"><AddToCart product={{ id: p.id, name: p.name, price: p.price, image: p.image_url }} className="btn btn-primary btn-block" /></div>
            )}
            {worn.length > 0 && <p className="b-pair">Need the rest of the belt? <Link href={worn[0].href}>Create a complete belt</Link> with it.</p>}
            {combo && <p className="b-pair">Want a different strap or buckle? <Link href="/build">Create your own belt</Link>.</p>}
            <Faq settings={settings} scope="product" />
          </div>
        </div>
      </main>
      <Footer storeName={settings.store_name} />
    </>
  );
}
