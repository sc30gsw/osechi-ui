import * as stylex from "@stylexjs/stylex";
import { buttonGroupLook } from "#/src/button-look.ts";
import { iconButtonGroupVariables } from "#/src/IconButtonGroup.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const own = stylex.create({
  root: {
    "--ai-border-width": "0.0625rem",
  },
});

const styles = withSharedLook(buttonGroupLook, own);

export type IconButtonGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    orientation?: "horizontal" | "vertical";
    borderWidth?: VariableProp<typeof iconButtonGroupVariables, "ai-border-width">;
  }
>;

const defaults = defaultsOf<IconButtonGroupProps>(iconButtonGroupVariables)({
  orientation: "horizontal",
  borderWidth: 1,
});

const rootVariables = rootVariablesOf(iconButtonGroupVariables, defaults, {
  variables: {
    "ai-border-width": "borderWidth",
  },
});

export function IconButtonGroup(rawProps: IconButtonGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(iconButtonGroupVariables, styles, props, {
    keep: ["orientation"],
    ...rootVariables,
    mod: () => [{ orientation: props.orientation }],
    own: { role: "group" },
  });
  return <div {...root} />;
}

IconButtonGroup.classes = { root: stableClass("IconButtonGroup", "root") };
IconButtonGroup.varsResolver = varsResolverOf(iconButtonGroupVariables, defaults, rootVariables);
IconButtonGroup.extend = extend<IconButtonGroupProps>;
IconButtonGroup.withProps = withProps(IconButtonGroup);
