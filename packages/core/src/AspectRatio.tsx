import * as stylex from "@stylexjs/stylex";
import { aspectRatioVariables } from "#/src/AspectRatio.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    maxWidth: "100%",
  },
});

export type AspectRatioProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The width of each direct child over its height, such as `16 / 9`. */
    ratio?: VariableProp<typeof aspectRatioVariables, "ar-ratio", number>;
  }
>;

const defaults = defaultsOf<AspectRatioProps>(aspectRatioVariables)({ ratio: 1 });

const rootVariables = rootVariablesOf(aspectRatioVariables, defaults, {
  variables: { "ar-ratio": "ratio" },
});

export function AspectRatio(rawProps: AspectRatioProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(aspectRatioVariables, styles, props, {
    ...rootVariables,
  });
  return <div {...root} />;
}

AspectRatio.classes = { root: stableClass("AspectRatio", "root") };
AspectRatio.varsResolver = varsResolverOf(aspectRatioVariables, defaults, rootVariables);
AspectRatio.extend = extend<AspectRatioProps>;
AspectRatio.withProps = withProps(AspectRatio);
