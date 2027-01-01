import * as stylex from "@stylexjs/stylex";
import { createMove } from "@osechi/primitives";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createMemo, createSignal, untrack } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createDirection } from "#/src/direction.tsx";
import type { HiddenInputProps } from "#/src/input-field-props.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { type SliderMark, SliderMarks } from "#/src/slider-marks.tsx";
import { afterSignal, type SliderDrag, type SliderSignal } from "#/src/slider-states.ts";
import {
  type SliderLabelTransition,
  SliderThumb,
  type SliderThumbProps,
} from "#/src/slider-thumb.tsx";
import {
  canMove,
  clampTo,
  moveOf,
  percentOf,
  rulerOf,
  valueAfter,
  valueAt,
} from "#/src/slider-values.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { sliderVariables } from "#/src/Slider.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

type SliderSize = "xs" | "sm" | "md" | "lg" | "xl";

export type SliderProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The value, held within `min` to `max`. A change the app does not take is undone. */
    value?: number;
    /** The value at the start when no `value` is given, the one nearest to 0 unless given. */
    defaultValue?: number;
    /** Called with the value the user moves to. With `value` given, a drag or a key that comes to the value it already has calls it too. */
    onChange?: (value: number) => void;
    /** Called with the value when a drag ends, after its last `onChange`, and at each key that moves the thumb, also when it is at the end already. */
    onChangeEnd?: (value: number) => void;
    /** The least value the user can reach. */
    min?: number;
    /** The greatest value the user can reach. End and the arrow keys reach it even where `step` does not land on it. A drag goes to the step nearest to the pointer, and no further than this. */
    max?: number;
    /** The values the ends of the track stand for, `[min, max]` unless given. The user stays within both it and `min` to `max`. */
    domain?: [min: number, max: number];
    /** What an arrow key adds or takes away, and the grid a drag snaps to, counted from the start of the track. */
    step?: number;
    /** What Page Up, Page Down and an arrow key with Shift add or take away, ten steps unless given. */
    largeStep?: number;
    /** The decimals a value is rounded to. Unless given, as many as the most precise of `step`, `largeStep`, `min`, `max` and `domain` has. */
    precision?: number;
    /** Gives the value the label, `thumbValueText`, the form and assistive technology get. `onChange` and `onChangeEnd` get the value before it. */
    scale?: (value: number) => number;
    /** Points drawn on the track. */
    marks?: readonly SliderMark[];
    /** Lets the user choose only the values of `marks` that are in reach, hidden ones too: a drag goes to the nearest, a key to the one beside it, and Home and End to the first and the last. */
    restrictToMarks?: boolean;
    /** Where the bar starts, so that it shows how far the value is from there. `inverted` takes its place. */
    startPointValue?: number;
    /** Fills the track after the thumb, not before it. */
    inverted?: boolean;
    /** `vertical` counts from the bottom up. The slider is then `12.5rem` high unless `h` is given. */
    orientation?: "horizontal" | "vertical";
    /** Keeps the user from changing the value and takes the thumb out of the tab order. The form still sends the value: give `hiddenInputProps={{ disabled: true }}` to leave it out. A disabled `fieldset` around the slider keeps the user out too, hides what stands in the thumb, and leaves the value out of the form. */
    disabled?: boolean;
    /** The colour of the bar and the thumb, the theme's primary one unless given. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. On, the light part of the thumb is the one that meets its contrast on `color`: a palette's own text, or black or white for a shade or any other colour. `false` makes it the theme's white. */
    autoContrast?: boolean;
    /** The thumb: `default` is light with a ring in `color`, `filled` is `color` with a light ring, and `white` is white with no ring. */
    variant?: "default" | "filled" | "white";
    /** The thickness of the track: a step, a number of pixels or any CSS length. */
    size?: VariableProp<typeof sliderVariables, "slider-size", SliderSize | number | (string & {})>;
    /** The corners of the track and the thumb. */
    radius?: VariableProp<typeof sliderVariables, "slider-radius">;
    /** The thickness of the thumb, a number of pixels or any CSS length, that of the track unless given. The thumb is 1.4 times as long. */
    thumbSize?: VariableProp<typeof sliderVariables, "slider-thumb-size">;
    /** Shown inside the thumb. */
    thumbChildren?: JSX.Element;
    /** The props of the thumb. An `onKeyDown` here runs before the component's own work, and `preventDefault` in it skips that work. A name, a description or a value text here counts only where no prop of the slider or `Input.Wrapper` gives one. */
    thumbProps?: SliderThumbProps;
    /** The accessible name of the thumb, over `aria-label`, `aria-labelledby` and the label of an `Input.Wrapper`. */
    thumbLabel?: string;
    /** What assistive technology reads as the value, or a function that makes it from the scaled value. */
    thumbValueText?: string | ((value: number) => string);
    /** Shown beside the thumb while it is dragged, hovered or has the focus: a function gets the scaled value. The scaled value unless given, and `null` shows none. */
    label?: JSX.Element | ((value: number) => JSX.Element);
    /** Shows the label at all times. */
    labelAlwaysOn?: boolean;
    /** Shows the label while the pointer is on the track. */
    showLabelOnHover?: boolean;
    /** The transition of the label, a `fade` of 0 milliseconds unless given. */
    labelTransitionProps?: SliderLabelTransition;
    /** The `name` of the hidden input that carries the scaled value in a form. */
    name?: string;
    /** The props of the hidden input, over what the component gives it. */
    hiddenInputProps?: Omit<HiddenInputProps, "type">;
  }
