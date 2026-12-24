import * as stylex from "@stylexjs/stylex";
import { merge } from "solid-js";
import { primaryName } from "#/src/color-table.ts";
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
import { type ProgressOrientation, useProgress } from "#/src/progress-context.ts";
import { progressShape } from "#/src/progress-shape.stylex.ts";
import { progressSectionVariables } from "#/src/ProgressSection.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const slide = stylex.keyframes({
  from: { backgroundPosition: "0 0" },
  to: { backgroundPosition: "40px 0" },
});

const climb = stylex.keyframes({
  from: { backgroundPosition: "0 0" },
  to: { backgroundPosition: "0 40px" },
});

const light = "rgba(255, 255, 255, 0.15)";
const stripes = `${light} 25%, transparent 25%, transparent 50%, ${light} 50%, ${light} 75%, transparent 75%, transparent`;

const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ProgressOrientation}"]`;

const styles = stylex.create({
  root: {
    "--progress-label-color": primaryColors.contrast,
    "--progress-section-color": primaryColors["6"],
    alignItems: "center",
    animationDuration: "1s",
    animationIterationCount: "infinite",
    animationName: {
      default: "none",
      "[data-animated]": {
        default: slide,
        [vertical]: climb,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    animationTimingFunction: "linear",
    backgroundColor: "var(--progress-section-color)",
    backgroundImage: {
      default: "none",
      "[data-striped]": {
        default: `linear-gradient(45deg, ${stripes})`,
        [vertical]: `linear-gradient(135deg, ${stripes})`,
      },
    },
    backgroundSize: "20px 20px",
    borderEndEndRadius: {
      default: 0,
      ":last-of-type": progressShape.radius,
      [`${vertical}:first-of-type`]: progressShape.radius,
      [`${vertical}:not(:first-of-type)`]: 0,
    },
    borderEndStartRadius: {
      default: 0,
      ":first-of-type": progressShape.radius,
    },
    borderStartEndRadius: {
      default: 0,
      ":last-of-type": progressShape.radius,
    },
    borderStartStartRadius: {
      default: 0,
      ":first-of-type": progressShape.radius,
      [`${vertical}:last-of-type`]: progressShape.radius,
      [`${vertical}:not(:last-of-type)`]: 0,
    },
    color: "var(--progress-label-color)",
    display: "flex",
    height: {
      default: "100%",
      [vertical]: "var(--progress-section-size)",
    },
    justifyContent: "center",
    overflow: "hidden",
    transitionDuration: "var(--progress-transition-duration, 300ms)",
    transitionProperty: {
      default: "width",
      [vertical]: "height",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: {
      default: "var(--progress-section-size)",
      [vertical]: "100%",
    },
  },
});

export type ProgressFillProps = {
  /** The share of the track the section fills, from 0 to 100. */
  value: number;
  /** A palette, a palette's shade or any CSS colour; the theme's primary colour unless given. */
  color?: OsechiColor;
  /** Draws diagonal stripes on the section. */
  striped?: boolean;
  /** Draws the stripes and moves them. Under `prefers-reduced-motion: reduce` they stay still. */
  animated?: boolean;
};

export type ProgressSectionProps = ElementProps<
  "div",
  typeof styles,
  ProgressFillProps & {
    /** On unless `false`: the section is a `progressbar` that reads its value, and needs an `aria-label`. */
    withAria?: boolean;
  }
>;

const defaults = defaultsOf<ProgressSectionProps>(progressSectionVariables)({ withAria: true });

export function ProgressSection(rawProps: ProgressSectionProps) {
  const props = withDefaults(defaults, rawProps);
  const context = useProgress("Progress.Section");
  const behaviour = createBehaviour(
    progress,
    () => ({ value: props.value, getValueLabel: (value) => `${value}%` }),
    () => props.withAria,
  );
  const coloured = merge(props, {
    get color() {
      const given: string | undefined = props.color;
      return given ?? primaryName;
    },
  });
  const { root } = behaviour.bind(
    createParts(progressSectionVariables, styles, coloured, {
      variables: { "progress-section-size": ({ value }) => `${value}%` },
      color: {
        filled: { color: "--progress-section-color", text: "--progress-label-color" },
        autoContrast: context.autoContrast,
      },
      keep: ["value", "withAria", "striped", "animated", "children"],
      mod: () => ({
        orientation: context.orientation(),
        striped: props.striped || props.animated,
        animated: props.animated,
      }),
      carried: context.carried({ root: "section" }),
    }),
    { root: { slot: "root" } },
  );
  return <div {...root}>{props.children}</div>;
}

ProgressSection.classes = { root: stableClass("ProgressSection", "root") };
ProgressSection.extend = extend<ProgressSectionProps>;
ProgressSection.withProps = withProps(ProgressSection);
