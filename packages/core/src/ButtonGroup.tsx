import * as stylex from "@stylexjs/stylex";
import { buttonGroupVariables } from "#/src/ButtonGroup.variables.ts";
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
    "--button-border-width": "0.0625rem",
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

export function ButtonGroup(rawProps: ButtonGroupProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(buttonGroupVariables, styles, props, {
    keep: ["orientation"],
    variables: {
      "button-border-width": "borderWidth",
    },
    mod: () => [{ orientation: props.orientation }],
    own: { role: "group" },
  });
  return <div {...root} />;
}

ButtonGroup.classes = { root: stableClass("ButtonGroup", "root") };
ButtonGroup.extend = extend<ButtonGroupProps>;
ButtonGroup.withProps = withProps(ButtonGroup);
