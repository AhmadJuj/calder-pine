"use client";
import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Momentum ("smooth") scrolling for mouse wheels and trackpads.
 * Touch keeps native scrolling (already smooth on phones). Off for reduced-motion users.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      anchors: true, // landing spots below the floating header come from scroll-margin-top in the styles
      prevent: (node) => !!node.closest(".cart-panel, .drawer, .admin-scroll"),
    });

    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Freeze page scroll while the menu or cart is open
    const root = document.documentElement;
    const sync = () => (root.classList.contains("menu-open") || root.classList.contains("cart-open") ? lenis.stop() : lenis.start());
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      lenis.destroy();
    };
  }, []);

  return null;
}
