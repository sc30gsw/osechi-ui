import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createBehaviour, progress } from "#/src/headless.ts";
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
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--scp-empty-segment-color": tokens["--osechi-color-default"],
    "--scp-filled-segment-color": primaryColors["6"],
    "--scp-rotation": "none",
    "--scp-transition-duration": "300ms",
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
    transitionTimingFunction: tokens["--osechi-ease-out"],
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
    /** The filled share, from 0 to 100. A value outside that range is drawn and read as its nearest end. */
    value: number;
    /** Width of the drawing and diameter of the full circle, in pixels. The drawing is half as high. */
    size?: number;
    /** Stroke width of both segments, in pixels. Keep it under half the `size`: from there on it is cut to that half, which leaves the circle no radius, and nothing is drawn. */
    thickness?: number;
    /** Which way the half circle bulges. */
    orientation?: Orientation;
    /** The side the filled segment starts from. It does not follow the direction of the page. */
    fillDirection?: FillDirection;
    /** A palette, a palette's shade or any CSS colour. */
    filledSegmentColor?: OsechiColor;
    /** A palette, a palette's shade or any CSS colour. */
    emptySegmentColor?: OsechiColor;
    /** Milliseconds a change of the filled segment takes, 300 unless given. It shows at once at 0, and under `prefers-reduced-motion: reduce`. */
    transitionDuration?: number;
    /** Shown inside the half circle. While `withAria` is on, a screen reader reads the value and may leave this text out: when it says more than the value, give it as `aria-valuetext` too. */
    label?: JSX.Element;
    /** `bottom` is the flat edge of the half circle, at the top when `orientation` is `down`. */
    labelPosition?: "bottom" | "center";
    /** On unless `false`: the root is a `progressbar` that reads its value, and needs an `aria-label`. */
    withAria?: boolean;
    children?: never;
  }
>;

const defaults = defaultsOf<SemiCircleProgressProps>(semiCircleProgressVariables)({
  size: 200,
  thickness: 12,
  orientation: "up",
  fillDirection: "left-to-right",
  labelPosition: "bottom",
  withAria: true,
});

const rotations = {
  up: { "left-to-right": "rotateY(180deg)", "right-to-left": undefined },
  down: { "left-to-right": "rotate(180deg)", "right-to-left": "rotate(180deg) rotateY(180deg)" },
} as const satisfies Record<Orientation, Record<FillDirection, string | undefined>>;

const halfCircle = 100;

const thicknessOf = ({ thickness, size }: { readonly thickness: number; readonly size: number }) =>
  Math.min(thickness, size / 2);

const rootVariables = rootVariablesOf(semiCircleProgressVariables, defaults, {
  variables: {
    "scp-filled-segment-color": "filledSegmentColor",
    "scp-empty-segment-color": "emptySegmentColor",
    "scp-rotation": (given) => rotations[given.orientation][given.fillDirection],
    "scp-transition-duration": ({ transitionDuration }) =>
      transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
    "scp-thickness": thicknessOf,
  },
});

export function SemiCircleProgress(rawProps: SemiCircleProgressProps) {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const center = () => props.size / 2;
  const thickness = () => thicknessOf(props);
  const radius = () => center() - thickness();
  const filled = () => Math.min(Math.max(props.value, 0), 100);
  const circle = () => ({
    cx: center(),
    cy: center() - thickness() / 2,
    r: radius(),
    pathLength: 2 * halfCircle,
    fill: "none",
    "stroke-width": thickness(),
    "stroke-linecap": "round" as const,
  });
  const behaviour = createBehaviour(
    progress,
    () => ({ value: filled(), getValueLabel: (value) => `${value}%` }),
    () => props.withAria,
  );
  const { root, part } = behaviour.bind(
    createParts(semiCircleProgressVariables, styles, props, {
      keep: [
        "value",
        "size",
        "thickness",
        "orientation",
        "fillDirection",
        "transitionDuration",
        "label",
        "labelPosition",
        "withAria",
        "children",
      ],
      ...rootVariables,
      mod: () => sizeMod(props.size),
    }),
    {
      root: {
        slot: "root",
        ours: ["aria-labelledby", "data-complete", "data-progressing", "data-slot"],
        sdkStyle: () => ({}),
      },
    },
  );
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
        aria-hidden="true"
        {...part("svg")}
      >
        <circle
          {...circle()}
          stroke="var(--scp-empty-segment-color)"
          stroke-dasharray={String(halfCircle)}
          stroke-dashoffset={halfCircle}
          {...emptySegment}
        />
        <circle
          {...circle()}
          stroke="var(--scp-filled-segment-color)"
          stroke-dasharray={`0 ${2 * halfCircle} ${filled()} 0`}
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
SemiCircleProgress.varsResolver = varsResolverOf(
  semiCircleProgressVariables,
  defaults,
  rootVariables,
);
SemiCircleProgress.extend = extend<SemiCircleProgressProps>;
SemiCircleProgress.withProps = withProps(SemiCircleProgress);
