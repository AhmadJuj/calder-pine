"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { AddToCart, useCart } from "@/components/cart";
import { comboKey, isSoldOut, type BuckleKey, type BuilderData, type StrapKey } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

type Step = 1 | 2 | 3;
const PROMPT: Record<Step, string> = { 1: "Choose your strap", 2: "Choose your buckle", 3: "Your finished belt" };

/** Strap, then buckle, then the finished belt. The choice is kept in the address bar, so a belt can be shared. */
export default function BeltBuilder({ data, children }: { data: BuilderData; children: React.ReactNode }) {
  const [strapKey, setStrap] = useState<StrapKey | null>(null);
  const [buckleKey, setBuckle] = useState<BuckleKey | null>(null);
  const [step, setStep] = useState<Step>(1);
  const [close, setClose] = useState(false); // front-on close-up of the finished belt
  const heading = useRef<HTMLHeadingElement>(null);
  const { add } = useCart();
  const router = useRouter();

  const strap = data.straps.find((s) => s.key === strapKey) ?? null;
  const buckle = data.buckles.find((b) => b.key === buckleKey) ?? null;
  const combo = strap && buckle ? data.combos[comboKey(buckle.key, strap.key)] : null;
  const belt = combo?.product ?? null;

  // Open with the choice from the link, for example /build?buckle=halo
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const s = data.straps.find((x) => x.key === q.get("strap"))?.key ?? null;
    const b = data.buckles.find((x) => x.key === q.get("buckle"))?.key ?? null;
    setStrap(s);
    setBuckle(b);
    setStep(s && b ? 3 : s ? 2 : 1);
  }, [data]);

  function go(next: Step) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  function remember(s: StrapKey | null, b: BuckleKey | null) {
    const q = new URLSearchParams();
    if (s) q.set("strap", s);
    if (b) q.set("buckle", b);
    window.history.replaceState(null, "", `/build?${q}`);
  }
  function pickStrap(k: StrapKey) {
    setStrap(k);
    remember(k, buckleKey);
    go(buckleKey ? 3 : 2);
  }
  function pickBuckle(k: BuckleKey) {
    setBuckle(k);
    remember(strapKey, k);
    go(strapKey ? 3 : 1);
  }

  const shown = (close && step === 3 ? combo?.closeup : combo?.image) ?? strap?.image ?? buckle?.image ?? null;
  const layers = [...data.straps.map((s) => s.image), ...Object.values(data.combos).map((c) => c.image), ...data.buckles.map((b) => b.image), ...(combo ? [combo.closeup] : [])];
  const apart = strap?.product && buckle?.product ? strap.product.price + buckle.product.price : 0;
  const saving = belt ? apart - belt.price : 0;
  const pairSaving = data.pair ? [...data.straps, ...data.buckles].reduce((n, x) => n + (x.product?.price ?? NaN), 0) - data.pair.price : 0;
  const line = belt && { id: belt.id, name: belt.name, price: belt.price, image: belt.image_url };

  return (
    <div className="builder">
      <ol className="b-steps">
        {([1, 2, 3] as Step[]).map((n) => {
          const done = n === 1 ? !!strap : n === 2 ? !!buckle : false;
          const open = n === 1 || n === 2 || !!combo;
          return (
            <li key={n}>
              <button type="button" className={`${step === n ? "is-on" : ""} ${done ? "is-done" : ""}`} aria-current={step === n ? "step" : undefined} disabled={!open} onClick={() => go(n)}>
                <span aria-hidden="true">{done ? <Icon name="check" size={16} /> : n}</span>{n === 1 ? "Strap" : n === 2 ? "Buckle" : "Your belt"}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="b-grid">
        <div className="p-gallery">
        <div className="b-stage">
          {layers.map((src) => (
            <Image key={src} src={src} alt={src === shown ? (belt?.name ?? [strap && `${strap.name} strap`, buckle && `${buckle.name} buckle`].filter(Boolean).join(", ")) : ""} aria-hidden={src !== shown}
              fill sizes="(max-width: 900px) 94vw, 680px" quality={75} loading="eager" className={src === shown ? "is-shown" : ""} />
          ))}
          {!shown && <p className="b-empty">Your belt appears here as you choose.</p>}
        </div>
        {combo && step === 3 && (
          <div className="p-thumbs">
            {[{ on: false, src: combo.image, label: "Full belt" }, { on: true, src: combo.closeup, label: "Buckle close-up" }].map((t) => (
              <button key={t.label} type="button" className={close === t.on ? "is-on" : ""} aria-pressed={close === t.on} onClick={() => setClose(t.on)}>
                <Image src={t.src} alt="" width={120} height={90} sizes="120px" quality={75} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        )}
        </div>

        <div className="b-panel">
          <h2 ref={heading} tabIndex={-1}>{step === 3 && belt ? belt.name : PROMPT[step]}</h2>

          {step === 1 && (
            <div className="b-options">
              {data.straps.map((s) => (
                <button key={s.key} type="button" className={`b-option ${strapKey === s.key ? "is-on" : ""}`} aria-pressed={strapKey === s.key} onClick={() => pickStrap(s.key)}>
                  <Image src={s.thumb ?? s.image} alt="" width={280} height={210} sizes="(max-width: 900px) 44vw, 240px" quality={75} />
                  <strong>{s.name}</strong><span>{s.note}</span>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="b-options">
              {data.buckles.map((b) => (
                <button key={b.key} type="button" className={`b-option ${buckleKey === b.key ? "is-on" : ""}`} aria-pressed={buckleKey === b.key} onClick={() => pickBuckle(b.key)}>
                  <Image src={b.image} alt="" width={280} height={210} sizes="(max-width: 900px) 44vw, 240px" quality={75} />
                  <strong>{b.name}</strong><span>{b.note}</span>
                </button>
              ))}
            </div>
          )}

          {step === 3 && strap && buckle && (
            <>
              <ul className="b-picks">
                <li><span>Strap</span><strong>{strap.name}</strong><button type="button" className="link-btn" onClick={() => go(1)}>Change<span className="sr-only"> strap</span></button></li>
                <li><span>Buckle</span><strong>{buckle.name}</strong><button type="button" className="link-btn" onClick={() => go(2)}>Change<span className="sr-only"> buckle</span></button></li>
              </ul>
              {belt && line ? (
                <>
                  <p className="b-price"><strong>{formatPrice(belt.price)}</strong>{saving > 0 && <span>You save {formatPrice(saving)} compared with buying them separately</span>}</p>
                  {isSoldOut(belt) ? <button type="button" className="btn btn-primary btn-block" disabled>Sold out</button> : (
                    <div className="b-buy">
                      <AddToCart product={line} className="btn btn-primary btn-block" />
                      <button type="button" className="btn btn-ghost btn-block" onClick={() => { add(line); router.push("/checkout"); }}>Buy now</button>
                    </div>
                  )}
                </>
              ) : <p className="form-error">This combination isn&rsquo;t available right now. Please choose another strap or buckle.</p>}
              {data.pair && !isSoldOut(data.pair) && (
                <p className="b-pair">Can&rsquo;t decide? <Link href="/shop/the-black-pair">The Black Pair</Link> has both straps and both buckles for {formatPrice(data.pair.price)}{pairSaving > 0 ? `, which saves you ${formatPrice(pairSaving)}` : ""}.</p>
              )}
              {children}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
