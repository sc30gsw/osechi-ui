import { createMove } from "@osechi/primitives";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, untrack } from "solid-js";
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
import { isInAnOffFieldset, sliderLook as styles } from "#/src/slider-look.ts";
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
import { sliderVariables } from "#/src/Slider.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";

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
    /** Called with the value each time the user changes it. */
    onChange?: (value: number) => void;
    /** Called with the value when a drag ends, after its last `onChange`, and after the `onChange` of each key. */
    onChangeEnd?: (value: number) => void;
    /** The least value the user can reach. */
    min?: number;
    /** The greatest value the user can reach. The user reaches it even when `step` does not land on it. */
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
    /** Keeps the user from changing the value and the thumb from taking focus. The form still sends the value: give `hiddenInputProps={{ disabled: true }}` to leave it out. A disabled `fieldset` around the slider does the same. */
    disabled?: boolean;
    /** The colour of the bar and the thumb, the theme's primary one unless given. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. On, the light part of the thumb is black or white, whichever is clearer on `color`; `false` makes it the theme's white. */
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
    /** The props of the thumb. A handler here runs before the component's own work, and `preventDefault` in `onKeyDown` skips that work. */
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
      "startPointValue",
      "step",
      "thumbChildren",
      "thumbLabel",
      "thumbProps",
      "thumbValueText",
      "value",
    ],
    variables: {
      "slider-radius": "radius",
      "slider-size": () => (isNamedSize(props.size) ? undefined : props.size),
      "slider-thumb-size": "thumbSize",
    },
    mod: () => [sizeMod(props.size), { orientation: props.orientation }],
    color: {
      filled: { color: "--slider-color", text: "--slider-contrast-color" },
      orPrimary: true,
      autoContrast: () => props.autoContrast,
    },
  });
  const ruler = () => rulerOf(props);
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
      shouldStart: () => !isOff(),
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
  const names = (): ComponentProps<"div"> =>
    props.thumbLabel
      ? { "aria-label": props.thumbLabel }
      : {
          "aria-label": props["aria-label"],
          "aria-labelledby":
            props["aria-labelledby"] ??
            (props["aria-label"] === undefined ? labelled()?.labelledBy() : undefined),
        };
  const valueText = () =>
    typeof props.thumbValueText === "function"
      ? props.thumbValueText(scaled())
      : props.thumbValueText;
  const label = () => {
    if (props.label === undefined) return scaled();
    return typeof props.label === "function" ? props.label(scaled()) : props.label;
  };
  const bar = part("bar", () => ({
    style: {
      "--slider-bar-offset": `calc(${barSpan().offset}% - var(--slider-inset))`,
      "--slider-bar-width": `calc(${barSpan().width}% + 2 * var(--slider-inset))`,
    },
  }));
  const thumb = part("thumb", () => ({
    class: props.thumbProps?.class,
    style: [
      props.thumbProps?.style,
      { "--slider-thumb-offset": `${percentOf(value(), ruler())}%` },
    ],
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
            attributes={{
              ...thumb,
              ...flags,
              ...names(),
              id: labelled()?.id() ?? props.thumbProps?.id,
              tabindex: props.disabled ? -1 : 0,
              "aria-describedby": props["aria-describedby"] ?? labelled()?.describedBy(),
              "aria-disabled": props.disabled ? "true" : undefined,
              "aria-orientation": props.orientation,
              "aria-valuemax": scale(ruler().shown.to),
              "aria-valuemin": scale(ruler().shown.from),
              "aria-valuenow": scaled(),
              "aria-valuetext": valueText(),
              "data-dragging": flag(active()),
            }}
            label={label()}
            labelPart={(style) => part("label", () => ({ style: style() }))}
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
Slider.extend = extend<SliderProps>;
Slider.withProps = withProps(Slider);
