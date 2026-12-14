import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { inputSuccessVariables } from "#/src/InputSuccess.variables.ts";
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
    fontSize: `var(--input-success-size, calc(${tokens["--osechi-font-size-sm"]} - 0.125rem))`,
    lineHeight: 1.2,
    margin: 0,
    overflowWrap: "break-word",
    padding: 0,
  },
});

export type InputSuccessProps = ElementProps<
  "p",
  typeof styles,
  {
    size?: VariableProp<
      typeof inputSuccessVariables,
      "input-success-size",
      ScaleValue<"font-size">
    >;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<InputSuccessProps>(inputSuccessVariables)({});

export function InputSuccess(rawProps: InputSuccessProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(inputSuccessVariables, styles, props, {
    keep: ["children", "size"],
    variables: { "input-success-size": ({ size }) => messageSize(size) },
    mod: () => sizeMod(props.size),
    carried: useInputWrapper()?.messages({ root: "success" }),
  });
  return <p {...root}>{props.children}</p>;
}

InputSuccess.classes = { root: stableClass("InputSuccess", "root") };
InputSuccess.extend = extend<InputSuccessProps>;
InputSuccess.withProps = withProps(InputSuccess);
