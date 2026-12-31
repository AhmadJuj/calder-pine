"use client";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Float, Sparkles, PerformanceMonitor } from "@react-three/drei";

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
function useStrapGeometry() {
  return useMemo(() => {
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
    const geo = new THREE.ExtrudeGeometry(section, { steps: 420, bevelEnabled: false, extrudePath: path });
    geo.computeVertexNormals();
    return geo;
  }, []);
}

/** Thin stitch lines running along both edges of the strap's outer face. */
function useStitchGeometry() {
  return useMemo(() => {
    const make = (yOff: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 200; i++) {
        const t = i / 200;
        const a = -0.35 + t * 2.15 * Math.PI * 2;
        const r = 1.42 - t * 0.42 + STRAP_T / 2 + 0.004;
        pts.push(new THREE.Vector3(r * Math.sin(a), yOff + Math.sin(t * Math.PI * 3) * 0.015, r * Math.cos(a)));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.006, 4, false);
    };
    return [make(STRAP_H / 2 - 0.06), make(-STRAP_H / 2 + 0.06)];
  }, []);
}

/** Buckle frame: rounded rectangle with a hole, bevelled for highlights. */
function useBuckleGeometry() {
  return useMemo(() => {
    const outer = new THREE.Shape();
    roundedRect(outer, 0.84, 1.0, 0.18);
    const hole = new THREE.Path();
    roundedRect(hole, 0.52, 0.7, 0.09);
    outer.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 6, curveSegments: 24,
    });
    geo.center();
    return geo;
  }, []);
}

/* ------------------------------------------------------------------ */
/*  Model                                                             */
/* ------------------------------------------------------------------ */

function Belt() {
  const group = useRef<THREE.Group>(null);
  const strap = useStrapGeometry();
  const stitches = useStitchGeometry();
  const buckle = useBuckleGeometry();

  const leather = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#17584c", roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color("#3f8f7c"), sheenRoughness: 0.5 }),
    []
  );
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e0b85c", metalness: 1, roughness: 0.18, envMapIntensity: 1.35 }), []);
  const thread = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9b867", roughness: 0.6 }), []);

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
      <mesh geometry={strap} material={leather} castShadow receiveShadow />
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

export default function BeltScene({ active, onReady }: { active: boolean; onReady?: () => void }) {
  const [dpr, setDpr] = useState(1.5);
  return (
    <Canvas
      className="belt-canvas"
      frameloop={active ? "always" : "never"} // stop rendering when the banner is off screen
      dpr={[1, dpr]}
      camera={{ position: [0, 0.2, 6.4], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        onReady?.();
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.75)} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff5e0" />
      <directionalLight position={[-4, 2, -3]} intensity={1.2} color="#9fe3cf" />
      <pointLight position={[-3, -1, 2]} intensity={6} color="#3fb39b" distance={10} />

      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.6}>
        <Belt />
      </Float>
      <Sparkles count={36} scale={[5, 3.5, 3]} size={2.6} speed={0.35} color="#ecd08a" opacity={0.8} />

      {/* Studio reflections built from light panels — no HDR file to download */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} color="#fff4dc" position={[0, 4, 3]} scale={[6, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffe3a3" position={[-4, 1, 2]} rotation-y={Math.PI / 3} scale={[3, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#64d1b8" position={[4, -1, 2]} rotation-y={-Math.PI / 3} scale={[3, 4, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffffff" position={[0, 0, -5]} scale={3} />
      </Environment>
    </Canvas>
  );
}
