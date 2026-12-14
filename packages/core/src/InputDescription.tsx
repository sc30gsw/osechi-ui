import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { inputDescriptionVariables } from "#/src/InputDescription.variables.ts";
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
    fontSize: `var(--input-description-size, calc(${tokens["--osechi-font-size-sm"]} - 0.125rem))`,
    lineHeight: 1.2,
    margin: 0,
    overflowWrap: "break-word",
    padding: 0,
  },
});

export type InputDescriptionProps = ElementProps<
  "p",
  typeof styles,
  {
    size?: VariableProp<
      typeof inputDescriptionVariables,
      "input-description-size",
      ScaleValue<"font-size">
    >;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<InputDescriptionProps>(inputDescriptionVariables)({});

export function InputDescription(rawProps: InputDescriptionProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(inputDescriptionVariables, styles, props, {
    keep: ["children", "size"],
    variables: { "input-description-size": ({ size }) => messageSize(size) },
    mod: () => sizeMod(props.size),
    carried: useInputWrapper()?.messages({ root: "description" }),
  });
  return <p {...root}>{props.children}</p>;
}

InputDescription.classes = { root: stableClass("InputDescription", "root") };
InputDescription.extend = extend<InputDescriptionProps>;
InputDescription.withProps = withProps(InputDescription);
