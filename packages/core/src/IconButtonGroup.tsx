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
import { raised } from "#/src/raised.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const inAColumn = '[data-orientation="vertical"]';
const fromTheRight = `:is(${writingDirection.rightToLeft}):not(${inAColumn})`;

const styles = stylex.create({
  root: {
    "--ai-border-width": "0.0625rem",
    "--joined-shadow": raised.shadow,
    "--joined-shadow-reach": raised.reach,
    "--joined-shadow-between": {
      default: raised.onlyAtTheTopAndBottom,
      [inAColumn]: raised.onlyAtTheSides,
    },
    "--joined-shadow-first": {
      default: raised.exceptAtTheRight,
      [fromTheRight]: raised.exceptAtTheLeft,
      [inAColumn]: raised.exceptAtTheBottom,
    },
    "--joined-shadow-last": {
      default: raised.exceptAtTheLeft,
      [fromTheRight]: raised.exceptAtTheRight,
      [inAColumn]: raised.exceptAtTheTop,
    },
    display: "inline-flex",
    flexDirection: {
      default: "row",
      [inAColumn]: "column",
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
