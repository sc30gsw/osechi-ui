import type { LayerTransitionStyles } from "#/src/layer-motion.ts";
import type { TransitionName } from "#/src/transitions.ts";

export type ModalTransitionStyles = LayerTransitionStyles;

export type ModalTransitionProps = {
  /** A named transition, or the styles of one: the `opacity`, `transform` and `transform-origin` of its `in` and `out` sides, those of both in `common`, and the properties it transitions. Unless given, the content settles from 105% of its size, or fades with `fullScreen`. */
  transition?: TransitionName | ModalTransitionStyles;
  /** The enter transition's length in milliseconds, 250 for the content and 150 for the overlay unless given. */
  duration?: number;
  /** The exit transition's length in milliseconds; `duration` unless given, and 100 when neither is. */
  exitDuration?: number;
  /** `cubic-bezier(0.25, 0.46, 0.45, 0.94)` for the content and `--osechi-ease-out` for the overlay unless given. */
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

export type ModalPartTransitionProps = Omit<ModalTransitionProps, "onEntered" | "onExited">;
