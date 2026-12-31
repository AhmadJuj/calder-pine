"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";

/* ------------------------------------------------------------------ */
/*  Geometry — everything is generated in code (no model download)    */
/* ------------------------------------------------------------------ */

const STRAP_H = 0.56; // belt width
const STRAP_T = 0.07; // leather thickness

/** Rounded-rectangle path helper. */
function roundedRect(shape: THREE.Shape | THREE.Path, w: number, h: number, r: number) {
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
}

/** Coiled strap: a ribbon swept along a flat spiral that ends at the front (+Z). */
function buildStrap() {
  const pts: THREE.Vector3[] = [];
  const turns = 2.15;
  const steps = 220;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = -0.35 + t * turns * Math.PI * 2; // starts a little before the buckle, then coils inward
    const r = 1.42 - t * 0.42;
    pts.push(new THREE.Vector3(r * Math.sin(a), Math.sin(t * Math.PI * 3) * 0.015, r * Math.cos(a)));
  }
  const path = new THREE.CatmullRomCurve3(pts);
  const section = new THREE.Shape();
  // Shape x maps to the up axis (binormal) of the flat spiral, y to the radial normal
  roundedRect(section, STRAP_H, STRAP_T, 0.025);
  const geo = new THREE.ExtrudeGeometry(section, { steps: 220, curveSegments: 2, bevelEnabled: false, extrudePath: path });
  geo.computeVertexNormals();
  return geo;
}

/** Thin stitch lines running along both edges of the strap's outer face. */
function buildStitches() {
  const make = (yOff: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const a = -0.35 + t * 2.15 * Math.PI * 2;
      const r = 1.42 - t * 0.42 + STRAP_T / 2 + 0.004;
      pts.push(new THREE.Vector3(r * Math.sin(a), yOff + Math.sin(t * Math.PI * 3) * 0.015, r * Math.cos(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.006, 3, false);
  };
  return [make(STRAP_H / 2 - 0.06), make(-STRAP_H / 2 + 0.06)];
}

/** Buckle frame: rounded rectangle with a hole, bevelled for highlights. */
function buildBuckle() {
  const outer = new THREE.Shape();
  roundedRect(outer, 0.84, 1.0, 0.18);
  const hole = new THREE.Path();
  roundedRect(hole, 0.52, 0.7, 0.09);
  outer.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 10,
  });
  geo.center();
  return geo;
}

type BeltGeometry = { strap: THREE.BufferGeometry; stitches: THREE.BufferGeometry[]; buckle: THREE.BufferGeometry; matcap: THREE.Texture };
let cached: BeltGeometry | null = null;

/** Waits for a quiet moment, so each piece of work gets its own short task. */
const idle = () =>
  new Promise<void>((res) => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => res(), { timeout: 400 });
    else setTimeout(res, 16);
  });

/**
 * Builds the model piece by piece between other work, before the scene mounts,
 * instead of in one long block that would freeze scrolling and taps.
 */
export async function prepareBelt() {
  if (cached) return;
  await idle(); const strap = buildStrap();
  await idle(); const stitches = buildStitches();
  await idle(); const buckle = buildBuckle();
  await idle(); const matcap = goldMatcap();
  cached = { strap, stitches, buckle, matcap };
}

function useBeltGeometry(): BeltGeometry {
  return useMemo(() => cached ?? { strap: buildStrap(), stitches: buildStitches(), buckle: buildBuckle(), matcap: goldMatcap() }, []);
}

/**
 * Polished-gold "matcap": a lit sphere painted in 2D. The renderer shades the
 * metal by looking up this picture, so no reflection map has to be generated.
 */
function goldMatcap() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d")!;
  const base = x.createRadialGradient(size * 0.42, size * 0.36, size * 0.04, size * 0.5, size * 0.5, size * 0.5);
  base.addColorStop(0, "#fff6d6");
  base.addColorStop(0.18, "#f2cf7a");
  base.addColorStop(0.5, "#c08f2e");
  base.addColorStop(0.8, "#7a5414");
  base.addColorStop(1, "#3b2606");
  x.fillStyle = base;
  x.fillRect(0, 0, size, size);
  // Soft studio strip and a warm rim bounce make it read as polished metal
  x.globalCompositeOperation = "screen";
  const strip = x.createLinearGradient(0, size * 0.18, 0, size * 0.3);
  strip.addColorStop(0, "rgba(255,240,200,0)");
  strip.addColorStop(0.5, "rgba(255,240,200,.55)");
  strip.addColorStop(1, "rgba(255,240,200,0)");
  x.fillStyle = strip;
  x.fillRect(0, 0, size, size);
  const rim = x.createRadialGradient(size * 0.72, size * 0.78, 0, size * 0.72, size * 0.78, size * 0.28);
  rim.addColorStop(0, "rgba(255,214,130,.55)");
  rim.addColorStop(1, "rgba(255,214,130,0)");
  x.fillStyle = rim;
  x.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Model                                                             */
