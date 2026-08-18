// ── Shared types for the generation loading scene ────────────────────────
// One isometric illustration used by both waits in the app: the ~40s concept
// pass and the ~2min paid render. They differ only in copy and in whether a
// real progress figure exists, so everything below is driven by props rather
// than duplicated per screen.

export type LoadingPhase = "working" | "success";

/** Palette, kept in one place so every part of the scene stays in sync. */
export const SCENE = {
  orange: "#E8590C",
  orangeLight: "#F17B22",
  orangeSoft: "#FFD9BE",
  navy: "#101B2D",
  navy2: "#1D3049",
  slate: "#4B5768",
  paper: "#FFFFFF",
  paperShade: "#EEF2F8",
  metal: "#C7D2DF",
  metalDark: "#8F9EB2",
} as const;

export interface LoadingScreenProps {
  /** 0–100. Omit for an indeterminate wait. */
  progress?: number;
  /**
   * Typical duration in seconds. When `progress` is absent this drives an
   * elapsed-time estimate instead of an indeterminate sweep — the paid
   * render is a background job with no progress events, but two minutes of
   * a bar that never fills reads as broken. The curve eases toward 95% at
   * roughly this many seconds and never reaches 100 on its own; only the
   * success state does that.
   */
  estimatedSeconds?: number;
  /** Big line under the illustration. */
  title: string;
  /** Rotating status lines. Cycles every `messageIntervalMs`. */
  messages: readonly string[];
  /** Small print below the bar — the "this can take 2 minutes" notice. */
  note?: string;
  /** Pill above the note, e.g. an estimated duration. */
  badge?: string;
  /** Switches the scene to its finished state. */
  phase?: LoadingPhase;
  /** Shown in place of the messages once `phase` is "success". */
  successTitle?: string;
  messageIntervalMs?: number;
  className?: string;
}

export interface GearSystemProps {
  /** Seconds per full turn of the large gear. The small one is geared to it. */
  cycleSeconds?: number;
  paused?: boolean;
  className?: string;
}

export interface PrintingMachineProps {
  paused?: boolean;
  /** Sheets stop feeding and the machine settles when true. */
  finished?: boolean;
  className?: string;
}

export interface WorkerAnimationProps {
  paused?: boolean;
  /** Drops the arms and straightens up for the success state. */
  finished?: boolean;
  className?: string;
}

export interface ProgressBarProps {
  /** 0–100. Omit for the indeterminate sweep. */
  value?: number;
  label?: string;
  className?: string;
}

export interface LoadingMessagesProps {
  messages: readonly string[];
  intervalMs?: number;
  paused?: boolean;
  className?: string;
}
