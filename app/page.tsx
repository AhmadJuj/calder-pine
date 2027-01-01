import Image from "next/image";
import BeltArt from "@/components/BeltArt";
import FitComparison from "@/components/FitComparison";
import Motion from "@/components/Motion";
import Gallery from "@/components/Gallery";
import HeroBelt from "@/components/HeroBelt";
import MobileMenu from "@/components/MobileMenu";
import SocialLinks from "@/components/SocialLinks";
import { BLUR, BLUR_LIGHT, canOptimize } from "@/lib/images";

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
  { n: "01", t: "Pick a buckle", d: "Brass, gunmetal or silver. Every buckle clips onto every strap." },
  { n: "02", t: "Pick a strap", d: "Leather, suede or woven canvas, with a hidden track along the back." },
  { n: "03", t: "Trim it once", d: "Cut it to length at home with scissors. It fits like this for years." },
];

// Real words from friends who bought a belt, lightly tidied for grammar
const reviews = [
  { q: "I'm a skinny guy, and I always had the hassle of punching extra holes in my belts. Emerald Belts made my life easy! I've been using mine for almost a year, and it still fits even though I've gained some weight.", a: "Muhammad Ali" },
  { q: "These belts are very easy to use, and to mix and match with my outfits. I can change the buckles and straps myself. I'd surely recommend them.", a: "Soha Batool" },
  { q: "The good thing about them is that you can use them as formal belts as well. Highly recommended.", a: "Arsal Amin" },
];

const trustItems = [...(SHOW_RATING ? ["★★★★★ 4.9 average rating"] : []), "Full-grain leather", "Lifetime buckle warranty", "Free exchanges", "40 sizes in one strap", "60-night fit guarantee"];

function Logo() {
  return (
    <a href="#" className="logo" aria-label="Emerald Belts home">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M7 3h10l4.5 5.5L12 21 2.5 8.5Z" fill="currentColor" />
        <path d="M2.5 8.5h19M7 3l2.2 5.5L12 21l2.8-12.5L17 3M9.2 8.5h5.6" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="0.9" strokeLinejoin="round" />
      </svg>
      <span>EMERALD BELTS</span>
    </a>
  );
}

const d = (i: number) => ({ "--d": `${i * 90}ms` }) as React.CSSProperties;

export default async function Home() {
  const [{ products }, settings] = await Promise.all([getProducts(), getSettings()]);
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
          <a href="#shop">Shop</a>
          <a href="#how">Buckles</a>
          <a href="#fit">The Fit</a>
          <a href="#story">Our Story</a>
        </nav>
        <Logo />
        <div className="nav-right">
          <a href="#" aria-label="Search">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </a>
          <a href="#" aria-label="Account">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
          </a>
          <CartButton />
        </div>
        <span className="header-line" aria-hidden="true" />
      </header>

      {/* HERO */}
      <section className="hero marble">
        <div className="hero-copy">
          <p className="eyebrow gold intro" style={d(0)}>No holes. Forty sizes.</p>
          <h1 aria-label="The belt that fits like it's not there.">
            <span className="line"><span className="intro" style={d(1)}>The belt that</span></span>
            <span className="line"><span className="intro" style={d(2)}>fits like it&rsquo;s</span></span>
            <span className="line"><span className="intro" style={d(3)}>not there.</span></span>
          </h1>
          <p className="lede intro" style={d(5)}>A hidden track replaces the holes, so you can adjust in quarter-inch steps. Interchangeable buckles, straps that last for years.</p>
          <div className="hero-ctas intro" style={d(6)}>
            <a href="#shop" className="btn btn-gold btn-shine">Shop belts</a>
            <a href="#fit" className="btn btn-outline">See the fit</a>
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

      {/* SHOP */}
      <section id="shop" className="section shop">
        <div className="section-head" data-reveal>
          <p className="eyebrow">The collection</p>
          <h2>Best sellers</h2>
        </div>
        <div className="grid">
          {products.map((p, i) => {
            const soldOut = p.stock != null && p.stock <= 0;
            return (
            <article key={p.id} className={`card ${soldOut ? "is-sold-out" : ""}`} data-reveal style={d(i)}>
              <div className={`card-media ${p.image_url ? "has-photo" : ""}`}>
                {soldOut ? <span className="tag">Sold out</span> : p.tag && <span className="tag">{p.tag}</span>}
                {p.image_url ? (
                  <Image
                    src={p.image_url}
                    alt={p.name}
                    fill
                    className="card-photo"
                    sizes="(max-width: 520px) 92vw, (max-width: 1000px) 46vw, 300px"
                    placeholder="blur"
                    blurDataURL={BLUR_LIGHT}
                    quality={75}
                    unoptimized={!canOptimize(p.image_url)}
                  />
                ) : (
                  <BeltArt id={String(p.id)} strap={p.strap_color ?? "#123c33"} buckle={p.buckle_color ?? "#c9a24a"} accent={p.accent_color ?? "#f6e3a4"} />
                )}
              </div>
              <div className="card-body">
                <h3>{p.name}</h3>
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
          })}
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
            <a href="#shop" className="btn btn-outline">Find your belt</a>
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

      {/* FOOTER */}
      <footer className="footer marble">
        <div className="footer-news" data-reveal>
          <h3>Join the list</h3>
          <p>New buckles, limited straps and early access. No spam.</p>
          <form className="news-form" action="#">
            <input type="email" placeholder="Email address" aria-label="Email address" />
            <button type="button" className="btn btn-gold btn-shine">Subscribe</button>
          </form>
        </div>
        <div className="footer-cols" data-reveal style={d(2)}>
          <div>
            <h4>Shop</h4>
            <a href="#shop">Belts</a><a href="#shop">Buckles</a><a href="#shop">Straps</a><a href="#shop">Gift sets</a>
          </div>
          <div>
            <h4>Help</h4>
            <a href="#">Sizing</a><a href="#">Shipping</a><a href="#">Returns</a><a href="#">Contact</a>
          </div>
          <div>
            <h4>About</h4>
            <a href="#story">Our story</a><a href="#">Workshop</a><a href="#">Warranty</a>
          </div>
        </div>
        <div className="footer-base">
          <Logo />
          <SocialLinks />
          <span>© 2026 {settings.store_name}</span>
        </div>
      </footer>
    </>
  );
}
