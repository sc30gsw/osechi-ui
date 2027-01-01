import * as stylex from "@stylexjs/stylex";
import { buttonGroupLook } from "#/src/button-look.ts";
import { buttonGroupVariables } from "#/src/ButtonGroup.variables.ts";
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
    "--button-border-width": "0.0625rem",
  },
});

const styles = withSharedLook(buttonGroupLook, own);

export type ButtonGroupProps = ElementProps<
  "div",
  typeof styles,
  {
    orientation?: "horizontal" | "vertical";
    borderWidth?: VariableProp<typeof buttonGroupVariables, "button-border-width">;
  }
>;

const defaults = defaultsOf<ButtonGroupProps>(buttonGroupVariables)({
  orientation: "horizontal",
  borderWidth: 1,
});

const rootVariables = rootVariablesOf(buttonGroupVariables, defaults, {
  variables: {
    "button-border-width": "borderWidth",
  },
});

export function ButtonGroup(rawProps: ButtonGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(buttonGroupVariables, styles, props, {
    keep: ["orientation"],
    ...rootVariables,
    mod: () => [{ orientation: props.orientation }],
    own: { role: "group" },
  });
  return <div {...root} />;
}

ButtonGroup.classes = { root: stableClass("ButtonGroup", "root") };
ButtonGroup.varsResolver = varsResolverOf(buttonGroupVariables, defaults, rootVariables);
ButtonGroup.extend = extend<ButtonGroupProps>;
ButtonGroup.withProps = withProps(ButtonGroup);
