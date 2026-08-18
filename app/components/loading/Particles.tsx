"use client";

// ── Floating dust ────────────────────────────────────────────────────────
// Atmosphere, nothing more. Positions and timings are generated once from a
// fixed seed instead of Math.random(): a random layout would differ between
// the server render and the client's, which React reports as a hydration
// mismatch. Deterministic also means the composition never lands badly.

import { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { SCENE } from "./types";
import { EASE_IN_OUT_SOFT, usePrefersReducedMotion } from "./motion";

interface Particle {
  id: number;
  left: number;
  top: number;
  size: number;
  drift: number;
  duration: number;
  delay: number;
  opacity: number;
}

/** Small deterministic PRNG — same sequence on server and client. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const PARTICLES: Particle[] = (() => {
  const rand = seeded(20260817);
  return Array.from({ length: 14 }, (_, id) => ({
    id,
    left: 4 + rand() * 92,
    top: 8 + rand() * 84,
    size: 3 + rand() * 5,
    drift: 10 + rand() * 22,
    duration: 5 + rand() * 4.5,
    delay: rand() * 4,
    opacity: 0.18 + rand() * 0.3,
  }));
})();

export const Particles = memo(function Particles({ paused = false }: { paused?: boolean }) {
  const reduced = usePrefersReducedMotion();
  const still = paused || reduced;
  const items = useMemo(() => PARTICLES, []);

  if (still) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            background: p.id % 3 === 0 ? SCENE.orangeLight : SCENE.metal,
            willChange: "transform, opacity",
          }}
          animate={{ y: [0, -p.drift, 0], opacity: [0, p.opacity, 0] }}
          transition={{
            duration: p.duration,
            ease: EASE_IN_OUT_SOFT,
            repeat: Infinity,
            delay: p.delay,
          }}
        />
      ))}
    </div>
  );
});
