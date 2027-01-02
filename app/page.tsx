import Image from "next/image";
import Link from "next/link";
import Faq from "@/components/Faq";
import FitComparison from "@/components/FitComparison";
import Motion from "@/components/Motion";
import Footer from "@/components/Footer";
import Gallery from "@/components/Gallery";
import HeroBelt from "@/components/HeroBelt";
import Logo from "@/components/Logo";
import MobileMenu from "@/components/MobileMenu";
import ProductCard from "@/components/ProductCard";
import { buckleHoverImage, getBuilder, isSoldOut, kindOf, productHref } from "@/lib/catalog";
import { BLUR, canOptimize } from "@/lib/images";

const STORY_PHOTO = "/founder.webp"; // the founder on graduation day
import { AddToCart, CartButton } from "@/components/cart";
import { getProducts, formatPrice } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { INSTAGRAM_URL } from "@/lib/social";

export const revalidate = 60;

// Switches for the pre-launch page
const COMING_SOON = true; // preorder banner; also replaces the top bar text from the admin settings
const SHOW_REVIEWS = false;
const SHOW_RATING = false;
const SHOW_GALLERY = false; // its stock photos show ordinary belts with holes

const steps = [
  { n: "01", t: "Pick a strap", d: "Onyx is smart and stitched. Storm is bold and textured. Both have a hidden track along the back." },
  { n: "02", t: "Pick a buckle", d: "Halo has a border of bronze dots. Meridian has slim clock hands. Every buckle fits every strap." },
  { n: "03", t: "Trim it once", d: "Cut it to length at home with scissors. It fits like this for years." },
];

// Real words from friends who bought a belt, lightly tidied for grammar
const reviews = [
  { q: "I'm a skinny guy, and I always had the hassle of punching extra holes in my belts. Emerald Belts made my life easy! I've been using mine for almost a year, and it still fits even though I've gained some weight.", a: "Muhammad Ali" },
  { q: "These belts are very easy to use, and to mix and match with my outfits. I can change the buckles and straps myself. I'd surely recommend them.", a: "Soha Batool" },
  { q: "The good thing about them is that you can use them as formal belts as well. Highly recommended.", a: "Arsal Amin" },
];

const trustItems = [...(SHOW_RATING ? ["★★★★★ 4.9 average rating"] : []), "Full-grain leather", "Lifetime buckle warranty", "Free exchanges", "60-night fit guarantee"];

const d = (i: number) => ({ "--d": `${i * 90}ms` }) as React.CSSProperties;

