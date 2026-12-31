"use client";
import { useEffect } from "react";

/**
 * Site-wide motion driver, written to stay cheap:
 *  - reveals [data-reveal] elements once as they enter the viewport (adds .in)
 *  - runs the marble animations only for sections on screen (adds .live)
 *  - parallax writes --sy to the hero artwork only, and only while the hero is visible
 *  - toggles html.scrolled for the compact header (class change only when it flips)
 */
export default function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.classList.add("motion-ready");

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            reveal.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    document.querySelectorAll("[data-reveal], [data-art]").forEach((el) => reveal.observe(el));

    // Mark sections on screen as .live; CSS pauses every animation in the others,
    // so nothing is animated (or repainted) that nobody can see
    const live = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)),
      { rootMargin: "100px 0px" }
    );
    document.querySelectorAll(".marble, .section, .trust, .footer, .hero").forEach((el) => live.observe(el));

    const hero = document.querySelector<HTMLElement>(".hero");
    const art = document.querySelector<HTMLElement>(".hero .parallax");
    let heroVisible = true;
    const heroIO = hero
      ? new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting))
      : null;
    if (hero && heroIO) heroIO.observe(hero);

    let raf = 0;
    let scrolled = false;
    // html.is-scrolling while the page moves; cleared 180 ms after it stops
    let settle = 0;
    let moving = false;
    const onScroll = () => {
      if (!moving) { moving = true; root.classList.add("is-scrolling"); }
      clearTimeout(settle);
      settle = window.setTimeout(() => { moving = false; root.classList.remove("is-scrolling"); }, 180);
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        if (art && heroVisible && !reduce) art.style.setProperty("--sy", String(y));
        const s = y > 40;
        if (s !== scrolled) {
          scrolled = s;
          root.classList.toggle("scrolled", s);
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      reveal.disconnect();
      live.disconnect();
      heroIO?.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(settle);
    };
  }, []);

  return null;
}
