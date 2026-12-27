import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { useInputMessages } from "#/src/input-wrapper-context.ts";
import { inputDescriptionVariables } from "#/src/InputDescription.variables.ts";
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

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-muted"],
    display: "block",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: `var(--input-description-size, calc(${tokens["--osechi-font-size-sm"]} - 0.125rem))`,
    lineHeight: 1.2,
    margin: 0,
    overflowWrap: "break-word",
    padding: 0,
  },
});

export type InputDescriptionProps<T extends ValidComponent = "p"> = PolymorphicProps<
  T,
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

const defaults = defaultsOf<InputDescriptionProps>(inputDescriptionVariables)({ component: "p" });

export function InputDescription<T extends ValidComponent = "p">(
  props: InputDescriptionProps<T>,
): JSX.Element;
export function InputDescription(props: InputDescriptionProps): JSX.Element;
export function InputDescription(rawProps: InputDescriptionProps) {
  const props = withDefaults(defaults, rawProps);
  const messages = useInputMessages(rawProps);
  const size = () => messages.size() ?? props.size;
  const { root } = createParts(inputDescriptionVariables, styles, props, {
    keep: ["children", "size"],
    variables: { "input-description-size": () => messageSize(size()) },
    mod: () => sizeMod(size()),
    carried: messages.carry?.({ root: "description" }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root}>{props.children}</Root>;
}

InputDescription.classes = { root: stableClass("InputDescription", "root") };
InputDescription.extend = extend<InputDescriptionProps>;
const generic: <T extends ValidComponent = "p">(props: InputDescriptionProps<T>) => JSX.Element =
  InputDescription;
InputDescription.withProps = withProps(generic);
