import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { useInputMessages, wrapperSize } from "#/src/input-wrapper-context.ts";
import { inputErrorVariables } from "#/src/InputError.variables.ts";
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
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-red-9"],
    display: "block",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: `var(--input-error-size, calc(${tokens["--osechi-font-size-sm"]} - 0.125rem))`,
    lineHeight: 1.2,
    margin: 0,
    overflowWrap: "break-word",
    padding: 0,
  },
});

export type InputErrorProps<T extends ValidComponent = "p"> = PolymorphicProps<
  T,
  typeof styles,
  {
    size?: VariableProp<typeof inputErrorVariables, "input-error-size", ScaleValue<"font-size">>;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<InputErrorProps>(inputErrorVariables)({ component: "p" });

export function InputError<T extends ValidComponent = "p">(props: InputErrorProps<T>): JSX.Element;
export function InputError(props: InputErrorProps): JSX.Element;
export function InputError(rawProps: InputErrorProps) {
  const props = withDefaults(defaults, rawProps, wrapperSize);
  const messages = useInputMessages();
  const tellAgent = agentRef("error", { id: () => textId(props.id) });
  const { root } = createParts(inputErrorVariables, styles, props, {
    keep: ["children", "size"],
    own: { "aria-live": "polite", "aria-atomic": "true" },
    variables: { "input-error-size": ({ size }, theme) => messageSize(size, theme) },
    mod: () => sizeMod(props.size),
    carried: messages?.carry({ root: "error" }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} ref={[tellAgent ?? [], untrack(() => props.ref) ?? []]}>
      {props.children}
    </Root>
  );
}

InputError.classes = { root: stableClass("InputError", "root") };
InputError.extend = extend<InputErrorProps>;
const generic: <T extends ValidComponent = "p">(props: InputErrorProps<T>) => JSX.Element =
  InputError;
InputError.withProps = withProps(generic);