export default async function Home() {
  const [{ products }, settings] = await Promise.all([getProducts(), getSettings()]);
  const builder = getBuilder(products);
  const pair = builder.pair;
  const belts = products.filter((p) => kindOf(p) === "belt" && p.id !== pair?.id);
  const buckles = products.filter((p) => kindOf(p) === "buckle");
  const straps = products.filter((p) => kindOf(p) === "strap");
  const comboPrices = Object.values(builder.combos).flatMap((c) => (c.product ? [c.product.price] : []));
  const fromPrice = comboPrices.length ? Math.min(...comboPrices) : null;
  const pairSaving = pair ? [...builder.straps, ...builder.buckles].reduce((n, x) => n + (x.product?.price ?? NaN), 0) - pair.price : 0;
  return (
    <>
      <Motion />
      {COMING_SOON ? (
        <a className="announce announce-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Coming soon · Preorders on Instagram</a>
      ) : (
        <div className="announce">{settings.announcement}</div>
      )}

      <header className="header">
        <MobileMenu />
        <nav className="nav-left">
          <Link href="/build">Create yours</Link>
          <a href="#belts">Belts</a>
          <a href="#buckles">Buckles</a>
          <a href="#straps">Straps</a>
          <a href="#story">Our Story</a>
        </nav>
        <Logo href="#" />
        <div className="nav-right">
          <CartButton />
        </div>
        <span className="header-line" aria-hidden="true" />
      </header>

      {/* HERO */}
      <section className="hero marble">
        <div className="hero-copy">
          <p className="eyebrow gold intro" style={d(0)}>No holes.</p>
          <h1 aria-label="Belts that last, and fit just right.">
            <span className="line"><span className="intro" style={d(1)}>Belts that</span></span>
            <span className="line"><span className="intro" style={d(2)}>last, and fit</span></span>
            <span className="line"><span className="intro" style={d(3)}>just right.</span></span>
          </h1>
          <p className="lede intro" style={d(5)}>A hidden track replaces the holes, so you can adjust in quarter-inch steps. Swap the buckle or strap whenever you like.</p>
          <div className="hero-ctas intro" style={d(6)}>
            <Link href="/build" className="btn btn-gold btn-shine">Create your belt</Link>
            <a href="#shop" className="btn btn-outline">Shop belts</a>
          </div>
        </div>
        <div className="hero-3d-wrap" data-art>
          <HeroBelt />
        </div>
        <a href="#shop" className="scroll-cue" aria-label="Scroll to shop"><span /></a>
        <div className="sparks" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
      </section>

      <section className="trust" aria-label="Why Emerald Belts">
        <div className="marquee">
          {[0, 1].map((k) => (
            <div className="marquee-track" key={k} aria-hidden={k === 1}>
              {trustItems.map((t) => (
                <span key={t}>{t}<i>◆</i></span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* COMING SOON */}
      {COMING_SOON && (
        <section className="section preorder" aria-labelledby="preorder-title">
          <div data-reveal>
            <h2 id="preorder-title">Coming soon</h2>
            <p>Preorders on Instagram. Message us at <strong>@emerald_belts</strong> to reserve yours.</p>
            <a href={INSTAGRAM_URL} className="btn btn-gold btn-shine" target="_blank" rel="noopener noreferrer">Preorder on Instagram</a>
          </div>
        </section>
      )}

      {/* TWO WAYS TO BUY */}
      <section className="section ways" aria-label="Ways to buy">
        <article className="way" data-reveal>
          <Link href="/build" className="way-media" tabIndex={-1} aria-hidden="true">
            <Image src="/builder/halo-storm.webp" alt="" fill sizes="(max-width: 800px) 92vw, 560px" quality={75} />
          </Link>
          <div className="way-body">
            <h2>Create your own</h2>
            <p>Choose your strap and buckle, and see the finished belt before you order.</p>
            <div className="way-foot">
              {fromPrice != null && <p className="price">From {formatPrice(fromPrice)}</p>}
              <Link href="/build" className="btn btn-gold btn-shine">Create my belt</Link>
            </div>
          </div>
        </article>
        {pair && (
          <article className="way" data-reveal style={d(1)}>
            <Link href={productHref(pair)} className="way-media" tabIndex={-1} aria-hidden="true">
              <Image src={pair.image_url ?? "/products/black-pair.webp"} alt="" fill sizes="(max-width: 800px) 92vw, 560px" quality={75} unoptimized={!canOptimize(pair.image_url ?? "/")} />
            </Link>
            <div className="way-body">
              <h2>{pair.name}</h2>
              <p>Two straps and two buckles that make four belts.{pairSaving > 0 && <> You save {formatPrice(pairSaving)}.</>}</p>
              <div className="way-foot">
                <p className="price">{formatPrice(pair.price)}</p>
                {isSoldOut(pair) ? <span className="muted">Sold out</span> : <AddToCart product={{ id: pair.id, name: pair.name, price: pair.price, image: pair.image_url }} className="btn btn-ghost" />}
              </div>
            </div>
          </article>
        )}
      </section>

      {/* SHOP */}
      <section id="shop" className="section shop">
        <div id="belts" className="shop-group">
          <div className="section-head" data-reveal>
            <h2>Complete belts</h2>
          </div>
          <div className="grid">
            {belts.map((p, i) => <ProductCard key={p.id} p={p} delay={i} />)}
          </div>
        </div>
        <div className="shop-split">
          <div id="buckles" className="shop-group">
            <div className="section-head" data-reveal>
              <h2>Buckles</h2>
            </div>
            <div className="grid grid-2">
              {buckles.map((p, i) => <ProductCard key={p.id} p={p} delay={i} hoverImage={buckleHoverImage(p, products, builder)} />)}
            </div>
          </div>
          <div id="straps" className="shop-group">
            <div className="section-head" data-reveal>
              <h2>Straps</h2>
            </div>
            <div className="grid grid-2">
              {straps.map((p, i) => <ProductCard key={p.id} p={p} delay={i} />)}
            </div>
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="section how">
        <div className="section-head" data-reveal>
          <p className="eyebrow">How it works</p>
          <h2>Built in three choices</h2>
        </div>
        <div className="steps">
          {steps.map((s, i) => (
            <div key={s.n} className="step" data-reveal style={d(i * 2)}>
              <span className="step-n">{s.n}</span>
              <h3>{s.t}</h3>
              <p className="muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FIT COMPARISON */}
      <section id="fit" className="section marble fit-section">
        <div className="section-head light" data-reveal>
          <p className="eyebrow gold">The fit comparison</p>
          <h2>Holes guess. A track fits.</h2>
          <p className="lede">Drag the slider to your waist and compare.</p>
        </div>
        <div data-reveal style={d(2)}>
          <FitComparison />
        </div>
      </section>

      {/* GALLERY */}
      {SHOW_GALLERY && <section className="section gallery-section">
        <div className="section-head" data-reveal>
          <p className="eyebrow">In the wild</p>
          <h2>Worn every day</h2>
          <p className="lede">Real belts, real days. Swap the buckle, keep the fit.</p>
        </div>
        <Gallery />
        <p className="gallery-hint" aria-hidden="true">Swipe to see more →</p>
      </section>}

      {/* STORY */}
      <section id="story" className="section marble story">
        <div className="story-art" data-reveal>
          <div className="parallax slow">
            <Image src={STORY_PHOTO} alt="The founder of Emerald Belts smiling in a graduation cap and gown" width={960} height={1280} quality={72} placeholder="blur" blurDataURL={BLUR} sizes="(max-width: 800px) 90vw, 420px" />
          </div>
        </div>
        <div className="story-copy">
          <p className="eyebrow gold" data-reveal>Our story</p>
          <h2 data-reveal style={d(1)}>Your belt should fit you. Not the other way around.</h2>
          <p data-reveal style={d(2)}>You know the feeling. One hole is too tight. The next is too loose. So you settle, and you spend the day tugging at a belt that never quite fits.</p>
          <p data-reveal style={d(2)}>I couldn&rsquo;t settle. Since my undergraduate days at NUST, one idea has been stuck in my head: a belt with no holes, that clicks into place and fits you exactly, whatever your waist size. I loved the idea. But every time I looked for one in Pakistan, I found the same thing. A huge gap.</p>
          <p data-reveal style={d(3)}>Today I&rsquo;m a graduate, and I&rsquo;m closing that gap. For him, the mark of a gentleman. For her, the finishing touch that pulls the whole look together. For you, quality that&rsquo;s built to last and within your reach.</p>
          <p data-reveal style={d(3)}>I want to be known as the one who made elegant belts accessible to everyone in Pakistan who loves to dress well. So put one on. Hear it click. And find out how it feels to wear a belt that always fits.</p>
          <p data-reveal style={d(4)}><strong>Founder, Emerald Belts</strong></p>
          <div data-reveal style={d(4)}>
            <Link href="/build" className="btn btn-outline">Create your belt</Link>
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      {SHOW_REVIEWS && <section className="section reviews">
        <div className="section-head" data-reveal>
          <p className="eyebrow">Reviews</p>
          <h2>What wearers say</h2>
        </div>
        <div className="review-grid">
          {reviews.map((r, i) => (
            <figure key={r.a} className="review" data-reveal style={d(i * 2)}>
              <blockquote>&ldquo;{r.q}&rdquo;</blockquote>
              <figcaption>
                <strong>{r.a}</strong>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="review-note muted" data-reveal>A small sample purchased by friends.</p>
      </section>}

      {/* QUESTIONS */}
      <section id="faq" className="section faq-section">
        <div className="section-head" data-reveal>
          <h2>Questions, answered</h2>
        </div>
        <Faq settings={settings} />
      </section>

      <Footer storeName={settings.store_name} />
    </>
  );
}
