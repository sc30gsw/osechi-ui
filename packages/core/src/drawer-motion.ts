import type { ModalTransitionStyles } from "#/src/modal-motion.ts";
import type { TransitionName } from "#/src/transitions.ts";

export type DrawerTransitionProps = {
  /** A named transition, or the styles of one: the `opacity`, `transform` and `transform-origin` of its `in` and `out` sides, those of both in `common`, and the properties it transitions. Unless given, the content slides from its side. */
  transition?: TransitionName | ModalTransitionStyles;
  /** The enter transition's length in milliseconds, 250 unless given. */
  duration?: number;
  /** The exit transition's length in milliseconds; `duration` unless given, and 200 when neither is. */
  exitDuration?: number;
  /** `cubic-bezier(0.32, 0.72, 0, 1)` unless given. */
  timingFunction?: string;
  /** Milliseconds to wait before the enter transition starts. */
  enterDelay?: number;
  /** Milliseconds to wait before the exit transition starts. */
  exitDelay?: number;
  /** Called once the enter transition has run, after `onEnterTransitionEnd`. */
  onEntered?: () => void;
  /** Called once the exit transition has run, after `onExitTransitionEnd`. */
  onExited?: () => void;
};

export type DrawerPartTransitionProps = Omit<DrawerTransitionProps, "onEntered" | "onExited">;
