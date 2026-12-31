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

  // Load the 3D scene after the page has fully loaded and the browser is idle,
  // so text, images and first interactions are never held up by it
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (!hasFastWebGL() || nav.connection?.saveData || (nav.deviceMemory ?? 8) < 2) return setNoGL(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const start = () => (w.requestIdleCallback ? w.requestIdleCallback(() => setMount(true), { timeout: 2500 }) : setTimeout(() => setMount(true), 300));
    if (document.readyState === "complete") start();
    else {
      window.addEventListener("load", start, { once: true });
      return () => window.removeEventListener("load", start);
    }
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
