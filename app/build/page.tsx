import type { Metadata } from "next";
import BeltBuilder from "@/components/BeltBuilder";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Motion from "@/components/Motion";
import SimpleHeader from "@/components/SimpleHeader";
import { getBuilder } from "@/lib/catalog";
import { getProducts } from "@/lib/products";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Create your belt | Emerald Belts",
  description: "Choose a strap, choose a buckle, and see your finished belt before you order.",
};

export default async function BuildPage() {
  const [{ products }, settings] = await Promise.all([getProducts(), getSettings()]);
  return (
    <>
      <Motion />
      <SimpleHeader />
      <main className="inner">
        <div className="inner-head">
          <h1>Create your belt</h1>
          <p>Choose a strap, choose a buckle, and see it finished before you order.</p>
        </div>
        <BeltBuilder data={getBuilder(products)}><Faq settings={settings} scope="product" /></BeltBuilder>
      </main>
      <Footer storeName={settings.store_name} />
    </>
  );
}
