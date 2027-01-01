import { clampMovePosition, createMove, type MovePosition } from "@osechi/primitives";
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
  readonly ruler: Accessor<SliderRuler>;
  readonly active: Accessor<boolean>;
  readonly hovered: Accessor<boolean>;
  readonly setHovered: (hovered: boolean) => void;
  readonly follow: (element: HTMLDivElement) => void;
  readonly handleKey: (event: KeyboardEvent) => void;
  readonly flags: {
    readonly "data-disabled": "" | undefined;
    readonly "data-orientation": "horizontal" | "vertical";
  };
  readonly rootHandlers: object;
};

export const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function createSliderControl<Value extends number | SliderPair>(
  props: SliderRootProps,
  answers: SliderAnswers<Value>,
): SliderControl {
  const { dir } = createDirection();
  const ruler = createMemo(() => rulerOf(props));
  const [hovered, setHovered] = createSignal(false);
  const state: {
    root?: HTMLDivElement;
    track?: HTMLDivElement;
    pressed: { target: EventTarget | null; pointed?: number };
    drag: SliderDrag<Value>;
  } = {
    pressed: { target: null },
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
  const pointedBy = (event: MouseEvent | TouchEvent) => {
    const point = "changedTouches" in event ? event.changedTouches[0] : event;
    if (state.track === undefined || point === undefined) return undefined;
    const { left, top, width, height } = state.track.getBoundingClientRect();
    if (width === 0 || height === 0) return undefined;
    const { x, y } = clampMovePosition({
      x: (point.clientX - left) / width,
      y: (point.clientY - top) / height,
    });
    return placeAt({ x: dir() === "rtl" ? 1 - x : x, y })?.pointed;
  };
  const { ref: followTrack, active } = createMove<HTMLDivElement>(
    (position) => {
      const place = placeAt(position);
      if (place === undefined) return;
      const { at, now, pointed } = place;
      take({ name: "drag", to: answers.draggedTo(at, now, pointed) });
    },
    {
      shouldStart: (event) => {
        if (isOff() || ("button" in event && event.button !== 0)) return false;
        state.pressed = { target: event.target, pointed: pointedBy(event) };
        return true;
      },
      onScrubStart: () => {
        state.root?.focus({ preventScroll: true });
        answers.onPress?.(state.pressed.target, state.pressed.pointed);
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
    ruler,
    active,
    hovered,
    setHovered,
    follow: (element) => {
      state.track = element;
      followTrack(element);
    },
    handleKey,
    flags: {
      get "data-disabled"() {
        return flag(props.disabled);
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
