import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  ProgressContext,
  type ProgressOrientation,
  type ProgressPart,
} from "#/src/progress-context.ts";
import type { ProgressRootOwnProps } from "#/src/progress-props.ts";
import { progressShape } from "#/src/progress-shape.stylex.ts";
import { progressRootVariables } from "#/src/ProgressRoot.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ProgressOrientation}"]`;

const styles = stylex.create({
  root: {
    "--progress-size": tokens["--osechi-progress-size-md"],
    backgroundColor: `var(--osechi-color-track, ${tokens["--osechi-color-default"]})`,
    borderRadius: progressShape.radius,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: {
      default: "row",
      [vertical]: "column-reverse",
    },
    height: {
      default: "var(--progress-size)",
      [vertical]: "auto",
    },
    overflow: "hidden",
    position: "relative",
    width: {
      default: "auto",
      [vertical]: "var(--progress-size)",
    },
  },
});

export type ProgressRootProps = ElementProps<
  "div",
  typeof styles,
  ProgressRootOwnProps,
  ProgressPart
>;

const defaults = defaultsOf<ProgressRootProps>(progressRootVariables)({});

const rootVariables = rootVariablesOf(progressRootVariables, defaults, {
  variables: {
    "progress-radius": "radius",
    "progress-size": "size",
    "progress-transition-duration": ({ transitionDuration }) =>
      transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
  },
});

export function ProgressRoot(rawProps: ProgressRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(progressRootVariables, styles, props, {
    ...rootVariables,
    keep: ["transitionDuration", "orientation", "autoContrast", "children"],
    mod: () => [sizeMod(props.size), { orientation: props.orientation }],
  });
  return (
    <div {...root}>
      <ProgressContext
        value={{
          orientation: () => props.orientation,
          autoContrast: () => props.autoContrast,
          carried: carrierOf("ProgressRoot", props, theme, { passesUnstyled: true }),
        }}
      >
        {props.children}
      </ProgressContext>
    </div>
  );
}

ProgressRoot.classes = {
  root: stableClass("ProgressRoot", "root"),
  section: stableClass("ProgressRoot", "section"),
  label: stableClass("ProgressRoot", "label"),
};
ProgressRoot.varsResolver = varsResolverOf(progressRootVariables, defaults, rootVariables);
ProgressRoot.extend = extend<ProgressRootProps>;
ProgressRoot.withProps = withProps(ProgressRoot);
