"use client";

// ── The operator ─────────────────────────────────────────────────────────
// A figure at the machine, not a mascot. Deliberately faceless and built
// from the same isometric solids as the press: the moment you give it eyes
// it turns cartoonish, which is exactly what this scene is trying not to be.
// The motion is small and offbeat — a working rhythm, not a wave.

import { memo } from "react";
import { motion } from "framer-motion";
import { SCENE, type WorkerAnimationProps } from "./types";
import { EASE_OUT_EXPO, breathe, usePrefersReducedMotion } from "./motion";

export const WorkerAnimation = memo(function WorkerAnimation({
  paused = false,
  finished = false,
  className,
}: WorkerAnimationProps) {
  const reduced = usePrefersReducedMotion();
  const still = paused || reduced;

  return (
    <svg
      viewBox="-34 -76 76 108"
      className={className}
      role="presentation"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="wk-body" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#34506F" />
          <stop offset="1" stopColor={SCENE.navy2} />
        </linearGradient>
        <radialGradient id="wk-shadow">
          <stop offset="0" stopColor="rgba(16,27,45,0.26)" />
          <stop offset="1" stopColor="rgba(16,27,45,0)" />
        </radialGradient>
      </defs>

      <ellipse cx="0" cy="26" rx="26" ry="8" fill="url(#wk-shadow)" />

      {/* Whole figure shifts weight, so the parts below read as attached. */}
      <motion.g
        style={{ willChange: "transform" }}
        animate={still ? { y: 0, rotate: 0 } : { y: [0, -1.6, 0], rotate: [0, 0.7, 0] }}
        transition={still ? { duration: 0.4 } : breathe(2.2)}
      >
        {/* Legs */}
        <path d="M-9 24 L-6 4 L6 4 L9 24 Z" fill="#1A2B40" />
        <rect x="-13" y="22" width="12" height="5" rx="2.5" fill="#0F1A29" />
        <rect x="1" y="22" width="12" height="5" rx="2.5" fill="#0F1A29" />

        {/* Torso + apron */}
        <path d="M-12 4 L-14 -26 Q0 -32 14 -26 L12 4 Z" fill="url(#wk-body)" />
        <path d="M-9 -6 L-10 4 L10 4 L9 -6 Z" fill={SCENE.orange} opacity="0.92" />

        {/* Head + safety cap */}
        <circle cx="0" cy="-36" r="9" fill="#E8B98F" />
        <path d="M-11 -38 Q0 -50 11 -38 Q6 -42 0 -42 Q-6 -42 -11 -38 Z" fill={SCENE.orange} />
        <rect x="-12" y="-39.5" width="24" height="3" rx="1.5" fill="#C24E0A" />

        {/* Far arm rests on the machine. */}
        <motion.g
          style={{ transformOrigin: "12px -22px", willChange: "transform" }}
          animate={still || finished ? { rotate: 0 } : { rotate: [0, -12, 0] }}
          transition={
            still || finished ? { duration: 0.5, ease: EASE_OUT_EXPO } : breathe(1.7, 0.15)
          }
        >
          <path d="M11 -24 L26 -14 L23 -9 L8 -19 Z" fill="#2B4360" />
          <circle cx="26" cy="-11" r="4.2" fill="#E8B98F" />
        </motion.g>

        {/* Near arm works the panel — faster, offset, so the two arms never
            look like a single mirrored motion. */}
        <motion.g
          style={{ transformOrigin: "-12px -22px", willChange: "transform" }}
          animate={
            finished
              ? { rotate: -34 }
              : still
                ? { rotate: 0 }
                : { rotate: [0, 18, -4, 0] }
          }
          transition={
            finished
              ? { duration: 0.55, ease: EASE_OUT_EXPO }
              : still
                ? { duration: 0.4 }
                : { duration: 1.25, ease: EASE_OUT_EXPO, repeat: Infinity, repeatDelay: 0.35 }
          }
        >
          <path d="M-11 -24 L-25 -13 L-22 -8 L-8 -19 Z" fill="#3A5677" />
          <circle cx="-25" cy="-10" r="4.2" fill="#E8B98F" />
        </motion.g>
      </motion.g>
    </svg>
  );
});
