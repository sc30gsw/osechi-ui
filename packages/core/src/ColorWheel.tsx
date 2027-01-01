import * as stylex from "@stylexjs/stylex";
import { withinATurn } from "#/src/angle-values.ts";
import { colorWheelVariables } from "#/src/ColorWheel.variables.ts";
import { createDial, dialKeys } from "#/src/dial.ts";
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
import { sizeMod } from "#/src/box-mod.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { thumbEdge } from "#/src/thumb-edge.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const inAnOffFieldset =
  ":is(fieldset:disabled > :not(legend:first-of-type), fieldset:disabled > :not(legend:first-of-type) *)";
const inside = "calc(100% - var(--cw-thickness))";
const hole = `radial-gradient(circle farthest-side, transparent calc(${inside} - 0.5px), #000 calc(${inside} + 0.5px))`;
const outerLine =
  "radial-gradient(circle farthest-side, transparent calc(100% - 1.5px), rgba(0, 0, 0, 0.1) calc(100% - 0.5px))";
const innerLine = `radial-gradient(circle farthest-side, rgba(0, 0, 0, 0.1) calc(${inside} + 0.5px), transparent calc(${inside} + 1.5px))`;

const styles = stylex.create({
  root: {
    "--cw-size": "11.25rem",
    "--cw-thickness": "1.5rem",
    "--cw-thumb-size": "calc(var(--cw-thickness) - 0.25rem)",
    WebkitTapHighlightColor: "transparent",
    borderRadius: "50%",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      "[data-disabled]": "not-allowed",
      [inAnOffFieldset]: "not-allowed",
    },
    filter: {
      default: "none",
      "[data-disabled]": "grayscale(0.6)",
      [inAnOffFieldset]: "grayscale(0.6)",
    },
    height: "var(--cw-size)",
    opacity: {
      default: 1,
      "[data-disabled]": statuses.disabledOpacity,
      [inAnOffFieldset]: statuses.disabledOpacity,
    },
    outlineStyle: "none",
    position: "relative",
    touchAction: {
      default: "none",
      "[data-disabled]": "auto",
      [inAnOffFieldset]: "auto",
    },
    userSelect: "none",
    width: "var(--cw-size)",
    "::before": {
      backgroundImage: `${outerLine}, ${innerLine}, var(--cw-ring-background)`,
      borderRadius: "50%",
      content: '""',
      forcedColorAdjust: "none",
      inset: 0,
      maskImage: hole,
      position: "absolute",
    },
  },
  thumb: {
    "--color-wheel-border": "min(0.1875rem, var(--cw-thumb-size) * 0.1875)",
    backgroundColor: {
      default: `var(--color-wheel-hue, ${tokens["--osechi-color-body"]})`,
      "[data-hidden]": "transparent",
    },
    borderColor: { default: "white", "[data-hidden]": "transparent" },
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: "var(--color-wheel-border)",
    boxShadow: {
      default: `${thumbEdge.shadow}, ${tokens["--osechi-shadow-md"]}`,
      "[data-hidden]": "none",
    },
    boxSizing: "border-box",
    forcedColorAdjust: "none",
    height: "var(--cw-thumb-size)",
    left: "calc(50% - var(--cw-thumb-size) / 2)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    pointerEvents: "none",
    position: "absolute",
    top: "calc(50% - var(--cw-thumb-size) / 2)",
    transform:
      "rotate(var(--color-wheel-at)) translateY(calc((var(--cw-thickness) - var(--cw-size)) / 2))",
    visibility: { default: "visible", [inAnOffFieldset]: "hidden" },
    width: "var(--cw-thumb-size)",
    "::before": {
      backgroundColor: {
        default: `var(--color-wheel-hue, ${tokens["--osechi-color-body"]})`,
        "[data-hidden]": "transparent",
      },
      borderColor: { default: "white", "[data-hidden]": "transparent" },
      borderRadius: "inherit",
      borderStyle: "inherit",
      borderWidth: "inherit",
      boxShadow: "inherit",
      content: { default: "none", [inAnOffFieldset]: '""' },
      inset: "calc(var(--color-wheel-border) * -1)",
      position: "absolute",
      visibility: "visible",
    },
  },
});

