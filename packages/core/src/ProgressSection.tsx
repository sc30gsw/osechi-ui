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
import { type ProgressOrientation, useProgress } from "#/src/progress-context.ts";
import type { ProgressFillProps } from "#/src/progress-props.ts";
import { progressShape } from "#/src/progress-shape.stylex.ts";
import { progressSectionVariables } from "#/src/ProgressSection.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const slide = stylex.keyframes({
  from: { backgroundPosition: "-100% 0" },
  to: { backgroundPosition: "200% 0" },
});

const climb = stylex.keyframes({
  from: { backgroundPosition: "0 200%" },
  to: { backgroundPosition: "0 -100%" },
});

const pass = stylex.keyframes({
  from: { transform: "translateX(calc(var(--progress-pass-toward) * -100%))" },
  to: { transform: "translateX(calc(var(--progress-pass-toward) * 350%))" },
});

const rise = stylex.keyframes({
  from: { transform: "translateY(100%)" },
  to: { transform: "translateY(-350%)" },
});

const passingShare = "40%";

const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ProgressOrientation}"]`;

const horizontalFromTheRight = `:is(${writingDirection.rightToLeft}):not(${vertical})`;

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const lightAtTheTip =
  "linear-gradient(var(--progress-light-toward), transparent 45%, var(--progress-light))";
const lightPassing =
  "linear-gradient(var(--progress-light-toward), transparent, var(--progress-light), transparent)";

const styles = stylex.create({
  root: {
    "--progress-label-color": "var(--osechic-shade-contrast)",
    "--progress-light": {
      default: "rgba(255, 255, 255, 0.15)",
      ":empty": "rgba(255, 255, 255, 0.5)",
    },
    "--progress-light-toward": {
      default: "to right",
      [horizontalFromTheRight]: "to left",
      [vertical]: "to top",
    },
    "--progress-pass-toward": { default: "1", [horizontalFromTheRight]: "-1" },
    "--progress-section-color": "var(--osechic-shade-filled)",
    alignItems: "center",
    animationDirection: {
      default: "normal",
      [horizontalFromTheRight]: { default: "reverse", "[data-indeterminate]": "normal, reverse" },
    },
    animationDuration: { default: "2.2s", "[data-indeterminate]": "1.5s, 2.2s" },
    animationIterationCount: "infinite",
    animationName: {
      default: "none",
      "[data-animated]": {
        default: slide,
        [vertical]: { default: climb, [reducedMotion]: "none" },
        [reducedMotion]: "none",
      },
      "[data-indeterminate]": {
        default: pass,
        [vertical]: { default: rise, [reducedMotion]: "none" },
        [reducedMotion]: "none",
      },
      "[data-indeterminate][data-animated]": {
        default: `${pass}, ${slide}`,
        [vertical]: { default: `${rise}, ${climb}`, [reducedMotion]: "none" },
        [reducedMotion]: "none",
      },
    },
    animationTimingFunction: {
      default: "linear",
      "[data-indeterminate]": "cubic-bezier(0.65, 0, 0.35, 1), linear",
    },
    backgroundColor: "var(--progress-section-color)",
    backgroundImage: {
      default: "none",
      "[data-shine]": {
        default: lightAtTheTip,
        "[data-animated]": { default: lightPassing, [reducedMotion]: lightAtTheTip },
      },
    },
    backgroundRepeat: { default: "repeat", "[data-animated]": "no-repeat" },
    backgroundSize: {
      default: "auto",
      "[data-animated]": {
        default: "50% 100%",
        [vertical]: { default: "100% 50%", [reducedMotion]: "auto" },
        [reducedMotion]: "auto",
      },
    },
    borderEndEndRadius: {
      default: 0,
      ":last-of-type": progressShape.radius,
      [`${vertical}:first-of-type`]: progressShape.radius,
      [`${vertical}:not(:first-of-type, [data-indeterminate])`]: 0,
      "[data-indeterminate]": progressShape.radius,
    },
    borderEndStartRadius: {
      default: 0,
      ":first-of-type": progressShape.radius,
      "[data-indeterminate]": progressShape.radius,
    },
    borderStartEndRadius: {
      default: 0,
      ":last-of-type": progressShape.radius,
      "[data-indeterminate]": progressShape.radius,
    },
    borderStartStartRadius: {
      default: 0,
      ":first-of-type": progressShape.radius,
      [`${vertical}:last-of-type`]: progressShape.radius,
      [`${vertical}:not(:last-of-type, [data-indeterminate])`]: 0,
      "[data-indeterminate]": progressShape.radius,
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
    () =>
      props.indeterminate
        ? { value: null }
        : { value: props.value, getValueLabel: (value) => `${value}%` },
    () => props.withAria,
  );
  const { root } = behaviour.bind(
    createParts(progressSectionVariables, styles, props, {
      variables: {
        "progress-section-size": ({ indeterminate, value }) =>
          indeterminate ? passingShare : `${value}%`,
      },
      color: {
        filled: { color: "--progress-section-color", text: "--progress-label-color" },
        orPrimary: true,
        autoContrast: context.autoContrast,
      },
      keep: ["value", "indeterminate", "color", "withAria", "shine", "animated", "children"],
      mod: () => ({
        orientation: context.orientation(),
        shine: props.shine || props.animated,
        animated: props.animated,
        indeterminate: props.indeterminate,
      }),
      carried: context.carried({ root: "section" }),
    }),
    { root: { slot: "root", ours: ["aria-labelledby"], sdkStyle: () => ({}) } },
  );
  return <div {...root}>{props.children}</div>;
}

ProgressSection.classes = { root: stableClass("ProgressSection", "root") };
ProgressSection.extend = extend<ProgressSectionProps>;
ProgressSection.withProps = withProps(ProgressSection);
