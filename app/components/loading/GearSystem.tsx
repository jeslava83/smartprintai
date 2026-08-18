"use client";

// ── Two meshed gears, actually geared to each other ──────────────────────
// The tooth counts and the rotation periods are deliberately related: the
// 12-tooth gear turns 12/8 times faster than the 8-tooth one, in the
// opposite direction. Get that wrong and the teeth visibly slide through
// each other — the single detail that separates a real mechanism from a
// sticker that spins.

import { memo, useId } from "react";
import { motion } from "framer-motion";
import { SCENE, type GearSystemProps } from "./types";
import { linearSpin, usePrefersReducedMotion } from "./motion";

const BIG_TEETH = 12;
const SMALL_TEETH = 8;

/**
 * Builds one gear as a single path: a hub ring plus trapezoid teeth around
 * it. Cheaper than stamping N elements, and it keeps the whole gear on one
 * GPU layer when it rotates.
 */
function gearPath(teeth: number, outer: number, root: number, hub: number): string {
  const step = (Math.PI * 2) / teeth;
  // Teeth take a little over half the pitch so the flanks stay chunky.
  const half = step * 0.28;
  const bevel = step * 0.14;
  const pt = (radius: number, angle: number) =>
    `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;

  let d = "";
  for (let i = 0; i < teeth; i++) {
    const c = i * step;
    d += `${i === 0 ? "M" : "L"} ${pt(root, c - half - bevel)}`;
    d += ` L ${pt(outer, c - half)}`;
    d += ` L ${pt(outer, c + half)}`;
    d += ` L ${pt(root, c + half + bevel)}`;
  }
  d += " Z";
  // Reverse-wound hub punches the hole via the even-odd fill rule.
  d += ` M ${hub} 0 A ${hub} ${hub} 0 1 0 ${-hub} 0 A ${hub} ${hub} 0 1 0 ${hub} 0 Z`;
  return d;
}

const BIG_PATH = gearPath(BIG_TEETH, 30, 23, 9);
const SMALL_PATH = gearPath(SMALL_TEETH, 20, 15, 6);

export const GearSystem = memo(function GearSystem({
  cycleSeconds = 8,
  paused = false,
  className,
}: GearSystemProps) {
  const reduced = usePrefersReducedMotion();
  const still = paused || reduced;
  const uid = useId().replace(/:/g, "");

  // Same linear speed at the pitch circle, so the meshing is honest.
  const smallCycle = cycleSeconds * (SMALL_TEETH / BIG_TEETH);

  return (
    <svg
      viewBox="-46 -40 128 96"
      className={className}
      role="presentation"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={`gear-big-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={SCENE.orangeLight} />
          <stop offset="1" stopColor={SCENE.orange} />
        </linearGradient>
        <linearGradient id={`gear-small-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={SCENE.metal} />
          <stop offset="1" stopColor={SCENE.metalDark} />
        </linearGradient>
      </defs>

      <motion.g
        style={{ willChange: "transform" }}
        animate={still ? { rotate: 0 } : { rotate: 360 }}
        transition={still ? { duration: 0 } : linearSpin(cycleSeconds)}
      >
        <path d={BIG_PATH} fill={`url(#gear-big-${uid})`} fillRule="evenodd" />
        <circle r="13" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.4" />
      </motion.g>

      {/* Offset by (outer + outer - overlap) so the teeth interleave. */}
      <motion.g
        transform="translate(46 12)"
        style={{ willChange: "transform" }}
        animate={still ? { rotate: 0 } : { rotate: -360 }}
        transition={still ? { duration: 0 } : linearSpin(smallCycle)}
      >
        <path d={SMALL_PATH} fill={`url(#gear-small-${uid})`} fillRule="evenodd" />
        <circle r="9" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
      </motion.g>
    </svg>
  );
});