/* ------------------------------------------------------------------ */

function Belt() {
  const group = useRef<THREE.Group>(null);
  const { strap, stitches, buckle, matcap } = useBeltGeometry();

  // Cheap-to-compile materials: lit standard leather, matcap gold (one texture lookup)
  const leather = useMemo(() => new THREE.MeshStandardMaterial({ color: "#17584c", roughness: 0.42, metalness: 0 }), []);
  const gold = useMemo(() => new THREE.MeshMatcapMaterial({ matcap }), [matcap]);
  const thread = useMemo(() => new THREE.MeshMatcapMaterial({ matcap, color: "#e9d9a8" }), [matcap]);

  // Slow turn plus a gentle tilt toward the pointer
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    // Sway side to side so the buckle stays in view, and lean toward the pointer
    const t = state.clock.elapsedTime;
    const ty = Math.sin(t * 0.45) * 0.75 + state.pointer.x * 0.35 - 0.25;
    const tx = 0.3 + state.pointer.y * 0.15;
    const tz = -state.pointer.x * 0.08;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, ty, 2.5, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, tx, 3, dt);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, tz, 3, dt);
  });

  // Buckle sits on the outer end of the strap, facing outward (+Z)
  const r0 = 1.42 + STRAP_T / 2;
  return (
    <group ref={group} rotation={[0.3, -0.25, 0]} scale={0.92}>
      <mesh geometry={strap} material={leather} />
      {stitches.map((g, i) => <mesh key={i} geometry={g} material={thread} />)}
      <group position={[0.18, 0, r0 + 0.05]}>
        <mesh geometry={buckle} material={gold} />
        {/* centre bar + prong */}
        <mesh material={gold} rotation={[0, 0, 0]} position={[0, 0, 0.02]}>
          <cylinderGeometry args={[0.032, 0.032, 0.7, 20]} />
        </mesh>
        <mesh material={gold} position={[0.15, 0, 0.06]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.026, 0.28, 6, 14]} />
        </mesh>
      </group>
      {/* belt keeper loop next to the buckle */}
      <mesh material={leather} position={[-0.42, 0, r0 - 0.07]} rotation={[0, -0.3, 0]}>
        <boxGeometry args={[0.1, STRAP_H + 0.08, 0.16]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Scene                                                             */
/* ------------------------------------------------------------------ */

const COARSE = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
// Fixed resolution cap: changing it at runtime reallocates the canvas and stutters
const DPR_MAX = COARSE ? 1.3 : 1.6;
// Phones draw the (slow-moving) model at 30 fps: half the work, looks the same
const FPS = COARSE ? 30 : 60;

/** Drives rendering at a fixed rate while visible, and not at all while hidden. */
function FrameDriver({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = 0;
    const step = 1000 / FPS - 2; // small tolerance so 60 Hz screens hit exactly 30
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last >= step) {
        last = t;
        invalidate();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, invalidate]);
  return null;
}

/**
 * Compiles every shader before the first frame, using the browser's background
 * compiler where available, so the page never freezes while the driver works.
 */
function Warmup({ onDone }: { onDone: () => void }) {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);
  useEffect(() => {
    // Starts every shader compiling (in the background where the browser supports it)…
    const pending = gl.compile(scene, camera);
    let raf = 0;
    let frames = 0;
    // …then checks once per frame, rather than with timers that browsers throttle
    const check = () => {
      pending.forEach((m) => {
        const program = (gl.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram;
        if (!program || program.isReady()) pending.delete(m);
      });
      if (pending.size === 0 || ++frames > 120) onDone();
      else raf = requestAnimationFrame(check);
    };
    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [gl, scene, camera, onDone]);
  return null;
}

export default function BeltScene({ active, onReady }: { active: boolean; onReady?: () => void }) {
  const [compiled, setCompiled] = useState(false);
  const done = useMemo(() => () => setCompiled(true), []);
  useEffect(() => { if (compiled) requestAnimationFrame(() => onReady?.()); }, [compiled, onReady]);
  return (
    <Canvas
      className="belt-canvas"
      // Nothing is drawn until shaders are ready; then frames come from FrameDriver
      frameloop={compiled ? "demand" : "never"}
      dpr={[1, DPR_MAX]}
      camera={{ position: [0, 0.2, 6.4], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <Warmup onDone={done} />
      <FrameDriver active={active && compiled} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#e9fff6", "#0b2a24", 0.9]} />
      <directionalLight position={[3, 4, 5]} intensity={2.4} color="#fff5e0" />
      <directionalLight position={[-4, 1, 2]} intensity={1.4} color="#7fe0c6" />

      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.6}>
        <Belt />
      </Float>
      <Sparkles count={COARSE ? 20 : 36} scale={[5, 3.5, 3]} size={2.6} speed={0.35} color="#ecd08a" opacity={0.8} />

    </Canvas>
  );
}
