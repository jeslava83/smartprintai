"use client";

// ── Rotating status lines ────────────────────────────────────────────────
// The line is swapped on a timer rather than tied to real stages, because
// there aren't any to report — the render is one opaque call. What it does
// buy is the sense that something is progressing, which over two minutes is
// the difference between waiting and wondering if it broke.
//
// The container height is fixed so a longer line never reflows the layout
// underneath mid-swap.

import { memo, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT_EXPO, usePrefersReducedMotion } from "./motion";
import type { LoadingMessagesProps } from "./types";

export const LoadingMessages = memo(function LoadingMessages({
  messages,
  intervalMs = 3200,
  paused = false,
  className,
}: LoadingMessagesProps) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (paused || messages.length < 2) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % messages.length),
      intervalMs
    );
    return () => window.clearInterval(id);
  }, [paused, intervalMs, messages.length]);

  // A shrinking list must never leave the index dangling past the end.
  const safeIndex = messages.length ? index % messages.length : 0;
  const current = messages[safeIndex] ?? "";

  return (
    <div
      className={`relative flex h-6 items-center justify-center overflow-hidden ${className ?? ""}`}
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={safeIndex}
          className="text-[13px] font-bold text-orange-700 dark:text-orange-300"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(3px)" }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(3px)" }}
          transition={{ duration: reduced ? 0.2 : 0.42, ease: EASE_OUT_EXPO }}
        >
          {current}
        </motion.p>
      </AnimatePresence>
    </div>
  );
});
