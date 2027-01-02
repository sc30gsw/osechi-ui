import * as stylex from "@stylexjs/stylex";
import { createRadialMove, normalizeRadialValue } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { children, For, Show, untrack } from "solid-js";
import {
  angleAfter,
  lastStep,
  nearestStop,
  stopsOf,
  usableStep,
  withinATurn,
} from "#/src/angle-values.ts";
import { angleSliderVariables } from "#/src/AngleSlider.variables.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import type { HiddenInputProps } from "#/src/input-field-props.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { sliderForAgent } from "#/src/slider-for-agent.ts";
import { afterSignal, type SliderDrag, type SliderSignal } from "#/src/slider-states.ts";
import { moveOf } from "#/src/slider-values.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const inAnOffFieldset =
  ":is(fieldset:disabled > :not(legend:first-of-type), fieldset:disabled > :not(legend:first-of-type) *)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";

const styles = stylex.create({
  root: {
    "--angle-slider-cursor": {
      default: tokens["--osechi-cursor-type"],
      "[data-read-only]": "default",
    },
    "--angle-slider-needle": "min(var(--thumb-size), var(--slider-size) / 2)",
    "--slider-size": "3.75rem",
    "--thumb-size": "calc(var(--slider-size) / 5)",
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    backgroundColor: `var(--osechi-color-track, ${tokens["--osechi-color-default"]})`,
    borderColor: "transparent",
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: { default: 0, [forcedColors]: "0.0625rem" },
    boxSizing: "border-box",
    cursor: {
      default: "var(--angle-slider-cursor)",
      "[data-disabled]": "not-allowed",
      [inAnOffFieldset]: "not-allowed",
    },
    display: "flex",
    height: "var(--slider-size)",
    justifyContent: "center",
    opacity: {
      default: 1,
      "[data-disabled]": statuses.disabledOpacity,
      [inAnOffFieldset]: statuses.disabledOpacity,
    },
    outlineStyle: "none",
    position: "relative",
    touchAction: {
      default: "none",
      ":is([data-disabled], [data-read-only])": "auto",
      [inAnOffFieldset]: "auto",
    },
    userSelect: "none",
    width: "var(--slider-size)",
  },
  marks: {
    inset: 0,
    pointerEvents: "none",
    position: "absolute",
  },
  mark: {
    fontFamily: tokens["--osechi-font-family"],
    inset: 0,
    position: "absolute",
    transform: "rotate(var(--angle))",
    "::before": {
      backgroundColor: { default: tokens["--osechi-color-muted"], [forcedColors]: "CanvasText" },
      borderRadius: "9999px",
      content: '""',
      height: "calc(var(--angle-slider-needle) / 3)",
      left: "calc(50% - 0.0625rem)",
      position: "absolute",
      top: "0.125rem",
      width: "0.125rem",
    },
    "::after": {
      bottom: "calc(100% + 0.75rem)",
      color: tokens["--osechi-color-muted"],
      content: { default: "none", "[data-label]": "attr(data-label)" },
      fontSize: tokens["--osechi-font-size-xs"],
      fontVariantNumeric: "tabular-nums",
      left: "50%",
      lineHeight: tokens["--osechi-line-height-xs"],
      position: "absolute",
      transform: "translate(-50%, 50%) rotate(calc(var(--angle) * -1))",
      whiteSpace: "nowrap",
    },
  },
  label: {
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    fontVariantNumeric: "tabular-nums",
    lineHeight: tokens["--osechi-line-height-xs"],
  },
  thumb: {
    borderRadius: "50%",
    inset: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    pointerEvents: "none",
    position: "absolute",
    transform: "rotate(var(--angle-slider-at))",
    visibility: { default: "visible", [inAnOffFieldset]: "hidden" },
    "::before": {
      backgroundColor: { default: primaryColors["6"], [forcedColors]: "Highlight" },
      borderRadius: "9999px",
      content: '""',
      height: "calc(var(--angle-slider-needle) - 0.125rem)",
      left: "calc(50% - 0.125rem)",
      position: "absolute",
      top: "0.125rem",
      transform: {
        default: "none",
        "[data-dragging]": { default: "scaleX(1.5)", [reducedMotion]: "none" },
      },
      transitionDuration: tokens["--osechi-duration-normal"],
      transitionProperty: { default: "transform", [reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      visibility: "visible",
      width: "0.25rem",
    },
  },
});

export type AngleSliderProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The angle in degrees, from 0 at the top, clockwise, up to but not 360. A change the app does not take is undone. */
    value?: number;
    /** The angle at the start when no `value` is given, 0 unless given. */
    defaultValue?: number;
    /** Called with the angle the user moves to. With `value` given, a drag or a key that comes to the angle it already has calls it too. */
    onChange?: (value: number) => void;
    /** Called with the angle when a drag ends, after its last `onChange`, and at each key that moves the thumb, also when it is there already. */
    onChangeEnd?: (value: number) => void;
    /** Called when the user presses the slider, before the first `onChange` of the drag. */
    onScrubStart?: () => void;
    /** Called when a drag is over, after `onChangeEnd`. */
    onScrubEnd?: () => void;
    /** The degrees between two values, for a drag and an arrow key. */
    step?: number;
    /** What Page Up, Page Down and an arrow key with Shift add or take away, ten steps unless given. */
    largeStep?: number;
    /** Lines drawn at the edge, each with a text outside the circle where it has a `label`. */
    marks?: readonly { value: number; label?: string }[];
    /** Lets the user choose only the values of `marks`: a drag goes to the nearest, a key to the one beside it, round the circle, and Home and End to the first and the last. */
    restrictToMarks?: boolean;
    /** Shows the value in the middle. */
    withLabel?: boolean;
    /** Makes what the middle shows from the value. A text or a number is also what assistive technology reads. */
    formatLabel?: (value: number) => JSX.Element;
    /** The diameter, a number of pixels or any CSS length, 60 pixels unless given. */
    size?: VariableProp<typeof angleSliderVariables, "slider-size">;
    /** The length of the thumb from the edge inwards, a fifth of the diameter unless given and no more than half of it. */
    thumbSize?: VariableProp<typeof angleSliderVariables, "thumb-size">;
    /** Keeps the user from changing the value and takes the thumb out of the tab order. The form still sends the value: give `hiddenInputProps={{ disabled: true }}` to leave it out. */
    disabled?: boolean;
    /** Keeps the user from changing the value, and leaves the thumb in the tab order. */
    readOnly?: boolean;
    /** The `name` of the hidden input that carries the value in a form. */
    name?: string;
    /** The props of the hidden input, over what the component gives it. */
    hiddenInputProps?: Omit<HiddenInputProps, "type">;
  }
>;

const defaults = defaultsOf<AngleSliderProps>(angleSliderVariables)({ step: 1, withLabel: true });

const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function AngleSlider(rawProps: AngleSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(angleSliderVariables, styles, props, {
    keep: [
      "aria-describedby",
      "aria-label",
      "aria-labelledby",
      "children",
      "defaultValue",
      "disabled",
      "formatLabel",
      "hiddenInputProps",
      "largeStep",
      "marks",
      "name",
      "onChange",
      "onChangeEnd",
      "onKeyDown",
      "onScrubEnd",
      "onScrubStart",
      "readOnly",
      "ref",
      "restrictToMarks",
      "step",
      "tabindex",
      "value",
      "withLabel",
    ],
    variables: { "slider-size": "size", "thumb-size": "thumbSize" },
    mod: () => [sizeMod(props.size), { disabled: props.disabled, "read-only": props.readOnly }],
  });
  const [value, setValue] = createShownValue<number>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: 0,
    onChange: (next) => props.onChange?.(next),
  });
  const step = () => usableStep(props.step);
  const stops = () => (props.restrictToMarks ? stopsOf(props.marks ?? []) : undefined);
  const lastAngle = () =>
    Math.max(lastStep(step()), withinATurn(value()), ...(stops() ?? []).map(withinATurn));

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
      const among = stops();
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
      const among = stops();
      if (among === undefined) return normalizeRadialValue(asked, step());
      const stop = nearestStop(asked, among);
      return stop === undefined ? undefined : withinATurn(stop);
    },
    move: (to) => take({ name: "key", to: nearestStop(to, stops() ?? []) ?? to }),
  });
  const handleKey = (event: KeyboardEvent) => {
    const move = moveOf(event, false);
    if (move === undefined || event.defaultPrevented || isOff()) return;
    const to = angleAfter(value(), move, {
      step: step(),
      largeStep: props.largeStep ?? step() * 10,
      stops: stops(),
    });
    if (to === undefined) return;
    event.preventDefault();
    elements.thumb?.focus();
    take({ name: "key", to });
  };

  const label = children(() =>
    props.formatLabel === undefined ? value() : props.formatLabel(value()),
  );
  const valueText = () => {
    const shown = label();
    return props.formatLabel !== undefined &&
      (typeof shown === "string" || typeof shown === "number")
      ? String(shown)
      : props.marks?.find((mark) => mark.value === value())?.label;
  };
  const thumb = part("thumb", () => ({ style: { "--angle-slider-at": `${value()}deg` } }));
  return (
    <div
      tabindex={-1}
      {...root}
      ref={[
        untrack(() => props.ref) ?? [],
        (element: HTMLDivElement) => {
          elements.root = element;
        },
        follow,
      ]}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        handleKey(event);
      }}
    >
      <Show when={props.marks?.length}>
        <div {...part("marks")}>
          <For each={props.marks} keyed={false}>
            {(mark) => {
              const line = part("mark", () => ({ style: { "--angle": `${mark().value}deg` } }));
              return <div {...line} data-label={mark().label || undefined} />;
            }}
          </For>
        </div>
      </Show>
      <Show when={props.withLabel && rendersSomething(label())}>
        <div {...part("label")}>{label()}</div>
      </Show>
      <div
        {...thumb}
        ref={[
          (element: HTMLDivElement) => {
            elements.thumb = element;
          },
          tellAgent ?? [],
        ]}
        role="slider"
        tabindex={props.tabindex ?? (props.disabled ? -1 : 0)}
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
        aria-describedby={props["aria-describedby"]}
        aria-valuemin={0}
        aria-valuemax={lastAngle()}
        aria-valuenow={withinATurn(value())}
        aria-valuetext={valueText()}
        aria-disabled={props.disabled ? "true" : undefined}
        aria-readonly={props.readOnly ? "true" : undefined}
        data-dragging={flag(active())}
      />
      <input type="hidden" name={props.name} value={value()} {...props.hiddenInputProps} />
    </div>
  );
}

AngleSlider.classes = {
  root: stableClass("AngleSlider", "root"),
  marks: stableClass("AngleSlider", "marks"),
  mark: stableClass("AngleSlider", "mark"),
  label: stableClass("AngleSlider", "label"),
  thumb: stableClass("AngleSlider", "thumb"),
};
AngleSlider.extend = extend<AngleSliderProps>;
AngleSlider.withProps = withProps(AngleSlider);