>;

const vertical = '[data-orientation="vertical"]';
const inAnOffFieldset =
  ":is(fieldset:disabled > :not(legend:first-of-type), fieldset:disabled > :not(legend:first-of-type) *)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";

const thickness = `max(var(--slider-size), var(--slider-thumb-size), ${targetSize.minimum})`;
const halfOf = (length: string) => `calc(${length} / -2)`;

const isInAnOffFieldset = (element: Element) => element.matches(inAnOffFieldset);

const styles = stylex.create({
  root: {
    "--slider-color": "var(--osechic-shade-filled)",
    "--slider-contrast-color": "var(--osechic-shade-contrast)",
    "--slider-fill": { default: "var(--slider-color)", [forcedColors]: "Highlight" },
    "--slider-inset": "calc(var(--slider-thumb-length) / 2 - 0.125rem)",
    "--slider-pill-bg": {
      default: "var(--slider-contrast-color)",
      '[data-variant="filled"]': "var(--slider-color)",
      '[data-variant="white"]': "white",
    },
    "--slider-pill-color": {
      default: "var(--slider-color)",
      '[data-variant="filled"]': "var(--slider-contrast-color)",
      '[data-variant="white"]': "black",
    },
    "--slider-radius": tokens["--osechi-radius-xl"],
    "--slider-rest": { default: tokens["--osechi-color-default"], [forcedColors]: "Canvas" },
    "--slider-ring": {
      default: "var(--slider-color)",
      '[data-variant="filled"]': "var(--slider-contrast-color)",
      '[data-variant="white"]': "transparent",
    },
    "--slider-size": {
      default: "1.25rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="sm"]': "1rem",
      '[data-size="lg"]': "1.5rem",
      '[data-size="xl"]': "1.75rem",
    },
    "--slider-thumb-length": "calc(var(--slider-thumb-size) * 1.4)",
    "--slider-thumb-size": "var(--slider-size)",
    boxSizing: "border-box",
    display: "flex",
    height: { default: "auto", [vertical]: "12.5rem" },
    outlineStyle: "none",
    paddingBlock: { default: 0, [vertical]: "var(--slider-inset)" },
    paddingInline: { default: "var(--slider-inset)", [vertical]: 0 },
    width: { default: "auto", [vertical]: thickness },
  },
  trackContainer: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      "[data-disabled]": "not-allowed",
      [inAnOffFieldset]: "not-allowed",
    },
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    flexGrow: 1,
    height: { default: thickness, [vertical]: "auto" },
    minWidth: 0,
    opacity: {
      default: 1,
      "[data-disabled]": statuses.disabledOpacity,
      [inAnOffFieldset]: statuses.disabledOpacity,
    },
    touchAction: { default: "none", "[data-disabled]": "auto", [inAnOffFieldset]: "auto" },
    userSelect: "none",
  },
  track: {
    flexGrow: 1,
    height: { default: "var(--slider-size)", [vertical]: "auto" },
    position: "relative",
    width: { default: "auto", [vertical]: "var(--slider-size)" },
    "::before": {
      backgroundColor: {
        default: "var(--slider-rest)",
        "[data-inverted]": "var(--slider-fill)",
      },
      borderColor: "transparent",
      borderRadius: "var(--slider-radius)",
      borderStyle: "solid",
      borderWidth: { default: 0, [forcedColors]: "0.0625rem" },
      boxSizing: "border-box",
      content: '""',
      insetBlock: { default: 0, [vertical]: "calc(var(--slider-inset) * -1)" },
      insetInline: { default: "calc(var(--slider-inset) * -1)", [vertical]: 0 },
      position: "absolute",
    },
  },
  bar: {
    backgroundColor: {
      default: "var(--slider-fill)",
      "[data-inverted]": "var(--slider-rest)",
    },
    borderRadius: "var(--slider-radius)",
    bottom: { default: 0, [vertical]: "var(--slider-bar-offset)" },
    height: { default: "auto", [vertical]: "var(--slider-bar-width)" },
    insetInlineStart: { default: "var(--slider-bar-offset)", [vertical]: 0 },
    position: "absolute",
    top: { default: 0, [vertical]: "auto" },
    width: { default: "var(--slider-bar-width)", [vertical]: "100%" },
  },
  thumb: {
    alignItems: "center",
    backgroundColor: { default: "var(--slider-ring)", [forcedColors]: "Canvas" },
    borderRadius: "var(--slider-radius)",
    bottom: { default: "auto", [vertical]: "var(--slider-thumb-offset)" },
    color: { default: "var(--slider-pill-color)", [forcedColors]: "Canvas" },
    cursor: {
      default: "grab",
      "[data-dragging]:not([data-disabled])": "grabbing",
      "[data-disabled]": "not-allowed",
    },
    display: "flex",
    height: { default: "var(--slider-thumb-size)", [vertical]: "var(--slider-thumb-length)" },
    insetInlineStart: { default: "var(--slider-thumb-offset)", [vertical]: "50%" },
    isolation: "isolate",
    justifyContent: "center",
    marginBlockEnd: { default: 0, [vertical]: halfOf("var(--slider-thumb-length)") },
    marginBlockStart: { default: halfOf("var(--slider-thumb-size)"), [vertical]: 0 },
    marginInlineStart: {
      default: halfOf("var(--slider-thumb-length)"),
      [vertical]: halfOf("var(--slider-thumb-size)"),
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: "absolute",
    top: { default: "50%", [vertical]: "auto" },
    visibility: { default: "visible", [inAnOffFieldset]: "hidden" },
    width: { default: "var(--slider-thumb-length)", [vertical]: "var(--slider-thumb-size)" },
    "::before": {
      backgroundColor: { default: "var(--slider-pill-bg)", [forcedColors]: "CanvasText" },
      borderRadius: "max(0rem, var(--slider-radius) - 0.125rem)",
      boxShadow: tokens["--osechi-shadow-xs"],
      content: '""',
      inset: "0.125rem",
      position: "absolute",
      transform: {
        default: "none",
        "[data-dragging]": { default: "scale(0.9)", [reducedMotion]: "none" },
      },
      transitionDuration: tokens["--osechi-duration-normal"],
      transitionProperty: { default: "transform", [reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      visibility: "visible",
      zIndex: -1,
    },
  },
  label: {
    backgroundColor: tokens["--osechi-color-tooltip"],
    borderRadius: tokens["--osechi-radius-xl"],
    bottom: {
      default: `calc(100% + ${tokens["--osechi-spacing-xs"]})`,
      [vertical]: "auto",
    },
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-tooltip-foreground"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    insetInlineStart: {
      default: "auto",
      [vertical]: `calc(100% + ${tokens["--osechi-spacing-xs"]})`,
    },
    lineHeight: tokens["--osechi-line-height-xs"],
    padding: tokens["--osechi-spacing-xs"],
    pointerEvents: "none",
    position: "absolute",
    whiteSpace: "nowrap",
  },
  markWrapper: {
    alignItems: "center",
    bottom: { default: 0, [vertical]: "var(--mark-offset)" },
    display: "flex",
    height: { default: "auto", [vertical]: 0 },
    insetInlineStart: { default: "var(--mark-offset)", [vertical]: 0 },
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
    top: { default: 0, [vertical]: "auto" },
    width: { default: 0, [vertical]: "100%" },
  },
  mark: {
    "--slider-dot": {
      default: `color-mix(in oklab, ${tokens["--osechi-color-muted"]} 25%, transparent)`,
      "[data-filled]": "color-mix(in oklab, var(--slider-contrast-color) 25%, transparent)",
    },
    "--slider-forced-dot": { default: "CanvasText", "[data-filled]": "HighlightText" },
    backgroundColor: { default: "var(--slider-dot)", [forcedColors]: "var(--slider-forced-dot)" },
    borderRadius: "50%",
    flexShrink: 0,
    height: "0.1875rem",
    width: "0.1875rem",
  },
  markLabel: {
    color: {
      default: tokens["--osechi-color-muted"],
      "[data-filled]": tokens["--osechi-color-text"],
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    fontVariantNumeric: "tabular-nums",
    insetInlineStart: { default: "auto", [vertical]: "calc(100% + 0.25rem)" },
    lineHeight: tokens["--osechi-line-height-xs"],
    position: "absolute",
    top: { default: "calc(100% + 0.25rem)", [vertical]: "auto" },
    transitionDuration: "200ms",
    transitionProperty: { default: "color", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    whiteSpace: "nowrap",
  },
});

const defaults = defaultsOf<SliderProps>(sliderVariables)({
  max: 100,
  min: 0,
  orientation: "horizontal",
  showLabelOnHover: true,
  size: "md",
  step: 1,
  variant: "default",
});

const flag = (given: boolean | undefined) => (given ? "" : undefined);

const rootVariables = rootVariablesOf(sliderVariables, defaults, {
  variables: {
    "slider-radius": "radius",
    "slider-size": ({ size }) => (isNamedSize(size) ? undefined : size),
    "slider-thumb-size": "thumbSize",
  },
  color: {
    filled: { color: "--slider-color", text: "--slider-contrast-color" },
    orPrimary: true,
  },
});

export function Slider(rawProps: SliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { dir } = createDirection();
  const { root, part } = createParts(sliderVariables, styles, props, {
    keep: [
      "aria-describedby",
      "aria-label",
      "aria-labelledby",
      "autoContrast",
      "children",
      "color",
      "defaultValue",
      "disabled",
      "domain",
      "hiddenInputProps",
      "inverted",
      "label",
      "labelAlwaysOn",
      "labelTransitionProps",
      "largeStep",
      "marks",
      "max",
      "min",
      "name",
      "onChange",
      "onChangeEnd",
      "onKeyDown",
      "orientation",
      "precision",
      "ref",
      "restrictToMarks",
      "scale",
      "showLabelOnHover",
      "size",
      "startPointValue",
      "step",
      "thumbChildren",
      "thumbLabel",
      "thumbProps",
      "thumbValueText",
      "value",
      "variant",
    ],
    ...rootVariables,
    mod: () => [sizeMod(props.size), { orientation: props.orientation, variant: props.variant }],
  });
  const ruler = createMemo(() => rulerOf(props));
  const bounds = () => ({ from: props.min, to: props.max });
  const [held, setHeld] = createShownValue<number>({
    value: () => props.value,
    defaultValue: () =>
      props.defaultValue === undefined ? undefined : clampTo(props.defaultValue, bounds()),
    finalValue: () => clampTo(0, bounds()),
    onChange: (value) => props.onChange?.(value),
  });
  const value = () => clampTo(held(), bounds());
  const scale = (from: number) => props.scale?.(from) ?? from;
  const scaled = () => scale(value());

  const elements: { root?: HTMLDivElement; thumb?: HTMLDivElement } = {};
  const state: { drag: SliderDrag } = { drag: "resting" };
  const isOff = () =>
    props.disabled === true || (elements.root !== undefined && isInAnOffFieldset(elements.root));
  const take = (signal: SliderSignal) => {
    const { drag, change, end } = afterSignal(state.drag, signal, isOff());
    state.drag = drag;
    if (change !== undefined) setHeld(change);
    if (end !== undefined) props.onChangeEnd?.(end);
  };
  const { ref: follow, active } = createMove<HTMLDivElement>(
    ({ x, y }) => {
      const to = valueAt(props.orientation === "vertical" ? 1 - y : x, ruler());
      if (to !== undefined) take({ name: "drag", to });
    },
    {
      shouldStart: (event) => !isOff() && !("button" in event && event.button !== 0),
      onScrubStart: () => {
        elements.root?.focus({ preventScroll: true });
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
    elements.thumb?.focus();
    const to = valueAfter(value(), move, now);
    if (to !== undefined) take({ name: "key", to });
  };

  const [hovered, setHovered] = createSignal(false);
  const field = useInputWrapper()?.claim({
    id: () => textId(props.thumbProps?.id),
    required: () => false,
    withAria: () => true,
    labelable: () => false,
  });
  const labelled = () => (field?.held() ? field : undefined);
  const startPoint = () => (props.inverted ? undefined : props.startPointValue);
  const barSpan = () => {
    const at = percentOf(value(), ruler());
    const start = startPoint();
    const from = start === undefined ? 0 : percentOf(start, ruler());
    return { offset: Math.min(at, from), width: Math.abs(at - from) };
  };
  const isFilled = (mark: number) => {
    const start = startPoint();
    if (props.inverted) return mark >= value();
    if (start === undefined) return mark <= value();
    return mark >= Math.min(start, value()) && mark <= Math.max(start, value());
  };
  const flags = {
    get "data-disabled"() {
      return flag(props.disabled);
    },
    get "data-orientation"() {
      return props.orientation;
    },
  };
  const names = (): ComponentProps<"div"> => {
    if (props.thumbLabel) return { "aria-label": props.thumbLabel, "aria-labelledby": undefined };
    const named = [props, { "aria-labelledby": labelled()?.labelledBy() }, props.thumbProps].find(
      (given) => given?.["aria-label"] !== undefined || given?.["aria-labelledby"] !== undefined,
    );
    return { "aria-label": named?.["aria-label"], "aria-labelledby": named?.["aria-labelledby"] };
  };
  const valueText = () =>
    typeof props.thumbValueText === "function"
      ? props.thumbValueText(scaled())
      : props.thumbValueText;
  const label = () => {
    const given = props.label;
    if (given === undefined) return scaled();
    return typeof given === "function" ? given(scaled()) : given;
  };
  const bar = part("bar", () => ({
    style: {
      "--slider-bar-offset": `calc(${barSpan().offset}% - var(--slider-inset))`,
      "--slider-bar-width": `calc(${barSpan().width}% + 2 * var(--slider-inset))`,
    },
  }));
  return (
    <div
      tabindex={-1}
      {...root}
      ref={[
        untrack(() => props.ref) ?? [],
        (element: HTMLDivElement) => {
          elements.root = element;
        },
      ]}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        handleKey(event);
      }}
    >
      <div
        {...part("trackContainer")}
        {...flags}
        ref={follow}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div {...part("track")} {...flags} data-inverted={flag(props.inverted)}>
          <div {...bar} {...flags} data-inverted={flag(props.inverted)} />
          <SliderMarks
            marks={props.marks}
            percentOf={(mark) => percentOf(mark, ruler())}
            isFilled={isFilled}
            part={part}
            flags={flags}
          />
          <SliderThumb
            given={props.thumbProps}
            part={part}
            offset={percentOf(value(), ruler())}
            attributes={{
              ...flags,
              ...names(),
              id: labelled()?.id() ?? props.thumbProps?.id,
              tabindex: props.disabled ? -1 : 0,
              "aria-describedby":
                props["aria-describedby"] ??
                labelled()?.describedBy() ??
                props.thumbProps?.["aria-describedby"],
              "aria-disabled": props.disabled ? "true" : undefined,
              "aria-orientation": props.orientation,
              "aria-valuemax": scale(ruler().shown.to),
              "aria-valuemin": scale(ruler().shown.from),
              "aria-valuenow": scaled(),
              "aria-valuetext": valueText() ?? props.thumbProps?.["aria-valuetext"],
              "data-dragging": flag(active()),
            }}
            label={label()}
            orientation={props.orientation}
            labelShown={
              props.labelAlwaysOn === true || active() || (props.showLabelOnHover && hovered())
            }
            labelTransition={props.labelTransitionProps}
            onElement={(element) => {
              elements.thumb = element;
            }}
            onKey={handleKey}
          >
            {props.thumbChildren}
          </SliderThumb>
        </div>
      </div>
      <input type="hidden" name={props.name} value={scaled()} {...props.hiddenInputProps} />
    </div>
  );
}

Slider.classes = {
  root: stableClass("Slider", "root"),
  trackContainer: stableClass("Slider", "trackContainer"),
  track: stableClass("Slider", "track"),
  bar: stableClass("Slider", "bar"),
  thumb: stableClass("Slider", "thumb"),
  label: stableClass("Slider", "label"),
  markWrapper: stableClass("Slider", "markWrapper"),
  mark: stableClass("Slider", "mark"),
  markLabel: stableClass("Slider", "markLabel"),
};
Slider.varsResolver = varsResolverOf(sliderVariables, defaults, rootVariables);
Slider.extend = extend<SliderProps>;
Slider.withProps = withProps(Slider);
