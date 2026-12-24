import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";
import { createTextFit } from "#/src/create-text-fit.ts";
import { createEnv } from "#/src/env.ts";
import { createBehaviour, textarea } from "#/src/headless.ts";
import { isGiven } from "#/src/is-given.ts";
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
import { TextareaControl } from "#/src/textarea-control.tsx";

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
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<TextareaProps>("Textarea", inputFamily)({ autosize: false });

export function Textarea(rawProps: TextareaProps) {
  const props = withDefaults(defaults, rawProps);
  const env = createEnv();
  const followsText = () => props.autosize && env() !== "test";
  const fit = createTextFit(followsText);
  const held = createMemo((before?: string) => {
    if (isGiven(props.value)) return String(props.value);
    return before === undefined ? undefined : "";
  });
  const behaviour = createBehaviour(textarea, () => ({
    autoResize: fit.autoResize(),
    value: held(),
  }));
  const { root } = behaviour.bind(
    createParts("Textarea", styles, props, {
      keep: ["autosize", "minRows", "maxRows", "resize", "children"],
      wraps: Object.keys(InputBase.classes),
    }),
    { root: { slot: "root", own: { ref: fit.ref } } },
  );
  return (
    <InputBase<"textarea">
      {...root}
      multiline
      renderRoot={(control) => (
        <TextareaControl
          control={control}
          autosize={props.autosize}
          followsText={followsText()}
          measured={fit.isMeasured()}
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
Textarea.extend = extend<TextareaProps>;
Textarea.withProps = withProps(Textarea);
