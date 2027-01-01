import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTilt } from "#/src/tilt-context.ts";
import { tiltLayerVariables } from "#/src/TiltLayer.variables.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    transform: {
      default:
        "translate(calc(var(--tilt-x) * var(--tilt-layer-shift)), calc(var(--tilt-y) * var(--tilt-layer-shift) * -1))",
      [reducedMotion]: "none",
    },
    transitionDuration: "var(--tilt-duration)",
    transitionProperty: "transform",
    transitionTimingFunction: tokens["--osechi-ease-out"],
    willChange: { default: "transform", [reducedMotion]: "auto" },
  },
});

export type TiltLayerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** How much of `shift` the layer moves: 0 stands still on the content, and a larger number seems nearer. */
    depth?: number;
    /** The pixels a layer with a `depth` of 1 moves while the pointer is at an edge. */
    shift?: number;
  }
>;

const defaults = defaultsOf<TiltLayerProps>(tiltLayerVariables)({ depth: 1, shift: 20 });

const rootVariables = rootVariablesOf(tiltLayerVariables, defaults, {
  variables: { "tilt-layer-shift": ({ depth, shift }) => `${depth * shift}px` },
});

export function TiltLayer(rawProps: TiltLayerProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(tiltLayerVariables, styles, props, {
    keep: ["depth", "shift"],
    ...rootVariables,
    carried: useTilt("Tilt.Layer")({ root: "layer" }),
  });
  return <div {...root} />;
}

TiltLayer.classes = { root: stableClass("TiltLayer", "root") };
TiltLayer.varsResolver = varsResolverOf(tiltLayerVariables, defaults, rootVariables);
TiltLayer.extend = extend<TiltLayerProps>;
TiltLayer.withProps = withProps(TiltLayer);
