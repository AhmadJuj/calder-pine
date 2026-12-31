"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// three.js (~200 KB) is split into its own chunk and never blocks the first paint
// …and the model is built in small idle steps before the scene mounts
const BeltScene = dynamic(
  () => import("./BeltScene").then(async (m) => { await m.prepareBelt(); return m.default; }),
  { ssr: false }
);

/**
 * True only for hardware-accelerated WebGL. When a browser would fall back to
 * software rendering (no GPU, blocked drivers, some VMs), 3D runs on the CPU and
 * makes the whole page stutter, so those visitors get the static poster instead.
 */
function hasFastWebGL() {
  try {
    const c = document.createElement("canvas");
    const opts = { failIfMajorPerformanceCaveat: true } as WebGLContextAttributes;
    const gl = (c.getContext("webgl2", opts) || c.getContext("webgl", opts)) as WebGLRenderingContext | null;
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // free the probe context
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

export default function Hero3D() {
  const wrap = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);

  // Desktop: load the 3D scene once the page has loaded and the browser is idle.
  // Phones: keep the still render until the visitor first touches or scrolls,
  // then start it in the first quiet moment after scrolling settles, so the
  // one-time 3D start-up never competes with page load or with a scroll.
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (!hasFastWebGL() || nav.connection?.saveData || (nav.deviceMemory ?? 8) < 2) return setNoGL(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const root = document.documentElement;
    let settle = 0;
    let done = false;
    const mountWhenIdle = () => (w.requestIdleCallback ? w.requestIdleCallback(() => setMount(true), { timeout: 2500 }) : setTimeout(() => setMount(true), 300));
    // Wait until the page has stopped moving (Motion sets html.is-scrolling), then idle
    const mountWhenStill = () => {
      clearTimeout(settle);
      settle = window.setTimeout(() => (root.classList.contains("is-scrolling") ? mountWhenStill() : mountWhenIdle()), 600);
    };

    const phone = window.matchMedia("(pointer: coarse)").matches;
    const events = ["pointerdown", "touchstart", "scroll", "keydown"] as const;
    const onFirst = () => {
      if (done) return;
      done = true;
      events.forEach((e) => window.removeEventListener(e, onFirst));
      mountWhenStill();
    };
    const onLoad = () => {
      if (!phone) return mountWhenIdle();
      events.forEach((e) => window.addEventListener(e, onFirst, { passive: true, once: true }));
    };

    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.removeEventListener("load", onLoad);
      events.forEach((e) => window.removeEventListener(e, onFirst));
      clearTimeout(settle);
    };
  }, []);

  // Pause rendering whenever the banner scrolls out of view
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  return (
    <div ref={wrap} className={`hero3d ${ready ? "is-ready" : ""} ${noGL ? "no-gl" : ""}`} aria-label="A gold buckle on a coiled emerald leather track belt, turning slowly" role="img">
      {/* Shown until the model is ready (and kept if WebGL is unavailable) */}
      <div className="hero3d-poster" aria-hidden="true">
        {/* A still frame of the same model: 10 KB, shown instantly */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/belt-poster.webp" alt="" width={451} height={460} decoding="async" />
      </div>
      {mount && <BeltScene active={visible} onReady={() => setTimeout(() => setReady(true), 120)} />}
    </div>
  );
}
