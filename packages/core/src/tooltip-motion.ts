import type { JSX } from "@solidjs/web";
import {
  createLayerMotion,
  createOpenSinceMount,
  layerTransitionWith,
} from "#/src/create-layer-motion.ts";
import type { FloatingSide } from "#/src/floating-position.ts";
import { growsFromTheTarget, type LayerTransitionStyles } from "#/src/layer-motion.ts";
import type { TransitionName } from "#/src/transitions.ts";

/** @public */
export type TooltipTransitionProps = {
  /** A named transition, growing out of the target unless given, or the styles of one: the `opacity`, `transform` and `transform-origin` of its `in` and `out` sides, those of both in `common`, and the properties it transitions. */
  transition?: TransitionName | LayerTransitionStyles;
  /** The enter transition's length in milliseconds, 150 unless given. It is 10 when the tooltip takes over from another in its `Tooltip.Group`. */
  duration?: number;
  /** The exit transition's length in milliseconds: `duration` unless given, and 100 when neither is. It is 10 when another tooltip of its `Tooltip.Group` takes over. */
  exitDuration?: number;
  /** `--osechi-ease-smooth` unless given. */
  timingFunction?: string;
  /** Milliseconds to wait before the enter transition starts. */
  enterDelay?: number;
  /** Milliseconds to wait before the exit transition starts. */
  exitDelay?: number;
  /** Called once the enter transition has run. */
  onEntered?: () => void;
  /** Called once the exit transition has run. */
  onExited?: () => void;
};

const betweenMembers = { duration: 10, exitDuration: 10 } as const;

export function createTooltipMotion(
  given: () => TooltipTransitionProps | undefined,
  side: () => FloatingSide,
  movesOn: () => boolean,
  shown: () => boolean,
): () => JSX.CSSProperties {
  return createLayerMotion(() => {
    const props = given();
    const exitDuration = props?.duration ?? 100;
    return {
      ...layerTransitionWith(
        { duration: 150, exitDuration, transition: growsFromTheTarget(side()) },
        props,
      ),
      ...(movesOn() ? betweenMembers : {}),
    };
  }, createOpenSinceMount(shown));
}
