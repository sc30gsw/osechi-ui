import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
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
import { semiCircleProgressVariables } from "#/src/SemiCircleProgress.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--scp-empty-segment-color": tokens["--osechi-color-default"],
    "--scp-filled-segment-color": primaryColors["6"],
    "--scp-rotation": "none",
    "--scp-transition-duration": "0ms",
    boxSizing: "border-box",
    position: "relative",
    width: "fit-content",
  },
  svg: {
    display: "block",
    overflow: "hidden",
    transform: "var(--scp-rotation)",
  },
  emptySegment: { stroke: "var(--scp-empty-segment-color)" },
  filledSegment: {
    stroke: "var(--scp-filled-segment-color)",
    transitionDuration: "var(--scp-transition-duration)",
    transitionProperty: {
      default: "stroke-dashoffset, stroke-dasharray, stroke-opacity, stroke",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
  },
  label: {
    bottom: {
      default: null,
      '[data-position="bottom"]': { default: 0, '[data-orientation="down"]': "auto" },
    },
    boxSizing: "border-box",
    insetInline: 0,
    margin: 0,
    padding: 0,
    paddingInline: {
      default: null,
      '[data-position="bottom"]': "calc(var(--scp-thickness) * 2)",
      '[data-position="center"]': "calc(var(--scp-thickness) * 3)",
    },
    position: "absolute",
    textAlign: "center",
    top: {
      default: null,
      '[data-position="bottom"]': { default: null, '[data-orientation="down"]': 0 },
      '[data-position="center"]': "50%",
    },
    transform: { default: null, '[data-position="center"]': "translateY(-50%)" },
    zIndex: 1,
  },
});

type Orientation = "up" | "down";

type FillDirection = "left-to-right" | "right-to-left";

export type SemiCircleProgressProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The filled share, from 0 to 100. A value outside that range draws as its nearest end. */
    value: number;
    /** Width of the drawing and diameter of the full circle, in pixels. The drawing is half as high. */
    size?: number;
    /** Stroke width of both segments, in pixels. */
    thickness?: number;
    /** Which way the half circle bulges. */
    orientation?: Orientation;
    /** The side the filled segment starts from. It does not follow the direction of the page. */
    fillDirection?: FillDirection;
    /** A palette, a palette's shade or any CSS colour. */
    filledSegmentColor?: OsechiColor;
    /** A palette, a palette's shade or any CSS colour. */
    emptySegmentColor?: OsechiColor;
    /** Milliseconds a change of the filled segment takes; at once unless given, and under `prefers-reduced-motion: reduce`. */
    transitionDuration?: number;
    /** Shown inside the half circle. The root has no role, so a reader hears only this text: give the root a `role`, a name and `aria-valuenow` when it reports progress. */
    label?: JSX.Element;
    /** `bottom` is the flat edge of the half circle, at the top when `orientation` is `down`. */
    labelPosition?: "bottom" | "center";
    children?: never;
  }
>;

const defaults = defaultsOf<SemiCircleProgressProps>(semiCircleProgressVariables)({
  size: 200,
  thickness: 12,
  orientation: "up",
  fillDirection: "left-to-right",
  labelPosition: "bottom",
});

const rotations = {
  up: { "left-to-right": "rotateY(180deg)", "right-to-left": undefined },
  down: { "left-to-right": "rotate(180deg)", "right-to-left": "rotate(180deg) rotateY(180deg)" },
} as const satisfies Record<Orientation, Record<FillDirection, string | undefined>>;

export function SemiCircleProgress(rawProps: SemiCircleProgressProps) {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const center = () => props.size / 2;
  const radius = () => center() - props.thickness;
  const halfCircle = () => Math.PI * radius();
  const filled = () => (Math.min(Math.max(props.value, 0), 100) / 100) * halfCircle();
  const circle = () => ({
    cx: center(),
    cy: center(),
    r: radius(),
    fill: "none",
    "stroke-width": props.thickness,
    "stroke-dasharray": String(halfCircle()),
  });
  const { root, part } = createParts(semiCircleProgressVariables, styles, props, {
    keep: [
      "value",
      "size",
      "orientation",
      "fillDirection",
      "transitionDuration",
      "label",
      "labelPosition",
      "children",
    ],
    variables: {
      "scp-filled-segment-color": "filledSegmentColor",
      "scp-empty-segment-color": "emptySegmentColor",
      "scp-rotation": () => rotations[props.orientation][props.fillDirection],
      "scp-transition-duration": ({ transitionDuration }) =>
        transitionDuration ? `${transitionDuration}ms` : undefined,
      "scp-thickness": "thickness",
    },
    mod: () => sizeMod(props.size),
  });
  // Solid reads a spread twice in the browser and once on the server when the element has no
  // children, so a `part()` call inside one makes hydration ids the server never gave.
  const emptySegment = part("emptySegment");
  const filledSegment = part("filledSegment");
  return (
    <div {...root}>
      <Show when={rendersSomething(label())}>
        <div
          {...part("label")}
          data-position={props.labelPosition}
          data-orientation={props.orientation}
        >
          {label()}
        </div>
      </Show>
      <svg
        width={props.size}
        height={center()}
        viewBox={`0 0 ${props.size} ${center()}`}
        {...part("svg")}
      >
        <circle
          {...circle()}
          stroke="var(--scp-empty-segment-color)"
          stroke-dashoffset={halfCircle()}
          {...emptySegment}
        />
        <circle
          {...circle()}
          stroke="var(--scp-filled-segment-color)"
          stroke-dashoffset={filled()}
          stroke-opacity={filled() === 0 ? 0 : undefined}
          {...filledSegment}
        />
      </svg>
    </div>
  );
}

SemiCircleProgress.classes = {
  root: stableClass("SemiCircleProgress", "root"),
  svg: stableClass("SemiCircleProgress", "svg"),
  emptySegment: stableClass("SemiCircleProgress", "emptySegment"),
  filledSegment: stableClass("SemiCircleProgress", "filledSegment"),
  label: stableClass("SemiCircleProgress", "label"),
};
SemiCircleProgress.extend = extend<SemiCircleProgressProps>;
SemiCircleProgress.withProps = withProps(SemiCircleProgress);
