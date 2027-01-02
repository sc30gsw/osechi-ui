import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, For, Show } from "solid-js";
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
import { KeptUntilHydrated } from "#/src/kept-until-hydrated.tsx";
import { rendersSomething } from "#/src/renders-something.ts";
import { type RingArc, ringLayout } from "#/src/ring-arcs.ts";
import { progressRoot } from "#/src/progress-root.ts";
import { type RingProgressSection, RingSection } from "#/src/ring-section.tsx";
import { ringProgressVariables } from "#/src/RingProgress.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const stroke = "var(--rp-curve-color, var(--rp-root-color))";

const styles = stylex.create({
  root: {
    "--rp-label-offset": "1.5rem",
    "--rp-root-color": `var(--osechi-color-track, ${tokens["--osechi-color-default"]})`,
    "--rp-size": "7.5rem",
    "--rp-start-angle": "270deg",
    "--rp-transition-duration": "300ms",
    boxSizing: "border-box",
    height: "var(--rp-size)",
    minHeight: "var(--rp-size)",
    minWidth: "var(--rp-size)",
    position: "relative",
    width: "var(--rp-size)",
  },
  svg: {
    display: "block",
    height: "100%",
    transform: "rotate(var(--rp-start-angle))",
    width: "100%",
  },
  curve: {
    stroke,
    transitionDuration: "var(--rp-transition-duration)",
    transitionProperty: {
      default: "stroke-dashoffset, stroke-dasharray, stroke-opacity, stroke",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  label: {
    boxSizing: "border-box",
    insetInline: "var(--rp-label-offset)",
    position: "absolute",
    textAlign: "center",
    top: "50%",
    transform: "translateY(-50%)",
  },
});

export type RingProgressProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What fills the ring, one after the other. Each takes the attributes and the handlers of an SVG `<circle>` too, such as the `aria-label` that names it. */
    sections: readonly RingProgressSection[];
    /** Shown in the middle of the ring. */
    label?: JSX.Element;
    /** The width and the height, in pixels. */
    size?: number;
    /** The width of the line, in pixels, and no more than a quarter of the `size`. */
    thickness?: number;
    /** Rounds both ends of what is filled, and with `segments` those of each segment. */
    roundCaps?: boolean;
    /** The colour of what is not filled: a palette, a palette's shade or any CSS colour. */
    rootColor?: OsechiColor;
    /** Milliseconds a change of a section takes, 300 unless given. It shows at once at 0, and under `prefers-reduced-motion: reduce`. */
    transitionDuration?: number;
    /** The space after each section, in degrees, taken from the section, and none unless given. With `segments` it is the space after each segment, at most half of one, and 4 or less unless given. */
    sectionGap?: number;
    /** Cuts the ring into this many equal segments. A section fills each segment whose middle it reaches. */
    segments?: number;
    /** Where the first section starts, in degrees: 0 is the right, 90 the bottom, 180 the left and 270 the top. */
    startAngle?: number;
    /** On unless `false`: each section is a `progressbar` that reads its value and needs an `aria-label`. With `segments` the root is the one `progressbar`, reads the sum, and needs the `aria-label`. */
    withAria?: boolean;
    children?: never;
  }
>;

const defaults = defaultsOf<RingProgressProps>(ringProgressVariables)({
  size: 120,
  startAngle: 270,
  thickness: 12,
  withAria: true,
});

const drawnThickness = ({ size, thickness }: { size: number; thickness: number }) =>
  Math.min(thickness, size / 4);

const rootVariables = rootVariablesOf(ringProgressVariables, defaults, {
  variables: {
    "rp-label-offset": (props) => drawnThickness(props) * 2,
    "rp-root-color": "rootColor",
    "rp-size": "size",
    "rp-start-angle": ({ startAngle }) => `${startAngle}deg`,
    "rp-transition-duration": ({ transitionDuration }) =>
      transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
  },
});

const percentText = (value: number | null) => `${Math.round(value ?? 0)}%`;

export function RingProgress(rawProps: RingProgressProps) {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const thickness = () => drawnThickness(props);
  const radius = () => (props.size * 0.9) / 2 - thickness();
  const sections = createMemo(() => props.sections);
  const tooltips = () =>
    sections()
      .map(({ tooltip }) => tooltip)
      .filter(rendersSomething);
  const layout = createMemo(() =>
    ringLayout({
      radius: radius(),
      roundCaps: props.roundCaps,
      sectionGap: props.sectionGap,
      segments: props.segments,
      thickness: thickness(),
      values: sections().map(({ value }) => value),
    }),
  );
  const behaviour = createBehaviour(
    progress,
    () => ({ value: layout().filled, getValueLabel: percentText }),
    () => props.withAria && layout().isSegmented,
  );
  const { root, part } = behaviour.bind(
    createParts(ringProgressVariables, styles, props, {
      keep: [
        "children",
        "label",
        "roundCaps",
        "sectionGap",
        "sections",
        "segments",
        "size",
        "startAngle",
        "thickness",
        "transitionDuration",
        "withAria",
      ],
      ...rootVariables,
      mod: () => sizeMod(props.size),
    }),
    { root: progressRoot },
  );
  const curve = part("curve");
  const drawnAs = ({ length, round, start }: RingArc) => ({
    cx: props.size / 2,
    cy: props.size / 2,
    fill: "none",
    pathLength: 100,
    r: radius(),
    stroke,
    "stroke-dasharray": `${length} ${100 - length}`,
    "stroke-dashoffset": 100 - start,
    "stroke-linecap": round ? ("round" as const) : ("butt" as const),
    "stroke-opacity": length === 0 && !round ? 0 : undefined,
    "stroke-width": thickness(),
  });

  return (
    <div {...root}>
      <svg viewBox={`0 0 ${props.size} ${props.size}`} {...part("svg")}>
        <For each={layout().track} keyed={false}>
          {(arc) => <circle {...drawnAs(arc())} {...curve} />}
        </For>
        <For each={layout().sections} keyed={(drawn) => drawn.index}>
          {(drawn) => (
            <RingSection
              section={sections()[drawn().index]}
              arcs={drawn().arcs.map(drawnAs)}
              withAria={props.withAria && !layout().isSegmented}
              part={part}
            />
          )}
        </For>
      </svg>
      <Show when={rendersSomething(label())}>
        <div {...part("label")}>{label()}</div>
      </Show>
      <Show when={tooltips().length > 0}>
        <KeptUntilHydrated>{tooltips()}</KeptUntilHydrated>
      </Show>
    </div>
  );
}

RingProgress.classes = {
  root: stableClass("RingProgress", "root"),
  svg: stableClass("RingProgress", "svg"),
  curve: stableClass("RingProgress", "curve"),
  label: stableClass("RingProgress", "label"),
};
RingProgress.varsResolver = varsResolverOf(ringProgressVariables, defaults, rootVariables);
RingProgress.extend = extend<RingProgressProps>;
RingProgress.withProps = withProps(RingProgress);
