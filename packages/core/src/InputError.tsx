import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { inputErrorVariables } from "#/src/InputError.variables.ts";
import { messageSize } from "#/src/message-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-text"],
    display: "block",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: `var(--input-error-size, calc(${tokens["--osechi-font-size-sm"]} - 0.125rem))`,
    lineHeight: 1.2,
    margin: 0,
    overflowWrap: "break-word",
    padding: 0,
  },
});

export type InputErrorProps = ElementProps<
  "p",
  typeof styles,
  {
    size?: VariableProp<typeof inputErrorVariables, "input-error-size", ScaleValue<"font-size">>;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<InputErrorProps>(inputErrorVariables)({});

export function InputError(rawProps: InputErrorProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(inputErrorVariables, styles, props, {
    keep: ["children", "size"],
    own: { "aria-live": "polite", "aria-atomic": "true" },
    variables: { "input-error-size": ({ size }) => messageSize(size) },
    mod: () => sizeMod(props.size),
    carried: useInputWrapper()?.messages({ root: "error" }),
  });
  return <p {...root}>{props.children}</p>;
}

InputError.classes = { root: stableClass("InputError", "root") };
InputError.extend = extend<InputErrorProps>;
InputError.withProps = withProps(InputError);
