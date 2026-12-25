import * as stylex from "@stylexjs/stylex";
import { iconButtonGroupVariables } from "#/src/IconButtonGroup.variables.ts";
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

const styles = stylex.create({
  root: {
    "--ai-border-width": "0.0625rem",
    display: "inline-flex",
    flexDirection: {
      default: "row",
      '[data-orientation="vertical"]': "column",
    },
  },
});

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

export function IconButtonGroup(rawProps: IconButtonGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(iconButtonGroupVariables, styles, props, {
    keep: ["orientation"],
    variables: {
      "ai-border-width": "borderWidth",
    },
    mod: () => [{ orientation: props.orientation }],
    own: { role: "group" },
  });
  return <div {...root} />;
}

IconButtonGroup.classes = { root: stableClass("IconButtonGroup", "root") };
IconButtonGroup.extend = extend<IconButtonGroupProps>;
IconButtonGroup.withProps = withProps(IconButtonGroup);
