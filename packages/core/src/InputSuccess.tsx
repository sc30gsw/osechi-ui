import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { useInputMessages, wrapperSize } from "#/src/input-wrapper-context.ts";
import { inputSuccessVariables } from "#/src/InputSuccess.variables.ts";
import { messageSize } from "#/src/message-size.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    color: `var(--osechi-color-success, ${tokens["--osechi-color-teal-8"]})`,
    display: "block",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: `var(--input-success-size, calc(${tokens["--osechi-font-size-sm"]} - 0.125rem))`,
    lineHeight: 1.2,
    margin: 0,
    overflowWrap: "break-word",
    padding: 0,
  },
});

export type InputSuccessProps<T extends ValidComponent = "p"> = PolymorphicProps<
  T,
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

const defaults = defaultsOf<InputSuccessProps>(inputSuccessVariables)({ component: "p" });

const rootVariables = rootVariablesOf(inputSuccessVariables, defaults, {
  variables: { "input-success-size": ({ size }, theme) => messageSize(size, theme) },
});

export function InputSuccess<T extends ValidComponent = "p">(
  props: InputSuccessProps<T>,
): JSX.Element;
export function InputSuccess(props: InputSuccessProps): JSX.Element;
export function InputSuccess(rawProps: InputSuccessProps) {
  const props = withDefaults(defaults, rawProps, wrapperSize);
  const messages = useInputMessages();
  const { root } = createParts(inputSuccessVariables, styles, props, {
    keep: ["children", "size"],
    ...rootVariables,
    mod: () => sizeMod(props.size),
    carried: messages?.carry({ root: "success" }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root}>{props.children}</Root>;
}

InputSuccess.classes = { root: stableClass("InputSuccess", "root") };
InputSuccess.varsResolver = varsResolverOf(inputSuccessVariables, defaults, rootVariables);
InputSuccess.extend = extend<InputSuccessProps>;
const generic: <T extends ValidComponent = "p">(props: InputSuccessProps<T>) => JSX.Element =
  InputSuccess;
InputSuccess.withProps = withProps(generic);
