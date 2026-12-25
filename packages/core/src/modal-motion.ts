import type { LayerTransitionStyles } from "#/src/layer-motion.ts";
import type { TransitionName } from "#/src/transitions.ts";

export type ModalTransitionStyles = LayerTransitionStyles;

export type ModalTransitionProps = {
  /** A named transition, `fade-down` unless given, or the styles of one: the `opacity`, `transform` and `transform-origin` of its `in` and `out` sides, those of both in `common`, and the properties it transitions. */
  transition?: TransitionName | ModalTransitionStyles;
  /** The enter transition's length in milliseconds, 200 unless given. */
  duration?: number;
  /** The exit transition's length in milliseconds; `duration` unless given. */
  exitDuration?: number;
  /** `--osechi-ease-smooth` unless given. */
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
