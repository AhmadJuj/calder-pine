"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// three.js (~200 KB) is split into its own chunk and never blocks the first paint
const BeltScene = dynamic(() => import("./BeltScene"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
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

  // Load the 3D scene once the page is idle, so text and images paint first
  useEffect(() => {
    if (!hasWebGL()) return setNoGL(true);
    const start = () => setMount(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(start, { timeout: 1500 });
    else setTimeout(start, 600);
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
        <span className="ring r1" /><span className="ring r2" /><span className="core" />
      </div>
      {mount && <BeltScene active={visible} onReady={() => setTimeout(() => setReady(true), 120)} />}
    </div>
  );
}
