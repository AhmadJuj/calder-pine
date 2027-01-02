import { formatPrice } from "@/lib/format";
import type { StoreSettings } from "@/lib/settings";
import { INSTAGRAM_DM_URL } from "@/lib/social";

type Item = { q: string; a: React.ReactNode };

const sizing: Item = { q: "How do I get my size?", a: "You don't pick one. Unclip the buckle, try the strap on, and trim the plain end with ordinary scissors. Cut a little at a time, because you can always take off more. Then clip the buckle back on." };
const mix: Item = { q: "Can I swap the buckle later?", a: "Yes. Both buckles fit both straps, so one extra buckle or strap gives you a new belt." };

const delivery = (s: StoreSettings): Item => ({
  q: "What does delivery cost?",
  a: `${formatPrice(s.shipping_fee)} per order, and free when you spend ${formatPrice(s.free_shipping_at)} or more.`,
});
function payment(s: StoreSettings): Item {
  const ways = [s.cod_enabled && "cash on delivery", s.transfer_enabled && "JazzCash or bank transfer"].filter(Boolean).join(", or by ");
  return { q: "How can I pay?", a: `You can pay by ${ways}.${s.transfer_enabled ? " For a transfer, we show the account details after you order, and you upload your receipt on the same page." : ""}` };
}

/** Questions and answers. "product" is the short list used beside an item. */
export default function Faq({ settings, scope = "all" }: { settings: StoreSettings; scope?: "all" | "product" }) {
  const items: Item[] = scope === "product" ? [sizing, mix, delivery(settings), payment(settings)] : [
    { q: "How does a belt with no holes work?", a: "A ridged track runs along the back of the strap. The buckle clicks into it as you pull, in quarter-inch steps, and holds there. Lift the small lever on the buckle to let go." },
    sizing, mix, delivery(settings), payment(settings),
    { q: "I have another question", a: <>Send us a message on <a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer">Instagram</a> and we&rsquo;ll reply there.</> },
  ];
  return (
    <div className="faq">
      {items.map((i) => (
        <details key={i.q}>
          <summary>{i.q}</summary>
          <p>{i.a}</p>
        </details>
      ))}
    </div>
  );
}
