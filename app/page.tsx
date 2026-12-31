import Image from "next/image";
import BeltArt from "@/components/BeltArt";
import FitComparison from "@/components/FitComparison";
import Motion from "@/components/Motion";
import Gallery from "@/components/Gallery";
import MobileMenu from "@/components/MobileMenu";
import { BLUR, BLUR_LIGHT, canOptimize, unsplash } from "@/lib/images";

// Free-to-use photos from Unsplash (unsplash.com/license)
const HERO_PHOTO = unsplash("1752386223406-b3d94092d790", 900, 1400); // olive leather belt, antique brass buckle
const STORY_PHOTO = unsplash("1607969889406-f60ce0c51311", 900, 1200); // craftsman working leather at his bench
import { AddToCart, CartCount } from "@/components/cart";
import { getProducts, formatPrice } from "@/lib/products";

export const revalidate = 60;

const steps = [
  { n: "01", t: "Pick a buckle", d: "Brass, gunmetal or silver. Every buckle clips onto every strap." },
  { n: "02", t: "Pick a strap", d: "Leather, suede or woven canvas, with a hidden track along the back." },
  { n: "03", t: "Trim it once", d: "Cut it to length at home with scissors. It fits like this for years." },
];

const reviews = [
  { q: "I didn't realise how much a belt bothered me until it stopped bothering me.", a: "Marcus T.", s: "Obsidian Track Belt" },
  { q: "Swapping buckles between work and weekend takes ten seconds. Beautiful finish.", a: "Priya R.", s: "Saddle & Gold Set" },
  { q: "The fit is exact. Sitting, standing, after dinner — no more in-between holes.", a: "Daniel K.", s: "Verde Gilt Buckle" },
];

const trustItems = ["★★★★★ 4.9 average rating", "Full-grain leather", "Lifetime buckle warranty", "Free exchanges", "40 sizes in one strap", "60-night fit guarantee"];

function Logo() {
  return (
    <a href="#" className="logo" aria-label="Calder & Pine home">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M12 2 L5 12 H9 L4 19 H20 L15 12 H19 Z" fill="currentColor" />
        <rect x="11" y="19" width="2" height="3" fill="currentColor" />
      </svg>
      <span>CALDER &amp; PINE</span>
    </a>
  );
}

const d = (i: number) => ({ "--d": `${i * 90}ms` }) as React.CSSProperties;

export default async function Home() {
  const { products } = await getProducts();
  return (
    <>
      <Motion />
      <div className="announce">Free shipping over $75 · 60-night fit guarantee</div>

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
          <a href="#" aria-label="Cart" className="cart-link">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M5 7h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>
            <CartCount />
          </a>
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
        <div className="hero-art-wrap intro-art" data-art>
          <div className="hero-art parallax tint">
            <Image src={HERO_PHOTO} alt="Olive green leather belt with an antique brass buckle" width={900} height={1400} priority quality={75} placeholder="blur" blurDataURL={BLUR} sizes="(max-width: 800px) 80vw, 360px" />
          </div>
        </div>
        <a href="#shop" className="scroll-cue" aria-label="Scroll to shop"><span /></a>
        <div className="sparks" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
      </section>

      <section className="trust" aria-label="Why Calder & Pine">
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

      {/* SHOP */}
      <section id="shop" className="section shop">
        <div className="section-head" data-reveal>
          <p className="eyebrow">The collection</p>
          <h2>Best sellers</h2>
        </div>
        <div className="grid">
          {products.map((p, i) => (
            <article key={p.id} className="card" data-reveal style={d(i)}>
              <div className={`card-media ${p.image_url ? "has-photo" : ""}`}>
                {p.tag && <span className="tag">{p.tag}</span>}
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
                  <AddToCart name={p.name} />
                </div>
              </div>
            </article>
          ))}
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
      <section className="section gallery-section">
        <div className="section-head" data-reveal>
          <p className="eyebrow">In the wild</p>
          <h2>Worn every day</h2>
          <p className="lede">Real belts, real days. Swap the buckle, keep the fit.</p>
        </div>
        <Gallery />
        <p className="gallery-hint" aria-hidden="true">Swipe to see more →</p>
      </section>

      {/* STORY */}
      <section id="story" className="section marble story">
        <div className="story-art grade" data-reveal>
          <div className="parallax slow">
            <Image src={STORY_PHOTO} alt="A leather craftsman working by hand at his workshop bench" width={900} height={1200} quality={72} placeholder="blur" blurDataURL={BLUR} sizes="(max-width: 800px) 90vw, 420px" />
          </div>
        </div>
        <div className="story-copy">
          <p className="eyebrow gold" data-reveal>Our story</p>
          <h2 data-reveal style={d(1)}>Made to last, like the pine on the cliff.</h2>
          <p data-reveal style={d(2)}>We started with a small annoyance: the belt that was always one hole too tight or one hole too loose. A track belt fixed it, and the rest followed from there. We use full-grain leather, solid buckles and stitching that holds up to daily wear.</p>
          <p data-reveal style={d(3)}>Every strap is cut, edged and finished by a small workshop team. Every buckle comes with a lifetime warranty. We make fewer things, and make them well.</p>
          <div data-reveal style={d(4)}>
            <a href="#shop" className="btn btn-outline">Find your belt</a>
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="section reviews">
        <div className="section-head" data-reveal>
          <p className="eyebrow">Reviews</p>
          <h2>What wearers say</h2>
        </div>
        <div className="review-grid">
          {reviews.map((r, i) => (
            <figure key={r.a} className="review" data-reveal style={d(i * 2)}>
              <div className="stars">★★★★★</div>
              <blockquote>&ldquo;{r.q}&rdquo;</blockquote>
              <figcaption>
                <strong>{r.a}</strong> · <span className="muted">{r.s}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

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
          <span>© 2026 Calder &amp; Pine · Photos via Unsplash</span>
        </div>
      </footer>
    </>
  );
}
