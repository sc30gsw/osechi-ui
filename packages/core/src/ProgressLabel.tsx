import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type ProgressOrientation, useProgress } from "#/src/progress-context.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ProgressOrientation}"]`;

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "min(calc(var(--progress-size) * 0.65), 1.125rem)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1,
    overflow: "hidden",
    paddingInline: "0.25rem",
    textOverflow: "ellipsis",
    userSelect: "none",
    whiteSpace: "nowrap",
    writingMode: {
      default: null,
      [vertical]: "vertical-rl",
    },
  },
});

export type ProgressLabelProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ProgressLabelProps>("ProgressLabel")({});

export function ProgressLabel(rawProps: ProgressLabelProps) {
  const props = withDefaults(defaults, rawProps);
  const context = useProgress("Progress.Label");
  const { root } = createParts("ProgressLabel", styles, props, {
    mod: () => ({ orientation: context.orientation() }),
    carried: context.carried({ root: "label" }),
  });
  return <div {...root} />;
}

ProgressLabel.classes = { root: stableClass("ProgressLabel", "root") };
ProgressLabel.extend = extend<ProgressLabelProps>;
ProgressLabel.withProps = withProps(ProgressLabel);
