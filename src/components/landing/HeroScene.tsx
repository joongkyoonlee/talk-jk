import { createElement as h, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sparkles, Torus } from "@react-three/drei";
import type { Group } from "three";

// Scene nodes are built with createElement instead of JSX: the dev-mode source
// tagger adds data-* props to JSX, which react-three-fiber tries to set on 3D objects and crashes.

function token(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `hsl(${v.split(" ").join(", ")})` : fallback;
}

function Orbits() {
  const group = useRef<Group>(null);
  const gold = token("--gold", "#c9a25c");
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y += delta * 0.12;
    g.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.2 + 0.4;
    g.position.x += (state.pointer.x * 0.4 - g.position.x) * 0.04;
    g.position.y += (state.pointer.y * 0.25 - g.position.y) * 0.04;
  });
  return h(
    "group",
    { ref: group },
    h(
      Float,
      { speed: 1.6, rotationIntensity: 0.6, floatIntensity: 1.2 },
      h(
        "mesh",
        null,
        h("icosahedronGeometry", { args: [1.25, 32] }),
        h(MeshDistortMaterial, { color: gold, roughness: 0.18, metalness: 0.85, distort: 0.38, speed: 1.8 }),
      ),
    ),
    h(Torus, { args: [2.2, 0.012, 16, 160], rotation: [Math.PI / 2.4, 0, 0] },
      h("meshBasicMaterial", { color: gold, transparent: true, opacity: 0.55 })),
    h(Torus, { args: [2.8, 0.008, 16, 160], rotation: [Math.PI / 1.8, 0.4, 0] },
      h("meshBasicMaterial", { color: gold, transparent: true, opacity: 0.3 })),
    ...[0, 1, 2].map((i) =>
      h(Float, { key: i, speed: 2 + i, floatIntensity: 2 },
        h("mesh", { position: [Math.cos(i * 2.1) * 2.4, Math.sin(i * 2.1) * 1.2, Math.sin(i) * 0.8] },
          h("sphereGeometry", { args: [0.09, 24, 24] }),
          h("meshStandardMaterial", { color: gold, emissive: gold, emissiveIntensity: 0.6 }))),
    ),
  );
}

export default function HeroScene() {
  const ivory = token("--gold-soft", "#ecd9b0");
  return h(
    Canvas,
    { camera: { position: [0, 0, 6.5], fov: 45 }, dpr: [1, 1.8], gl: { antialias: true, alpha: true } },
    h("ambientLight", { intensity: 0.9 }),
    h("directionalLight", { position: [4, 5, 3], intensity: 3.2 }),
    h("pointLight", { position: [-4, -2, 2], intensity: 30, color: ivory }),
    h(Orbits),
    h(Sparkles, { count: 90, scale: [9, 6, 4], size: 2.2, speed: 0.35, color: ivory, opacity: 0.8 }),
  );
}