export type ColorWheelProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The hue in degrees, from 0 at the top, clockwise. A change the app does not take is undone. */
    value?: number;
    /** The hue at the start when no `value` is given, 0 unless given. */
    defaultValue?: number;
    /** Called with the hue the user moves to. With `value` given, a drag or a key that comes to the hue it already has calls it too. */
    onChange?: (value: number) => void;
    /** Called with the hue when a drag ends, after its last `onChange`, and at each key that moves the thumb, also when it is there already. */
    onChangeEnd?: (value: number) => void;
    /** Called when the user presses the wheel, before the first `onChange` of the drag. */
    onScrubStart?: () => void;
    /** Called when a drag is over, after `onChangeEnd`. */
    onScrubEnd?: () => void;
    /** The degrees between two values, for a drag and an arrow key. Page Up, Page Down and an arrow key with Shift move by ten of them. */
    step?: number;
    /** The diameter, a number of pixels or any CSS length, 180 pixels unless given. */
    size?: VariableProp<typeof colorWheelVariables, "cw-size">;
    /** How wide the ring is, 24 pixels unless given. */
    thickness?: VariableProp<typeof colorWheelVariables, "cw-thickness">;
    /** The diameter of the thumb, 4 pixels less than `thickness` unless given. */
    thumbSize?: VariableProp<typeof colorWheelVariables, "cw-thumb-size">;
    /** The saturation the ring and the thumb are drawn with, from 0 to 100. */
    saturation?: number;
    /** The lightness the ring and the thumb are drawn with, from 0 to 100. */
    lightness?: number;
    /** `false` hides the thumb. It stays in the tab order, and its focus ring still shows where it is. */
    withThumbIndicator?: boolean;
    /** Keeps the user from changing the value and takes the thumb out of the tab order. The form still sends the value: give `hiddenInputProps={{ disabled: true }}` to leave it out. */
    disabled?: boolean;
    /** The `name` of the hidden input that carries the value in a form. */
    name?: string;
    /** The props of the hidden input, over what the component gives it. */
    hiddenInputProps?: Omit<HiddenInputProps, "type">;
    /** What assistive technology reads as the value, the hue with a degree sign unless given. */
    "aria-valuetext"?: string;
  }
>;

const defaults = defaultsOf<ColorWheelProps>(colorWheelVariables)({
  lightness: 50,
  saturation: 100,
  step: 1,
  withThumbIndicator: true,
});

const ringHues = Array.from({ length: 13 }, (_, at) => at * 30);

export function ColorWheel(rawProps: ColorWheelProps) {
  const props = withDefaults(defaults, rawProps);
  const tone = () => `${props.saturation}% ${props.lightness}%`;
  const { root, part } = createParts(colorWheelVariables, styles, props, {
    keep: [...dialKeys, "aria-valuetext", "lightness", "saturation", "withThumbIndicator"],
    variables: {
      "cw-size": "size",
      "cw-thickness": "thickness",
      "cw-thumb-size": "thumbSize",
      "cw-ring-background": () =>
        `conic-gradient(${ringHues.map((hue) => `hsl(${hue} ${tone()})`).join(", ")})`,
    },
    mod: () => [sizeMod(props.size), { disabled: props.disabled }],
  });
  const dial = createDial(props);
  const thumb = part("thumb", () => ({
    style: {
      "--color-wheel-at": `${dial.value()}deg`,
      "--color-wheel-hue": `hsl(${dial.value()} ${tone()})`,
    },
  }));
  const ofTheDial = dial.attributesOver(thumb);
  return (
    <div tabindex={-1} {...root} ref={dial.ref} onKeyDown={dial.onKeyDown}>
      <div
        {...thumb}
        {...ofTheDial}
        ref={dial.thumbRef}
        aria-valuetext={
          props["aria-valuetext"] ?? ofTheDial["aria-valuetext"] ?? `${withinATurn(dial.value())}°`
        }
        data-hidden={props.withThumbIndicator ? undefined : ""}
      />
      <input type="hidden" name={props.name} value={dial.value()} {...props.hiddenInputProps} />
    </div>
  );
}

ColorWheel.classes = {
  root: stableClass("ColorWheel", "root"),
  thumb: stableClass("ColorWheel", "thumb"),
};
ColorWheel.extend = extend<ColorWheelProps>;
ColorWheel.withProps = withProps(ColorWheel);
