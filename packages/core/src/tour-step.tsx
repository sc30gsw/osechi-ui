import type { JSX } from "@solidjs/web";
import type { TourPosition } from "#/src/tour-placement.ts";
import type { TourTarget } from "#/src/tour-target.ts";

/** @public */
export type TourStepProps = {
  /** The element the step is about: the element itself or a selector for the first element that matches it. A step whose element is not on the page shows in the middle of the window and moves to the element once it comes. A press in the tour is outside a `Popover`, so give a `Popover` that holds the target `closeOnClickOutside={false}`. */
  target?: TourTarget;
  /** The heading of the tooltip, and its accessible name. */
  title?: JSX.Element;
  /** What the tooltip says. */
  children?: JSX.Element;
  /** Called when the step opens, after `onStepOpen` of the `Tour`. */
  onStepOpen?: () => void;
  /** Called when the step closes, after `onStepClose` of the `Tour`. */
  onStepClose?: () => void;
  /** The side of the target the tooltip is on, `bottom` unless given, and the end it lines up with. `left` and `right` change sides in a right-to-left `DirectionProvider`. `center` puts it over the target. The tooltip goes to another side when it does not fit, and stays inside the window. */
  position?: TourPosition;
  /** `withOverlay` of the `Tour` unless given. */
  withOverlay?: boolean;
  /** `spotlightPadding` of the `Tour` unless given. */
  spotlightPadding?: number;
  /** `spotlightRadius` of the `Tour` unless given. */
  spotlightRadius?: number;
  /** `false` leaves out the beacon of the step in `mode="beacon"`. */
  withBeacon?: boolean;
};

const propsOf = new WeakMap<object, TourStepProps>();

/**
 * One step of a `Tour`, which reads it from its children and draws it. It renders nothing by itself.
 * @public
 */
export function TourStep(props: TourStepProps): JSX.Element {
  const step = () => null;
  propsOf.set(step, props);
  return step as unknown as JSX.Element;
}

export function stepsIn(children: unknown): readonly TourStepProps[] {
  if (Array.isArray(children)) return children.flatMap(stepsIn);
  if (typeof children !== "function") return [];
  const step = propsOf.get(children);
  if (step !== undefined) return [step];
  return children.length === 0 ? stepsIn(children()) : [];
}
