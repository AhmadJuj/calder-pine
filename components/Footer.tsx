import SocialLinks from "@/components/SocialLinks";
import { INSTAGRAM_DM_URL, INSTAGRAM_URL } from "@/lib/social";

export default function Footer({ storeName }: { storeName: string }) {
  return (
    <footer className="footer marble">
      <div className="footer-news" data-reveal>
        <h3>Follow the journey</h3>
        <p>New buckles, new straps and launch news, first on Instagram.</p>
        <a href={INSTAGRAM_URL} className="btn btn-primary" target="_blank" rel="noopener noreferrer">Follow @emerald_belts</a>
      </div>
      <div className="footer-cols" data-reveal style={{ "--d": "180ms" } as React.CSSProperties}>
        <div>
          <h4>Shop</h4>
          <a href="/build">Create your belt</a><a href="/#belts">Belts</a><a href="/#buckles">Buckles</a><a href="/#straps">Straps</a>
        </div>
        <div>
          <h4>Help</h4>
          <a href="/#fit">Sizing</a><a href="/#how">How it works</a><a href="/#faq">Questions</a><a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer">Ask about an order</a>
        </div>
        <div>
          <h4>About</h4>
          <a href="/#story">Our story</a><a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>
        </div>
      </div>
      <div className="footer-base">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="footer-logo" src="/brand/logo-dark.svg" alt="Emerald Belts" width={210} height={170} loading="lazy" />
        <SocialLinks />
        <span>© {new Date().getFullYear()} {storeName}</span>
      </div>
    </footer>
  );
}
