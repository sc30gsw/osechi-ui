import * as stylex from "@stylexjs/stylex";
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
import type { ProgressFillProps } from "#/src/progress-props.ts";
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

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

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
        [vertical]: { default: climb, [reducedMotion]: "none" },
        [reducedMotion]: "none",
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
    boxSizing: "border-box",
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
      [vertical]: { default: "height", [reducedMotion]: "none" },
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: {
      default: "var(--progress-section-size)",
      [vertical]: "100%",
    },
  },
});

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
  const { root } = behaviour.bind(
    createParts(progressSectionVariables, styles, props, {
      variables: { "progress-section-size": ({ value }) => `${value}%` },
      color: {
        filled: { color: "--progress-section-color", text: "--progress-label-color" },
        whiteOnPrimary: true,
        autoContrast: context.autoContrast,
      },
      keep: ["value", "color", "withAria", "striped", "animated", "children"],
      mod: () => ({
        orientation: context.orientation(),
        striped: props.striped || props.animated,
        animated: props.animated,
      }),
      carried: context.carried({ root: "section" }),
    }),
    { root: { slot: "root", ours: ["aria-labelledby", "style"] } },
  );
  return <div {...root}>{props.children}</div>;
}

ProgressSection.classes = { root: stableClass("ProgressSection", "root") };
ProgressSection.extend = extend<ProgressSectionProps>;
ProgressSection.withProps = withProps(ProgressSection);
