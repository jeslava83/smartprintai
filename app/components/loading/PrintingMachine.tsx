"use client";

// ── The press, drawn in true isometric projection ────────────────────────
// Every point is placed through iso() rather than eyeballed, so all the
// faces share one vanishing geometry and the box reads as solid. Cards feed
// out along the same projected axis the machine faces, which is what makes
// them look like they belong to the object instead of sliding over it.

import { memo, useId, useMemo } from "react";
import { motion } from "framer-motion";
import { SCENE, type PrintingMachineProps } from "./types";
import { EASE_IN_OUT_SOFT, EASE_OUT_EXPO, breathe, usePrefersReducedMotion } from "./motion";

const COS30 = Math.cos(Math.PI / 6);

/** World (x, y, z) → screen. x runs right-back, y left-back, z straight up. */
function iso(x: number, y: number, z = 0): [number, number] {
  return [(x - y) * COS30, (x + y) * 0.5 - z];
}

const face = (points: Array<[number, number, number]>): string =>
  points.map(([x, y, z]) => iso(x, y, z).join(",")).join(" ");

// Machine body: 92 deep, 62 wide, 30 tall, sitting on a plinth.
const W = 92;
const D = 62;
const H = 30;

const BODY_TOP = face([
  [0, 0, H],
  [W, 0, H],
  [W, D, H],
  [0, D, H],
]);
const BODY_LEFT = face([
  [0, D, H],
  [W, D, H],
  [W, D, 0],
  [0, D, 0],
]);
const BODY_RIGHT = face([
  [W, 0, H],
  [W, D, H],
  [W, D, 0],
  [W, 0, 0],
]);

// Output tray: a thin shelf poking out of the right face, where cards land.
const TRAY = face([
  [W, 8, 9],
  [W + 26, 8, 9],
  [W + 26, D - 8, 9],
  [W, D - 8, 9],
]);

// Recessed panel on the top face, where the sheet is imaged.
const PLATEN = face([
  [14, 12, H],
  [W - 14, 12, H],
  [W - 14, D - 12, H],
  [14, D - 12, H],
]);

// Sweep bar: a thin slab standing across the platen, travelling the length
// of the machine. Built from iso() like everything else so it lies in the
// top face's plane instead of floating over it.
const SWEEP_BAR = face([
  [16, 12, H + 0.4],
  [21, 12, H + 0.4],
  [21, D - 12, H + 0.4],
  [16, D - 12, H + 0.4],
]);
const SWEEP_FROM = iso(0, 0, 0);
const SWEEP_TO = iso(W - 36, 0, 0);
const SWEEP_X = [SWEEP_FROM[0], SWEEP_TO[0], SWEEP_FROM[0]];
const SWEEP_Y = [SWEEP_FROM[1], SWEEP_TO[1], SWEEP_FROM[1]];

const CARD_COUNT = 3;

