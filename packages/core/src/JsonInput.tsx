import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { createJsonText, type Serialize } from "#/src/create-json-text.ts";
import { textPutBack } from "#/src/create-held-text.ts";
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
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import { Textarea, type TextareaProps } from "#/src/Textarea.tsx";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {},
  input: {
    fontFamily: {
      default: null,
      "[data-monospace]": tokens["--osechi-font-family-monospace"],
    },
  },
});

export type JsonInputProps = ElementProps<
  "textarea",
  typeof styles,
  Omit<InputBaseOwnProps, "multiline"> & {
    /** Makes the field as high as its text, or its placeholder while it is empty. */
    autosize?: boolean;
    /** The least height of an `autosize` field, in rows. A smaller `maxRows` wins. No effect without `autosize`. */
    minRows?: number;
    /** The greatest height of an `autosize` field, in rows, past which it scrolls. No effect without `autosize`. */
    maxRows?: number;
    /** The directions in which the user can drag the field to another size. `none` unless given. */
    resize?: JSX.CSSProperties["resize"];
    /** The `pointer-events` of the `bottomSection`. With `none`, which is the default, a press there goes to the field. Give `all` for a section with a button or a link. */
    bottomSectionPointerEvents?: TextareaProps["bottomSectionPointerEvents"];
    children?: never;
    /** The text. While it is given, the app keeps the text and `onChange` asks it for each change. */
    value?: string;
    /** The text at the start, when no `value` is given. A reset of the form brings it back. */
    defaultValue?: string;
    /** Called with the text at each edit, and with the text laid out again when `formatOnBlur` does so. */
    onChange?: (value: string) => void;
    /** Lays the text out again when the focus leaves a field that holds valid JSON and is not `readonly`. */
    formatOnBlur?: boolean;
    /** The error shown, in place of `error`, while `deserialize` refuses the text and the field has no focus. Without it the field takes the look of an error and shows no message, not even `error`. A blank text is no error. */
    validationError?: JSX.Element;
    /** Writes the value as the text that `formatOnBlur` shows, called as `serialize(value, null, indentSpaces)`. `JSON.stringify` unless given. */
    serialize?: Serialize;
    /** Reads the text, and throws when it is not valid. `JSON.parse` unless given. */
    deserialize?: typeof JSON.parse;
    /** The spaces of one step of indentation in the text that `formatOnBlur` shows. */
    indentSpaces?: number;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<JsonInputProps>(
  "JsonInput",
  inputFamily,
)({ formatOnBlur: false, indentSpaces: 2 });

const orOnlyTheLook = (message: JSX.Element): JSX.Element =>
  rendersSomething(message) ? message : true;

export function JsonInput(rawProps: JsonInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("JsonInput", styles, props, {
    keep: [
      "deserialize",
      "formatOnBlur",
      "indentSpaces",
      "onChange",
      "serialize",
      "validationError",
      "value",
    ],
    wraps: Object.keys(Textarea.classes),
  });
  const json = createJsonText({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    deserialize: () => props.deserialize ?? JSON.parse,
  });
  const format = (field: HTMLTextAreaElement) => {
    if (!props.formatOnBlur || props.readonly) return;
    const laidOut = json.laidOut(
      field.value,
      () => props.serialize ?? JSON.stringify,
      props.indentSpaces,
    );
    if (laidOut === undefined) return;
    if (props.value === undefined) {
      field.value = laidOut;
      field.dispatchEvent(new Event(textPutBack));
      json.readEdit(field);
    }
    props.onChange?.(laidOut);
  };
  const error = children(() => props.error);
  const validationError = children(() => props.validationError);
  const shownError = () => {
    const ofTheText = validationError();
    const given = error();
    return json.invalid() ? orOnlyTheLook(ofTheText) : given;
  };
  const held = () => (props.value === undefined ? {} : { value: props.value });
  return (
    <Textarea
      spellcheck="false"
      autocorrect="off"
      autocapitalize="off"
      autocomplete="off"
      data-gramm="false"
      data-gramm_editor="false"
      data-enable-grammarly="false"
      data-lt-active="false"
      {...root}
      {...held()}
      data-monospace=""
      size={props.size}
      variant={props.variant}
      error={shownError()}
      onInput={(event) => {
        const field = event.currentTarget;
        try {
          callHandler(props.onInput, event);
        } finally {
          json.readEdit(field);
        }
        props.onChange?.(field.value);
      }}
      onFocus={(event) => {
        json.setFocused(true);
        callHandler(props.onFocus, event);
      }}
      onBlur={(event) => {
        const field = event.currentTarget;
        json.setFocused(false);
        try {
          callHandler(props.onBlur, event);
          format(field);
        } finally {
          json.readAtRest(field);
        }
      }}
    />
  );
}

JsonInput.classes = stableClassesLike("JsonInput", Textarea.classes);
JsonInput.extend = extend<JsonInputProps>;
JsonInput.withProps = withProps(JsonInput);
