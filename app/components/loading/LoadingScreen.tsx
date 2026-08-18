"use client";

// ── The whole scene ──────────────────────────────────────────────────────
// Composes the press, the operator, the gears and the dust into one
// isometric tableau, then stacks the copy underneath. The parts are laid
// out as a group with a shared ground line so they read as one object in
// one space, rather than three illustrations sharing a box.
//
// Used for both waits in the app — the concept pass (real percentage) and
// the paid render (indeterminate, ~2 min). Everything that differs between
// them is a prop.

import { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Clock3, Sparkles } from "lucide-react";
import { GearSystem } from "./GearSystem";
import { LoadingMessages } from "./LoadingMessages";
import { Particles } from "./Particles";
import { PrintingMachine } from "./PrintingMachine";
import { ProgressBar } from "./ProgressBar";
import { WorkerAnimation } from "./WorkerAnimation";
import { EASE_OUT_BACK, EASE_OUT_EXPO, useEstimatedProgress, usePrefersReducedMotion } from "./motion";
import type { LoadingScreenProps } from "./types";

export const LoadingScreen = memo(function LoadingScreen({
  progress,
  estimatedSeconds,
  title,
  messages,
  note,
  badge,
  phase = "working",
  successTitle,
  messageIntervalMs = 3200,
  className,
}: LoadingScreenProps) {
  const reduced = usePrefersReducedMotion();
  const done = phase === "success";

  // A real percentage wins; otherwise fall back to the elapsed-time
  // estimate. Once finished the bar fills completely, whichever fed it.
  const estimated = useEstimatedProgress(estimatedSeconds, !done);
  const shown = done ? 100 : (progress ?? estimated);

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-orange-200/70 bg-gradient-to-br from-orange-50/80 via-white to-slate-50 px-4 py-7 text-center dark:border-white/10 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 ${className ?? ""}`}
    >
      <Particles paused={done} />

      {/* Stage. Fixed height so the copy underneath never shifts when the
          scene swaps to its success state. */}
      <div className="relative mx-auto flex h-[186px] w-full max-w-[420px] items-end justify-center sm:h-[210px]">
        <div className="relative h-full w-full">
          <PrintingMachine
            finished={done}
            className="absolute left-1/2 top-1/2 h-[172px] w-[290px] -translate-x-[46%] -translate-y-[52%] sm:h-[196px] sm:w-[330px]"
          />
          <WorkerAnimation
            finished={done}
            className="absolute bottom-[10%] left-[2%] h-[104px] w-[74px] sm:h-[118px] sm:w-[84px]"
          />
          <GearSystem
            paused={done}
            cycleSeconds={9}
            className="absolute right-[1%] top-[6%] h-[62px] w-[82px] opacity-90"
          />
        </div>
      </div>

      <div className="relative mx-auto mt-5 max-w-[420px]">
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div
              key="done"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0.2 : 0.5, ease: EASE_OUT_BACK }}
              className="flex flex-col items-center gap-2"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={26} strokeWidth={2} />
              </span>
              <h3 className="text-[17px] font-black tracking-tight text-slate-900 dark:text-white">
                {successTitle ?? title}
              </h3>
            </motion.div>
          ) : (
            <motion.div
              key="working"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
            >
              <h3 className="flex items-center justify-center gap-2 text-[17px] font-black tracking-tight text-slate-900 dark:text-white">
                <motion.span
                  className="text-orange-500"
                  animate={reduced ? undefined : { rotate: [0, 14, -10, 0], scale: [1, 1.14, 1] }}
                  transition={{ duration: 2.4, ease: EASE_OUT_EXPO, repeat: Infinity, repeatDelay: 0.6 }}
                  style={{ willChange: "transform" }}
                >
                  <Sparkles size={17} strokeWidth={2.2} />
                </motion.span>
                {title}
              </h3>

              <LoadingMessages
                messages={messages}
                intervalMs={messageIntervalMs}
                className="mt-2"
              />

              <ProgressBar value={shown} label={title} className="mx-auto mt-3 max-w-[320px]" />

              {badge && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-orange-300/70 bg-white px-3.5 py-1.5 dark:border-orange-400/30 dark:bg-white/5">
                  <Clock3 size={14} className="text-orange-700 dark:text-orange-300" strokeWidth={2.2} />
                  <span className="text-[12px] font-bold text-orange-700 dark:text-orange-300">{badge}</span>
                </div>
              )}

              {note && (
                <p className="mx-auto mt-3 max-w-[400px] text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {note}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
});

export default LoadingScreen;
