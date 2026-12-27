import * as stylex from "@stylexjs/stylex";
import { createAgentText } from "#/src/create-agent-text.ts";
import { InputBase } from "#/src/InputBase.tsx";
import {
  type InputBaseOwnProps,
  type InputControlChildren,
  inputFamily,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type TextInputProps = ElementProps<
  "input",
  typeof styles,
  InputBaseOwnProps & InputControlChildren<"input">,
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<TextInputProps>("TextInput", inputFamily)({});

export function TextInput(rawProps: TextInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("TextInput", styles, props, {
    keep: ["children"],
    own: { type: "text" },
    wraps: Object.keys(InputBase.classes),
  });
  const ref = createAgentText("input", () => root.ref);
  return (
    <InputBase
      {...root}
      ref={ref}
      renderRoot={(control) => <input {...control} />}
      size={props.size}
      variant={props.variant}
    />
  );
}

TextInput.classes = stableClassesLike("TextInput", InputBase.classes);
TextInput.extend = extend<TextInputProps>;
TextInput.withProps = withProps(TextInput);
