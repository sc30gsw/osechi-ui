import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { merge, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { useInputMessages, wrapperSize } from "#/src/input-wrapper-context.ts";
import { inputLabelVariables } from "#/src/InputLabel.variables.ts";
import {
  componentOf,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    color: tokens["--osechi-color-text"],
    cursor: "default",
    display: "inline-block",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: `var(--input-label-size, ${tokens["--osechi-font-size-sm"]})`,
    fontWeight: tokens["--osechi-font-weight-medium"],
    overflowWrap: "break-word",
  },
  required: {
    color: `var(--input-asterisk-color, ${tokens["--osechi-color-red-9"]})`,
    marginInlineStart: "0.1875rem",
  },
});

export type InputLabelProps<T extends ValidComponent = "label"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The element to render. `div` suits a label of several inputs, and takes no `for`. `component` wins over it. */
    labelElement?: "label" | "div";
    /** Shows an asterisk after the label, in the colour of an error or of `--input-asterisk-color`. */
    required?: boolean;
    size?: VariableProp<typeof inputLabelVariables, "input-label-size", ScaleValue<"font-size">>;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<InputLabelProps>(inputLabelVariables)({
  component: "label",
  required: false,
});

function elementOf(props: Pick<InputLabelProps, "labelElement">) {
  const theme = useTheme();
  return {
    get component() {
      const { component, labelElement } = themeEntryOf(theme(), "InputLabel").defaultProps;
      return props.labelElement ?? component ?? labelElement;
    },
  };
}

const rootVariables = rootVariablesOf(inputLabelVariables, defaults, {
  variables: { "input-label-size": "size" },
});

export function InputLabel<T extends ValidComponent = "label">(
  props: InputLabelProps<T>,
): JSX.Element;
export function InputLabel(props: InputLabelProps): JSX.Element;
export function InputLabel<T extends ValidComponent = "label">(rawProps: InputLabelProps<T>) {
  const props = withDefaults(defaults, rawProps, () => merge(wrapperSize(), elementOf(rawProps)));
  const messages = useInputMessages();
  const { root, part } = createParts(inputLabelVariables, styles, props, {
    keep: ["children", "labelElement", "required", "size"],
    ...rootVariables,
    mod: () => [sizeMod(props.size), { required: props.required }],
    carried: messages?.carry({ root: "label", required: "required" }),
  });
  const handleMouseDown = (event: MouseEvent) => {
    callHandler("onMouseDown" in root ? root.onMouseDown : undefined, event);
    if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
  };
  const takesFor = () => {
    const element = componentOf(props);
    return typeof element !== "string" || element === "label";
  };
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} {...(takesFor() ? {} : { for: undefined })} onMouseDown={handleMouseDown}>
      {props.children}
      <Show when={props.required}>
        <span {...part("required")} aria-hidden="true">
          *
        </span>
      </Show>
    </Root>
  );
}

InputLabel.classes = {
  root: stableClass("InputLabel", "root"),
  required: stableClass("InputLabel", "required"),
};
InputLabel.varsResolver = varsResolverOf(inputLabelVariables, defaults, rootVariables);
InputLabel.extend = extend<InputLabelProps>;
const generic: <T extends ValidComponent = "label">(props: InputLabelProps<T>) => JSX.Element =
  InputLabel;
InputLabel.withProps = withProps(generic);
