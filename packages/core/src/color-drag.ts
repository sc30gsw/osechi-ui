import { createMove } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import {
  afterSignal,
  type Asked,
  type SliderDrag,
  type SliderSignal,
} from "#/src/slider-states.ts";

type ColorDragGiven<Value> = {
  readonly valueAt: (place: { readonly x: number; readonly y: number }) => Value;
  readonly onChange: (value: Value) => void;
  readonly onChangeEnd: (value: Value) => void;
  readonly onScrubStart?: () => void;
  readonly onScrubEnd?: () => void;
};

type ColorDrag<Value> = {
  readonly active: () => boolean;
  readonly ref: JSX.HTMLAttributes<HTMLDivElement>["ref"];
  readonly moveByKey: (event: KeyboardEvent, to: Value) => void;
  readonly moveTo: (to: Value) => void;
};

export const isShortcut = (event: KeyboardEvent) => event.altKey || event.ctrlKey || event.metaKey;

export function createColorDrag<Value extends Asked>(
  given: ColorDragGiven<Value>,
): ColorDrag<Value> {
  const state: { drag: SliderDrag<Value> } = { drag: "resting" };
  const take = (signal: SliderSignal<Value>) => {
    const { drag, change, end } = afterSignal(state.drag, signal, false);
    state.drag = drag;
    if (change !== undefined) given.onChange(change);
    if (end !== undefined) given.onChangeEnd(end);
  };
  const { ref, active } = createMove<HTMLDivElement>(
    (place) => take({ name: "drag", to: given.valueAt(place) }),
    {
      shouldStart: (event) => !("button" in event && event.button !== 0),
      onScrubStart: () => {
        take({ name: "press" });
        given.onScrubStart?.();
      },
      onScrubEnd: () => {
        take({ name: "release" });
        given.onScrubEnd?.();
      },
    },
  );
  const moveTo = (to: Value) => take({ name: "key", to });
  return {
    active,
    ref,
    moveByKey: (event, to) => {
      event.preventDefault();
      moveTo(to);
    },
    moveTo,
  };
}