export const PrintingMachine = memo(function PrintingMachine({
  paused = false,
  finished = false,
  className,
}: PrintingMachineProps) {
  const reduced = usePrefersReducedMotion();
  const still = paused || reduced || finished;
  // SVG ids are document-global. Two of these on one page (the demo does
  // exactly that) would have the second instance silently borrow the
  // first's gradients.
  const uid = useId().replace(/:/g, "");

  // Emergence path, in screen space, along the machine's output axis.
  const cards = useMemo(
    () =>
      Array.from({ length: CARD_COUNT }, (_, i) => {
        // Starts just inside the output slot, clears the tray, then holds
        // on the stack before fading for the next sheet.
        const [sx, sy] = iso(W + 2, D / 2, 11);
        const [mx, my] = iso(W + 26, D / 2, 11);
        const [ex, ey] = iso(W + 44, D / 2, 11);
        return { id: i, sx, sy, mx, my, ex, ey, delay: i * 1.15 };
      }),
    []
  );

  return (
    <svg
      viewBox="-96 -78 260 190"
      className={className}
      role="presentation"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={`pm-top-${uid}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#33475F" />
          <stop offset="1" stopColor={SCENE.navy2} />
        </linearGradient>
        <linearGradient id={`pm-left-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B2C42" />
          <stop offset="1" stopColor="#111D2E" />
        </linearGradient>
        <linearGradient id={`pm-right-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SCENE.orange} />
          <stop offset="1" stopColor="#B8450A" />
        </linearGradient>
        <linearGradient id={`pm-card-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor={SCENE.paperShade} />
        </linearGradient>
        <radialGradient id={`pm-shadow-${uid}`}>
          <stop offset="0" stopColor="rgba(16,27,45,0.30)" />
          <stop offset="1" stopColor="rgba(16,27,45,0)" />
        </radialGradient>
        <linearGradient id={`pm-glow-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SCENE.orangeLight} stopOpacity="0" />
          <stop offset="0.5" stopColor={SCENE.orangeLight} stopOpacity="0.95" />
          <stop offset="1" stopColor={SCENE.orangeLight} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Contact shadow. Soft, offset along the light direction, and it
          breathes with the machine so the object never looks pasted on. */}
      <motion.ellipse
        cx="0"
        cy="86"
        rx="104"
        ry="26"
        fill={`url(#pm-shadow-${uid})`}
        style={{ willChange: "transform, opacity" }}
        animate={still ? { scaleX: 1, opacity: 0.85 } : { scaleX: [1, 1.05, 1], opacity: [0.85, 0.68, 0.85] }}
        transition={still ? { duration: 0.5 } : breathe(2.6)}
      />

      <motion.g
        style={{ willChange: "transform" }}
        animate={still ? { y: 0 } : { y: [0, -3.5, 0] }}
        transition={still ? { duration: 0.6, ease: EASE_OUT_EXPO } : breathe(2.6)}
      >
        <polygon points={TRAY} fill="#2A3B52" />
        <polygon points={BODY_LEFT} fill={`url(#pm-left-${uid})`} />
        <polygon points={BODY_RIGHT} fill={`url(#pm-right-${uid})`} />
        <polygon points={BODY_TOP} fill={`url(#pm-top-${uid})`} />
        <polygon points={PLATEN} fill="#0C1522" opacity="0.55" />

        {/* Cards ride under the body's front lip so they read as emerging
            from inside it, then pass in front of the tray. */}
        {cards.map((card) => (
          <motion.g
            key={card.id}
            style={{ willChange: "transform, opacity" }}
            // No `initial={false}` here: with a keyframe array that tells
            // framer the element is already at the *last* frame, so the
            // sheet silently parks at the end of the tray and never loops.
            initial={{ x: card.sx, y: card.sy, opacity: 0, scale: 0.92 }}
            animate={
              still
                ? { x: card.ex, y: card.ey, opacity: finished ? 1 : 0, scale: 1 }
                : {
                    // Four keyframes everywhere, matching `times`: framer
                    // needs the arrays to line up or it drops the timing.
                    x: [card.sx, card.mx, card.ex, card.ex],
                    y: [card.sy, card.my, card.ey, card.ey],
                    opacity: [0, 1, 1, 0],
                    scale: [0.92, 1, 1, 1],
                  }
            }
            transition={
              still
                ? { duration: 0.45, ease: EASE_OUT_EXPO }
                : {
                    duration: 3.4,
                    times: [0, 0.28, 0.74, 1],
                    ease: EASE_OUT_EXPO,
                    repeat: Infinity,
                    repeatDelay: 0.15,
                    delay: card.delay,
                  }
            }
          >
            <g transform={`skewY(${(-30).toFixed(0)})`}>
              <rect x="-24" y="-15" width="48" height="30" rx="3" fill={`url(#pm-card-${uid})`} />
              <rect x="-24" y="-15" width="48" height="30" rx="3" fill="none" stroke="rgba(16,27,45,0.10)" />
              <rect x="-18" y="-9" width="19" height="3.4" rx="1.7" fill={SCENE.orange} opacity="0.9" />
              <rect x="-18" y="-2.6" width="28" height="2.4" rx="1.2" fill={SCENE.navy2} opacity="0.35" />
              <rect x="-18" y="2.4" width="22" height="2.4" rx="1.2" fill={SCENE.navy2} opacity="0.22" />
              <rect x="8" y="1" width="11" height="11" rx="1.6" fill={SCENE.navy2} opacity="0.16" />
            </g>
          </motion.g>
        ))}


        {/* Imaging head sweeping the platen — the reason cards appear. It
            travels along the machine's own long axis (the +x isometric
            direction), clipped to the platen so the light never spills off
            the top face. */}
        <clipPath id={`pm-platen-clip-${uid}`}>
          <polygon points={PLATEN} />
        </clipPath>
        <g clipPath={`url(#pm-platen-clip-${uid})`}>
          <motion.g
            style={{ willChange: "transform", mixBlendMode: "screen" }}
            animate={still ? { opacity: 0 } : { x: SWEEP_X, y: SWEEP_Y, opacity: [0.15, 1, 0.15] }}
            transition={
              still
                ? { duration: 0.4 }
                : {
                    duration: 3.4,
                    times: [0, 0.5, 1],
                    ease: EASE_IN_OUT_SOFT,
                    repeat: Infinity,
                  }
            }
          >
            <polygon points={SWEEP_BAR} fill={`url(#pm-glow-${uid})`} />
          </motion.g>
        </g>

        {/* Status lamps on the orange face. */}
        {[0, 1, 2].map((i) => {
          const [lx, ly] = iso(W, 16 + i * 12, 20);
          return (
            <motion.circle
              key={i}
              cx={lx}
              cy={ly}
              r="2.6"
              fill={finished ? "#34D399" : "#FFE2C8"}
              style={{ willChange: "opacity" }}
              animate={still ? { opacity: 1 } : { opacity: [0.25, 1, 0.25] }}
              transition={still ? { duration: 0.3 } : breathe(0.9, i * 0.22)}
            />
          );
        })}
      </motion.g>
    </svg>
  );
});
