"use client";

// ── Progress ─────────────────────────────────────────────────────────────
// Two modes, because the app has two kinds of wait. The concept pass
// reports a real percentage; the paid render is a background job we only
// poll, so claiming a number there would be a lie. In that case the bar
// runs an indeterminate sweep instead — honest about not knowing, and still
// alive enough that nobody thinks the page froze.

import { memo } from "react";
import { motion } from "framer-motion";
import { SCENE, type ProgressBarProps } from "./types";
import { EASE_IN_OUT_SOFT, EASE_OUT_EXPO, usePrefersReducedMotion } from "./motion";

export const ProgressBar = memo(function ProgressBar({
  value,
  label,
  className,
}: ProgressBarProps) {
  const reduced = usePrefersReducedMotion();
  const determinate = typeof value === "number" && Number.isFinite(value);
  const pct = determinate ? Math.min(100, Math.max(0, value)) : 0;

  return (
    <div className={className}>
      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10"
        role="progressbar"
        aria-label={label}
        aria-valuemin={determinate ? 0 : undefined}
        aria-valuemax={determinate ? 100 : undefined}
        aria-valuenow={determinate ? Math.round(pct) : undefined}
      >
        {determinate ? (
          <motion.div
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${SCENE.orange}, ${SCENE.orangeLight})`,
              willChange: "transform",
              transformOrigin: "left center",
            }}
            initial={false}
            // Scale rather than width: width animates layout every frame,
            // transform stays on the compositor.
            animate={{ scaleX: pct / 100 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          >
            <div className="h-full w-full" />
          </motion.div>
        ) : reduced ? (
          <div
            className="h-full w-1/3 rounded-full"
            style={{ background: `linear-gradient(90deg, ${SCENE.orange}, ${SCENE.orangeLight})` }}
          />
        ) : (
          <motion.div
            className="absolute inset-y-0 w-2/5 rounded-full"
            style={{
              background: `linear-gradient(90deg, transparent, ${SCENE.orange}, ${SCENE.orangeLight}, transparent)`,
              willChange: "transform",
            }}
            animate={{ x: ["-100%", "350%"] }}
            transition={{ duration: 1.9, ease: EASE_IN_OUT_SOFT, repeat: Infinity }}
          />
        )}
      </div>

      {determinate && (
        <div className="mt-2 text-right text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
          {Math.round(pct)}%
        </div>
      )}
    </div>
  );
});
