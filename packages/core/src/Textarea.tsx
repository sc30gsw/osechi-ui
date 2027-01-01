import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEnv } from "#/src/env.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { inputFamily, type InputBaseOwnProps } from "#/src/input-field-props.ts";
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
import type { VariableProp } from "#/src/style-props.ts";
import { textareaVariables } from "#/src/Textarea.variables.ts";
import { TextareaControl } from "#/src/textarea-control.tsx";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {},
});

export type TextareaProps = ElementProps<
  "textarea",
  typeof styles,
  Omit<InputBaseOwnProps, "multiline"> & {
    /** The text it starts with, as `defaultValue` gives it. */
    children?: string;
    /** Makes the textarea as high as its text, or its placeholder while it is empty. */
    autosize?: boolean;
    /** The least height of an `autosize` textarea, in rows. A smaller `maxRows` wins. No effect without `autosize`. */
    minRows?: number;
    /** The greatest height of an `autosize` textarea, in rows, past which it scrolls. No effect without `autosize`. */
    maxRows?: number;
    /** The directions in which the user can drag the textarea to another size. `none` unless given. */
    resize?: JSX.CSSProperties["resize"];
    /** The `pointer-events` of the `bottomSection`. With `none` a press there goes to the textarea. Give `all` for a section with a button or a link. */
    bottomSectionPointerEvents?: VariableProp<
      typeof textareaVariables,
      "textarea-bottom-section-pointer-events",
      JSX.CSSProperties["pointer-events"]
    >;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<TextareaProps>(
  textareaVariables,
  inputFamily,
)({
  autosize: false,
  bottomSectionPointerEvents: "none",
});

const rootVariables = rootVariablesOf(textareaVariables, defaults, {
  variables: { "textarea-bottom-section-pointer-events": "bottomSectionPointerEvents" },
});

export function Textarea(rawProps: TextareaProps) {
  const props = withDefaults(defaults, rawProps);
  const env = createEnv();
  const { root } = createParts(textareaVariables, styles, props, {
    ...rootVariables,
    keep: ["autosize", "minRows", "maxRows", "resize", "children"],
    wraps: Object.keys(InputBase.classes),
  });
  return (
    <InputBase<"textarea">
      {...root}
      multiline
      renderRoot={(control) => (
        <TextareaControl
          control={control}
          autosize={props.autosize}
          followsText={props.autosize && env() !== "test"}
          minRows={props.minRows}
          maxRows={props.maxRows}
          resize={props.resize}
        />
      )}
      size={props.size}
      variant={props.variant}
    >
      {props.children}
    </InputBase>
  );
}

Textarea.classes = stableClassesLike("Textarea", InputBase.classes);
Textarea.varsResolver = varsResolverOf(textareaVariables, defaults, rootVariables);
Textarea.extend = extend<TextareaProps>;
Textarea.withProps = withProps(Textarea);
