import { createMove, type MovePosition } from "@osechi/primitives";
import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { createDirection } from "#/src/direction.tsx";
import { isInAnOffFieldset } from "#/src/slider-look.ts";
import type { SliderPair } from "#/src/slider-pair.ts";
import type { SliderRootProps } from "#/src/slider-props.ts";
import { afterSignal, type SliderDrag, type SliderSignal } from "#/src/slider-states.ts";
import {
  canMove,
  type SliderMove,
  type SliderRuler,
  moveOf,
  pointedAt,
  rulerOf,
  valueAt,
} from "#/src/slider-values.ts";
import type { TrackLook } from "#/src/track-look.ts";

type SliderAnswers<Value> = {
  readonly onPress?: (target: EventTarget | null, pointed: number | undefined) => void;
  readonly draggedTo: (at: number, ruler: SliderRuler, pointed: number) => Value;
  readonly movedBy: (
    move: SliderMove,
    ruler: SliderRuler,
    event: KeyboardEvent,
  ) => Value | undefined;
  readonly onChange: (value: Value) => void;
  readonly onChangeEnd: (value: Value) => void;
};

export type SliderControl = {
  readonly isOff: () => boolean;
  readonly ruler: Accessor<SliderRuler>;
  readonly active: Accessor<boolean>;
  readonly hovered: Accessor<boolean>;
  readonly setHovered: (hovered: boolean) => void;
  readonly follow: (element: HTMLDivElement) => void;
  readonly handleKey: (event: KeyboardEvent) => void;
  readonly flags: {
    readonly "data-disabled": "" | undefined;
    readonly "data-look": TrackLook;
    readonly "data-orientation": "horizontal" | "vertical";
  };
  readonly rootHandlers: object;
};

export const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function createSliderControl<Value extends number | SliderPair>(
  props: SliderRootProps,
  answers: SliderAnswers<Value>,
): SliderControl & { readonly moveTo: (to: Value) => void } {
  const { dir } = createDirection();
  const ruler = createMemo(() => rulerOf(props));
  const [hovered, setHovered] = createSignal(false);
  const state: {
    root?: HTMLDivElement;
    pressed: EventTarget | null;
    drag: SliderDrag<Value>;
  } = {
    pressed: null,
    drag: "resting",
  };
  const isOff = () =>
    props.disabled === true || (state.root !== undefined && isInAnOffFieldset(state.root));
  const take = (signal: SliderSignal<Value>) => {
    const { drag, change, end } = afterSignal(state.drag, signal, isOff());
    state.drag = drag;
    if (change !== undefined) answers.onChange(change);
    if (end !== undefined) answers.onChangeEnd(end);
  };
  const placeAt = ({ x, y }: MovePosition) => {
    const now = ruler();
    const share = props.orientation === "vertical" ? 1 - y : x;
    const at = valueAt(share, now);
    if (at === undefined) return undefined;
    return { at, now, pointed: now.stops === undefined ? at : pointedAt(share, now) };
  };
  const { ref: follow, active } = createMove<HTMLDivElement>(
    (position) => {
      const place = placeAt(position);
      if (place === undefined) return;
      const { at, now, pointed } = place;
      take({ name: "drag", to: answers.draggedTo(at, now, pointed) });
    },
    {
      shouldStart: (event) => {
        if (isOff() || ("button" in event && event.button !== 0)) return false;
        state.pressed = event.target;
        return true;
      },
      onScrubStart: (position) => {
        const place = position && placeAt(position);
        state.root?.focus({ preventScroll: true });
        answers.onPress?.(state.pressed, place?.pointed);
        take({ name: "press" });
      },
      onScrubEnd: () => take({ name: "release" }),
    },
    dir,
  );
  const handleKey = (event: KeyboardEvent) => {
    const move = moveOf(event, dir() === "rtl");
    const now = ruler();
    if (move === undefined || event.defaultPrevented || isOff() || !canMove(now)) return;
    event.preventDefault();
    const to = answers.movedBy(move, now, event);
    if (to !== undefined) take({ name: "key", to });
  };
  return {
    isOff,
    moveTo: (to) => take({ name: "key", to }),
    ruler,
    active,
    hovered,
    setHovered,
    follow,
    handleKey,
    flags: {
      get "data-disabled"() {
        return flag(props.disabled);
      },
      get "data-look"() {
        return props.look;
      },
      get "data-orientation"() {
        return props.orientation;
      },
    },
    rootHandlers: {
      ref: [
        untrack(() => props.ref) ?? [],
        (element: HTMLDivElement) => {
          state.root = element;
        },
      ],
      onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLDivElement; target: Element }) => {
        callHandler(props.onKeyDown, event);
        handleKey(event);
      },
    },
  };
}
