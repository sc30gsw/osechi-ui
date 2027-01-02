import { createRadialMove, normalizeRadialValue } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";
import { angleAfter, lastStep, nearestStop, usableStep, withinATurn } from "#/src/angle-values.ts";
import { callHandler } from "#/src/call-handler.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { sliderForAgent } from "#/src/slider-for-agent.ts";
import { afterSignal, type SliderDrag, type SliderSignal } from "#/src/slider-states.ts";
import { moveOf } from "#/src/slider-values.ts";

const inAnOffFieldset =
  ":is(fieldset:disabled > :not(legend:first-of-type), fieldset:disabled > :not(legend:first-of-type) *)";

type OwnAttributes = Pick<
  JSX.HTMLAttributes<HTMLDivElement>,
  "aria-describedby" | "aria-label" | "aria-labelledby" | "onKeyDown" | "ref" | "tabindex"
>;

type DialProps = OwnAttributes & {
  readonly value?: number;
  readonly defaultValue?: number;
  readonly step: number;
  readonly largeStep?: number;
  readonly restrictToMarks?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  onScrubStart?: () => void;
  onScrubEnd?: () => void;
};

export const dialKeys = [
  "aria-describedby",
  "aria-label",
  "aria-labelledby",
  "children",
  "defaultValue",
  "disabled",
  "hiddenInputProps",
  "name",
  "onChange",
  "onChangeEnd",
  "onKeyDown",
  "onScrubEnd",
  "onScrubStart",
  "ref",
  "step",
  "tabindex",
  "value",
] as const;

type ThumbAttributes = Pick<
  JSX.HTMLAttributes<HTMLDivElement>,
  | "aria-describedby"
  | "aria-disabled"
  | "aria-label"
  | "aria-labelledby"
  | "aria-readonly"
  | "aria-valuemax"
  | "aria-valuemin"
  | "aria-valuenow"
  | "aria-valuetext"
  | "role"
  | "tabindex"
> & { readonly "data-dragging"?: string };

type Dial = {
  readonly value: () => number;
  readonly ref: OwnAttributes["ref"];
  readonly onKeyDown: (
    event: KeyboardEvent & { currentTarget: HTMLDivElement; target: Element },
  ) => void;
  readonly attributesOver: (thumb: object) => ThumbAttributes;
  readonly thumbRef: OwnAttributes["ref"];
};

export function createDial(props: DialProps, stops?: () => readonly number[] | undefined): Dial {
  const [value, setValue] = createShownValue<number>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: 0,
    onChange: (next) => props.onChange?.(next),
  });
  const step = () => usableStep(props.step);
  const lastAngle = () =>
    Math.max(
      lastStep(step()),
      withinATurn(value()),
      ...(stops?.() ?? []).map((stop) => withinATurn(stop)),
    );
  const elements: { root?: HTMLDivElement; thumb?: HTMLDivElement } = {};
  const state: { drag: SliderDrag } = { drag: "resting" };
  const isOff = () =>
    props.disabled === true ||
    props.readOnly === true ||
    elements.root?.matches(inAnOffFieldset) === true;
  const take = (signal: SliderSignal) => {
    const { drag, change, end } = afterSignal(state.drag, signal, isOff());
    state.drag = drag;
    if (change !== undefined) setValue(change);
    if (end !== undefined) props.onChangeEnd?.(end);
  };
  const { ref: follow, active } = createRadialMove<HTMLDivElement>(
    (angle) => {
      const among = stops?.();
      const to = among === undefined ? angle : nearestStop(angle, among);
      if (to !== undefined) take({ name: "drag", to });
    },
    {
      step: () => (props.restrictToMarks ? undefined : step()),
      shouldStart: (event) => !isOff() && !("button" in event && event.button !== 0),
      onScrubStart: () => {
        elements.root?.focus({ preventScroll: true });
        take({ name: "press" });
        props.onScrubStart?.();
      },
      onScrubEnd: () => {
        take({ name: "release" });
        props.onScrubEnd?.();
      },
    },
  );
  const tellAgent = sliderForAgent({
    value: () => withinATurn(value()),
    reached: () => ({ from: 0, to: lastAngle() }),
    isOff: () => props.disabled === true || props.readOnly === true,
    nearestTo: (asked) => {
      if (isOff()) return undefined;
      const among = stops?.();
      if (among === undefined) return normalizeRadialValue(asked, step());
      const stop = nearestStop(asked, among);
      return stop === undefined ? undefined : withinATurn(stop);
    },
    move: (to) => take({ name: "key", to: nearestStop(to, stops?.() ?? []) ?? to }),
  });
  const handleKey = (event: KeyboardEvent) => {
    const move = moveOf(event, false);
    if (move === undefined || event.defaultPrevented || isOff()) return;
    const to = angleAfter(value(), move, {
      step: step(),
      largeStep: props.largeStep ?? step() * 10,
      stops: stops?.(),
    });
    if (to === undefined) return;
    event.preventDefault();
    elements.thumb?.focus();
    take({ name: "key", to });
  };
  return {
    value,
    ref: [
      untrack(() => props.ref) ?? [],
      (element: HTMLDivElement) => {
        elements.root = element;
      },
      follow,
    ],
    onKeyDown: (event) => {
      callHandler(props.onKeyDown, event);
      handleKey(event);
    },
    thumbRef: [
      (element: HTMLDivElement) => {
        elements.thumb = element;
      },
      tellAgent ?? [],
    ],
    attributesOver: (thumb) => {
      const ofThePart: ThumbAttributes = thumb;
      return {
        role: "slider",
        "aria-valuemin": 0,
        get tabindex() {
          return props.disabled ? -1 : (props.tabindex ?? ofThePart.tabindex ?? 0);
        },
        get "aria-label"() {
          return props["aria-label"] ?? ofThePart["aria-label"];
        },
        get "aria-labelledby"() {
          return props["aria-labelledby"] ?? ofThePart["aria-labelledby"];
        },
        get "aria-describedby"() {
          return props["aria-describedby"] ?? ofThePart["aria-describedby"];
        },
        get "aria-valuemax"() {
          return lastAngle();
        },
        get "aria-valuenow"() {
          return withinATurn(value());
        },
        get "aria-valuetext"() {
          return ofThePart["aria-valuetext"];
        },
        get "aria-disabled"() {
          return props.disabled ? "true" : ofThePart["aria-disabled"];
        },
        get "aria-readonly"() {
          return props.readOnly ? "true" : ofThePart["aria-readonly"];
        },
        get "data-dragging"() {
          return active() ? "" : undefined;
        },
      };
    },
  };
}
