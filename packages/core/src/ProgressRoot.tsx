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
import { progressShape } from "#/src/progress-shape.stylex.ts";
import { progressRootVariables } from "#/src/ProgressRoot.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ProgressOrientation}"]`;

const styles = stylex.create({
  root: {
    "--progress-size": tokens["--osechi-progress-size-md"],
    backgroundColor: tokens["--osechi-color-default"],
    borderRadius: progressShape.radius,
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

export type ProgressRootOwnProps = {
  /** The height of the track, or its width when `orientation` is `vertical`: a key of the `progress-size` scale (`md` unless given), a number of pixels or any CSS length. */
  size?: VariableProp<typeof progressRootVariables, "progress-size">;
  /** The corners of the track and of its filled ends: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none half of `size`. */
  radius?: VariableProp<typeof progressRootVariables, "progress-radius">;
  /** The theme's `autoContrast` unless given. On, the text of each label is the one that meets the contrast of its section's colour; `false` makes it the theme's white. */
  autoContrast?: boolean;
  /** Milliseconds a section takes to reach a new value, 300 unless given. Under `prefers-reduced-motion: reduce` it changes at once. */
  transitionDuration?: number;
  /** `vertical` fills the track from the bottom; the track is then as tall as you make it. */
  orientation?: ProgressOrientation;
};

export type ProgressRootProps = ElementProps<
  "div",
  typeof styles,
  ProgressRootOwnProps,
  ProgressPart
>;

const defaults = defaultsOf<ProgressRootProps>(progressRootVariables)({});

export function ProgressRoot(rawProps: ProgressRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(progressRootVariables, styles, props, {
    variables: {
      "progress-radius": "radius",
      "progress-size": "size",
      "progress-transition-duration": ({ transitionDuration }) =>
        transitionDuration === undefined ? undefined : `${transitionDuration}ms`,
    },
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
ProgressRoot.extend = extend<ProgressRootProps>;
ProgressRoot.withProps = withProps(ProgressRoot);
