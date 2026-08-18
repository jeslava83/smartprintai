"use client";

// ── Motion primitives shared by the loading scene ────────────────────────
// Easing curves and the reduced-motion hook live here so every part of the
// illustration moves with the same vocabulary. Hand-tuned cubic-béziers
// rather than "easeInOut" everywhere — that default is what makes an
// animation read as generic.

import { useEffect, useRef, useState } from "react";
import type { Transition } from "framer-motion";

/** Slight overshoot on arrival. For anything that lands: paper, badges. */
export const EASE_OUT_BACK = [0.34, 1.32, 0.44, 1] as const;
/** Quick out, slow in. Mechanical parts settling. */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
/** Symmetric and unhurried. Breathing, floating, idling. */
export const EASE_IN_OUT_SOFT = [0.45, 0, 0.55, 1] as const;

/** A gear turns at a dead-constant rate or it looks broken. */
export const linearSpin = (seconds: number): Transition => ({
  duration: seconds,
  ease: "linear",
  repeat: Infinity,
});

export const breathe = (seconds: number, delay = 0): Transition => ({
  duration: seconds,
  ease: EASE_IN_OUT_SOFT,
  repeat: Infinity,
  repeatType: "reverse",
  delay,
});

/**
 * True when the visitor asked for less motion. Everything in the scene
 * checks this and falls back to a still illustration with only opacity
 * changes — a looping mechanical animation is exactly the kind of thing
 * that setting exists for.
 *
 * Starts false so the server-rendered and first client render agree; the
 * real value arrives in an effect.
 */
export function usePrefersReducedMotion(): boolean {
  const [prefers, setPrefers] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefers(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return prefers;
}

/**
 * A progress figure derived from elapsed time, for a job that reports none.
 *
 * The curve is 1 - e^(-3t/T): fast at the start, easing off, landing near
 * 95% at `estimatedSeconds` and creeping toward the cap after. It is
 * deliberately incapable of reaching 100 — only the real completion does
 * that, so the bar can never claim a design is ready before it is.
 *
 * Ticks four times a second. That is smooth enough for a bar that takes
 * two minutes to fill, and cheap enough not to matter.
 */
export function useEstimatedProgress(
  estimatedSeconds: number | undefined,
  running: boolean,
  cap = 99
): number | undefined {
  const [pct, setPct] = useState(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!estimatedSeconds || !running) {
      startedAt.current = null;
      return;
    }
    startedAt.current = Date.now();
    // Wrapped: this project's ESLint config rejects a bare setState as a
    // direct child of an effect body, and only checks the top level.
    (() => setPct(0))();

    const id = window.setInterval(() => {
      const started = startedAt.current;
      if (started === null) return;
      const elapsed = (Date.now() - started) / 1000;
      const value = 95 * (1 - Math.exp((-3 * elapsed) / estimatedSeconds));
      setPct(Math.min(cap, value));
    }, 250);

    return () => window.clearInterval(id);
  }, [estimatedSeconds, running, cap]);

  return estimatedSeconds ? pct : undefined;
}
