import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { skeletonVariables } from "#/src/Skeleton.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const sweep = stylex.keyframes({
  from: { transform: "translateX(-100%)" },
  to: { transform: "translateX(100%)" },
});

const styles = stylex.create({
  root: {
    "--skeleton-height": "initial",
    "--skeleton-radius": "initial",
    "--skeleton-width": "initial",
    borderRadius: `var(--skeleton-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-sm"]}))`,
    boxSizing: "border-box",
    height: "var(--skeleton-height, auto)",
    overflow: { default: null, "[data-visible]": "hidden" },
    position: "relative",
    transform: "translateZ(0)",
    width: "var(--skeleton-width, 100%)",
    "::before": {
      backgroundColor: `color-mix(in srgb, ${tokens["--osechi-color-surface-tertiary"]} 70%, ${tokens["--osechi-color-body"]})`,
      content: { default: null, "[data-visible]": '""' },
      inset: 0,
      position: "absolute",
      zIndex: 10,
    },
    "::after": {
      animationDirection: {
        default: null,
        ':is([dir="rtl"], [dir="rtl"] *):not([dir="ltr"], [dir="rtl"] [dir="ltr"] *:not([dir="rtl"] [dir="ltr"] [dir="rtl"], [dir="rtl"] [dir="ltr"] [dir="rtl"] *))':
          "reverse",
      },
      animationDuration: "2s",
      animationIterationCount: "infinite",
      animationName: {
        default: null,
        "[data-animate]": {
          default: sweep,
          "@media (prefers-reduced-motion: reduce)": "none",
        },
      },
      animationTimingFunction: "linear",
      backgroundImage: `linear-gradient(to right, transparent, ${tokens["--osechi-color-surface-tertiary"]}, transparent)`,
      content: { default: null, "[data-visible]": '""' },
      inset: 0,
      position: "absolute",
      transform: "translateX(-100%)",
      zIndex: 11,
    },
  },
});

export type SkeletonProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Covers the children with the placeholder. `false` shows them, in the size the other props give the root. While it covers them the root is `aria-busy`. The covered children stay in the accessibility tree and in the tab order. */
    visible?: boolean;
    /** The height of the root, by default that of its children: a number of pixels or any CSS length. The style prop `h` wins over it. */
    height?: VariableProp<typeof skeletonVariables, "skeleton-height">;
    /** The width of the root, by default that of its container: a number of pixels or any CSS length. The style prop `w` wins over it. */
    width?: VariableProp<typeof skeletonVariables, "skeleton-width">;
    /** Rounds the root fully and takes its width from `height`, whatever `width` and `radius` say. Without `height` the width stays that of the container. */
    circle?: boolean;
    /** The corners of the root: a key of the `radius` scale, a number of pixels or any CSS length. The theme's `defaultRadius` unless given, and the `sm` radius when the theme has none. */
    radius?: VariableProp<typeof skeletonVariables, "skeleton-radius">;
    /** Moves a highlight across the placeholder. It stands still for a user who asks for reduced motion. */
    animate?: boolean;
  }
>;

const defaults = defaultsOf<SkeletonProps>(skeletonVariables)({ visible: true, animate: true });

const circleRadius = "1000px";

const rootVariables = rootVariablesOf(skeletonVariables, defaults, {
  variables: {
    "skeleton-height": "height",
    "skeleton-width": (given) => (given.circle ? given.height : given.width),
    "skeleton-radius": (given) => (given.circle ? circleRadius : given.radius),
  },
});

export function Skeleton(rawProps: SkeletonProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(skeletonVariables, styles, props, {
    keep: ["visible", "animate", "circle", "width", "radius"],
    ...rootVariables,
    mod: () => ({ visible: props.visible, animate: props.animate }),
    fallback: { "aria-busy": () => (props.visible ? ("true" as const) : undefined) },
  });
  return <div {...root} />;
}

Skeleton.classes = { root: stableClass("Skeleton", "root") };
Skeleton.varsResolver = varsResolverOf(skeletonVariables, defaults, rootVariables);
Skeleton.extend = extend<SkeletonProps>;
Skeleton.withProps = withProps(Skeleton);
